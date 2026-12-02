// Realistic VVCE Mysuru & surrounding corridor SAMPLE DATA for frontend demonstration.
// Clearly labelled as sample/demo data throughout the UI whenever backend live data is unavailable.

function createSampleRoadSvgDataUri({ title, hazardType, severity, confidence, mode = "original" }) {
  const boxColors = {
    Pothole: "#EF4444",
    "Road Crack": "#F59E0B",
    Waterlogging: "#22D3EE",
  };
  const stroke = boxColors[hazardType] || "#22D3EE";

  let hazardArt = "";
  let bbox = { x: 250, y: 215, w: 280, h: 155 };
  let polyPoints = "270,285 390,225 510,275 470,355 290,345";

  if (hazardType === "Pothole") {
    hazardArt = `
      <ellipse cx="395" cy="295" rx="115" ry="62" fill="#2c3038" />
      <ellipse cx="395" cy="295" rx="92" ry="48" fill="#11151c" />
      <ellipse cx="410" cy="302" rx="60" ry="30" fill="#090c11" />
    `;
  } else if (hazardType === "Waterlogging") {
    bbox = { x: 175, y: 225, w: 450, h: 175 };
    polyPoints = "190,310 315,240 535,255 605,345 450,390 220,375";
    hazardArt = `
      <polygon points="${polyPoints}" fill="#1e4d6b" fill-opacity="0.82" stroke="#38bdf8" stroke-width="2" />
      <ellipse cx="400" cy="315" rx="130" ry="24" fill="none" stroke="#7dd3fc" stroke-opacity="0.45" stroke-width="2" />
    `;
  } else {
    bbox = { x: 245, y: 185, w: 270, h: 225 };
    polyPoints = "255,200 475,245 495,395 310,360";
    hazardArt = `
      <polyline points="265,200 325,255 305,310 385,355 465,405" fill="none" stroke="#090c11" stroke-width="7" stroke-linecap="round" />
      <polyline points="325,255 415,275 490,260" fill="none" stroke="#11151c" stroke-width="5" stroke-linecap="round" />
    `;
  }

  const overlayArt =
    mode === "annotated"
      ? `
        <rect x="${bbox.x}" y="${bbox.y}" width="${bbox.w}" height="${bbox.h}" fill="none" stroke="${stroke}" stroke-width="4" rx="4" />
        <rect x="${bbox.x}" y="${bbox.y - 30}" width="225" height="30" fill="${stroke}" rx="4" />
        <text x="${bbox.x + 10}" y="${bbox.y - 10}" fill="#ffffff" font-family="monospace" font-size="14" font-weight="bold">${hazardType} ${confidence.toFixed(1)}%</text>
        <rect x="16" y="16" width="275" height="30" fill="#0f172a" stroke="#f59e0b" stroke-opacity="0.7" rx="6" />
        <text x="28" y="36" fill="#fcd34d" font-family="monospace" font-size="12" font-weight="bold">SAMPLE DATA · SIMULATED PREVIEW</text>
      `
      : mode === "segmented"
      ? `
        <polygon points="${polyPoints}" fill="${stroke}" fill-opacity="0.38" stroke="${stroke}" stroke-width="3" />
        <rect x="16" y="16" width="290" height="30" fill="#0f172a" stroke="#22d3ee" stroke-opacity="0.7" rx="6" />
        <text x="28" y="36" fill="#67e8f9" font-family="monospace" font-size="12" font-weight="bold">SAMPLE SEGMENTATION MASK OVERLAY</text>
      `
      : `
        <rect x="16" y="16" width="215" height="28" fill="#0f172a" fill-opacity="0.85" stroke="#334155" rx="6" />
        <text x="26" y="34" fill="#cbd5e1" font-family="monospace" font-size="11">SAMPLE ROAD IMAGE · ${severity.toUpperCase()}</text>
      `;

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480">
      <defs>
        <linearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#2c333f"/>
        </linearGradient>
      </defs>
      <rect width="800" height="480" fill="#0b1324"/>
      <rect y="110" width="800" height="370" fill="url(#asphalt)"/>
      <line x1="120" y1="480" x2="290" y2="110" stroke="#cbd5e1" stroke-width="5" stroke-opacity="0.5"/>
      <line x1="680" y1="480" x2="510" y2="110" stroke="#cbd5e1" stroke-width="5" stroke-opacity="0.5"/>
      <line x1="400" y1="140" x2="400" y2="470" stroke="#facc15" stroke-width="5" stroke-dasharray="28 24" stroke-opacity="0.7"/>
      <text x="24" y="92" fill="#94a3b8" font-family="sans-serif" font-size="15" font-weight="600">${title}</text>
      ${hazardArt}
      ${overlayArt}
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_USERS = {
  citizen: {
    id: 2,
    full_name: "Aarav Gowda (VVCE Student)",
    email: "citizen@vvce.ac.in",
    role: "user",
    phone: "+91-98450-11223",
    is_sample: true,
  },
  admin: {
    id: 1,
    full_name: "Dr. Rajeshwari K (Mysuru Smart City Admin)",
    email: "admin@roadguard.ai",
    role: "admin",
    phone: "+91-821-2548200",
    is_sample: true,
  },
};

const rawSamples = [
  {
    id: 101,
    detection_result_id: 101,
    user_id: 2,
    reporter_name: "Aarav Gowda (VVCE Student)",
    reporter_email: "citizen@vvce.ac.in",
    hazard_type: "Pothole",
    severity: "Critical",
    confidence_score: 93.4,
    damaged_area_ratio: 9.8,
    latitude: 12.3354,
    longitude: 76.6176,
    road_name: "VVCE Main Gate Approach Road",
    area: "Gokulam III Stage",
    city: "Mysuru",
    description: "Deep crater-like pothole near speed breaker causing two-wheeler swerving.",
    status: "In Progress",
    maintenance_remarks: "Cold-mix patching crew scheduled for evening off-peak hours.",
    reported_at: "2026-11-28T09:42:00Z",
    updated_at: "2026-11-29T14:15:00Z",
    detections: [
      { class_name: "Pothole", confidence: 93.4, bbox: [250, 215, 530, 370], area_percentage: 9.8 },
    ],
  },
  {
    id: 102,
    detection_result_id: 102,
    user_id: 2,
    reporter_name: "Aarav Gowda (VVCE Student)",
    reporter_email: "citizen@vvce.ac.in",
    hazard_type: "Waterlogging",
    severity: "High",
    confidence_score: 89.2,
    damaged_area_ratio: 13.4,
    latitude: 12.3368,
    longitude: 76.6204,
    road_name: "Gokulam 3rd Stage Main Road",
    area: "Gokulam III Stage",
    city: "Mysuru",
    description: "Blocked storm drain causing standing rainwater across left lane opposite VVCE Hostel.",
    status: "Pending",
    maintenance_remarks: null,
    reported_at: "2026-11-25T17:10:00Z",
    updated_at: "2026-11-25T17:10:00Z",
    detections: [
      { class_name: "Waterlogging", confidence: 89.2, bbox: [175, 225, 625, 400], area_percentage: 13.4 },
    ],
  },
  {
    id: 103,
    detection_result_id: 103,
    user_id: 2,
    reporter_name: "Aarav Gowda (VVCE Student)",
    reporter_email: "citizen@vvce.ac.in",
    hazard_type: "Road Crack",
    severity: "Medium",
    confidence_score: 84.7,
    damaged_area_ratio: 4.6,
    latitude: 12.3391,
    longitude: 76.6238,
    road_name: "KRS Road (Princess Road) Junction",
    area: "Metagalli / Gokulam",
    city: "Mysuru",
    description: "Longitudinal alligator cracking along heavy-bus deceleration lane.",
    status: "Pending",
    maintenance_remarks: null,
    reported_at: "2026-11-18T11:25:00Z",
    updated_at: "2026-11-18T11:25:00Z",
    detections: [
      { class_name: "Road Crack", confidence: 84.7, bbox: [245, 185, 515, 410], area_percentage: 4.6 },
    ],
  },
  {
    id: 104,
    detection_result_id: 104,
    user_id: 3,
    reporter_name: "Sneha Murthy (Citizen)",
    reporter_email: "sneha@mysuru.org",
    hazard_type: "Pothole",
    severity: "High",
    confidence_score: 91.1,
    damaged_area_ratio: 6.5,
    latitude: 12.3289,
    longitude: 76.6245,
    road_name: "Kalidasa Road",
    area: "Vontikoppal",
    city: "Mysuru",
    description: "Cluster of sharp-edged potholes near Chandrakala Hospital bus bay.",
    status: "Resolved",
    maintenance_remarks: "Resurfaced with hot-mix bitumen and compacted.",
    reported_at: "2026-10-28T08:15:00Z",
    updated_at: "2026-11-04T16:30:00Z",
    detections: [
      { class_name: "Pothole", confidence: 91.1, bbox: [250, 215, 530, 370], area_percentage: 6.5 },
    ],
  },
  {
    id: 105,
    detection_result_id: 105,
    user_id: 3,
    reporter_name: "Kiran Desai (Citizen)",
    reporter_email: "kiran@mysuru.org",
    hazard_type: "Waterlogging",
    severity: "Critical",
    confidence_score: 90.8,
    damaged_area_ratio: 14.2,
    latitude: 12.3236,
    longitude: 76.6139,
    road_name: "Hunsur Road (NH-275)",
    area: "Hinkal / Paduvarahalli",
    city: "Mysuru",
    description: "Severe surface runoff accumulation near Hinkal flyover ramp.",
    status: "In Progress",
    maintenance_remarks: "Drainage desilting machine deployed by MCC Ward 18.",
    reported_at: "2026-10-19T18:45:00Z",
    updated_at: "2026-10-22T10:10:00Z",
    detections: [
      { class_name: "Waterlogging", confidence: 90.8, bbox: [175, 225, 625, 400], area_percentage: 14.2 },
    ],
  },
  {
    id: 106,
    detection_result_id: 106,
    user_id: 2,
    reporter_name: "Aarav Gowda (VVCE Student)",
    reporter_email: "citizen@vvce.ac.in",
    hazard_type: "Road Crack",
    severity: "Low",
    confidence_score: 79.5,
    damaged_area_ratio: 1.8,
    latitude: 12.3324,
    longitude: 76.6268,
    road_name: "Contour Road",
    area: "Gokulam II Stage",
    city: "Mysuru",
    description: "Early-stage transverse surface crack near Gokulam Park.",
    status: "Resolved",
    maintenance_remarks: "Bitumen crack-sealant applied.",
    reported_at: "2026-09-22T13:05:00Z",
    updated_at: "2026-09-26T15:00:00Z",
    detections: [
      { class_name: "Road Crack", confidence: 79.5, bbox: [245, 185, 515, 410], area_percentage: 1.8 },
    ],
  },
  {
    id: 107,
    detection_result_id: 107,
    user_id: 4,
    reporter_name: "Rohan Sharma (Patrol)",
    reporter_email: "rohan@vvce.ac.in",
    hazard_type: "Pothole",
    severity: "Medium",
    confidence_score: 86.3,
    damaged_area_ratio: 3.6,
    latitude: 12.3212,
    longitude: 76.6054,
    road_name: "Outer Ring Road - Bogadi Stretch",
    area: "Bogadi",
    city: "Mysuru",
    description: "Surface depression around utility manhole cover near Bogadi Signal.",
    status: "Pending",
    maintenance_remarks: null,
    reported_at: "2026-08-29T10:30:00Z",
    updated_at: "2026-08-29T10:30:00Z",
    detections: [
      { class_name: "Pothole", confidence: 86.3, bbox: [250, 215, 530, 370], area_percentage: 3.6 },
    ],
  },
];

export const SAMPLE_REPORTS = rawSamples.map((item) => {
  const image_url = createSampleRoadSvgDataUri({
    title: `${item.road_name} · ${item.area}`,
    hazardType: item.hazard_type,
    severity: item.severity,
    confidence: item.confidence_score,
    mode: "original",
  });
  const annotated_image_url = createSampleRoadSvgDataUri({
    title: `${item.road_name} · ${item.area}`,
    hazardType: item.hazard_type,
    severity: item.severity,
    confidence: item.confidence_score,
    mode: "annotated",
  });
  const segmented_image_url = createSampleRoadSvgDataUri({
    title: `${item.road_name} · ${item.area}`,
    hazardType: item.hazard_type,
    severity: item.severity,
    confidence: item.confidence_score,
    mode: "segmented",
  });

  return {
    ...item,
    image_path: image_url,
    image_url,
    annotated_image_path: annotated_image_url,
    annotated_image_url,
    segmented_image_path: segmented_image_url,
    segmented_image_url,
    inference_mode: "demo",
    is_sample: true,
    segmentation_available: true,
    media_type: "image",
    primary_hazard_type: item.hazard_type,
    model_name: "sample-preview (frontend demo)",
    demo_notice:
      "SAMPLE DATA / DEMO PREVIEW: Displaying realistic VVCE Mysuru sample road hazard data. Live YOLO predictions activate when connected to the backend with trained weights (best.pt).",
    preprocessing_info: {
      original_dimensions: "800x480",
      processed_dimensions: "800x480",
      clahe_applied: true,
      dataset_label: "Sample Mysuru Dataset",
    },
    detected_at: item.reported_at,
    maintenance_updates: item.maintenance_remarks
      ? [
          {
            id: item.id * 10,
            report_id: item.id,
            updated_by_user_id: 1,
            updated_by_name: "Dr. Rajeshwari K (Mysuru Smart City Admin)",
            previous_status: "Pending",
            new_status: item.status,
            remarks: item.maintenance_remarks,
            created_at: item.updated_at,
          },
        ]
      : [],
  };
});

export function computeStatsFromReports(reports, yoloLoaded = false) {
  const total_hazards = reports.length;
  const total_potholes = reports.filter((r) => r.hazard_type === "Pothole").length;
  const total_cracks = reports.filter((r) => r.hazard_type === "Road Crack").length;
  const total_waterlogging = reports.filter((r) => r.hazard_type === "Waterlogging").length;
  const critical_hazards = reports.filter((r) => r.severity === "Critical").length;
  const pending_reports = reports.filter((r) => r.status === "Pending").length;
  const in_progress_reports = reports.filter((r) => r.status === "In Progress").length;
  const resolved_reports = reports.filter((r) => r.status === "Resolved").length;

  const hazard_distribution = [
    { name: "Pothole", count: total_potholes },
    { name: "Road Crack", count: total_cracks },
    { name: "Waterlogging", count: total_waterlogging },
  ];

  const severity_distribution = ["Low", "Medium", "High", "Critical"].map((sev) => ({
    name: sev,
    count: reports.filter((r) => r.severity === sev).length,
  }));

  const monthMap = new Map();
  reports.forEach((r) => {
    const dt = new Date(r.reported_at);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    if (!monthMap.has(key)) {
      monthMap.set(key, { key, month: label, total: 0, potholes: 0, cracks: 0, waterlogging: 0 });
    }
    const entry = monthMap.get(key);
    entry.total += 1;
    if (r.hazard_type === "Pothole") entry.potholes += 1;
    if (r.hazard_type === "Road Crack") entry.cracks += 1;
    if (r.hazard_type === "Waterlogging") entry.waterlogging += 1;
  });

  const monthly_trends = Array.from(monthMap.values()).sort((a, b) => a.key.localeCompare(b.key));

  return {
    total_hazards,
    total_potholes,
    total_cracks,
    total_waterlogging,
    critical_hazards,
    pending_reports,
    in_progress_reports,
    resolved_reports,
    yolo_model_loaded: yoloLoaded,
    inference_mode: yoloLoaded ? "yolo" : "demo",
    is_sample: true,
    hazard_distribution,
    severity_distribution,
    monthly_trends,
    recent_activity: reports.slice(0, 8),
  };
}

const LOCAL_REPORTS_KEY = "roadguard_sample_reports";

export function getLocalReports() {
  try {
    const raw = localStorage.getItem(LOCAL_REPORTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(SAMPLE_REPORTS));
  return SAMPLE_REPORTS;
}

export function saveLocalReports(list) {
  localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(list));
}

