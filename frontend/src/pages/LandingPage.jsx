import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  Droplets,
  Globe2,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Capture or Upload Road Media",
    desc: "Upload JPG/PNG road images, MP4 dashcam clips, or capture snapshots directly via device camera with GPS tagging.",
    icon: Camera,
  },
  {
    step: "02",
    title: "OpenCV & YOLO Inference",
    desc: "Frames undergo CLAHE asphalt contrast enhancement and Ultralytics YOLO detection to localize potholes, cracks, and waterlogging.",
    icon: Cpu,
  },
  {
    step: "03",
    title: "Severity & Area Scoring",
    desc: "Automated rules evaluate bounding-box density and segmentation mask area to score severity from Low to Critical.",
    icon: Activity,
  },
  {
    step: "04",
    title: "Geospatial Dispatch & Tracking",
    desc: "Incidents plot on the VVCE Mysuru Leaflet map for municipal crews to update repair status and export CSV/PDF reports.",
    icon: MapPin,
  },
];

const HAZARD_CARDS = [
  {
    title: "Potholes",
    badge: "High Vehicle Impact",
    desc: "Detects structural asphalt cavities and deep surface depressions posing acute risks to two-wheelers, campus buses, and ambulances.",
    metrics: "Class ID 0 · Bounding Box + Area Ratio",
    icon: AlertTriangle,
    accent: "from-rose-500/20 to-rose-900/5 border-rose-500/30 text-rose-300",
    iconBg: "bg-rose-500/15 text-rose-400",
  },
  {
    title: "Road Cracks",
    badge: "Preventive Maintenance",
    desc: "Identifies longitudinal, transverse, and alligator fatigue cracks early so Mysuru maintenance crews can seal surfaces before monsoon erosion.",
    metrics: "Class ID 1 · CLAHE Edge Enhancement",
    icon: Layers,
    accent: "from-amber-500/20 to-amber-900/5 border-amber-500/30 text-amber-300",
    iconBg: "bg-amber-500/15 text-amber-400",
  },
  {
    title: "Waterlogging",
    badge: "Monsoon Drainage Alert",
    desc: "Recognizes flooded lanes and blocked storm-drain pooling along Gokulam, KRS Road, and Hunsur Road to prevent hydroplaning.",
    metrics: "Class ID 2 · Surface Pooling Detection",
    icon: Droplets,
    accent: "from-cyan-500/20 to-cyan-900/5 border-cyan-500/30 text-cyan-300",
    iconBg: "bg-cyan-500/15 text-cyan-400",
  },
];

const OBJECTIVES = [
  "Automate road surface inspection across VVCE campus roads and Mysuru urban corridors.",
  "Eliminate manual inspection delays with instant AI severity scoring and GPS pinpointing.",
  "Provide transparent citizen-to-administrator repair tracking from Pending to Resolved.",
  "Enable data-driven municipal budget allocation via trend analytics and exportable CSV/PDF reports.",
];

const SDGS = [
  {
    code: "SDG 3",
    title: "Good Health & Well-Being",
    desc: "Reduces road traffic injuries and fatalities caused by unflagged potholes and flooded carriageways (Target 3.6).",
    color: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
  },
  {
    code: "SDG 9",
    title: "Industry, Innovation & Infrastructure",
    desc: "Applies computer vision and smart-city telemetry to build resilient, proactively maintained road infrastructure.",
    color: "border-cyan-500/35 bg-cyan-500/10 text-cyan-300",
  },
  {
    code: "SDG 11",
    title: "Sustainable Cities & Communities",
    desc: "Empowers Mysuru citizens and municipal authorities to co-create safer, inclusive, climate-resilient urban mobility.",
    color: "border-amber-500/35 bg-amber-500/10 text-amber-300",
  },
];

export default function LandingPage() {
  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative min-h-[86vh] flex items-center border-b border-cyan-500/15">
        <img
          src="/images/hero-road.svg"
          alt="Smart City Urban Road Monitoring Background"
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/88 to-navy-950/45" />
        <div className="absolute inset-0 smart-grid-bg opacity-65" />

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 w-full">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8 space-y-6 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                Smart-City Road Intelligence · VVCE & Mysuru Pilot
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]">
                RoadGuard AI –{" "}
                <span className="bg-gradient-to-r from-cyan-300 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                  Smarter Roads. Safer Journeys.
                </span>
              </h1>

              <p className="text-base text-slate-300 sm:text-xl leading-relaxed max-w-2xl">
                An intelligent road hazard detection and municipal reporting platform powered by{" "}
                <span className="text-white font-semibold">YOLO object detection</span>, OpenCV
                surface enhancement, and live GPS mapping across VVCE campus and Mysuru roads.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/upload"
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-bold text-navy-950 shadow-glow transition hover:bg-cyan-400 hover:-translate-y-0.5"
                >
                  <UploadCloud className="h-5 w-5" />
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-navy-900/85 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:border-cyan-400 hover:bg-navy-800"
                >
                  <Activity className="h-5 w-5 text-cyan-400" />
                  Explore Dashboard
                </Link>
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-950/70 px-5 py-3.5 text-sm font-semibold text-slate-200 backdrop-blur transition hover:border-cyan-400/40 hover:text-cyan-300"
                >
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  Live Mysuru Map
                </Link>
              </div>
            </div>

            {/* Right Smart-City Telemetry Preview Card (Clearly Labelled Sample Data) */}
            <div className="lg:col-span-4 animate-fade-in-up">
              <div className="rounded-2xl border border-cyan-500/25 bg-navy-900/85 p-6 shadow-2xl backdrop-blur-md space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Mysuru Corridor Monitor
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-200">
                    <Database className="h-3 w-3" />
                    Sample Data
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: "Sample Incidents", value: "7", sub: "VVCE & Gokulam" },
                    { label: "Critical Alerts", value: "2", sub: "Priority Dispatch" },
                    { label: "AI Hazard Classes", value: "3", sub: "Pothole·Crack·Water" },
                    { label: "Map Focus", value: "Mysuru", sub: "12.335°N, 76.617°E" },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-slate-800 bg-navy-950/80 p-3.5"
                    >
                      <p className="font-mono text-xl font-bold text-cyan-300">{m.value}</p>
                      <p className="text-xs font-semibold text-white">{m.label}</p>
                      <p className="text-[10px] text-slate-400">{m.sub}</p>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] leading-relaxed text-slate-400">
                  Preview metrics above represent seeded sample incidents around VVCE Mysuru. Sign
                  in with Citizen or Admin demo accounts to test uploads, map filters, and CSV/PDF
                  exports.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            End-to-End AI Pipeline
          </span>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">How RoadGuard AI Works</h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            From roadside smartphone capture to verified municipal repair logs in four automated stages.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="group relative rounded-2xl border border-slate-800 bg-navy-900/80 p-6 transition duration-200 hover:-translate-y-1 hover:border-cyan-500/40 hover:shadow-glow"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 group-hover:bg-cyan-500 group-hover:text-navy-950 transition">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500">STEP {item.step}</span>
                </div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Three Hazard Category Cards */}
      <section className="border-y border-slate-800/80 bg-navy-900/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-12">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Computer Vision Targets
              </span>
              <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
                Detected Road Hazard Categories
              </h2>
            </div>
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
            >
              View Live Mysuru Detections
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {HAZARD_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className={`rounded-2xl border bg-gradient-to-b p-7 transition duration-200 hover:-translate-y-1 ${card.accent}`}
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.iconBg}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full border border-white/10 bg-navy-950/60 px-3 py-1 text-[11px] font-semibold">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white">{card.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{card.desc}</p>
                  <p className="mt-5 border-t border-white/10 pt-3 font-mono text-xs text-slate-400">
                    {card.metrics}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Objectives & Benefits + SDG Alignment */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-navy-900/75 p-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-cyan-400">
              <ShieldCheck className="h-4 w-4" />
              Project Objectives & Benefits
            </div>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              Built for VVCE Campus & Mysuru Municipal Readiness
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Designed as a production-grade smart-city monitoring workflow connecting daily commuters
              with public works engineers.
            </p>
            <ul className="mt-6 space-y-3.5">
              {OBJECTIVES.map((obj) => (
                <li key={obj} className="flex items-start gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-navy-900/75 p-8">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-cyan-400">
              <Globe2 className="h-4 w-4" />
              UN Sustainable Development Goals
            </div>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              SDG 3, SDG 9 & SDG 11 Alignment
            </h2>
            <div className="mt-6 space-y-4">
              {SDGS.map((sdg) => (
                <div key={sdg.code} className={`rounded-xl border p-4 ${sdg.color}`}>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider">
                      {sdg.code}
                    </span>
                    <span className="text-sm font-bold text-white">· {sdg.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200/90">{sdg.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
