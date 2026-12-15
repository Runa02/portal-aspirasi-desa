import { useEffect, useState } from "react";
import { reportNumber } from "../data/reportNumber.js";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  Check,
  CheckCheck,
  CircleCheck,
  Clock3,
  FileText,
  MapPin,
  MessageSquareText,
  UserRound,
  UsersRound,
} from "lucide-react";
import SiteNavbar from "../components/SiteNavbar.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import "./PublicReportDetailPage.css";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
const API_ORIGIN = new URL(API_URL, window.location.origin).origin;
const steps = ["Laporan Diterima", "Diperiksa Desa", "Sedang Dikerjakan", "Selesai & Dicek Warga"];
const staffRoles = new Set(["admin", "petugas"]);
const statusLabels = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Dikerjakan oleh Petugas Desa",
  selesai: "Selesai Ditangani",
  ditolak: "Laporan Ditolak",
};

const formatDate = (value, withTime = false) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
};

function attachmentUrl(filePath) {
  if (!filePath) return "";
  if (/^https?:\/\//i.test(filePath)) return filePath;
  return `${API_ORIGIN}/${filePath.replace(/^\/+/, "")}`;
}

function VillageResponses({ report, latestAssignment, statusUpdate }) {
  const comments = (report.comments ?? [])
    .filter((comment) => staffRoles.has(comment.user_role) && comment.body?.trim())
    .map((comment) => ({
      key: `comment-${comment.id}`,
      author: comment.user_name,
      date: comment.created_at,
      body: comment.body.trim(),
      label: "Tanggapan petugas",
    }));

  const note = statusUpdate?.note?.trim();
  const resolved = report.status === "selesai" || report.status === "ditolak";
  const entries = [...comments];
  if (resolved && note && !entries.some((entry) => entry.body === note)) {
    entries.push({
      key: `status-${statusUpdate.id}`,
      author: statusUpdate.changed_by_name,
      date: statusUpdate.changed_at,
      body: note,
      label: report.status === "selesai" ? "Catatan penyelesaian" : "Catatan penolakan",
    });
  }
  entries.sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <section className="public-detail-panel public-detail-response-panel">
      <div className="public-detail-section-heading">
        <span><MessageSquareText size={19} aria-hidden="true" /> Tanggapan Resmi Desa</span>
        <small>{entries.length ? `${entries.length} pembaruan` : "Belum ada tanggapan"}</small>
      </div>
      {entries.length ? (
        <div className="public-detail-response-list">
          {entries.map((entry) => (
            <article className="public-detail-response" key={entry.key}>
              <div className="public-detail-response-avatar"><UserRound size={18} aria-hidden="true" /></div>
              <div>
                <b>{entry.author || "Petugas Desa"}</b>
                <small>{formatDate(entry.date, true)} WIB</small>
                <p>{entry.body}</p>
              </div>
              <span>{entry.label}</span>
            </article>
          ))}
        </div>
      ) : (
        <div className="public-detail-empty-response">Belum ada tanggapan dari petugas desa untuk laporan ini.</div>
      )}
      {latestAssignment?.officer_name && (
        <div className="public-detail-assignee"><span>Petugas penanganan</span><b>{latestAssignment.officer_name}</b></div>
      )}
    </section>
  );
}

function ReportPhotoGroup({ title, photos, emptyMessage }) {
  return (
    <div className="public-detail-photo-group">
      <h3><Camera size={15} aria-hidden="true" /> {title}</h3>
      {photos.length ? (
        <div className="public-detail-photos">
          {photos.map((photo, index) => {
            const label = photo.file_name || `Foto ${index + 1}`;
            const url = attachmentUrl(photo.file_path);
            return (
              <figure key={photo.id}>
                {url ? (
                  <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${label}`}>
                    <img src={url} alt={label} loading="lazy" />
                  </a>
                ) : (
                  <p className="public-detail-photo-empty">Pratinjau foto tidak tersedia.</p>
                )}
                <figcaption>{label}</figcaption>
              </figure>
            );
          })}
        </div>
      ) : (
        <p className="public-detail-photo-empty">{emptyMessage}</p>
      )}
    </div>
  );
}

export default function PublicReportDetailPage({ type }) {
  const { id } = useParams();
  const isAspiration = type === "aspirasi";
  return (
    <div className="public-report-detail-page">
      <SiteNavbar />
      <main className="public-report-detail-main">
        <ReportDetailContent
          key={`${type || "laporan"}-${id}`}
          id={id}
          publicType={type}
          backPath={isAspiration ? "/pantau-aspirasi" : "/pantau-laporan"}
          backLabel={isAspiration ? "Pantau Aspirasi" : "Pantau Laporan"}
        />
      </main>
      <SiteFooter />
    </div>
  );
}

export function ReportDetailContent({ id, reportType, publicType, token, backPath, backLabel }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setReport(null);
    const reportPath = reportType ? `/mine/${reportType}` : "";
    fetch(`${API_URL}${reportPath}/${encodeURIComponent(id)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Gagal memuat detail laporan.");
        if (publicType && result.data.report_type !== publicType) {
          throw new Error("Aspirasi tidak ditemukan.");
        }
        if (!controller.signal.aborted) setReport(result.data);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, reportType, publicType, token]);

  const publicAspiration = !reportType && report?.report_type === "aspirasi";
  const returnPath = publicAspiration ? "/pantau-aspirasi" : backPath;
  const activeStep = report?.status === "selesai" ? 4 : report?.status === "diproses" ? 3 : 1;
  const latestAssignment = report?.assignments?.[0];
  const photos = (report?.attachments || []).filter((file) =>
    file.file_type?.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(file.file_name || ""),
  );
  const beforePhotos = photos.filter((file) => file.purpose !== "after");
  const afterPhotos = photos.filter((file) => file.purpose === "after");
  const showComparison = report?.status === "selesai" || afterPhotos.length > 0;
  const statusUpdate = report?.history?.find((item) => item.new_status === report.status);

  return (
    <>
        <div className="public-detail-topline">
          <Link to={returnPath}><ArrowLeft size={15} /> Kembali ke {publicAspiration ? "Pantau Aspirasi" : backLabel}</Link>
          {report && <span>No. Laporan: <b>#{reportNumber(report)}</b></span>}
        </div>

        {loading && <div className="public-detail-message">Memuat detail laporan...</div>}
        {error && <div className="public-detail-message error" role="alert">{error}</div>}

        {report && !loading && (
          <>
            <section className={`public-detail-status-card ${report.status}`}>
              <div className="public-detail-status-icon">
                {report.status === "selesai" ? <CircleCheck /> : report.status === "ditolak" ? <FileText /> : <UsersRound />}
              </div>
              <div className="public-detail-status-copy">
                <small>STATUS TERKINI <span>• Dilaporkan {formatDate(report.created_at)}</span></small>
                <h1>{statusLabels[report.status] || report.status}</h1>
              </div>
              <div className="public-detail-updated">
                <span className="public-detail-updated-icon"><CalendarDays size={18} aria-hidden="true" /></span>
                <div>
                  <small>Pembaruan Terakhir</small>
                  {report.updated_at ? (
                    <time dateTime={report.updated_at}>{formatDate(report.updated_at, true)} WIB</time>
                  ) : (
                    <b>Belum tercatat</b>
                  )}
                </div>
              </div>
            </section>

            <section className="public-detail-panel public-detail-progress-panel">
              <div className="public-detail-section-heading">
                <span><CheckCheck size={17} /> Progres Penanganan Aduan</span>
                <small>{report.status === "ditolak" ? "Status laporan ditolak" : `Langkah ${activeStep} dari 4`}</small>
              </div>
              {report.status === "ditolak" ? (
                <div className="public-detail-rejection">{statusUpdate?.note || "Laporan ini tidak dapat ditindaklanjuti."}</div>
              ) : (
                <div className="public-detail-steps">
                  {steps.map((label, index) => {
                    const stepNumber = index + 1;
                    const completed = stepNumber < activeStep || report.status === "selesai";
                    const current = stepNumber === activeStep && !completed;
                    const stepStatus = index === 0 ? "diajukan" : index < 3 ? "diproses" : "selesai";
                    const historyItem = report.history?.find((item) => item.new_status === stepStatus);
                    const stepDate = index === 0 ? report.created_at : historyItem?.changed_at;
                    return (
                      <article className={`${completed ? "completed" : ""} ${current ? "current" : ""}`} key={label}>
                        <div className="public-detail-step-top">
                          <span className="public-detail-step-icon">{completed ? <Check size={13} /> : current ? <Clock3 size={13} /> : stepNumber}</span>
                          <small>{completed ? "Selesai" : current ? "Aktif Sekarang" : "Menunggu"}</small>
                        </div>
                        <b>{label}</b>
                        <p>{stepDate && (completed || current) ? formatDate(stepDate, true) : completed || current ? "Waktu belum tercatat" : "Menunggu proses sebelumnya"}</p>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="public-detail-panel public-detail-report-panel">
              <div className="public-detail-report-heading">
                <span className={`public-detail-category ${report.status}`}>{report.status === "diproses" ? "Dalam Proses Penanganan" : report.status === "selesai" ? "Laporan Selesai" : report.status === "ditolak" ? "Laporan Ditolak" : "Menunggu Verifikasi"}</span>
                <h2>{report.title}</h2>
                <p className="public-detail-reporter"><UserRound size={13} /> Dilaporkan oleh: <b>{report.reporter || "Warga"}</b>{report.village ? ` (Warga ${report.village})` : ""}</p>
              </div>
              <div className="public-detail-description">
                <small>KETERANGAN KEJADIAN</small>
                <p>{report.description}</p>
                <span><MapPin size={13} /> {report.location}</span>
              </div>
              {showComparison ? (
                <div className="public-detail-photos-section">
                  <h3>Perbandingan Kondisi</h3>
                  <div className="public-detail-photo-comparison">
                    <ReportPhotoGroup title="Sebelum Penanganan" photos={beforePhotos} emptyMessage="Foto awal tidak dilampirkan." />
                    <ReportPhotoGroup title="Setelah Penanganan" photos={afterPhotos} emptyMessage="Foto hasil penanganan belum tersedia." />
                  </div>
                </div>
              ) : beforePhotos.length > 0 && (
                <div className="public-detail-photos-section">
                  <ReportPhotoGroup title="Foto Kondisi di Lokasi" photos={beforePhotos} />
                </div>
              )}
            </section>

            <VillageResponses report={report} latestAssignment={latestAssignment} statusUpdate={statusUpdate} />
          </>
        )}
    </>
  );
}
