import { Link } from "react-router-dom";
import { ShieldAlert, MapPin, Cpu, Globe2 } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-cyan-500/15 bg-navy-950 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600">
                <ShieldAlert className="h-5 w-5 text-navy-950" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">RoadGuard AI</h3>
                <p className="text-xs text-cyan-400">
                  Intelligent Road Hazard Detection & Reporting System
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-400 max-w-md">
              Smart-city computer vision platform designed for Vidyavardhaka College of Engineering
              (VVCE) campus roads and surrounding Mysuru urban corridors using YOLO object detection,
              OpenCV preprocessing, and geospatial maintenance dispatch.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                <Globe2 className="h-3.5 w-3.5" /> SDG 3 · Good Health
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300">
                <Cpu className="h-3.5 w-3.5" /> SDG 9 · Resilient Infrastructure
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                <MapPin className="h-3.5 w-3.5" /> SDG 11 · Sustainable Cities
              </span>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
              Platform
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-cyan-400 transition">
                  Overview
                </Link>
              </li>
              <li>
                <Link to="/map" className="hover:text-cyan-400 transition">
                  Mysuru Live Hazard Map
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-cyan-400 transition">
                  Citizen Upload & Analysis
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-cyan-400 transition">
                  Admin Analytics Console
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white">
              Coverage Focus
            </h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Vidyavardhaka College of Engineering (VVCE), Gokulam III Stage, Mysuru, Karnataka
              570002
            </p>
            <p className="mt-2 font-mono text-xs text-cyan-400">12.3352° N, 76.6175° E</p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} RoadGuard AI · Engineering Capstone Project, Mysuru.</p>
          <p className="text-slate-500">
            Powered by FastAPI, React, Leaflet & Ultralytics YOLO
          </p>
        </div>
      </div>
    </footer>
  );
}
