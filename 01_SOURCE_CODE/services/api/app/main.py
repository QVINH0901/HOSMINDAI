import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from html import escape
from importlib.resources import files

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm.exc import StaleDataError

from app.audit_retention import events
from app.auth_tenant import access
from app.booking import routes as bookings
from app.checkin import routes as checkin
from app.config import CORS_ORIGINS, DEMO, PROJECT_NAME, PUBLIC_DEMO, WEB_DIST
from app.guest_portal import routes as guest
from app.hotel_setup import seed
from app.lodging_export import routes as lodging
from app.metrics_evidence import routes as benchmarks
from app.operations import catalog, customers, finance, inventory, reports, staff, stays
from app.task_ops import routes as tasks
from worker.scheduler.jobs import loop


@asynccontextmanager
async def lifespan(app):
    await asyncio.to_thread(seed.initialize)
    stop = asyncio.Event()
    timer = asyncio.create_task(loop(stop))
    try:
        yield
    finally:
        stop.set()
        await timer


app = FastAPI(
    title=PROJECT_NAME,
    version="5.0.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    max_body_size=9_000_000,
    description=("Bản thử công khai dùng chung. Chỉ nhập dữ liệu giả lập. " if PUBLIC_DEMO else "")
    + "Đăng nhập qua /auth/login. Dùng access_token tại Authorize. Thử benchmark bằng tài khoản quản lý.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(CORS_ORIGINS),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount(
    "/swagger-assets",
    StaticFiles(directory=str(files("fastapi_offline") / "static")),
    name="swagger",
)


@app.middleware("http")
async def no_cache(request: Request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    return response


@app.middleware("http")
async def api_prefix(request: Request, call_next):
    # The built web app calls /api while FastAPI keeps its documented paths unprefixed.
    if request.scope["path"] == "/api" or request.scope["path"].startswith("/api/"):
        request.scope["path"] = request.scope["path"][4:] or "/"
        if "raw_path" in request.scope:
            request.scope["raw_path"] = request.scope["raw_path"][4:] or b"/"
    return await call_next(request)


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    return JSONResponse(
        status_code=422,
        content={"detail": [{"field": e["loc"], "type": e["type"]} for e in exc.errors()]},
    )


@app.exception_handler(StaleDataError)
@app.exception_handler(IntegrityError)
async def conflict(request, exc):
    return JSONResponse(status_code=409, content={"detail": "Dữ liệu đã thay đổi. Hãy tải lại."})


web_index = WEB_DIST / "index.html"
web_ready = web_index.is_file() and (WEB_DIST / "assets").is_dir()


@app.get("/", include_in_schema=False)
@app.get("/app/", include_in_schema=False)
def home():
    if not web_ready:
        return RedirectResponse("/docs")
    html = web_index.read_text(encoding="utf-8").replace(
        "<title>HOSMIND AI</title>", f"<title>{escape(PROJECT_NAME)}</title>"
    )
    if PUBLIC_DEMO:
        html = html.replace("<html ", '<html data-public-demo="1" ', 1)
    return HTMLResponse(html)


@app.get("/docs", include_in_schema=False)
def docs():
    return get_swagger_ui_html(
        openapi_url="/openapi.json",
        title=escape(PROJECT_NAME),
        swagger_js_url="/swagger-assets/swagger-ui-bundle.js",
        swagger_css_url="/swagger-assets/swagger-ui.css",
        swagger_favicon_url="/swagger-assets/favicon.png",
        swagger_ui_parameters={"validatorUrl": None, "displayRequestDuration": True},
    )


@app.head("/health", include_in_schema=False)
@app.get("/health", tags=["Hệ thống"])
def health():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat(), "demo": DEMO}


for module in [
    access,
    seed,
    bookings,
    checkin,
    lodging,
    guest,
    tasks,
    benchmarks,
    events,
    catalog,
    stays,
    inventory,
    finance,
    customers,
    staff,
    reports,
]:
    app.include_router(module.router)

if web_ready:
    # Register the Vite public files last so API paths and QR links keep their original URLs.
    app.mount("/", StaticFiles(directory=str(WEB_DIST)), name="web")
