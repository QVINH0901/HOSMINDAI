import asyncio
import logging
import time

from app.config import REDIS, TICK, now
from app.db import SessionLocal
from app.request_orchestration.agents import MonitorAgent
from worker.retention.cleanup import cleanup

logger = logging.getLogger("uvicorn.error")
QUEUE = "hosmind:maintenance:v1"


def tick():
    ts = now()
    with SessionLocal.begin() as db:
        cleanup(db, ts)
    with SessionLocal.begin() as db:
        MonitorAgent().run(db, ts)


def schedule():
    if REDIS:
        from redis import Redis, RedisError

        try:
            with Redis.from_url(REDIS, socket_timeout=2, socket_connect_timeout=2) as client:
                if client.exists(QUEUE + ":alive"):
                    client.pipeline().lpush(QUEUE, "tick").ltrim(QUEUE, 0, 0).execute()
                    return
        except RedisError:
            logger.warning("Redis unavailable, running locally")
    tick()


async def loop(stop):
    while not stop.is_set():
        try:
            await asyncio.to_thread(schedule)
        except Exception:
            logger.exception("Maintenance failed, retrying at next tick")
        try:
            await asyncio.wait_for(stop.wait(), timeout=TICK)
        except TimeoutError:
            continue


def worker():
    if not REDIS:
        raise SystemExit("Cần REDIS_URL để chạy worker độc lập")
    from redis import Redis, RedisError

    with Redis.from_url(REDIS, socket_connect_timeout=2) as client:
        while True:
            try:
                client.set(QUEUE + ":alive", "1", ex=15)
                if client.brpop(QUEUE, timeout=5):
                    tick()
            except RedisError:
                logger.warning("Redis unavailable")
                time.sleep(2)
