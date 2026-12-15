import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  FileImage,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "../../../components/Toast.jsx";
import { reportNumber } from "../../../data/reportNumber.js";
import { readSession } from "../../../session.js";
import "./style/verification.css";

const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports"
).replace(/\/$/, "");
const API_ORIGIN = new URL(API_URL, window.location.origin).origin;

function EvidenceFile({ file, position }) {
  const [failed, setFailed] = useState(false);
  const label = file.file_name || `Lampiran ${position}`;
  const path = file.file_path;
  const url = path && (/^https?:\/\//i.test(path) ? path : `${API_ORIGIN}/${path.replace(/^\/+/, "")}`);
  const isImage = file.file_type?.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(label);

  return (
    <figure className="verification-evidence-file">
      {url && isImage && !failed ? (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${label}`}>
          <img src={url} alt={label} loading="lazy" onError={() => setFailed(true)} />
        </a>
      ) : (
        <div className="verification-evidence-placeholder">
          <FileImage size={22} aria-hidden="true" />
          {url && !isImage ? "Dokumen lampiran" : "Pratinjau lampiran tidak tersedia"}
        </div>
      )}
      <figcaption>
        <b>{label}</b>
        {url && <a href={url} target="_blank" rel="noopener noreferrer">Buka lampiran</a>}
      </figcaption>
    </figure>
  );
}

export default function VerificationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitted, setSubmitted] = useState(false);
  const [report, setReport] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [officerId, setOfficerId] = useState("");
  const [assignmentNote, setAssignmentNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionSaving, setActionSaving] = useState(false);
  const [assignmentPopup, setAssignmentPopup] = useState("");
  const { showToast } = useToast();
  const isAspiration = report?.report_type === "aspirasi";
  const reportsPath = isAspiration ? "/admin/aspirasi" : "/admin/reports";

  useEffect(() => {
    const ticket = searchParams.get("ticket");
    const controller = new AbortController();

    async function loadReport() {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(
          `${API_URL}/${encodeURIComponent(ticket ?? "")}`,
          { signal: controller.signal },
        );
        const result = await response.json();
        if (!response.ok)
          throw new Error(result.message ?? "Gagal memuat laporan");
        const optionsResponse = await fetch(`${API_URL}/options`, {
          signal: controller.signal,
        });
        const optionsResult = await optionsResponse.json();
        if (!optionsResponse.ok)
          throw new Error(
            optionsResult.message ?? "Gagal memuat daftar petugas",
          );

        const item = result.data;
        if (controller.signal.aborted) return;
        setOfficers(
          (optionsResult.users ?? []).filter((user) => user.role === "petugas"),
        );
        setReport({
          id: item.id,
          ticket: reportNumber(item),
          received: item.created_at
            ? new Intl.DateTimeFormat("id-ID", {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: "Asia/Jakarta",
              }).format(new Date(item.created_at))
            : "Tanggal tidak tersedia",
          age: "Data terbaru dari server",
          reporter: item.reporter ?? "Tidak diketahui",
          nik: item.nik ?? "Data NIK tidak tersedia",
          phone: item.phone ?? "Nomor tidak tersedia",
          address: item.address ?? item.location ?? "Alamat tidak tersedia",
          village: item.village ?? "Desa Sukamaju",
          category: item.category ?? "Tanpa kategori",
          title: item.title ?? "Judul laporan tidak tersedia",
          location: item.location ?? "Lokasi tidak tersedia",
          description: item.description ?? "Deskripsi tidak tersedia",
          attachments: Array.isArray(item.attachments) ? item.attachments : [],
          status: item.status,
          report_type: item.report_type,
        });
      } catch (requestError) {
        if (requestError.name !== "AbortError") setError(requestError.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadReport();
    return () => controller.abort();
  }, [searchParams]);

  const updateVerificationStatus = async (nextStatus) => {
    const session = readSession();
    if (session?.user.role !== "admin" || !report) {
      setError("Sesi admin tidak ditemukan. Silakan login kembali.");
      return;
    }
    if (nextStatus === "diproses" && (!officerId || !assignmentNote.trim())) {
      setAssignmentPopup(
        !officerId && !assignmentNote.trim()
          ? "Pilih petugas penanggung jawab dan isi catatan penugasan terlebih dahulu."
          : !officerId
            ? "Pilih petugas penanggung jawab terlebih dahulu."
            : "Isi catatan penugasan terlebih dahulu.",
      );
      return;
    }

    try {
      setActionSaving(true);
      setError("");
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(report.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({
            status: nextStatus,
            officer_id: nextStatus === "diproses" ? Number(officerId) : null,
            note:
              nextStatus === "ditolak"
                ? "Laporan ditolak setelah proses verifikasi."
                : assignmentNote.trim(),
          }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.message ?? "Gagal memperbarui status laporan");
      setSubmitted(true);
      showToast(nextStatus === "diproses" ? "Laporan berhasil diverifikasi dan ditugaskan." : "Laporan berhasil ditolak.");
      window.setTimeout(
        () => navigate(reportsPath, { replace: true }),
        500,
      );
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, "error");
    } finally {
      setActionSaving(false);
    }
  };

  return (
    <main className="verification-main verification-page">
          {loading && (
            <div className="verification-card verification-loading">
              Memuat detail laporan...
            </div>
          )}
          {error && (
            <div className="verification-card verification-loading error">
              {error}
            </div>
          )}
          {!loading && !error && report && (
            <>
              <div className="verification-back-row verification-page-toolbar">
                <span className="verification-page-note">
                  <Clock3 size={13} /> Diperbarui otomatis
                </span>
              </div>

              <section className="verification-card verification-header-card">
                <div>
                  <div className="verification-title-row">
                    <h1>Verifikasi Laporan #{report.ticket}</h1>
                    <span
                      className={`verification-status ${report.status === "diajukan" ? "pending" : "verified"}`}
                    >
                      <Timer size={11} />{" "}
                      {report.status === "diajukan"
                        ? "Menunggu Verifikasi"
                        : report.status}
                    </span>
                  </div>
                  <p className="verification-meta">
                    <Clock3 size={12} /> Diterima: <b>{report.received}</b>
                    <i>•</i> <span className="meta-accent">{report.age}</span>
                    <i>•</i> Kanal: Pelaporan Mandiri Web Warga
                  </p>
                </div>
                <div className="verification-assignee">
                  <span>Petugas yang memverifikasi</span>
                  <b>
                    <i>AR</i> Admin Desa
                  </b>
                </div>
              </section>

              <section className="verification-card">
                <div className="verification-section-heading">
                  <div>
                    <ShieldCheck size={17} />
                    <h2>Data Warga Pelapor</h2>
                  </div>
                  <span className="verification-chip green">
                    <CheckCircle2 size={12} /> Terverifikasi Dukcapil Desa
                  </span>
                </div>
                <div className="reporter-grid">
                  <div>
                    <span>Nama Lengkap & NIK</span>
                    <b>{report.reporter}</b>
                    <small>NIK: {report.nik}</small>
                  </div>
                  <div>
                    <span>Alamat Domisili</span>
                    <b>{report.address}</b>
                    <small>{report.village}</small>
                  </div>
                </div>
                <div className="reporter-contact-row">
                  <span>
                    <Phone size={13} /> WhatsApp: <b>{report.phone}</b>
                  </span>
                  <a
                    href={`https://wa.me/62${report.phone.slice(1).replace(/-/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={13} /> Hubungi Warga via WA
                  </a>
                </div>
              </section>

              <section className="verification-card">
                <div className="verification-section-heading">
                  <div>
                    <AlertTriangle size={17} />
                    <h2>Uraian Masalah</h2>
                  </div>
                  <span className="verification-chip orange">
                    {report.category}
                  </span>
                </div>
                <div className="problem-detail">
                  <span>Subjek Aduan</span>
                  <h3>{report.title}</h3>
                  <div className="problem-location">
                    <MapPin size={13} />
                    <b>Lokasi Spesifik:</b> {report.location}
                  </div>
                  <span>Deskripsi Warga</span>
                  <p>“{report.description}”</p>
                </div>
              </section>

              <section className="verification-card">
                <div className="verification-section-heading">
                  <div>
                    <FileImage size={17} />
                    <h2>Lampiran Bukti Lapangan</h2>
                  </div>
                  <span className="verification-chip green">{report.attachments.length} lampiran</span>
                </div>
                {report.attachments.length ? (
                  <div className="evidence-grid">
                    {report.attachments.map((file, index) => (
                      <EvidenceFile key={file.id} file={file} position={index + 1} />
                    ))}
                  </div>
                ) : (
                  <p className="verification-evidence-placeholder">Laporan ini belum memiliki lampiran.</p>
                )}
              </section>

              <section className="verification-card verification-action-card">
                <div className="verification-system-note">
                  <Info size={15} />
                  <span>
                    <b>Informasi Verifikasi:</b> Pastikan data laporan dan
                    lokasi sudah sesuai sebelum ditugaskan. Petugas yang dipilih
                    akan menerima tanggung jawab untuk menindaklanjuti laporan
                    ini di lapangan.
                  </span>
                </div>
                {report.status === "diajukan" && (
                  <div className="verification-assignment-form">
                    <div className="verification-assignment-heading">
                      <div>
                        <ShieldCheck size={15} />
                        <b>Penugasan Petugas</b>
                      </div>
                      <span>
                        Data ini akan disimpan ke riwayat penugasan laporan.
                      </span>
                    </div>
                    <label>
                      Petugas penanggung jawab
                      <select
                        value={officerId}
                        onChange={(event) => setOfficerId(event.target.value)}
                        disabled={actionSaving}
                      >
                        <option value="">Pilih petugas lapangan</option>
                        {officers.map((officer) => (
                          <option value={officer.id} key={officer.id}>
                            {officer.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Catatan penugasan
                      <textarea
                        value={assignmentNote}
                        onChange={(event) =>
                          setAssignmentNote(event.target.value)
                        }
                        rows={3}
                        placeholder="Contoh: Cek lokasi dan koordinasikan tindak lanjut dengan RT setempat..."
                        disabled={actionSaving}
                      />
                    </label>
                  </div>
                )}
              </section>

              {submitted ? (
                <div className="verification-success verification-footer-success">
                  <CheckCircle2 size={17} /> Laporan berhasil diverifikasi dan
                  dikirim ke tim petugas.
                </div>
              ) : (
                <div className="verification-footer-actions">
                  <Link to={reportsPath} className="verification-secondary">
                    <ArrowLeft size={15} /> Kembali
                  </Link>
                  <button
                    className="verification-footer-reject"
                    onClick={() => updateVerificationStatus("ditolak")}
                    disabled={actionSaving}
                  >
                    <X size={15} /> Tolak Laporan
                  </button>
                  <button
                    className="verification-footer-confirm"
                    onClick={() => updateVerificationStatus("diproses")}
                    disabled={actionSaving}
                  >
                    <CheckCircle2 size={15} />{" "}
                    {actionSaving ? "Menyimpan..." : "Verifikasi Laporan"}
                  </button>
                </div>
              )}
            </>
          )}
          {assignmentPopup && (
            <div className="verification-validation-backdrop" role="presentation">
              <div className="verification-validation-popup" role="alertdialog" aria-modal="true" aria-labelledby="assignment-popup-title">
                <div className="verification-validation-icon"><Info size={18} /></div>
                <div>
                  <h3 id="assignment-popup-title">Penugasan Belum Lengkap</h3>
                  <p>{assignmentPopup}</p>
                </div>
                <button type="button" onClick={() => setAssignmentPopup("")}>Mengerti</button>
              </div>
            </div>
          )}
    </main>
  );
}
