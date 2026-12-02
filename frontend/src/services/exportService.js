import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function exportReportsToCSV(reports) {
  const headers = [
    "Report ID",
    "Hazard Type",
    "Severity",
    "Confidence (%)",
    "Status",
    "Road Name",
    "Area",
    "City",
    "Latitude",
    "Longitude",
    "Reporter",
    "Inference Mode",
    "Reported At",
    "Maintenance Remarks",
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = reports.map((r) => [
    r.id,
    r.hazard_type,
    r.severity,
    r.confidence_score,
    r.status,
    r.road_name || "",
    r.area || "",
    r.city || "Mysuru",
    r.latitude,
    r.longitude,
    r.reporter_name || "",
    r.inference_mode,
    new Date(r.reported_at).toLocaleString("en-IN"),
    r.maintenance_remarks || "",
  ]);

  const csvContent =
    [headers.map(escapeCsv).join(","), ...rows.map((row) => row.map(escapeCsv).join(","))].join(
      "\n"
    );

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `roadguard-mysuru-reports-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportsToPDF(reports) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFillColor(10, 17, 32);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 72, "F");

  doc.setTextColor(34, 211, 238);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("RoadGuard AI - Mysuru Road Hazard Maintenance Report", 40, 34);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Region: VVCE Campus & Surrounding Mysuru Roads | Generated: ${new Date().toLocaleString("en-IN")} | Total Reports: ${reports.length}`,
    40,
    54
  );

  autoTable(doc, {
    startY: 88,
    head: [
      [
        "ID",
        "Hazard",
        "Severity",
        "Conf.",
        "Status",
        "Road & Area",
        "GPS Coordinates",
        "Reported",
        "Remarks",
      ],
    ],
    body: reports.map((r) => [
      `#${r.id}`,
      r.hazard_type,
      r.severity,
      `${Number(r.confidence_score).toFixed(1)}%`,
      r.status,
      `${r.road_name || "VVCE Road"}\n(${r.area || "Gokulam"})`,
      `${Number(r.latitude).toFixed(5)}, ${Number(r.longitude).toFixed(5)}`,
      new Date(r.reported_at).toLocaleDateString("en-IN"),
      r.maintenance_remarks || "-",
    ]),
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [14, 23, 42],
      textColor: [34, 211, 238],
      fontStyle: "bold",
    },
    alternateRowStyles: {
      fillColor: [241, 245, 249],
    },
  });

  doc.save(`roadguard-mysuru-maintenance-${Date.now()}.pdf`);
}
