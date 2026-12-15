import { Building2, Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";
const fallbackSettings = {
  village_name: "Desa Sukamaju Berseri",
  description:
    "Sistem saluran aspirasi dan pengaduan terintegrasi, transparan, dan terpercaya bagi kemajuan masyarakat desa.",
  admin_email: "aduan@sukamaju.desa.id",
  phone: "0812-3456-7890",
  address: "Jl. Raya Desa Sukamaju No. 12",
  weekday_hours: "Senin - Kamis: 08.00 - 15.30 WIB",
  friday_hours: "Jumat: 08.00 - 11.30 WIB",
  weekend_hours: "Sabtu - Minggu: Tutup (Online Aktif)",
};

export default function SiteFooter({ compact = false }) {
  const [settings, setSettings] = useState(fallbackSettings);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/settings`)
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => {
        if (active && body?.data) setSettings((current) => ({ ...current, ...body.data }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const phone = settings.phone?.replace(/\D/g, "");
  const phoneHref = phone ? `tel:${phone}` : undefined;
  const emailHref = settings.admin_email ? `mailto:${settings.admin_email}` : undefined;
  const contact = (
    <>
      <Phone size={12} /> <a href={phoneHref}>{settings.phone || "Nomor layanan belum diatur"}</a>
      <br />
      <Mail size={12} /> <a href={emailHref}>{settings.admin_email || "Email layanan belum diatur"}</a>
      <br />
      <MapPin size={12} /> {settings.address || "Alamat balai desa belum diatur"}
    </>
  );
  const hours = (
    <>
      {settings.weekday_hours}
      <br />
      {settings.friday_hours}
      <br />
      {settings.weekend_hours}
    </>
  );

  if (compact) {
    return (
      <footer className="form-footer">
        <div>
          <h3>
            <Building2 size={18} /> {settings.village_name}
          </h3>
          <p>{settings.description}</p>
        </div>
        <div>
          <h4>Layanan Aduan &amp; Kontak</h4>
          <p>{contact}</p>
        </div>
        <div>
          <h4>Jam Pelayanan Balai Desa</h4>
          <p>{hours}</p>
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
            Musrenbang &amp; Usulan
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer id="footer">
      <div className="footer-grid">
        <div>
          <a className="brand footer-brand" href="#top">
            <img className="admin-brand-logo" src="/logo/logo-pavo.png" alt="Pavo" />
          </a>
          <p>{settings.description}</p>
        </div>
        <div id="kontak-layanan" tabIndex={-1}>
          <h4>Layanan Aduan &amp; Kontak</h4>
          <p>{contact}</p>
        </div>
        <div>
          <h4>Jam Pelayanan Balai Desa</h4>
          <p>{hours}</p>
        </div>
        <div>
          <h4>Navigasi Cepat</h4>
          <p>
            Beranda Utama
            <br />
            Cara Lapor
            <br />
            Pantau Laporan
            <br />
            Tentang Kami
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© PAVO - 2026.</span>
        <span>Kebijakan Privasi &nbsp;&nbsp; Keterbukaan Informasi Publik</span>
      </div>
    </footer>
  );
}
