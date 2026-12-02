# YOLO Model Weights Directory

Place your trained Ultralytics YOLO detection model weights here as:

- `best.pt` — Object detection model trained on `Pothole`, `Road Crack`, and `Waterlogging` classes.
- `best-seg.pt` (optional) — Instance segmentation model for damaged-area polygon masks.

You can override these paths using `YOLO_MODEL_PATH` and `YOLO_SEG_MODEL_PATH` in `backend/.env`.

> Note: When `best.pt` is not present, RoadGuard AI automatically operates in clearly labelled **Demo Mode** so the UI, OpenCV preprocessing, database persistence, and reporting workflow can still be demonstrated safely without misrepresenting mock predictions as real AI detections.
