import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileImage,
  MapPin,
  MessageSquare,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./style/detail.css";

const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports"
).replace(/\/$/, "");
const statusLabels = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Diproses",
  selesai: "Selesai & Arsip",
  ditolak: "Ditolak",
};

const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }).format(new Date(value))
    : "-";

export default function ReportDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isAspiration = report?.report_type === "aspirasi";
  const reportsPath = isAspiration ? "/admin/aspirasi" : "/admin/reports";

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.message ?? "Gagal memuat detail laporan");
        setReport(result.data);
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id]);

  return (
    <main className="report-detail-main report-detail-page">
          <Link to={reportsPath} className="report-detail-back">
            <ArrowLeft size={14} /> Kembali ke {isAspiration ? "Aspirasi" : "Pengaduan"}
          </Link>
          {loading && (
            <div className="report-detail-feedback">
              Memuat detail laporan...
            </div>
          )}
          {error && <div className="report-detail-feedback error">{error}</div>}
          {report && (
            <>
              <section className="report-detail-card report-detail-header">
                <div>
                  <span className="report-detail-kicker">
                    <ClipboardList size={15} /> DETAIL LAPORAN #{report.id}
                  </span>
                  <h1>{report.title}</h1>
                  <p>
                    Dilaporkan oleh{" "}
                    <b>{report.reporter ?? "Tidak diketahui"}</b> pada{" "}
                    {formatDate(report.created_at)}
                  </p>
                </div>
                <span className={`report-detail-status ${report.status}`}>
                  {statusLabels[report.status] ?? report.status}
                </span>
              </section>
              <div className="report-detail-grid">
                <section className="report-detail-card">
                  <div className="report-detail-heading">
                    <ShieldCheck size={16} />
                    <h2>Informasi Laporan</h2>
                  </div>
                  <div className="report-detail-info">
                    <span>
                      <UserRound size={14} />
                      <b>Pelapor</b>
                      {report.reporter ?? "-"}
                    </span>
                    <span>
                      <MapPin size={14} />
                      <b>Lokasi</b>
                      {report.location ?? "-"}
                    </span>
                    <span>
                      <ClipboardList size={14} />
                      <b>Kategori</b>
                      {report.category ?? "-"}
                    </span>
                    <span>
                      <CalendarClock size={14} />
                      <b>Diperbarui</b>
                      {formatDate(report.updated_at)}
                    </span>
                  </div>
                  <div className="report-detail-description">
                    <small>DESKRIPSI LAPORAN</small>
                    <p>{report.description}</p>
                  </div>
                </section>
                <section className="report-detail-card">
                  <div className="report-detail-heading">
                    <UserRound size={16} />
                    <h2>Penugasan Petugas</h2>
                  </div>
                  {report.assignments?.length ? (
                    report.assignments.map((assignment) => (
                      <div className="report-assignment" key={assignment.id}>
                        <b>{assignment.officer_name}</b>
                        <small>
                          Ditugaskan oleh {assignment.assigned_by_name} ·{" "}
                          {formatDate(assignment.assigned_at)}
                        </small>
                        <p>
                          {assignment.note || "Tidak ada catatan penugasan."}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="report-detail-empty">
                      Belum ada penugasan petugas.
                    </div>
                  )}
                </section>
              </div>
              <section className="report-detail-card">
                <div className="report-detail-heading">
                  <CalendarClock size={16} />
                  <h2>Riwayat Status</h2>
                </div>
                {report.history?.length ? (
                  <div className="report-history">
                    {report.history.map((item) => (
                      <div className="report-history-item" key={item.id}>
                        <span>
                          <CheckCircle2 size={13} />
                        </span>
                        <div>
                          <b>
                            {statusLabels[item.new_status] ?? item.new_status}
                          </b>
                          <small>
                            {item.changed_by_name} ·{" "}
                            {formatDate(item.changed_at)}
                          </small>
                          <p>{item.note || "Tidak ada catatan perubahan."}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="report-detail-empty">
                    Belum ada riwayat perubahan status.
                  </div>
                )}
              </section>
              <section className="report-detail-card report-detail-bottom-grid">
                <div>
                  <div className="report-detail-heading">
                    <FileImage size={16} />
                    <h2>Lampiran</h2>
                  </div>
                  <p className="report-detail-count">
                    {report.attachments?.length ?? 0} file bukti terlampir
                  </p>
                </div>
                <div>
                  <div className="report-detail-heading">
                    <MessageSquare size={16} />
                    <h2>Catatan / Komentar</h2>
                  </div>
                  <p className="report-detail-count">
                    {report.comments?.length ?? 0} komentar tercatat
                  </p>
                </div>
              </section>
              {report.status === "diajukan" && (
                <div className="report-detail-actions">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/admin/reports/verification?ticket=${encodeURIComponent(report.id)}${isAspiration ? "&report_type=aspirasi" : ""}`,
                      )
                    }
                  >
                    Buka Verifikasi
                  </button>
                </div>
              )}
            </>
          )}
    </main>
  );
}
