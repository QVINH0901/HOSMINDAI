"""Local TD3 OCR. Only image buffers enter the recognizer."""

from functools import lru_cache
from io import BytesIO
from threading import Lock

import cv2
import numpy as np
import onnxruntime
from PIL import Image, ImageOps
from small_mrz import create_pipeline
from small_mrz.pipeline.engine import align_filler_lengths

from app.checkin.mrz_check import parse_td3

LOCK = Lock()
onnxruntime.disable_telemetry_events()


@lru_cache(maxsize=1)
def pipeline():
    return create_pipeline(apply_corrections=False)


def preprocess(raw):
    try:
        with Image.open(BytesIO(raw), formats=["JPEG", "PNG"]) as im:
            if im.width * im.height > 16_000_000 or min(im.size) < 64:
                raise ValueError("Kích thước ảnh không hợp lệ")
            image = ImageOps.exif_transpose(im).convert("RGB")
            image.thumbnail((2200, 2200))
            gray = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2GRAY)
    except (OSError, ValueError, Image.DecompressionBombError) as exc:
        raise ValueError("Cần JPEG/PNG rõ nét, tối đa 16 megapixel") from exc
    if gray.mean() < 28 or gray.std() < 6 or cv2.Laplacian(gray, cv2.CV_64F).var() < 6:
        raise ValueError("Ảnh tối, lóa hoặc mờ. Vui lòng chụp lại vùng MRZ.")
    return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)


def recognize(bgr):
    with LOCK:
        response = pipeline().process(bgr)
    if len(response.regions) > 1:
        raise ValueError("Ảnh có nhiều vùng MRZ. Hãy chụp từng hộ chiếu riêng.")
    if not response.regions:
        return None
    region = response.regions[0]
    lines, fixes = align_filler_lengths(region.raw_lines)
    if len(lines) != 2:
        return None
    try:
        result = parse_td3(*lines)
    except ValueError:
        return None
    result.update(
        raw_lines=region.raw_lines,
        lines=lines,
        filler_adjustments=len(fixes),
        bbox_xyxy=[int(c) for c in region.detection.bbox_xyxy],
        image_size=[bgr.shape[1], bgr.shape[0]],
        confidence=round(float(region.recognition_confidence), 4),
    )
    return result


def read_image(raw):
    bgr = preprocess(raw)
    first = recognize(bgr)
    if first and not first["review_fields"]:
        return first | {"attempts": 1}
    # Re-read pixels at a second scale. Keep the two readings separate.
    retry = None
    if min(bgr.shape[:2]) >= 108:
        retry = recognize(cv2.resize(bgr, None, fx=0.75, fy=0.75, interpolation=cv2.INTER_AREA))
    if not first and not retry:
        raise ValueError("Không nhận diện được hộ chiếu TD3. Chụp lại hoặc nhập tay.")
    best = min((r for r in (first, retry) if r), key=lambda r: len(r["review_fields"]))
    return best | {
        "attempts": 2 if min(bgr.shape[:2]) >= 108 else 1,
        "used_retry": best is retry,
        "first_raw_lines": first["raw_lines"] if first else None,
    }
