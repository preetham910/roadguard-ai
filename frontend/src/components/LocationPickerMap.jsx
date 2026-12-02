import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import { useEffect } from "react";
import L from "leaflet";

const pickerIcon = L.divIcon({
  className: "custom-picker-pin",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#22d3ee;border:3px solid #050a14;box-shadow:0 0 14px rgba(34,211,238,0.9);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);
  return null;
}

export default function LocationPickerMap({ latitude, longitude, onChange }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-700/80">
      <MapContainer
        center={[latitude, longitude]}
        zoom={15}
        style={{ height: "240px", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onSelect={onChange} />
        <RecenterMap lat={latitude} lng={longitude} />
        <Marker position={[latitude, longitude]} icon={pickerIcon} />
      </MapContainer>
    </div>
  );
}
