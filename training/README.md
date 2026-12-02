# RoadGuard AI – Custom YOLO Training Guide

This directory contains everything needed to collect, annotate, train, validate, and deploy a custom **Ultralytics YOLO** road hazard detection model (`best.pt`) for **RoadGuard AI**.

> **Important:** RoadGuard AI remains in clearly labelled **Demo Mode** until a real trained `best.pt` model is placed in `../backend/weights/best.pt`. Never generate fake labels or dummy weights.

---

## 1. Directory Structure & Classes

```text
training/
├── README.md
├── requirements.txt
├── data.yaml               # Dataset config (3 hazard classes)
├── train.py                # Transfer learning script (Colab GPU & CPU fallback)
├── validate.py             # Evaluation script (mAP@50, Precision, Recall)
├── predict.py              # Standalone image/video inference script
└── dataset/
    ├── train/
    │   ├── images/         # ~70% of labelled images
    │   └── labels/         # Matching YOLO .txt label files
    ├── val/
    │   ├── images/         # ~20% of labelled images
    │   └── labels/
    └── test/
        ├── images/         # ~10% held-out test images
        └── labels/
```

Class mapping in `data.yaml` (matches `backend/app/ai/yolo_service.py`):

| Class ID | Class Name | Backend Display Name |
| :--- | :--- | :--- |
| `0` | `pothole` | `Pothole` |
| `1` | `road_crack` | `Road Crack` |
| `2` | `waterlogging` | `Waterlogging` |

---

## 2. Collecting Road Hazard Images (VVCE & Mysuru Focus)

Aim for **at least 300–600+ real photos** (100–200+ per class) for reliable baseline performance:

- **Locations**: VVCE Campus approach roads, Gokulam 3rd Stage, KRS Road, Kalidasa Road, Contour Road, Hunsur Road, and Bogadi Ring Road.
- **Angles & Distances**: Capture from standing pedestrian angle (~1.5–4 m away), slightly elevated dashcam/bike-mount perspective, and varied road lane positions.
- **Lighting & Weather Diversity**:
  - Bright midday sun, harsh shadows under trees, overcast skies, and dusk.
  - Monsoon puddles/standing water for `waterlogging` (avoid mistaking wet glossy asphalt without pooling).
- **Clean Road Negatives (~10%)**: Include clean stretches of asphalt with zero labels (empty `.txt` file or omitted label file) to reduce false positives on manhole covers or shadows.
- **Privacy & Safety**: Shoot safely from the roadside/footpath; avoid capturing recognizable faces or vehicle license plates where possible.

---

## 3. Annotating Images in YOLO Format

Use any free annotation tool that exports **YOLOv8 / Ultralytics PyTorch TXT** format:

- **Roboflow** (browser-based, easiest team workflow + automatic train/val/test split & resize)
- **Label Studio** (`pip install label-studio`, export as *YOLO*)
- **CVAT** (export as *YOLO 1.1* / *Ultralytics YOLO Detection*)

### Exact Class Order When Creating Your Project
Make sure your annotation project uses **exact class IDs**:
- `0`: `pothole`
- `1`: `road_crack`
- `2`: `waterlogging`

Each image `road_001.jpg` must have a matching `road_001.txt` with normalized coordinates (`0.0` to `1.0`):
```text
<class_id> <x_center> <y_center> <box_width> <box_height>
0 0.482500 0.671200 0.215000 0.148000
1 0.210000 0.540000 0.180000 0.260000
```

Place exported files into `dataset/train/{images,labels}`, `dataset/val/{images,labels}`, and `dataset/test/{images,labels}`.

---

## 4. Training the Model

### Option A: Google Colab (Recommended — Free T4 GPU)

1. Zip your `training/` folder (including `data.yaml`, `train.py`, `validate.py`, and your populated `dataset/`) and upload it to Google Drive or directly into Colab.
2. In Colab, set **Runtime → Change runtime type → T4 GPU**.
3. Run:
   ```python
   !unzip -q roadguard-training.zip -d /content/
   %cd /content/training
   !pip install -q -r requirements.txt
   !python train.py --model yolo11n.pt --epochs 60 --batch 16 --imgsz 640 --no-export
   ```
4. Evaluate on the held-out test set:
   ```python
   !python validate.py --weights runs/roadguard_yolo/weights/best.pt --split test
   ```
5. Download `runs/roadguard_yolo/weights/best.pt` from Colab and place it inside:
   ```text
   roadguard-ai/backend/weights/best.pt
   ```

### Option B: Local Training (CPU Fallback or Local NVIDIA GPU)

Using the project's existing backend Python virtual environment (`Ultralytics 8.3.40`):

```powershell
cd "c:\Users\Admin\Downloads\mini project\roadguard-ai\training"

# Runs automatically on CUDA GPU if available, otherwise falls back cleanly to CPU (batch=8)
..\backend\.venv\Scripts\python.exe train.py --model yolo11n.pt --epochs 50
```

> **Note:** `train.py` validates that `dataset/train/` and `dataset/val/` contain real images and `.txt` labels before starting. When local training finishes, it automatically copies the resulting `best.pt` to `../backend/weights/best.pt`.

---

## 5. Model Validation & Standalone Inference

### Validate Model Accuracy (`mAP@50`, `Precision`, `Recall`)
```powershell
..\backend\.venv\Scripts\python.exe validate.py --split val
# Or evaluate the held-out test split:
..\backend\.venv\Scripts\python.exe validate.py --split test
```

### Run Standalone Inference on New Road Photos or Videos
```powershell
..\backend\.venv\Scripts\python.exe predict.py --source path\to\mysuru_road.jpg --conf 0.25
```
Annotated predictions are saved under `training/runs/predict/`.

---

## 6. Activating Trained Weights in RoadGuard AI Backend

1. Ensure your trained model file is saved at:
   ```text
   roadguard-ai/backend/weights/best.pt
   ```
2. Restart the FastAPI backend server:
   ```powershell
   cd "c:\Users\Admin\Downloads\mini project\roadguard-ai\backend"
   .venv\Scripts\uvicorn.exe main:app --reload --host 127.0.0.1 --port 8010
   ```
3. Verify `GET http://127.0.0.1:8010/api/detection/model-status` returns:
   ```json
   {
     "yolo_model_loaded": true,
     "inference_mode": "yolo",
     "model_path": "weights/best.pt"
   }
   ```
   All new uploads on the frontend will now run real Ultralytics YOLO inference instead of Demo Mode!
