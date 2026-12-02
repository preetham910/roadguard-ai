import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Compass,
  Cpu,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { detectionService } from "../services/detectionService";
import { extractApiError } from "../services/api";
import CameraCaptureModal from "../components/CameraCaptureModal";
import LocationPickerMap from "../components/LocationPickerMap";
import DemoModeBanner from "../components/DemoModeBanner";

const MYSURU_PRESETS = [
  { label: "VVCE Main Gate", lat: 12.3352, lng: 76.6175, road: "VVCE Main Gate Road", area: "Gokulam III Stage" },
  { label: "Gokulam 3rd Stage", lat: 12.3368, lng: 76.6204, road: "Gokulam 3rd Stage Main Road", area: "Gokulam III Stage" },
  { label: "KRS Road Junction", lat: 12.3391, lng: 76.6238, road: "KRS Road Junction", area: "Metagalli" },
  { label: "Kalidasa Road", lat: 12.3289, lng: 76.6245, road: "Kalidasa Road", area: "Vontikoppal" },
  { label: "Hunsur Road (NH-275)", lat: 12.3236, lng: 76.6139, road: "Hunsur Road", area: "Hinkal" },
];

export default function UploadMediaPage() {
  const navigate = useNavigate();

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [latitude, setLatitude] = useState(12.3352);
  const [longitude, setLongitude] = useState(76.6175);
  const [roadName, setRoadName] = useState("VVCE Campus Road");
  const [area, setArea] = useState("Gokulam III Stage");
  const [landmark, setLandmark] = useState("");
  const [description, setDescription] = useState("");

  const [modelStatus, setModelStatus] = useState(null);
  const [modelError, setModelError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [uploadInfo, setUploadInfo] = useState(null);
  const [error, setError] = useState("");
  const [gpsStatus, setGpsStatus] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);

  useEffect(() => {
    detectionService
      .getModelStatus()
      .then(setModelStatus)
      .catch((err) => setModelError(extractApiError(err, "Unable to check AI model status.")));
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelect = (file) => {
    if (!file) return;
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "video/mp4"];
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!validTypes.includes(file.type) && !["jpg", "jpeg", "png", "mp4"].includes(ext)) {
      setError("Unsupported file format. Please upload JPG, JPEG, PNG images or MP4 videos.");
      return;
    }
    setError("");
    setUploadInfo(null);
    setSelectedFile(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUseBrowserGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Browser geolocation is unavailable. Click on the map or pick a Mysuru preset.");
      return;
    }
    setGpsLoading(true);
    setGpsStatus("Requesting browser location permission...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        const acc = pos.coords.accuracy ? ` (±${Math.round(pos.coords.accuracy)}m accuracy)` : "";
        setGpsStatus(`Live GPS coordinates captured${acc}.`);
        setGpsLoading(false);
      },
      (geoErr) => {
        if (geoErr.code === 1) {
          setGpsStatus("Location permission denied — pick a Mysuru preset or click on the map.");
        } else if (geoErr.code === 3) {
          setGpsStatus("GPS request timed out — click on the map or retry.");
        } else {
          setGpsStatus("Unable to acquire GPS signal — click on the map or pick a preset.");
        }
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please upload a road image/video or capture a photo with the device camera.");
      return;
    }
    if (!roadName.trim()) {
      setError("Please specify the road or street name.");
      return;
    }

    setError("");
    setSubmitting(true);
    setUploadProgress(0);
    setStageIndex(1);

    try {
      const uploaded = await detectionService.uploadMedia(selectedFile, setUploadProgress);
      setUploadInfo(uploaded);
      setStageIndex(2);

      const result = await detectionService.analyzeMedia({
        upload_id: uploaded.upload_id,
        original_image_path: uploaded.original_image_path,
        media_type: uploaded.media_type,
        latitude: Number(latitude),
        longitude: Number(longitude),
        road_name: roadName.trim(),
        area: area.trim() || "Gokulam III Stage",
        landmark: landmark.trim() || null,
        description: description.trim() || null,
      });

      setStageIndex(3);
      navigate(`/results/${result.id}`, { state: { initialResult: result } });
    } catch (err) {
      setError(extractApiError(err, "Upload or AI analysis failed. Please try again."));
      setSubmitting(false);
      setStageIndex(0);
    }
  };

  const isVideo = selectedFile?.name?.toLowerCase().endsWith(".mp4");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-fade-in-up">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            AI Media Ingestion
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Road Image & Video Upload
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload road surface images (JPG, JPEG, PNG) or dashcam videos (MP4), capture via camera, and attach GPS coordinates.
          </p>
        </div>

        {modelStatus && (
          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold ${
              modelStatus.yolo_model_loaded
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-amber-400/40 bg-amber-500/10 text-amber-200"
            }`}
          >
            <Cpu className="h-4 w-4" />
            {modelStatus.yolo_model_loaded
              ? "Ultralytics YOLO Active"
              : "DEMO MODE (No best.pt weights)"}
          </div>
        )}
      </div>

      {modelError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{modelError}</span>
        </div>
      )}

      {modelStatus && !modelStatus.yolo_model_loaded && (
        <DemoModeBanner inferenceMode="demo" compact />
      )}

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        {/* Left: Dropzone & Camera */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-cyan-400" />
                1. Upload or Capture Media
              </h2>
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
              >
                <Camera className="h-3.5 w-3.5" />
                Device Camera
              </button>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? "border-cyan-400 bg-cyan-500/10"
                  : "border-slate-700 bg-navy-950/75 hover:border-cyan-400/60 hover:bg-navy-900"
              }`}
            >
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.mp4,image/jpeg,image/png,video/mp4"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
              {previewUrl ? (
                <div className="w-full space-y-3">
                  {isVideo ? (
                    <video
                      src={previewUrl}
                      controls
                      className="mx-auto max-h-64 w-full rounded-lg border border-slate-700 bg-black"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Selected road preview"
                      className="mx-auto max-h-64 w-full rounded-lg border border-slate-700 object-contain bg-black"
                    />
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-cyan-300">
                    {isVideo ? <FileVideo className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
                    <span className="font-medium truncate max-w-xs">{selectedFile?.name}</span>
                    <span className="text-slate-400">
                      ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB) · Click to replace
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 py-8">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-400">
                    <UploadCloud className="h-7 w-7" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    Drag & drop or click to select road media
                  </p>
                  <p className="text-xs text-slate-400">
                    Supports JPG, JPEG, PNG images and MP4 dashcam videos
                  </p>
                </div>
              )}
            </label>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Nearby Landmark (Optional)
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g., Near VVCE Main Entrance Arch"
                className="w-full rounded-xl border border-slate-700 bg-navy-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Hazard Description & Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Deep pothole near VVCE Main Gate speed breaker causing two-wheeler swerving..."
                className="w-full rounded-xl border border-slate-700 bg-navy-950 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: GPS Location Picker & Submit */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-navy-900/85 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <MapPin className="h-5 w-5 text-cyan-400" />
                2. Pinpoint GPS Location (VVCE & Mysuru)
              </h2>
              <button
                type="button"
                disabled={gpsLoading}
                onClick={handleUseBrowserGPS}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
              >
                {gpsLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Compass className="h-3.5 w-3.5" />
                )}
                {gpsLoading ? "Locating..." : "Use Current GPS"}
              </button>
            </div>

            {gpsStatus && (
              <p className="text-xs text-cyan-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {gpsStatus}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {MYSURU_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setLatitude(p.lat);
                    setLongitude(p.lng);
                    setRoadName(p.road);
                    setArea(p.area);
                  }}
                  className="rounded-lg border border-slate-700 bg-navy-950 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:border-cyan-400/50 hover:text-cyan-300"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <LocationPickerMap
              latitude={Number(latitude)}
              longitude={Number(longitude)}
              onChange={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-cyan-300 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.000001"
                  required
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-cyan-300 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Road / Street Name
                </label>
                <input
                  type="text"
                  required
                  value={roadName}
                  onChange={(e) => setRoadName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Area / Locality
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-navy-950 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {submitting && (
              <div className="rounded-xl border border-cyan-500/30 bg-navy-950/90 p-3.5 space-y-2">
                <div className="flex justify-between text-xs text-cyan-300 font-semibold">
                  <span>
                    {stageIndex === 1
                      ? `Uploading media (${uploadProgress}%)...`
                      : stageIndex === 2
                      ? `Running OpenCV & AI detection${
                          uploadInfo?.frames_sampled
                            ? ` (${uploadInfo.frames_sampled} video frames sampled)`
                            : ""
                        }...`
                      : "Saving hazard report to database..."}
                  </span>
                  <span className="font-mono">{stageIndex}/3</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-300"
                    style={{
                      width: `${stageIndex === 1 ? Math.max(25, uploadProgress) : stageIndex === 2 ? 80 : 100}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-navy-950 shadow-glow transition hover:bg-cyan-400 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Analyzing Road Surface...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  Upload & Run AI Hazard Detection
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => handleFileSelect(file)}
      />
    </div>
  );
}
