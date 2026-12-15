import base64
import os
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from ultralytics import YOLO

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = Path(os.getenv("FIRE_SMOKE_MODEL", ROOT / "private-models" / "best.pt"))
CONFIDENCE = float(os.getenv("FIRE_SMOKE_CONFIDENCE", "0.35"))
app = FastAPI(title="ResQAI Fire and Smoke Inference")
model = None
names = {}


class Frame(BaseModel):
    image_b64: str


@app.on_event("startup")
def load_model():
    global model, names
    if not MODEL_PATH.is_file():
        raise RuntimeError(f"Model not found: {MODEL_PATH}")
    loaded = YOLO(str(MODEL_PATH))
    names = {int(k): str(v) for k, v in loaded.names.items()}
    expected = {"fire", "smoke"}
    if not expected.issubset({v.strip().lower() for v in names.values()}):
        raise RuntimeError(f"Expected fire and smoke classes; checkpoint contains {names}")
    # Initialize the CPU inference path before the service accepts live CCTV frames.
    loaded.predict(np.zeros((640, 640, 3), dtype=np.uint8), imgsz=640, conf=CONFIDENCE, verbose=False, device="cpu")
    model = loaded


@app.get("/health")
def health():
    return {"status": "ok" if model is not None else "loading", "classes": names}


@app.post("/detect")
def detect(frame: Frame):
    if model is None:
        raise HTTPException(503, "Inference model is not loaded")
    raw = frame.image_b64.split(",", 1)[-1]
    try:
        image = cv2.imdecode(np.frombuffer(base64.b64decode(raw, validate=True), np.uint8), cv2.IMREAD_COLOR)
    except Exception as exc:
        raise HTTPException(400, "Invalid base64 image") from exc
    if image is None:
        raise HTTPException(400, "Invalid image frame")
    result = model.predict(image, conf=CONFIDENCE, verbose=False, device="cpu")[0]
    detections = []
    for box in result.boxes:
        class_id = int(box.cls.item())
        class_name = names.get(class_id, "unknown")
        if class_name.strip().lower() not in {"fire", "smoke"}:
            continue
        x1, y1, x2, y2 = [float(v) for v in box.xyxy[0].tolist()]
        detections.append({"class_id": class_id, "class_name": class_name, "confidence": float(box.conf.item()), "box": {"x1": x1, "y1": y1, "x2": x2, "y2": y2}})
    return {"width": int(image.shape[1]), "height": int(image.shape[0]), "predictions": detections}
