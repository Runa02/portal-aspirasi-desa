import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  FileText,
  Info,
  Landmark,
  Lightbulb,
  MapPin,
  PhoneCall,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import SiteNavbar from "../components/SiteNavbar.jsx";
import { useToast } from "../components/Toast.jsx";
import { readAttachment } from "../data/readAttachment.js";

const reportsUrl = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
const apiBase = (import.meta.env.VITE_API_BASE_URL ?? reportsUrl.replace(/\/reports$/, "")).replace(/\/$/, "");
const reportsOrigin = new URL(reportsUrl, window.location.origin).origin;
const maxPhotos = 5;
const maxPhotoBytes = 5 * 1024 * 1024;

async function loadOptions(resource, signal) {
  const response = await fetch(`${apiBase}/${resource}`, { signal });
  if (!response.ok) throw new Error("Kategori atau wilayah gagal dimuat.");
  const result = await response.json();
  return result.data;
}

function normalizeOption(value) {
  return String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

const Field = ({ label, required = true, children, hint }) => (
  <label className="form-field">
    <span>
      {label} {required && <b>*</b>} {hint && <small>{hint}</small>}
    </span>
    {children}
  </label>
);

function SavedReportPhoto({ photo, position }) {
  const [failed, setFailed] = useState(false);
  const name = photo.file_name || `Foto bukti ${position}`;
  const url = photo.file_path && (
    /^https?:\/\//i.test(photo.file_path)
      ? photo.file_path
      : `${reportsOrigin}/${photo.file_path.replace(/^\/+/, "")}`
  );

  return (
    <figure className="report-saved-photo">
      {url && !failed ? (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka ${name}`}>
          <img src={url} alt={name} loading="lazy" onError={() => setFailed(true)} />
        </a>
      ) : (
        <span className="report-saved-photo-unavailable">Pratinjau tidak tersedia</span>
      )}
      <figcaption>{name}</figcaption>
    </figure>
  );
}

export default function ReportFormPage({ reportType, editing = false }) {
  const { id } = useParams();
  return <ReportForm key={editing ? id : "new"} reportType={reportType} editId={editing ? id : null} />;
}

function ReportForm({ reportType, editId }) {
  const inDashboard = Boolean(reportType);
  const isAspiration = reportType === "aspirasi";
  const listPath = `/warga/${reportType}`;
  const listLabel = isAspiration ? "Usulan Aspirasi" : "Laporan Pengaduan";
  const formTitle = `${editId ? "Edit" : "Buat"} ${isAspiration ? "Usulan Aspirasi" : "Pengaduan"}`;
  const navigate = useNavigate();
  const session = useOutletContext();
  const token = session?.token;
  const reportUrl = editId ? `${reportsUrl}/mine/${reportType}/${editId}` : null;
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [kind, setKind] = useState(
    !inDashboard && searchParams.get("report_type") === "aspirasi" ? "Aspirasi & Usulan" : "Pengaduan Masalah",
  );
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editReady, setEditReady] = useState(false);
  const [editError, setEditError] = useState("");
  const [savedPhotos, setSavedPhotos] = useState([]);
  const submitLock = useRef(false);
  const [form, setForm] = useState({
    category: "",
    area: "",
    date: "",
    title: "",
    location: "",
    description: "",
  });
  useEffect(() => {
    if (!inDashboard || editId || searchParams.get("assistant") !== "1") return;
    setForm((current) => ({
      ...current,
      title: searchParams.get("title") || current.title,
      location: searchParams.get("location") || current.location,
      description: searchParams.get("description") || current.description,
    }));
  }, [inDashboard, editId, searchParams]);
  useEffect(() => {
    if (!inDashboard) return;
    const controller = new AbortController();
    Promise.all([loadOptions("categories", controller.signal), loadOptions("wilayahs", controller.signal)])
      .then(([categories, areas]) => {
        setOptions({ categories, areas });
        if (editId || searchParams.get("assistant") !== "1") return;
        const categoryName = normalizeOption(searchParams.get("category_name"));
        const areaName = normalizeOption(searchParams.get("area_name"));
        const category = categories.find((item) => {
          const name = normalizeOption(item.name);
          return name === categoryName || name.includes(categoryName) || categoryName.includes(name);
        });
        const area = areas.find((item) => {
          const name = normalizeOption(item.name);
          return name === areaName || name.includes(areaName) || areaName.includes(name);
        });
        setForm((current) => ({
          ...current,
          category: searchParams.get("category_id") || (category ? String(category.id) : current.category),
          area: searchParams.get("area_id") || (area ? String(area.id) : current.area),
          date: searchParams.get("date") || current.date,
        }));
      })
      .catch((error) => {
        if (!controller.signal.aborted) setOptionsError(error.message);
      });
    return () => controller.abort();
  }, [inDashboard, editId, searchParams]);

  useEffect(() => {
    if (!reportUrl || !options) return;
    const controller = new AbortController();

    async function loadReport() {
      try {
        const response = await fetch(reportUrl, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Laporan gagal dimuat.");
        const report = result.data;
        if (report.status !== "diajukan") {
          throw new Error("Hanya laporan yang menunggu verifikasi yang dapat diedit.");
        }
        if (controller.signal.aborted) return;

        const datePrefix = /^Tanggal kejadian: (\d{4}-\d{2}-\d{2})\r?\n\r?\n/.exec(report.description);
        const area = options.areas.find(({ name }) => report.location.endsWith(` · ${name}`));
        setForm({
          category: String(report.category_id),
          date: datePrefix?.[1] ?? "",
          area: area ? String(area.id) : "",
          location: area ? report.location.slice(0, -(` · ${area.name}`.length)) : report.location,
          title: report.title,
          description: datePrefix ? report.description.slice(datePrefix[0].length) : report.description,
        });
        setSavedPhotos((report.attachments || []).filter((file) => file.file_type?.startsWith("image/")));
        setEditReady(true);
      } catch (error) {
        if (!controller.signal.aborted) setEditError(error.message);
      }
    }

    loadReport();
    return () => controller.abort();
  }, [reportUrl, token, options]);

  const update = (key) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [key]: value }));
  };

  const selectFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selected.length || submitLock.current) return;

    if (files.length + selected.length > maxPhotos) {
      setFileError(`Pilih maksimal ${maxPhotos} foto per pengiriman.`);
      return;
    }
    const invalid = selected.find((file) =>
      file.size === 0 ||
      file.size > maxPhotoBytes ||
      (inDashboard && (!["image/png", "image/jpeg"].includes(file.type) || !/\.(png|jpe?g)$/i.test(file.name))),
    );
    if (invalid) {
      setFileError(inDashboard
        ? `${invalid.name}: pilih foto JPG atau PNG dengan ukuran maksimal 5 MB.`
        : `${invalid.name}: pilih file dengan ukuran maksimal 5 MB.`);
      return;
    }
    setFiles((current) => [...current, ...selected]);
    setFileError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!inDashboard) {
      if (form.title && form.location && form.description && agreed) setSubmitted(true);
      return;
    }
    if (submitLock.current || (editId && (!editReady || editError))) return;
    setSubmitError("");

    const title = form.title.trim();
    const description = form.description.trim();
    const location = form.location.trim();
    const area = options?.areas.find((item) => String(item.id) === form.area);
    if (!title || !description || !location || !form.category || (!editId && !area) || !agreed) {
      setSubmitError("Lengkapi kolom wajib dan centang pernyataan sebelum mengirim.");
      return;
    }
    submitLock.current = true;
    setSaving(true);
    try {
      const response = await fetch(reportUrl || `${reportsUrl}/mine/${reportType}`, {
        method: editId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          category_id: form.category,
          title,
          description: form.date ? `Tanggal kejadian: ${form.date}\n\n${description}` : description,
          location: area ? `${location} · ${area.name}` : location,
          attachments: await Promise.all(files.map(readAttachment)),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        const message = result.message || (editId ? "Perubahan gagal disimpan." : "Laporan gagal dikirim.");
        if (editId && response.status === 409) {
          setEditError(message);
          return;
        }
        throw new Error(message);
      }
      const reportLabel = isAspiration ? "Aspirasi" : "Pengaduan";
      showToast(`${reportLabel} berhasil ${editId ? "diperbarui" : "dikirim"}.`);
      navigate(listPath, { replace: true });
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      submitLock.current = false;
      setSaving(false);
    }
  };

  if (submitted)
    return (
      <div className="success-page">
        <div className="success-card">
          <div className="success-icon">
            <Check />
          </div>
          <h1>Laporan Berhasil Dikirim</h1>
          <p>Terima kasih, aspirasi Anda sudah diterima oleh Balai Desa Sukamaju.</p>
          <strong>Nomor tiket: SD-2024-0891</strong>
          <Link className="button button-dark" to="/">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );

  return (
    <div className={inDashboard ? "report-page report-page--dashboard" : "report-page"}>
      {!inDashboard && <SiteNavbar report />}
      <main className={inDashboard ? "admin-main" : "form-main"}>
        <div className="breadcrumbs">
          <Link to="/">⌂ Beranda</Link> <span>›</span> Layanan Warga <span>›</span> <b>Buat Laporan Baru</b>
        </div>
        <div className="form-title-row">
          <div>
            <div className="eyebrow form-eyebrow">
              <ShieldCheck size={13} /> Sistem Komunikasi Terbuka Desa
            </div>
            <h1>{inDashboard ? formTitle : "Sampaikan Aduan & Ide Warga"}</h1>
            <p>Sampaikan kendala fasilitas umum atau gagasan pembangunan desa dengan mudah dan transparan.</p>
          </div>
          <div className="response-badge">
            <Icon icon={Save} size={25} />
            <span>
              Rata-rata Respon<strong>1 × 24 Jam</strong>
            </span>
          </div>
        </div>
        <div className="form-layout">
          {editId && (!editReady || editError) ? (
            <div className="report-form-card">
              {editError || optionsError ? (
                <p className="dashboard-report-error" role="alert">{editError || optionsError}</p>
              ) : (
                <p role="status">Memuat laporan...</p>
              )}
              <Link className="button button-secondary" to={listPath}>Kembali ke {listLabel}</Link>
            </div>
          ) : <form className="report-form-card" onSubmit={submit}>
            {!inDashboard && (
              <Field label="Pilih Jenis Laporan Anda">
                <div className="choice-grid">
                  <button
                    type="button"
                    className={`choice-card ${kind === "Pengaduan Masalah" ? "selected" : ""}`}
                    onClick={() => setKind("Pengaduan Masalah")}
                  >
                    <i className="choice-icon complaint-icon">
                      <AlertTriangle size={15} />
                    </i>
                    <span>
                      <b>Pengaduan Masalah</b>
                      <small>
                        Laporan kerusakan jalan, lampu mati, saluran air tersumbat, atau ketertiban warga.
                      </small>
                    </span>
                    {kind === "Pengaduan Masalah" && <Check className="choice-check" />}
                  </button>
                  <button
                    type="button"
                    className={`choice-card ${kind === "Aspirasi & Usulan" ? "selected" : ""}`}
                    onClick={() => setKind("Aspirasi & Usulan")}
                  >
                    <i className="choice-icon aspiration-icon">
                      <Lightbulb size={15} />
                    </i>
                    <span>
                      <b>Aspirasi & Usulan</b>
                      <small>
                        Gagasan kemajuan, usulan fasilitas publik baru, atau rencana pelatihan warga desa.
                      </small>
                    </span>
                    {kind === "Aspirasi & Usulan" && <Check className="choice-check" />}
                  </button>
                </div>
              </Field>
            )}
            <Field label="Kategori Permasalahan / Bidang Usulan" hint="Wajib dipilih">
              <div className="select-wrap">
                {inDashboard ? (
                  <select value={form.category} onChange={update("category")} required disabled={!options}>
                    <option value="">{options ? "Pilih kategori" : "Kategori belum tersedia"}</option>
                    {options?.categories.map(({ id, name }) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select defaultValue="Infrastruktur & Jalan Desa">
                    <option>Infrastruktur & Jalan Desa</option>
                    <option>Lingkungan dan Kebersihan</option>
                    <option>Pelayanan Publik</option>
                    <option>Pemberdayaan Masyarakat</option>
                  </select>
                )}
                <ChevronDown size={16} />
              </div>
            </Field>
            <Field label="Judul Laporan Singkat" hint="Maks. 80 Karakter">
              <input
                value={form.title}
                onChange={update("title")}
                required={inDashboard}
                maxLength={inDashboard ? 80 : undefined}
                placeholder="Jembatan kayu penghubung Dusun Krajan dan Dusun Mawar rapuh berlubang"
              />
              <small className="field-help">Tulis ringkasan inti persoalan dalam 1 kalimat jelas dan padat.</small>
            </Field>
            <div className="field-row">
              <Field label="Tanggal Kejadian" required={!inDashboard}>
                <div className="input-icon">
                  <CalendarDays size={16} />
                  {inDashboard ? (
                    <input type="date" value={form.date} onChange={update("date")} />
                  ) : (
                    <input type="date" defaultValue="2024-10-24" />
                  )}
                </div>
              </Field>
              <Field label="Dusun / Lingkungan RW" required={!editId}>
                <div className="select-wrap">
                  {inDashboard ? (
                    <select value={form.area} onChange={update("area")} required={!editId} disabled={!options}>
                      <option value="">{options ? "Pilih wilayah" : "Wilayah belum tersedia"}</option>
                      {options?.areas.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select defaultValue="Dusun Krajan (RW 02 / RT 04)">
                      <option>Dusun Krajan (RW 02 / RT 04)</option>
                      <option>Dusun Mawar (RW 01 / RT 02)</option>
                    </select>
                  )}
                  <ChevronDown size={16} />
                </div>
              </Field>
            </div>
            <Field label="Detail Alamat / Titik Acuan Lokasi">
              <div className="input-icon">
                <MapPin size={16} />
                <input
                  value={form.location}
                  onChange={update("location")}
                  required={inDashboard}
                  placeholder="Dekat warung Bu Minah, 50 meter sebelah barat mushola Al-Ikhlas"
                />
              </div>
            </Field>
            <Field label="Deskripsi Masalah / Usulan Lengkap" hint={`${form.description.length} / 1000 karakter`}>
              <textarea
                value={form.description}
                onChange={update("description")}
                required={inDashboard}
                maxLength={inDashboard ? 1000 : undefined}
                placeholder="Kondisi kayu penyangga jembatan sudah lapuk akibat curah hujan tinggi minggu lalu..."
              />
              <small className="field-help">
                Sampaikan apa adanya tanpa rasa takut. Petugas desa akan memverifikasi lapangan secara langsung.
              </small>
            </Field>
            {editId && (
              <section className="report-saved-photos" aria-labelledby="report-saved-photos-title">
                <h2 id="report-saved-photos-title">Foto Bukti Tersimpan</h2>
                {savedPhotos.length ? (
                  <div className="report-saved-photos-grid">
                    {savedPhotos.map((photo, index) => (
                      <SavedReportPhoto key={photo.id} photo={photo} position={index + 1} />
                    ))}
                  </div>
                ) : (
                  <p>Belum ada foto bukti pada laporan ini.</p>
                )}
              </section>
            )}
            <Field
              label={editId ? "Tambahkan Foto Bukti" : "Foto Bukti / Dokumen Pendukung"}
              required={false}
              hint={`${files.length} / ${maxPhotos} dipilih`}
            >
              <label className="upload-box">
                <input
                  type="file"
                  accept={inDashboard ? ".jpg,.jpeg,.png" : "image/*,.pdf"}
                  aria-label="Pilih foto bukti"
                  multiple
                  disabled={saving}
                  onChange={selectFiles}
                />
                <Icon icon={Upload} size={28} />
                <b>Tarik & lepas foto ke sini, atau klik untuk memilih file</b>
                <small>
                  {inDashboard
                    ? "JPG atau PNG, maksimal 5 MB per foto"
                    : "Format yang didukung: JPG, PNG, WEBP (Maksimal 5 MB per foto)"}
                </small>
                <span className="browse-button">
                  <Icon icon={Camera} size={14} /> Jelajahi Galeri Ponsel / Laptop
                </span>
              </label>
              {files.map((file, index) => (
                <div className="uploaded-file" key={`${file.name}-${index}`}>
                  <FileText size={18} />
                  <span>
                    <b>{file.name}</b>
                    <small>Berhasil dipilih</small>
                  </span>
                  <button
                    type="button"
                    aria-label={`Hapus ${file.name}`}
                    disabled={saving}
                    onClick={() => {
                      setFiles((current) => current.filter((_, position) => position !== index));
                      setFileError("");
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {fileError && <p className="dashboard-report-error" role="alert">{fileError}</p>}
            </Field>
            <label className="agreement">
              <input
                type="checkbox"
                required={inDashboard}
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>
                Saya menyatakan bahwa laporan ini dibuat dengan data yang benar, objektif, dan tidak bermaksud
                merugikan pihak lain demi kemajuan dan kebaikan bersama masyarakat desa.
              </span>
            </label>
            {(optionsError || submitError) && (
              <p className="dashboard-report-error" role="alert">
                {optionsError || submitError}
              </p>
            )}
            <div className="form-actions">
              {editId && <Link className="button button-secondary" to={listPath}>Batal</Link>}
              {!inDashboard && (
                <button type="button" className="button button-secondary">
                  <Icon icon={Save} size={15} /> Simpan Draf Laporan
                </button>
              )}
              <button type="submit" className="button button-dark" disabled={inDashboard && (saving || !options)}>
                <Icon icon={editId ? Save : Send} size={15} />
                {editId
                  ? (saving ? "Menyimpan…" : "Simpan Perubahan")
                  : (saving ? "Mengirim…" : "Kirim Laporan Sekarang")}
              </button>
            </div>
          </form>}
          {!inDashboard && <AsideTips />}
        </div>
      </main>
      {!inDashboard && <FooterMini />}
    </div>
  );
}

function AsideTips() {
  return (
    <aside className="form-aside">
      <div className="tip-card">
        <h3>
          <Icon icon={LightbulbIcon} size={18} /> Tips Melapor yang Cepat Ditanggapi
        </h3>
        {[
          [
            "Sertakan Patokan Jelas",
            "Sebutkan nama bangunan terdekat, musholla, pos ronda, atau nomor rumah warga agar tim lapangan mudah menemukan lokasi.",
          ],
          [
            "Foto Jelas & Siang Hari",
            "Hindari foto malam hari yang gelap atau kabur agar perangkat desa bisa langsung memperkirakan volume kerusakan.",
          ],
          [
            "Bahasa Sopan & Konstruktif",
            "Laporan yang fokus pada fakta kondisi tanpa nada menyalahkan akan lebih cepat dieksekusi.",
          ],
        ].map(([title, text], i) => (
          <div className="tip-item" key={title}>
            <b>{i + 1}</b>
            <span>
              <strong>{title}</strong>
              {text}
            </span>
          </div>
        ))}
      </div>
      <div className="map-card">
        <h3>
          Cakupan Wilayah Desa <span>● GPS Aktif</span>
        </h3>
        <div className="fake-map">
          <MapPin size={16} /> Dusun Krajan (Area Target)
        </div>
        <p>Sistem kami memetakan titik koordinat secara otomatis agar mempermudah alokasi dana perbaikan RT/RW.</p>
      </div>
      <div className="emergency-card">
        <h3>
          <AlertTriangle size={18} /> Butuh Bantuan Darurat?
        </h3>
        <p>Jika terjadi pohon tumbang membahayakan, tanah longsor, atau kebakaran, jangan gunakan formulir biasa.</p>
        <strong>
          <PhoneCall size={15} /> Posko Siaga Babinsa:
          <br />
          <b>0812-3456-7890</b>
          <em>24 JAM</em>
        </strong>
      </div>
      <div className="quote-card">
        <span>👩🏻</span>
        <p>
          <b>Siti Rahayu, S.Sos</b>
          <small>Kasi Pelayanan Umum Desa</small>“Semua aduan Anda kami rekap dan pantau setiap hari kerja.”
        </p>
      </div>
    </aside>
  );
}

const LightbulbIcon = ({ size }) => <span style={{ fontSize: size }}>💡</span>;

function FooterMini() {
  return (
    <footer className="form-footer">
      <div>
        <h3>
          <Building2 size={18} /> PAVO
        </h3>
        <p>
          Sistem saluran aspirasi dan pengaduan terintegrasi, transparan, dan terpercaya bagi kemajuan masyarakat
          rukun warga dan pedukuhan se-Desa Sukamaju.
        </p>
      </div>
      <div>
        <h4>Layanan Aduan & Kontak</h4>
        <p>
          ☎ Call Center: 0812-3456-7890
          <br />✉ aduan@sukamaju.desa.id
          <br />⌖ Jl. Raya Desa Sukamaju No. 12
        </p>
      </div>
      <div>
        <h4>Jam Pelayanan Balai Desa</h4>
        <p>
          Senin - Kamis: 08.00 - 15.30 WIB
          <br />
          Jumat: 08.00 - 11.30 WIB
          <br />
          Sabtu - Minggu: Tutup
        </p>
      </div>
      <div>
        <h4>Navigasi Cepat</h4>
        <p>
          Beranda Utama
          <br />
          Pedoman Pengaduan
          <br />
          Tracking Status Laporan
          <br />
          Musrenbang & Usulan
        </p>
      </div>
    </footer>
  );
}
