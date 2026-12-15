import { useState } from "react";
import { ArrowLeft, ArrowRight, Edit, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { useOwnReports } from "./useOwnReports.js";
import "./Dashboard.css";

const labels = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Diproses",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

export default function UserReports({ type }) {
  const { reports: ownReports, loading, error } = useOwnReports();
  const reports = ownReports.filter((report) => report.report_type === type);
  const label = type === "aspirasi" ? "Usulan Aspirasi" : "Laporan Pengaduan";
  const createLabel = type === "aspirasi" ? "Buat Usulan" : "Buat Pengaduan";
  const createPath = `/warga/${type}/tambah`;
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const pageCount = Math.max(1, Math.ceil(reports.length / pageSize));
  const rows = reports.slice((page - 1) * pageSize, page * pageSize);

  return (
    <main className="admin-main user-dashboard-main">
      <section className="user-dashboard-heading">
        <div>
          <small>RIWAYAT WARGA</small>
          <h1>{label}</h1>
          <p>Pantau status {type} yang Anda sampaikan.</p>
        </div>
        <Link className="user-primary-action" to={createPath}>
          + {createLabel}
        </Link>
      </section>
      <section className="user-reports-panel">
        <div className="user-panel-heading">
          <div>
            <h2 id="user-reports-heading">Daftar Laporan</h2>
            <p>{reports.length} laporan tercatat</p>
          </div>
          <span className="user-page-count">
            Halaman {page} dari {pageCount}
          </span>
        </div>
        {error ? (
          <p className="user-dashboard-message error" role="alert">
            {error}
          </p>
        ) : loading ? (
          <p className="user-dashboard-message">Memuat laporan...</p>
        ) : rows.length ? (
          <div
            className="user-reports-table-scroll"
            role="region"
            aria-labelledby="user-reports-heading"
            tabIndex={0}
          >
            <table className="user-reports-table" aria-labelledby="user-reports-heading">
              <thead>
                <tr>
                  <th scope="col">No. Laporan</th>
                  <th scope="col">Judul</th>
                  <th scope="col">Kategori</th>
                  <th scope="col">Lokasi</th>
                  <th scope="col">Status</th>
                  <th scope="col">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((report) => (
                  <tr key={report.id}>
                    <td className="user-reports-ticket">#{String(report.number_report)}</td>
                    <th scope="row">{report.title}</th>
                    <td>{report.category || "Umum"}</td>
                    <td>{report.location || "—"}</td>
                    <td>
                      <span className={`user-report-status ${report.status}`}>
                        <i /> {labels[report.status] || report.status}
                      </span>
                    </td>
                    <td>
                      <div className="user-reports-actions">
                        {report.status === "diajukan" && (
                          <Link
                            className="user-reports-edit-link"
                            to={`/warga/${type}/${report.id}/edit`}
                            aria-label={`Edit ${report.title}`}
                            title="Edit laporan"
                          >
                            <Edit size={15} aria-hidden="true" />
                          </Link>
                        )}
                        <Link
                          className="user-reports-detail-link"
                          to={`/warga/${type}/${report.id}`}
                          aria-label={`Lihat detail ${report.title}`}
                          title="Lihat detail laporan"
                        >
                          <Eye size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="user-empty-state">
            <b>Belum ada {type}</b>
            <Link className="user-primary-action" to={createPath}>
              {createLabel}
            </Link>
          </div>
        )}
        {!loading && reports.length > pageSize && (
          <div className="user-pagination">
            <span>
              Menampilkan {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, reports.length)} dari{" "}
              {reports.length}
            </span>
            <div>
              <button
                type="button"
                aria-label="Halaman sebelumnya"
                disabled={page === 1}
                onClick={() => setPage((value) => value - 1)}
              >
                <ArrowLeft size={14} />
              </button>
              <b>{page}</b>
              <span>dari {pageCount}</span>
              <button
                type="button"
                aria-label="Halaman berikutnya"
                disabled={page === pageCount}
                onClick={() => setPage((value) => value + 1)}
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
