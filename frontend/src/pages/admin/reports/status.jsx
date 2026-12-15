import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileImage,
  FileText,
  MapPin,
  Save,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useToast } from "../../../components/Toast.jsx";
import { readAttachment } from "../../../data/readAttachment.js";
import { readSession } from "../../../session.js";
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

export default function ReportStatusPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [status, setStatus] = useState("selesai");
  const [note, setNote] = useState("");
  const [officerId, setOfficerId] = useState("");
  const [resolutionPhoto, setResolutionPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();
  const isAspiration = report?.report_type === "aspirasi";
  const reportsPath = isAspiration ? "/admin/aspirasi" : "/admin/reports";

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setReport(null);
    setError("");
    setNote("");
    setOfficerId("");
    setResolutionPhoto(null);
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
        if (controller.signal.aborted) return;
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
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  const submit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const session = readSession();
    if (session?.user.role !== "admin")
      return setError("Sesi admin tidak ditemukan. Silakan login kembali.");
    if (status === "ditolak" && !note.trim())
      return setError("Alasan penolakan wajib diisi.");
    if (status === "diproses" && !officerId)
      return setError("Pilih petugas penanggung jawab terlebih dahulu.");
    if (status === "selesai") {
      if (!resolutionPhoto) return setError("Foto hasil penanganan wajib diunggah.");
      if (
        !["image/jpeg", "image/png"].includes(resolutionPhoto.type) ||
        !/\.(jpe?g|png)$/i.test(resolutionPhoto.name) ||
        resolutionPhoto.size === 0 ||
        resolutionPhoto.size > 5 * 1024 * 1024
      ) {
        return setError("Pilih foto hasil penanganan dalam format JPG atau PNG, maksimal 5 MB.");
      }
    }

    try {
      setSaving(true);
      setError("");
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({
            status,
            note: note.trim(),
            officer_id: officerId ? Number(officerId) : null,
            ...(status === "selesai" && { resolution_photo: await readAttachment(resolutionPhoto) }),
          }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message ?? "Gagal memperbarui status");
      showToast("Status laporan berhasil diperbarui.");
      navigate(reportsPath, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, "error");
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
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setResolutionPhoto(null);
                      setError("");
                    }}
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
                {status === "selesai" && (
                  <label className="report-status-field report-status-evidence">
                    <span><FileImage size={16} aria-hidden="true" /> Foto hasil penanganan <b className="required">Wajib</b></span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      required
                      disabled={saving}
                      aria-describedby="report-resolution-hint"
                      onChange={(event) => {
                        setResolutionPhoto(event.target.files?.[0] ?? null);
                        setError("");
                      }}
                    />
                    <small id="report-resolution-hint">JPG atau PNG, maksimal 5 MB. Foto ini akan tampil sebagai bukti setelah penanganan.</small>
                  </label>
                )}
                {error && report && (
                  <p className="report-status-error" role="alert">{error}</p>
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
