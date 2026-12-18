import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ConfirmModal from "../components/ConfirmModal.jsx";
import { useToast } from "../components/Toast.jsx";
import "./RegisterPage.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";
const initialForm = {
  name: "",
  email: "",
  nik: "",
  phone: "",
  wilayah_id: "",
  rt: "",
  rw: "",
  password: "",
  confirmPassword: "",
  agreement: false,
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [wilayahs, setWilayahs] = useState([]);
  const [visibility, setVisibility] = useState({ password: false, confirmPassword: false });
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/users/options`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Gagal mengambil daftar wilayah.");
        return body;
      })
      .then((body) => setWilayahs(body.wilayahs || []))
      .catch((error) => setStatus({ type: "error", message: error.message }))
      .finally(() => setOptionsLoading(false));
  }, []);

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const nik = form.nik.replace(/\D/g, "");
    const phone = form.phone.replace(/\D/g, "");
    if (nik.length !== 16) return setStatus({ type: "error", message: "NIK harus terdiri dari 16 angka." });
    if (phone.length < 8 || phone.length > 15)
      return setStatus({ type: "error", message: "Nomor WhatsApp tidak valid." });
    if (form.password.length < 6) return setStatus({ type: "error", message: "Kata sandi minimal 6 karakter." });
    if (form.password !== form.confirmPassword)
      return setStatus({ type: "error", message: "Konfirmasi kata sandi belum sama." });
    if (!form.wilayah_id) return setStatus({ type: "error", message: "Pilih dusun atau lingkungan tempat tinggal." });
    if (!form.agreement) return setStatus({ type: "error", message: "Setujui pernyataan data terlebih dahulu." });

    setStatus({ type: "", message: "" });
    setConfirmOpen(true);
  };

  const confirmRegistration = async () => {
    const nik = form.nik.replace(/\D/g, "");
    const phone = form.phone.replace(/\D/g, "");
    setConfirmOpen(false);
    setLoading(true);
    setStatus({ type: "", message: "" });
    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          nik,
          phone,
          wilayah_id: Number(form.wilayah_id),
          rt: form.rt.trim(),
          rw: form.rw.trim(),
          password: form.password,
          role: "warga",
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Pendaftaran gagal.");
      showToast("Akun berhasil dibuat. Mengarahkan ke halaman login.");
      window.setTimeout(() => {
        navigate("/login", { replace: true });
      }, 700);
    } catch (error) {
      setStatus({ type: "error", message: error.message || "Tidak dapat terhubung ke server." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <section className="register-card" aria-labelledby="register-title">
        <header className="register-heading">
          <Link className="register-back" to="/login">
            ← Kembali ke login
          </Link>
          <h1 id="register-title">Daftar Akun Warga PAVO</h1>
          <p>
            Daftarkan diri Anda untuk menyampaikan aduan, memantau tindak lanjut perbaikan fasilitas desa, dan ikut
            musyawarah warga secara transparan.
          </p>
        </header>

        <div className="register-notice">
          <ShieldCheck size={17} />
          <div>
            <b>Keamanan Data Warga Dijamin</b>
            <span>NIK dan kontak hanya digunakan untuk kebutuhan layanan PAVO.</span>
          </div>
        </div>

        <form className="register-form" onSubmit={submit}>
          <div className="register-form-grid">
            <label className="register-field register-field-wide">
              <b>
                Nomor Induk Kependudukan (NIK) <i>*</i>
              </b>
              <span>
                <UsersRound size={15} />
                <input
                  name="nik"
                  value={form.nik}
                  onChange={update}
                  inputMode="numeric"
                  maxLength={16}
                  placeholder="16 digit angka sesuai KTP / Kartu Keluarga"
                  required
                />
              </span>
              <small>Isi sesuai KTP atau Kartu Keluarga Anda.</small>
            </label>
            <label className="register-field register-field-wide">
              <b>
                Nama Lengkap <i>*</i>
              </b>
              <span>
                <UserRound size={15} />
                <input
                  name="name"
                  value={form.name}
                  onChange={update}
                  maxLength={120}
                  placeholder="Contoh: Budi Santoso"
                  required
                />
              </span>
            </label>
            <label className="register-field register-field-wide">
              <b>
                Email Aktif <i>*</i>
              </b>
              <span>
                <MessageCircle size={15} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={update}
                  placeholder="nama@email.com"
                  required
                />
              </span>
            </label>
            <label className="register-field register-field-wide">
              <b>
                Nomor WhatsApp / HP Aktif <i>*</i>
              </b>
              <span>
                <Phone size={15} />
                <input
                  name="phone"
                  value={form.phone}
                  onChange={update}
                  inputMode="tel"
                  maxLength={20}
                  placeholder="0812-3456-7890"
                  required
                />
              </span>
            </label>
            <label className="register-field">
              <b>
                Pilih Dusun Tempat Tinggal <i>*</i>
              </b>
              <span>
                <MapPin size={15} />
                <select
                  name="wilayah_id"
                  value={form.wilayah_id}
                  onChange={update}
                  disabled={optionsLoading}
                  required
                >
                  <option value="">{optionsLoading ? "Memuat wilayah..." : "Pilih Dusun / Lingkungan"}</option>
                  {wilayahs.map((wilayah) => (
                    <option key={wilayah.id} value={wilayah.id}>
                      {wilayah.name}
                    </option>
                  ))}
                </select>
              </span>
            </label>
            <label className="register-field">
              <b>Nomor RT</b>
              <span>
                <input
                  name="rt"
                  value={form.rt}
                  onChange={update}
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="Contoh: 03"
                />
              </span>
            </label>
            <label className="register-field register-field-wide">
              <b>
                Kata Sandi <i>*</i>
              </b>
              <span>
                <LockKeyhole size={15} />
                <input
                  name="password"
                  value={form.password}
                  onChange={update}
                  type={visibility.password ? "text" : "password"}
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  required
                />
                <button
                  type="button"
                  onClick={() => setVisibility((current) => ({ ...current, password: !current.password }))}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  {visibility.password ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </span>
            </label>
            <label className="register-field register-field-wide">
              <b>
                Konfirmasi Kata Sandi <i>*</i>
              </b>
              <span>
                <LockKeyhole size={15} />
                <input
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={update}
                  type={visibility.confirmPassword ? "text" : "password"}
                  minLength={6}
                  placeholder="Ketik ulang kata sandi"
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setVisibility((current) => ({ ...current, confirmPassword: !current.confirmPassword }))
                  }
                  aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
                >
                  {visibility.confirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </span>
            </label>
          </div>

          <label className="register-agreement">
            <input type="checkbox" name="agreement" checked={form.agreement} onChange={update} />
            <span>
              Saya menyetujui bahwa data yang diisi adalah benar dan bersedia menjaga etika dalam beraspirasi.
            </span>
          </label>
          {status.message && (
            <p className={`register-status ${status.type}`} role="alert">
              {status.message}
            </p>
          )}
          <button className="register-submit" type="submit" disabled={loading}>
            {loading ? (
              "Mendaftarkan akun..."
            ) : (
              <>
                <CheckCircle2 size={15} /> Daftar Akun Sekarang
              </>
            )}
          </button>
        </form>

        <div className="register-login-link">
          Sudah punya akun sebelumnya? <Link to="/login">Masuk di sini</Link>
        </div>
      </section>
      <aside className="register-help">
        <MessageCircle size={19} />
        <div>
          <b>Perlu Bantuan Pendaftaran Langsung?</b>
          <p>Kunjungi Meja Layanan Balai Desa atau hubungi petugas pelayanan desa untuk dibantu.</p>
        </div>
      </aside>
      <ConfirmModal
        open={confirmOpen}
        title="Apakah Anda yakin ingin melanjutkan?"
        message="Setelah akun berhasil didaftarkan, petugas akan memeriksa data Anda. Jika valid, Anda akan dihubungi melalui WhatsApp bahwa akun sudah bisa digunakan."
        confirmText="Daftar"
        loading={loading}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmRegistration}
      />
    </main>
  );
}
