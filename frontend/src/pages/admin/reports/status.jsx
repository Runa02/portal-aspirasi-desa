import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MapPin,
  Save,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./style/status.css";

const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports"
).replace(/\/$/, "");

const statusLabels = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Diproses",
  selesai: "Selesai & Arsip",
  ditolak: "Ditolak",
};

function getCurrentUser() {
  try {
    const value =
      localStorage.getItem("suara_desa_user") ||
      sessionStorage.getItem("suara_desa_user");
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export default function ReportStatusPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [status, setStatus] = useState("selesai");
  const [note, setNote] = useState("");
  const [officerId, setOfficerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isAspiration = report?.report_type === "aspirasi";
  const reportsPath = isAspiration ? "/admin/aspirasi" : "/admin/reports";

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`${API_URL}/${encodeURIComponent(id)}`, {
        signal: controller.signal,
      }),
      fetch(`${API_URL}/options`, { signal: controller.signal }),
    ])
      .then(async ([reportResponse, optionsResponse]) => {
        const reportResult = await reportResponse.json();
        const optionsResult = await optionsResponse.json();
        if (!reportResponse.ok)
          throw new Error(reportResult.message ?? "Laporan tidak ditemukan");
        if (!optionsResponse.ok)
          throw new Error(optionsResult.message ?? "Gagal memuat petugas");
        setReport(reportResult.data);
        setStatus(
          reportResult.data.status === "diproses"
            ? "selesai"
            : reportResult.data.status,
        );
        setOfficers(
          (optionsResult.users ?? []).filter((user) => user.role === "petugas"),
        );
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id]);

  const submit = async (event) => {
    event.preventDefault();
    const currentUser = getCurrentUser();
    if (!currentUser?.id)
      return setError("Sesi admin tidak ditemukan. Silakan login kembali.");
    if (status === "ditolak" && !note.trim())
      return setError("Alasan penolakan wajib diisi.");
    if (status === "diproses" && !officerId)
      return setError("Pilih petugas penanggung jawab terlebih dahulu.");

    try {
      setSaving(true);
      setError("");
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            note: note.trim(),
            changed_by: Number(currentUser.id),
            officer_id: officerId ? Number(officerId) : null,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message ?? "Gagal memperbarui status");
      navigate(reportsPath, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="report-status-main report-status-page">
          <Link to={reportsPath} className="report-status-back">
            <ArrowLeft size={14} /> Kembali ke {isAspiration ? "Aspirasi" : "Pengaduan"}
          </Link>
          {loading && (
            <div className="report-status-feedback">Memuat data laporan...</div>
          )}
          {error && !report && (
            <div className="report-status-feedback error">{error}</div>
          )}
          {report && (
            <form className="report-status-layout" onSubmit={submit}>
              <section className="report-status-card report-status-summary">
                <div className="report-status-eyebrow">
                  <ClipboardCheck size={16} /> UPDATE STATUS LAPORAN
                </div>
                <h1>
                  #{report.id} · {report.title}
                </h1>
                <span className={`report-status-current ${report.status}`}>
                  Status saat ini:{" "}
                  {statusLabels[report.status] ?? report.status}
                </span>
                <div className="report-status-info">
                  <span>
                    <UserRound size={14} />{" "}
                    {report.user_id ? `Pelapor #${report.user_id}` : "Pelapor"}
                  </span>
                  <span>
                    <MapPin size={14} /> {report.location}
                  </span>
                  <span>
                    <FileText size={14} /> Dibuat{" "}
                    {new Date(report.created_at).toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="report-status-description">
                  {report.description}
                </div>
              </section>
              <section className="report-status-card report-status-form-card">
                <div className="report-status-card-heading">
                  <div>
                    <ClipboardCheck size={17} />
                    <h2>Perubahan Status</h2>
                  </div>
                  <small>
                    Catat tindakan agar riwayat laporan tetap jelas.
                  </small>
                </div>
                <label className="report-status-field">
                  Status baru
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    disabled={saving}
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {status === "diproses" && (
                  <label className="report-status-field">
                    Petugas penanggung jawab
                    <select
                      value={officerId}
                      onChange={(event) => setOfficerId(event.target.value)}
                      disabled={saving}
                    >
                      <option value="">Pilih petugas</option>
                      {officers.map((officer) => (
                        <option value={officer.id} key={officer.id}>
                          {officer.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="report-status-field">
                  Catatan perubahan{" "}
                  {status === "ditolak" && (
                    <b className="required">Wajib untuk penolakan</b>
                  )}
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={6}
                    placeholder={
                      status === "ditolak"
                        ? "Tuliskan alasan laporan ditolak..."
                        : "Tuliskan hasil pemeriksaan atau tindak lanjut..."
                    }
                    disabled={saving}
                  />
                </label>
                {error && report && (
                  <p className="report-status-error">{error}</p>
                )}
              </section>
              <div className="report-status-actions">
                <Link to={reportsPath} className="verification-secondary">
                  <X size={14} /> Batal
                </Link>
                <button type="submit" disabled={saving}>
                  <Save size={14} />{" "}
                  {saving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          )}
    </main>
  );
}
