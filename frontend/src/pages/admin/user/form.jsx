import { ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import AdminSidebar from "../components/AdminSidebar.jsx";
import AdminTopbar from "../components/AdminTopbar.jsx";
import { useToast } from "../../../components/Toast.jsx";
import { readSession } from "../../../session.js";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";
const initialForm = {
  name: "",
  email: "",
  password: "",
  nik: "",
  phone: "",
  wilayah_id: "",
  rt: "",
  rw: "",
  address: "",
};

export default function UserForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const editing = Boolean(id);
  const officerForm = location.pathname.startsWith("/admin/petugas");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [wilayahs, setWilayahs] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const { showToast } = useToast();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/users/options`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.message || "Gagal memuat wilayah.");
        return body;
      })
      .then((body) => setWilayahs(body.wilayahs || []))
      .catch((error) => {
        if (error.name !== "AbortError")
          setMessage({ type: "error", text: error.message });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingOptions(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!editing) return undefined;
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/users/${id}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Gagal memuat data warga.");
        return body;
      })
      .then((body) => setForm({ ...initialForm, ...body.data, password: "" }))
      .catch((error) => {
        if (error.name !== "AbortError") setMessage({ type: "error", text: error.message });
      });
    return () => controller.abort();
  }, [editing, id]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "nik" ? value.replace(/\D/g, "").slice(0, 16) : value,
    }));
    if (message.text) setMessage({ type: "", text: "" });
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage({ type: "", text: "" });
    try {
      const session = editing ? readSession() : null;
      if (editing && !session) throw new Error("Sesi admin tidak ditemukan. Silakan masuk kembali.");
      const payload = { ...form, role: officerForm ? "petugas" : "warga" };
      if (!payload.password) delete payload.password;
      const response = await fetch(editing ? `${API_BASE_URL}/users/${id}` : `${API_BASE_URL}/users`, {
        method: editing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.message || "Gagal menambahkan warga.");
      setMessage({ type: "success", text: editing ? "Data warga berhasil diperbarui." : "Warga berhasil ditambahkan." });
      showToast(editing ? "Data berhasil diperbarui." : officerForm ? "Petugas berhasil ditambahkan." : "Pengguna berhasil ditambahkan.");
      window.setTimeout(() => navigate(officerForm ? "/admin/petugas" : "/admin/pengguna"), 700);
    } catch (error) {
      setMessage({ type: "error", text: error.message });
      showToast(error.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-page reports-page user-page">
      <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />
      <div className="admin-content">
        <AdminTopbar setOpen={setSidebarOpen} />
        <main className="admin-main admin-report-form-main">
          <div className="admin-report-form-heading">
            <div>
              <h1>{editing ? "Edit Pengguna" : officerForm ? "Tambah Petugas" : "Tambah Pengguna"}</h1>
              <p>{editing ? "Perbarui data akun, kontak, dan wilayah warga." : officerForm ? "Tambahkan akun petugas baru ke dalam sistem pelayanan desa." : "Tambahkan akun warga baru secara manual ke dalam database."}</p>
            </div>
          </div>
          <form className="admin-report-form-card" onSubmit={submit}>
            {message.text && (
              <div className={`admin-form-message ${message.type}`}>
                <CheckCircle2 size={15} /> {message.text}
              </div>
            )}
            <div className="admin-form-section-title">
              <span>01</span>
              <div>
                <h2>Data Akun Warga</h2>
                <p>Informasi login dan identitas utama warga.</p>
              </div>
            </div>
            <div className="admin-form-grid two-columns">
              <label className="admin-form-field">
                <span>
                  Nama Lengkap <b>*</b>
                </span>
                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  required
                  placeholder="Contoh: Budi Santoso"
                />
              </label>
              <label className="admin-form-field">
                <span>
                  Email <b>*</b>
                </span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={updateField}
                  required
                  placeholder="nama@email.com"
                />
              </label>
              <label className="admin-form-field">
                <span>
                  Password {editing ? "Baru" : "Awal"} {!editing && <b>*</b>}
                </span>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={updateField}
                  required={!editing}
                  minLength={editing && form.password ? 6 : undefined}
                  placeholder={editing ? "Kosongkan jika tidak diubah" : "Minimal 6 karakter"}
                />
              </label>
              <label className="admin-form-field">
                <span>
                  NIK <b>*</b>
                </span>
                <input
                  name="nik"
                  value={form.nik}
                  onChange={updateField}
                  required
                  inputMode="numeric"
                  minLength={16}
                  maxLength={16}
                  placeholder="16 digit NIK"
                />
                <small>{form.nik.length}/16 digit</small>
              </label>
            </div>
            <div className="admin-form-section-title">
              <span>02</span>
              <div>
                <h2>Kontak & Wilayah</h2>
                <p>Data domisili warga untuk kebutuhan pelayanan desa.</p>
              </div>
            </div>
            <div className="admin-form-grid two-columns">
              <label className="admin-form-field">
                <span>
                  No. WhatsApp <b>*</b>
                </span>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={updateField}
                  required
                  placeholder="08xxxxxxxxxx"
                />
              </label>
              <label className="admin-form-field">
                <span>
                  Dusun / Wilayah <b>*</b>
                </span>
                <select
                  name="wilayah_id"
                  value={form.wilayah_id}
                  onChange={updateField}
                  required
                  disabled={loadingOptions}
                >
                  <option value="">
                    {loadingOptions ? "Memuat wilayah..." : "Pilih dusun"}
                  </option>
                  {wilayahs.map((wilayah) => (
                    <option value={wilayah.id} key={wilayah.id}>
                      {wilayah.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-form-field">
                <span>RT</span>
                <input
                  name="rt"
                  value={form.rt}
                  onChange={updateField}
                  maxLength={3}
                  placeholder="001"
                />
              </label>
              <label className="admin-form-field">
                <span>RW</span>
                <input
                  name="rw"
                  value={form.rw}
                  onChange={updateField}
                  maxLength={3}
                  placeholder="001"
                />
              </label>
              <label className="admin-form-field">
                <span>Alamat Lengkap</span>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={updateField}
                  rows={4}
                  placeholder="Alamat rumah warga"
                />
              </label>
            </div>
            <div className="admin-form-actions">
              <Link to={officerForm ? "/admin/petugas" : "/admin/pengguna"} className="admin-form-cancel">
                Batal
              </Link>
              <button
                type="submit"
                className="admin-form-submit"
                disabled={submitting}
              >
                {submitting ? (
                  "Menyimpan..."
                ) : (
                  <>
                    <Save size={14} /> {editing ? "Simpan Perubahan" : "Simpan Pengguna"}
                  </>
                )}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
