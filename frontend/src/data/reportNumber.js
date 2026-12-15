const yearInWib = new Intl.DateTimeFormat("id-ID", {
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function reportNumber(report) {
  if (report.number_report) return report.number_report;
  return `SD-${yearInWib.format(new Date(report.created_at))}-${String(report.id).padStart(4, "0")}`;
}
