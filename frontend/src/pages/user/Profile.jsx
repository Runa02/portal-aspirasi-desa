import { IdCard, Mail, MapPin, Pencil, Phone, Save, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useToast } from "../../components/Toast.jsx";
import "./Dashboard.css";
import "./Profile.css";

const reportsUrl = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
const apiBase = (import.meta.env.VITE_API_BASE_URL ?? reportsUrl.replace(/\/reports$/, "")).replace(/\/$/, "");
const fields = [
  { key: "name", label: "Nama lengkap", maxLength: 120, autoComplete: "name" },
  { key: "email", label: "Email", type: "email", maxLength: 180, autoComplete: "email" },
  { key: "phone", label: "No. WhatsApp", type: "tel", maxLength: 25, autoComplete: "tel" },
  { key: "rt", label: "RT", maxLength: 3, inputMode: "numeric", pattern: "[0-9]{1,3}", optional: true },
  { key: "rw", label: "RW", maxLength: 3, inputMode: "numeric", pattern: "[0-9]{1,3}", optional: true },
];
const normalizePhone = (value) => (value || "").replace(/\D/g, "");

function editFields(profile) {
  return {
    name: profile.name || "",
    email: profile.email || "",
    phone: profile.phone || "",
    wilayah_id: String(profile.wilayah_id ?? ""),
    rt: profile.rt || "",
    rw: profile.rw || "",
    address: profile.address || "",
    current_password: "",
  };
}

async function readResponse(response, message) {
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || message);
  return result;
}

export default function UserProfile() {
  const { user, token, syncProfile } = useOutletContext();
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [areas, setAreas] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [areaError, setAreaError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);
  const saveLock = useRef(false);
  const editing = form !== null;
  const identityChanged = editing && (
    form.email.trim().toLowerCase() !== profile.email.toLowerCase() ||
    normalizePhone(form.phone) !== normalizePhone(profile.phone)
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoadError("");
    fetch(`${apiBase}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((response) => readResponse(response, "Gagal memuat profil."))
      .then(({ data }) => {
        if (!controller.signal.aborted) setProfile(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, [token, retry]);

  useEffect(() => {
    if (!editing || areas) return;
    const controller = new AbortController();
    setAreaError("");
    fetch(`${apiBase}/users/options`, { signal: controller.signal })
      .then((response) => readResponse(response, "Gagal memuat pilihan wilayah."))
      .then(({ wilayahs }) => {
        if (!controller.signal.aborted) setAreas(wilayahs || []);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setAreaError(error.message);
      });
    return () => controller.abort();
  }, [editing, areas]);

  const change = ({ target }) => {
    const { name, value } = target;
    setForm((current) => ({ ...current, [name]: value }));
    setSaveError("");
  };

  async function save(event) {
    event.preventDefault();
    if (saveLock.current || !areas) return;
    saveLock.current = true;
    setSaving(true);
    setSaveError("");
    try {
      const { current_password, ...details } = form;
      const payload = identityChanged ? { ...details, current_password } : details;
      const response = await fetch(`${apiBase}/users/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const { data } = await readResponse(response, "Perubahan profil gagal disimpan.");
      setProfile(data);
      syncProfile(data);
      setForm(null);
      showToast("Profil berhasil diperbarui.");
    } catch (error) {
      setSaveError(error.message);
      setForm((current) => ({ ...current, current_password: "" }));
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  return (
    <main className="admin-main user-dashboard-main resident-profile">
      <section className="user-profile-card">
        <div className="user-profile-avatar"><UserRound size={30} aria-hidden="true" /></div>
        <div>
          <small>PROFIL WARGA</small>
          <h1>{profile?.name || user.name || "Warga"}</h1>
          <p>Informasi akun yang digunakan untuk menyampaikan laporan.</p>
        </div>
        {profile && !editing && (
          <button className="user-primary-action resident-profile-edit" type="button" onClick={() => setForm(editFields(profile))}>
            <Pencil size={15} aria-hidden="true" /> Edit Profil
          </button>
        )}
      </section>

      {loadError && (
        <div className="resident-profile-panel">
          <p role="alert">{loadError}</p>
          <button className="resident-profile-cancel" type="button" onClick={() => setRetry((current) => current + 1)}>Coba lagi</button>
        </div>
      )}
      {!profile && !loadError && <p role="status">Memuat profil…</p>}
      {profile && !editing && (
        <section className="user-profile-info" aria-label="Informasi profil">
          <div><UserRound size={17} /><span>Nama lengkap<b>{profile.name}</b></span></div>
          <div><Mail size={17} /><span>Email<b>{profile.email}</b></span></div>
          <div><Phone size={17} /><span>No. WhatsApp<b>{profile.phone || "Belum diisi"}</b></span></div>
          <div><IdCard size={17} /><span>NIK<b>{profile.nik ? `•••• •••• •••• ${profile.nik.slice(-4)}` : "Belum diisi"}</b></span></div>
          <div><MapPin size={17} /><span>Wilayah<b>{[profile.wilayah, profile.rt && `RT ${profile.rt}`, profile.rw && `RW ${profile.rw}`].filter(Boolean).join(" · ") || "Belum diisi"}</b></span></div>
          <div><MapPin size={17} /><span>Alamat<b>{profile.address || "Belum diisi"}</b></span></div>
        </section>
      )}

      {editing && (
        <form className="resident-profile-panel" onSubmit={save}>
          <h2>Edit Profil</h2>
          <fieldset className="resident-profile-fields" disabled={saving}>
            {fields.slice(0, 3).map(({ key, label, ...inputProps }) => (
              <label key={key}>
                {label}
                <input {...inputProps} name={key} value={form[key]} onChange={change} required />
              </label>
            ))}
            <label>
              Wilayah
              <select name="wilayah_id" value={form.wilayah_id} onChange={change} disabled={!areas} required>
                <option value="">{areas ? "Pilih wilayah" : "Wilayah belum tersedia"}</option>
                {areas?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            {fields.slice(3).map(({ key, label, optional, ...inputProps }) => (
              <label key={key}>
                {label}
                <input {...inputProps} name={key} value={form[key]} onChange={change} required={!optional} />
              </label>
            ))}
            <label className="resident-profile-wide">
              Alamat
              <textarea name="address" value={form.address} onChange={change} maxLength={1000} rows={3} autoComplete="street-address" />
            </label>
            {identityChanged && (
              <label className="resident-profile-wide">
                Kata sandi saat ini
                <input type="password" name="current_password" value={form.current_password} onChange={change} autoComplete="current-password" required />
                <small>Masukkan kata sandi untuk mengonfirmasi perubahan email atau nomor WhatsApp.</small>
              </label>
            )}
          </fieldset>
          {(saveError || areaError) && <p className="resident-profile-error" role="alert">{saveError || areaError}</p>}
          <div className="resident-profile-actions">
            <button className="resident-profile-cancel" type="button" disabled={saving} onClick={() => { setForm(null); setSaveError(""); }}>Batal</button>
            <button className="user-primary-action" type="submit" disabled={saving || !areas}>
              <Save size={15} aria-hidden="true" /> {saving ? "Menyimpan…" : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
