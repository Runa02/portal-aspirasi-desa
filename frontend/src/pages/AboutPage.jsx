import {
  ArrowUpRight, Building2, ClipboardCheck, Clock3, FileCheck2, HardHat,
  Headset, Landmark, Mail, MapPin, MessageCircle, ShieldCheck,
} from "lucide-react";
import { useEffect } from "react";
import SiteNavbar from "../components/SiteNavbar.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import "./AboutPage.css";

const commitments = [
  { title: "Transparansi", description: "Warga bisa memantau status pengaduan dan aspirasi melalui nomor tiket laporan.", Icon: ShieldCheck },
  { title: "Tindak Lanjut", description: "Petugas memeriksa laporan yang masuk dan memperbarui status sesuai perkembangan penanganannya.", Icon: Clock3 },
  { title: "Bantuan Langsung", description: "Petugas pelayanan membantu warga memahami alur pengaduan dan menyampaikan usulan untuk desa.", Icon: Headset },
];

const team = [
  { title: "Kepala Desa", description: "Mengarahkan pelayanan desa dan mengawasi tindak lanjut pengaduan serta aspirasi warga.", Icon: Landmark },
  { title: "Sekretaris Desa", description: "Mengoordinasikan administrasi, verifikasi laporan, dan komunikasi antarpetugas.", Icon: ClipboardCheck },
  { title: "Petugas Lapangan", description: "Memeriksa kondisi di lokasi dan membantu pelaksanaan tindak lanjut laporan.", Icon: HardHat },
  { title: "Petugas Pelayanan", description: "Membantu warga menyampaikan laporan dan memahami perkembangan penanganannya.", Icon: Headset },
];

const address = import.meta.env.VITE_VILLAGE_ADDRESS?.trim();
const email = import.meta.env.VITE_VILLAGE_EMAIL?.trim();
const whatsapp = import.meta.env.VITE_VILLAGE_WHATSAPP?.trim().replace(/\D/g, "");
const whatsappUrl = /^62\d{8,13}$/.test(whatsapp ?? "") ? `https://wa.me/${whatsapp}` : null;

function getOfficeMap() {
  const latitude = import.meta.env.VITE_VILLAGE_LATITUDE?.trim();
  const longitude = import.meta.env.VITE_VILLAGE_LONGITUDE?.trim();
  if (!latitude || !longitude) return null;
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return null;

  const params = new URLSearchParams({
    bbox: [lon - 0.01, lat - 0.007, lon + 0.01, lat + 0.007].join(","),
    layer: "mapnik",
    marker: `${lat},${lon}`,
  });
  return {
    embed: `https://www.openstreetmap.org/export/embed.html?${params}`,
    link: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`,
  };
}

const officeMap = getOfficeMap();

function OfficeContact() {
  return (
    <section className="about-section about-section--tinted" aria-labelledby="about-contact">
      <div className="about-container">
        <h2 id="about-contact">Kantor &amp; Kontak Balai Desa</h2>
        <p className="about-intro">Informasi layanan dan lokasi Balai Desa Sukamaju Berseri.</p>

        <div className="about-contact-grid">
          <article className="about-card about-contact-card">
            <header className="about-contact-heading">
              <span className="about-icon"><Building2 size={19} aria-hidden="true" /></span>
              <div>
                <h3>Balai Desa</h3>
                <p>Desa Sukamaju Berseri</p>
              </div>
            </header>
            <dl className="about-contact-list">
              <div>
                <dt><MapPin size={15} aria-hidden="true" /> Alamat Kantor</dt>
                <dd>{address || "Alamat kantor belum ditampilkan."}</dd>
              </div>
              <div>
                <dt><Clock3 size={15} aria-hidden="true" /> Jam Pelayanan</dt>
                <dd>Senin–Kamis 08.00–15.30 WIB<br />Jumat 08.00–11.30 WIB</dd>
              </div>
              {whatsappUrl && (
                <div>
                  <dt><MessageCircle size={15} aria-hidden="true" /> WhatsApp Layanan</dt>
                  <dd>+{whatsapp}</dd>
                </div>
              )}
              {email && (
                <div>
                  <dt><Mail size={15} aria-hidden="true" /> Email Layanan</dt>
                  <dd><a href={`mailto:${email}`}>{email}</a></dd>
                </div>
              )}
            </dl>
            {whatsappUrl ? (
              <a className="button button-dark about-contact-action" href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={15} aria-hidden="true" /> Hubungi WhatsApp Layanan
              </a>
            ) : (
              <a className="button button-dark about-contact-action" href="/#cara">
                <FileCheck2 size={15} aria-hidden="true" /> Lihat Cara Melapor
              </a>
            )}
          </article>

          {officeMap ? (
            <div className="about-card about-map">
              <iframe src={officeMap.embed} title="Peta lokasi Balai Desa Sukamaju Berseri" loading="lazy" />
              <a href={officeMap.link} target="_blank" rel="noopener noreferrer">
                Buka peta lokasi <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          ) : (
            <div className="about-card about-map-placeholder">
              <span className="about-icon"><MapPin size={23} aria-hidden="true" /></span>
              <h3>Lokasi Balai Desa</h3>
              <p>Lokasi kantor di peta belum ditampilkan.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default function AboutPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  return (
    <div className="site-shell about-page">
      <SiteNavbar />
      <main id="top">
        <section className="about-section about-hero" aria-labelledby="about-title">
          <div className="about-container">
            <h1 id="about-title">Tentang PAVO</h1>
            <p>Portal Aspirasi Desa membantu warga Desa Sukamaju Berseri menyampaikan pengaduan, mengusulkan ide, dan memantau perkembangannya.</p>
          </div>
        </section>

        <section className="about-section about-section--tinted" aria-labelledby="about-commitments">
          <div className="about-container">
            <header className="about-centered">
              <h2 id="about-commitments">Tujuan &amp; Komitmen Layanan</h2>
              <p className="about-intro">Komitmen PAVO dalam mendengarkan dan melayani warga desa.</p>
            </header>
            <div className="about-commitment-grid">
              {commitments.map(({ title, description, Icon }) => (
                <article className="about-card about-commitment" key={title}>
                  <span className="about-icon"><Icon size={18} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-section" aria-labelledby="about-team">
          <div className="about-container">
            <h2 id="about-team">Pengelola Layanan</h2>
            <p className="about-intro">Peran petugas desa dalam menerima, memeriksa, dan menindaklanjuti laporan warga.</p>
            <div className="about-team-grid">
              {team.map(({ title, description, Icon }) => (
                <article className="about-card about-team-card" key={title}>
                  <div className="about-team-illustration">
                    <Icon size={40} aria-hidden="true" />
                  </div>
                  <div className="about-team-copy">
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <OfficeContact />
      </main>
      <SiteFooter />
    </div>
  );
}
