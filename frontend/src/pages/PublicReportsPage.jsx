import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { Navigate, useSearchParams } from "react-router-dom";
import { reportNumber } from "../data/reportNumber.js";
import SiteNavbar from "../components/SiteNavbar.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import PublicReportCard from "../components/PublicReportCard.jsx";
import "./PublicReportsPage.css";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports";
export default function PublicReportsPage({ type = "pengaduan" }) {
  const [params] = useSearchParams();
  if (type === "pengaduan" && params.get("report_type") === "aspirasi") {
    return <Navigate replace to="/pantau-aspirasi" />;
  }
  return <PublicReports key={type} type={type} />;
}

function PublicReports({ type }) {
  const isAspiration = type === "aspirasi";
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState({ total_pengaduan: 0, sedang_diproses: 0, selesai: 0 });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("semua");
  const [sort, setSort] = useState("terbaru");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`${API_URL}?report_type=${type}`, { signal: controller.signal }),
      fetch(`${API_URL}/counts?report_type=${type}`, { signal: controller.signal }),
    ])
      .then(async ([listResponse, countResponse]) => {
        const list = await listResponse.json();
        const counts = await countResponse.json();
        if (!listResponse.ok) throw new Error(list.message || "Gagal memuat laporan.");
        if (!countResponse.ok) throw new Error(counts.message || "Gagal memuat ringkasan.");
        if (controller.signal.aborted) return;
        setReports(list.data || []);
        setSummary(counts.data || {});
        setError("");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [type]);

  const filtered = useMemo(() => {
    const filteredReports = reports.filter((report) => {
      const text = `${report.title} #${reportNumber(report)} ${report.category} ${report.location}`.toLowerCase();
      return text.includes(query.toLowerCase()) && (status === "semua" || report.status === status);
    });
    return filteredReports.sort((a, b) =>
      sort === "terbaru"
        ? new Date(b.created_at) - new Date(a.created_at)
        : new Date(a.created_at) - new Date(b.created_at),
    );
  }, [reports, query, status, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="public-reports-page">
      <SiteNavbar />
      <main className="public-reports-main">
        <header className="public-reports-heading">
          <div>
            <h1>{isAspiration ? "Pantau Aspirasi Warga" : "Pantau Laporan Warga"}</h1>
            <p>
              {isAspiration
                ? "Lihat usulan warga dan pantau perkembangan aspirasi untuk desa."
                : "Pantau status penanganan pengaduan warga dan lihat perkembangan laporannya."}
            </p>
          </div>
          <div className="public-report-stats">
            <article>
              <small>{isAspiration ? "Total Aspirasi" : "Total Aduan"}</small>
              <b>{summary.total_pengaduan || 0}</b>
              <span>{isAspiration ? "Semua aspirasi tercatat" : "Semua aduan tercatat"}</span>
            </article>
            <article className="waiting">
              <small>Diproses</small>
              <b>{summary.sedang_diproses || 0}</b>
              <span>Sedang ditangani</span>
            </article>
            <article className="done">
              <small>Selesai</small>
              <b>{summary.selesai || 0}</b>
              <span>Tuntas ditindaklanjuti</span>
            </article>
          </div>
        </header>
        <section className="public-report-search">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Masukkan nomor tiket (misal: #SD-2024-1082) atau kata kunci..."
          />
          <button type="button" onClick={() => setPage(1)}>
            <Search size={14} /> Cari Laporan
          </button>
        </section>
        <section className="public-report-toolbar">
          <div className="public-report-tabs">
            {[
              { id: "semua", label: `Semua (${reports.length})` },
              { id: "diproses", label: `Sedang Dikerjakan (${summary.sedang_diproses || 0})` },
              { id: "selesai", label: `Selesai (${summary.selesai || 0})` },
            ].map((tab) => (
              <button
                className={status === tab.id ? "active" : ""}
                key={tab.id}
                onClick={() => {
                  setStatus(tab.id);
                  setPage(1);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="public-report-toolbar-controls">
            <label>
              Tampilkan
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>
            <label>
              Urutkan
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="terbaru">Terbaru</option>
                <option value="terlama">Terlama</option>
              </select>
            </label>
          </div>
        </section>
        {error && <p className="public-reports-message error">{error}</p>}
        {loading ? (
          <p className="public-reports-message">Memuat daftar laporan...</p>
        ) : pageRows.length ? (
          <section className={`public-report-list${isAspiration ? " public-report-list--aspirasi" : ""}`}>
            {pageRows.map((report) => <PublicReportCard key={report.id} report={report} compact={isAspiration} />)}
          </section>
        ) : (
          !error && (
            <p className="public-reports-message">
              {isAspiration ? "Tidak ada aspirasi yang cocok dengan pencarian ini." : "Tidak ada laporan yang cocok dengan pencarian ini."}
            </p>
          )
        )}
        <footer className="public-report-pagination">
          <span>
            Menampilkan {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)}{" "}
            dari {filtered.length} laporan
          </span>
          <div>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Halaman sebelumnya">
              <ChevronLeft size={15} />
            </button>
            <b>{page}</b>
            <span>dari {pageCount}</span>
            <button disabled={page >= pageCount} onClick={() => setPage(page + 1)} aria-label="Halaman berikutnya">
              <ChevronRight size={15} />
            </button>
          </div>
        </footer>
      </main>
      <SiteFooter />
    </div>
  );
}
