import {
  ArrowLeft,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  FileImage,
  X,
  UsersRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { reportNumber } from "../../../data/reportNumber.js";
import "./style/detail.css";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
const API_ORIGIN = new URL(API_URL, window.location.origin).origin;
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

const formatStepDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});
const formatDateWib = (value) => (value ? `${formatDate(value)} WIB` : "Waktu tidak tercatat");

function ReportTimeline({ report }) {
  const history = report.history ?? [];
  const processedAt = history.find((item) => item.new_status === "diproses")?.changed_at;
  const closed = report.status === "selesai" || report.status === "ditolak";
  const rejected = report.status === "ditolak";
  const steps = [
    { label: "Diajukan", reached: true, date: report.created_at },
    {
      label: "Diproses",
      reached: report.status !== "diajukan" && (Boolean(processedAt) || report.status === "diproses"),
      date: processedAt,
    },
    {
      label: rejected ? "Ditolak" : "Selesai",
      reached: closed,
      date: closed ? history.find((item) => item.new_status === report.status)?.changed_at : null,
      rejected,
    },
  ];

  return (
    <ol className="report-detail-timeline" aria-label="Progres penanganan laporan">
      {steps.map((step, index) => (
        <li
          key={step.label}
          className={[
            step.reached && "is-reached",
            step.reached && steps[index + 1]?.reached && "connects-next",
            step.rejected && "is-rejected",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className="report-timeline-marker" aria-hidden="true">
            {step.rejected ? <X size={20} /> : step.reached ? <Check size={22} /> : index + 1}
          </span>
          <strong>{step.label}</strong>
          {step.reached && step.date ? (
            <time dateTime={step.date}>{formatStepDate.format(new Date(step.date))}</time>
          ) : (
            <span className="report-timeline-date">{step.reached ? "Waktu tidak tercatat" : "Belum tercatat"}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

function ComparisonPhoto({ title, photo, emptyMessage }) {
  const [failed, setFailed] = useState(false);
  const path = photo?.file_path;
  const url = path && (/^https?:\/\//i.test(path) ? path : `${API_ORIGIN}/${path.replace(/^\/+/, "")}`);

  return (
    <figure className="report-detail-comparison-photo">
      <figcaption>
        <strong>{title}</strong>
      </figcaption>
      {url && !failed ? (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka foto ${title.toLowerCase()}`}>
          <img src={url} alt={photo.file_name || title} loading="lazy" onError={() => setFailed(true)} />
        </a>
      ) : (
        <p className="report-detail-comparison-empty">
          <FileImage size={22} aria-hidden="true" />
          {photo ? "Pratinjau foto tidak tersedia." : emptyMessage}
        </p>
      )}
      {photo?.uploaded_at && <time dateTime={photo.uploaded_at}>{formatDate(photo.uploaded_at)}</time>}
    </figure>
  );
}

function EvidenceComparison({ attachments }) {
  // The API returns newest first. Prefer the earliest readable resident photo and latest result photo.
  const photos = attachments.filter(
    (file) => file.file_type?.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(file.file_name || ""),
  );
  const before = photos.filter((file) => file.purpose !== "after");
  const after = photos.filter((file) => file.purpose === "after");
  const beforePhoto = before.findLast((file) => file.file_path) ?? before.at(-1);
  const afterPhoto = after.find((file) => file.file_path) ?? after[0];

  return (
    <section className="report-detail-card report-detail-comparison" aria-labelledby="report-detail-comparison-title">
      <div className="report-detail-heading">
        <Camera size={17} aria-hidden="true" />
        <h2 id="report-detail-comparison-title">Dokumentasi Penanganan</h2>
      </div>
      <div className="report-detail-comparison-grid">
        <ComparisonPhoto
          key={`before-${beforePhoto?.id}`}
          title="Sebelum Penanganan"
          photo={beforePhoto}
          emptyMessage="Foto awal belum dilampirkan oleh warga."
        />
        <ComparisonPhoto
          key={`after-${afterPhoto?.id}`}
          title="Setelah Penanganan"
          photo={afterPhoto}
          emptyMessage="Foto hasil penanganan belum tersedia."
        />
      </div>
    </section>
  );
}

export default function ReportDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isAspiration = (report?.report_type ?? searchParams.get("report_type")) === "aspirasi";
  const reportsPath = isAspiration ? "/admin/aspirasi" : "/admin/reports";

  useEffect(() => {
    const controller = new AbortController();
    window.scrollTo({ top: 0, behavior: "instant" });
    setLoading(true);
    setReport(null);
    setError("");
    fetch(`${API_URL}/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Gagal memuat detail laporan");
        if (!controller.signal.aborted) setReport(result.data);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  return (
    <main className="admin-main report-detail-main report-detail-page">
      <div className="report-detail-breadcrumb">
        <Link to={reportsPath} className="report-detail-back">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali ke {isAspiration ? "Aspirasi" : "Pengaduan"}
        </Link>
        <span>Detail {isAspiration ? "Aspirasi" : "Pengaduan"}</span>
      </div>
      {loading && <div className="report-detail-feedback">Memuat detail laporan...</div>}
      {error && <div className="report-detail-feedback error">{error}</div>}
      {report && (
        <>
          <section className="report-detail-card report-detail-header">
            <div className="report-detail-header-top">
              <span className="report-detail-kicker">#{reportNumber(report)}</span>
              <span className={`report-detail-status ${report.status}`}>
                {statusLabels[report.status] ?? report.status}
              </span>
            </div>
            <div>
              <h1>{report.title}</h1>
              <p>
                Dilaporkan oleh <b>{report.reporter ?? "Tidak diketahui"}</b> · {formatDateWib(report.created_at)}
              </p>
            </div>
            <ReportTimeline report={report} />
          </section>
          <div className="report-detail-grid">
            <section className="report-detail-card">
              <div className="report-detail-heading">
                <ClipboardList size={16} aria-hidden="true" />
                <h2>Informasi Laporan</h2>
              </div>
              <dl className="report-detail-info">
                <div>
                  <dt>Pelapor</dt>
                  <dd>{report.reporter ?? "—"}</dd>
                </div>
                <div>
                  <dt>Lokasi</dt>
                  <dd>{report.location ?? "—"}</dd>
                </div>
                <div>
                  <dt>Kategori</dt>
                  <dd>{report.category ?? "—"}</dd>
                </div>
                <div>
                  <dt>Diperbarui</dt>
                  <dd>{formatDate(report.updated_at)}</dd>
                </div>
              </dl>
              <div className="report-detail-description">
                <small>DESKRIPSI LAPORAN</small>
                <p>{report.description}</p>
              </div>
            </section>
            <section className="report-detail-card">
              <div className="report-detail-heading">
                <UsersRound size={16} aria-hidden="true" />
                <h2>Penugasan Petugas</h2>
              </div>
              {report.assignments?.length ? (
                report.assignments.map((assignment) => (
                  <div className="report-assignment" key={assignment.id}>
                    <div className="report-assignment-person">
                      <span aria-hidden="true">
                        {assignment.officer_name
                          ?.trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((name) => name[0]?.toUpperCase())
                          .join("") || "–"}
                      </span>
                      <div>
                        <b>{assignment.officer_name}</b>
                        <small>Petugas penanganan</small>
                      </div>
                    </div>
                    <p>Ditugaskan oleh {assignment.assigned_by_name || "—"}</p>
                    <p>{formatDateWib(assignment.assigned_at)}</p>
                    <div className="report-assignment-note">
                      <small>Instruksi penugasan</small>
                      <p>{assignment.note || "Tidak ada catatan penugasan."}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="report-detail-empty">Belum ada penugasan petugas.</div>
              )}
            </section>
          </div>
          {report.status === "selesai" && <EvidenceComparison attachments={report.attachments ?? []} />}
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
