import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import PublicReportCard from "./PublicReportCard.jsx";

const apiUrl = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
export default function LatestReports({ type }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const isAspiration = type === "aspirasi";
  const label = isAspiration ? "Aspirasi" : "Pengaduan";
  const limit = isAspiration ? 4 : 3;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${apiUrl}?report_type=${type}&limit=${limit}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Laporan gagal dimuat.");
        const { data } = await response.json();
        if (!Array.isArray(data)) throw new Error("Daftar laporan tidak valid.");
        if (!controller.signal.aborted) setReports(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [type, limit]);

  return (
    <section className="reports-section latest-reports" id={isAspiration ? "aspirasi-terkini" : "laporan"}>
      <div className="section-heading split">
        <h2>{label} Terkini</h2>
        <Link to={isAspiration ? "/pantau-aspirasi" : "/pantau-laporan"}>
          Lihat Semua {label} <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </div>
      {loading && <p role="status">Memuat {label.toLowerCase()}…</p>}
      {error && <p role="status">{label} gagal dimuat.</p>}
      {!loading && !error && (reports.length ? (
        <div className={`public-report-list${isAspiration ? " public-report-list--aspirasi" : ""}`}>
          {reports.map((report) => (
            <PublicReportCard key={report.id} report={report} heading="h3" compact={isAspiration} />
          ))}
        </div>
      ) : (
        <p>Belum ada {label.toLowerCase()}.</p>
      ))}
    </section>
  );
}
