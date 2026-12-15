import { useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, MapPin, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { reportNumber } from "../data/reportNumber.js";
import { resolveCategoryIcon } from "../data/categoryIcons.js";

const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports";
const apiOrigin = new URL(apiUrl, window.location.origin).origin;
const formatDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const statusLabels = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Dikerjakan",
  selesai: "Selesai Ditangani",
  ditolak: "Ditolak",
};

export default function PublicReportCard({ report, heading: Heading = "h2", compact = false }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const date = formatDate.format(new Date(report.updated_at || report.created_at));
  const photo = report.photo_url;
  const photoSrc = photo && (/^https?:\/\//i.test(photo) ? photo : `${apiOrigin}/${photo.replace(/^\/+/, "")}`);
  const isAspiration = report.report_type === "aspirasi";
  const detailPath = isAspiration ? "/pantau-aspirasi" : "/pantau-laporan";
  const CategoryIcon = compact ? resolveCategoryIcon(report.category_icon, report.category) : null;

  return (
    <article className={`public-report-card${compact ? " public-report-card--compact" : ""}`}>
      <div className="public-report-card-top">
        <span className={`public-status ${report.status}`}>
          {report.status === "selesai" ? <CheckCircle2 size={12} /> : <Clock3 size={12} />}
          {statusLabels[report.status] || report.status}
        </span>
        <small><CalendarDays size={12} /> {date}</small>
      </div>
      <div className="public-report-card-content">
        {!compact && (photoSrc && photoSrc !== failedPhoto ? (
          <img
            className="public-report-photo"
            src={photoSrc}
            alt={report.photo_name || `Foto laporan ${report.title}`}
            loading="lazy"
            onError={() => setFailedPhoto(photoSrc)}
          />
        ) : (
          <div className="public-report-placeholder"><MapPin size={22} aria-hidden="true" /></div>
        ))}
        <div className="public-report-copy">
          {compact ? (
            <div className="public-report-category">
              <span className="public-report-category-icon"><CategoryIcon size={18} aria-hidden="true" /></span>
              <div><b>{report.category || "Umum"}</b><small>#{reportNumber(report)}</small></div>
            </div>
          ) : (
            <small>#{reportNumber(report)} · {report.category || "Umum"}</small>
          )}
          <Heading>{report.title}</Heading>
          <p><MapPin size={12} /> {report.location}</p>
          <p>{report.description}</p>
          {!compact && report.status === "diproses" && <div className="public-progress"><i /></div>}
        </div>
      </div>
      <div className="public-report-card-bottom">
        {compact ? (
          <span className="public-report-compact-author"><UserRound size={13} aria-hidden="true" /> {report.reporter || "Warga desa"}</span>
        ) : (
          <span>{report.reporter || "Warga"} · Diperbarui {date}</span>
        )}
        <Link to={`${detailPath}/${report.id}`}>
          {isAspiration ? "Lihat Detail Aspirasi" : "Lihat Detail Laporan"} <ArrowRight size={13} />
        </Link>
      </div>
    </article>
  );
}
