import { useEffect, useState } from "react";
import { Building2, Clock3, Globe2, Mail, MapPin, Phone, Save } from "lucide-react";
import { useToast } from "../../../components/Toast.jsx";
import { readSession } from "../../../session.js";
import "./settings.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";
const emptySettings = {
  village_name: "",
  description: "",
  admin_email: "",
  phone: "",
  whatsapp: "",
  address: "",
  weekday_hours: "",
  friday_hours: "",
  weekend_hours: "",
};

function Field({ label, name, value, onChange, icon: Icon, ...props }) {
  return (
    <label className="settings-field">
      <span>{label}</span>
      <div className="settings-input-wrap">
        <Icon size={17} aria-hidden="true" />
        <input name={name} value={value ?? ""} onChange={onChange} {...props} />
      </div>
    </label>
  );
}

export default function SettingsPage() {
  const [form, setForm] = useState(emptySettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    fetch(`${API_BASE_URL}/settings`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Gagal mengambil pengaturan.");
        return body;
      })
      .then((body) => setForm({ ...emptySettings, ...(body.data || {}) }))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const session = readSession();
      const response = await fetch(`${API_BASE_URL}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.token || ""}` },
        body: JSON.stringify(form),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Gagal menyimpan pengaturan.");
      setForm({ ...emptySettings, ...(body.data || {}) });
      showToast("Pengaturan website berhasil disimpan.");
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <main className="admin-main site-settings-page">
        <p className="settings-message">Memuat pengaturan website...</p>
      </main>
    );

  return (
    <main className="admin-main site-settings-page">
      <header className="settings-heading">
        <div>
          <h1>Pengaturan Sistem</h1>
          <p>Atur informasi desa yang akan ditampilkan pada footer dan halaman publik PAVO.</p>
        </div>
      </header>

      {error && (
        <div className="settings-alert" role="alert">
          {error}
        </div>
      )}

      <form className="settings-form" onSubmit={submit}>
        <section className="settings-card">
          <div className="settings-card-heading">
            <span className="settings-card-icon">
              <Building2 size={19} />
            </span>
            <div>
              <h2>Identitas Desa</h2>
              <p>Informasi utama yang dikenali warga pada website.</p>
            </div>
          </div>
          <div className="settings-grid">
            <Field
              label="Nama desa / instansi"
              name="village_name"
              value={form.village_name}
              onChange={update}
              icon={Building2}
              required
              maxLength={160}
            />
            <Field
              label="Email admin layanan"
              name="admin_email"
              value={form.admin_email}
              onChange={update}
              icon={Mail}
              type="email"
              maxLength={180}
              placeholder="admin@desa.id"
            />
          </div>
          <label className="settings-field settings-field-full">
            <span>Deskripsi layanan</span>
            <textarea
              name="description"
              value={form.description ?? ""}
              onChange={update}
              rows={3}
              maxLength={1000}
              placeholder="Deskripsi singkat layanan PAVO"
            />
          </label>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <span className="settings-card-icon">
              <Phone size={19} />
            </span>
            <div>
              <h2>Kontak Balai Desa</h2>
              <p>Kontak ini digunakan pada footer dan halaman informasi publik.</p>
            </div>
          </div>
          <div className="settings-grid">
            <Field
              label="Nomor telepon"
              name="phone"
              value={form.phone}
              onChange={update}
              icon={Phone}
              maxLength={25}
              placeholder="0812-3456-7890"
            />
            <Field
              label="Nomor WhatsApp layanan"
              name="whatsapp"
              value={form.whatsapp}
              onChange={update}
              icon={Phone}
              maxLength={25}
              placeholder="6281234567890"
            />
          </div>
          <label className="settings-field settings-field-full">
            <span>Alamat balai desa</span>
            <div className="settings-input-wrap settings-textarea-wrap">
              <MapPin size={17} />
              <textarea
                name="address"
                value={form.address ?? ""}
                onChange={update}
                rows={2}
                maxLength={1000}
                placeholder="Jl. Raya Desa Sukamaju No. 12"
              />
            </div>
          </label>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <span className="settings-card-icon">
              <Clock3 size={19} />
            </span>
            <div>
              <h2>Jam Pelayanan</h2>
              <p>Atur teks jam pelayanan yang tampil pada informasi publik.</p>
            </div>
          </div>
          <div className="settings-grid settings-grid-three">
            <Field
              label="Senin - Kamis"
              name="weekday_hours"
              value={form.weekday_hours}
              onChange={update}
              icon={Clock3}
              maxLength={120}
            />
            <Field
              label="Jumat"
              name="friday_hours"
              value={form.friday_hours}
              onChange={update}
              icon={Clock3}
              maxLength={120}
            />
            <Field
              label="Sabtu - Minggu"
              name="weekend_hours"
              value={form.weekend_hours}
              onChange={update}
              icon={Clock3}
              maxLength={120}
            />
          </div>
        </section>

        <div className="settings-actions">
          <button className="settings-save-button" type="submit" disabled={saving}>
            <Save size={16} /> {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </form>
    </main>
  );
}
