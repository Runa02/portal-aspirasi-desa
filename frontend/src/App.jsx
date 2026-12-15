import { useState } from "react";
import { BrowserRouter, Link, Route, Routes, useOutletContext } from "react-router-dom";
import {
  Bell,
  Bot,
  Building2,
  ChevronDown,
  CircleHelp,
  Clock3,
  FileText,
  Hammer,
  Headset,
  Heart,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { steps } from "./data/landingData.js";
import Icon from "./components/Icon.jsx";
import SiteNavbar from "./components/SiteNavbar.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import LatestReports from "./components/LatestReports.jsx";
import HomeHero from "./components/HomeHero.jsx";
import LandingFAQ from "./components/LandingFAQ.jsx";
import HomeStats from "./components/HomeStats.jsx";
import ReportFormPage from "./pages/ReportFormPage.jsx";

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="navbar">
      <a className="brand" href="#top">
        <span>Pavo</span>
        <small>Portal Aspirasi Warga</small>
      </a>
      <nav className={`nav-links ${menuOpen ? "is-open" : ""}`} aria-label="Navigasi utama">
        <a className="active" href="#top">
          Beranda
        </a>
        <a href="#cara">Cara Melapor</a>
        <a href="#laporan">Pantau Laporan</a>
        <a href="#aspirasi">Aspirasi Warga</a>
        <a href="#footer">Tentang Kami</a>
      </nav>
      <div className="nav-actions">
        <a className="button button-dark" href="#lapor">
          <Icon icon={Plus} size={14} /> Buat Laporan Baru
        </a>
        <button className="notification" aria-label="Notifikasi">
          <Icon icon={Bell} />
          <i />
        </button>
        <div className="profile">
          <span className="avatar">👤</span>
          <div>
            <b>Pak Joko</b>
            <small>Warga RW 03</small>
          </div>
          <Icon icon={ChevronDown} size={14} />
        </div>
      </div>
      <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Buka menu">
        {menuOpen ? <Icon icon={X} /> : <Icon icon={Menu} />}
      </button>
    </header>
  );
}

function Steps({ onOpenAssistant, assistantOpen }) {
  return (
    <section className="steps-section" id="cara">
      <div className="section-kicker">LANGKAH PRAKTIS</div>
      <h2>4 Langkah Mudah Pengaduan Warga</h2>
      <p className="section-intro">
        Proses penyampaian kendala dan usulan dirancang ramah bagi seluruh warga tanpa birokrasi rumit.
      </p>
      <div className="steps-grid">
        {steps.map(([title, text, note], i) => (
          <article className="step-card" key={title}>
            <div className={`step-number n${i + 1}`}>{i + 1}</div>
            <h3>{title}</h3>
            <p>{text}</p>
            <small>
              <Icon icon={i === 0 ? FileText : i === 1 ? Clock3 : i === 2 ? Hammer : ShieldCheck} size={11} /> {note}
            </small>
          </article>
        ))}
      </div>
      <aside className="steps-help" aria-label="Bantuan melapor">
        <article className="steps-help-card">
          <span className="steps-help-icon"><Bot size={21} aria-hidden="true" /></span>
          <h3>Butuh panduan melapor?</h3>
          <p>Tanyakan berbagai informasi mengenai pengaduan dan aspirasi melalui asisten virtual PAVO.</p>
          <button
            className="steps-help-action"
            type="button"
            onClick={onOpenAssistant}
            aria-expanded={assistantOpen}
            aria-controls={assistantOpen ? "pavo-chat-panel" : undefined}
          >
            Tanya PAVO Assistant
          </button>
        </article>
        <article className="steps-help-card steps-help-card--admin">
          <span className="steps-help-icon"><Headset size={21} aria-hidden="true" /></span>
          <h3>Butuh bantuan langsung?</h3>
          <p>Hubungi petugas pelayanan apabila Anda mengalami kendala atau membutuhkan bantuan lebih lanjut.</p>
          <a className="steps-help-action" href="#kontak-layanan">Hubungi Admin</a>
        </article>
      </aside>
    </section>
  );
}

function Footer() {
  return (
    <footer id="footer">
      <div className="footer-grid">
        <div>
          <a className="brand footer-brand" href="#top">
            <span>
              <Building2 size={15} /> PAVO
            </span>
          </a>
          <p>
            Sistem saluran aspirasi dan pengaduan terintegrasi, transparan, dan terpercaya bagi kemajuan masyarakat
            rukun dan pedukuhan se-Desa Sukamaju.
          </p>
        </div>
        <div>
          <h4>Layanan Aduan & Kontak</h4>
          <p>
            <Phone size={12} /> 0812-3456-7890
            <br />
            <Mail size={12} /> aduan@sukamaju.desa.id
            <br />
            <MapPin size={12} /> Jl. Raya Desa Sukamaju No. 12
          </p>
        </div>
        <div>
          <h4>Jam Pelayanan Balai Desa</h4>
          <p>
            Senin - Kamis: &nbsp;08.00 - 15.30 WIB
            <br />
            Jumat: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;08.00 - 11.30 WIB
            <br />
            Sabtu - Minggu: Tutup (Online Aktif)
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
      </div>
      <div className="footer-bottom">
        <span>© PAVO - 2026.</span>
        <span>Kebijakan Privasi &nbsp;&nbsp; Keterbukaan Informasi Publik</span>
      </div>
    </footer>
  );
}

export default function App() {
  const { assistantOpen, openAssistant } = useOutletContext();
  return (
    <div className="site-shell">
      <SiteNavbar />
      <main id="top">
        <HomeHero />
        <HomeStats />
        <Steps onOpenAssistant={openAssistant} assistantOpen={assistantOpen} />
        <LatestReports type="pengaduan" />
        <LatestReports type="aspirasi" />
        <LandingFAQ onOpenAssistant={openAssistant} assistantOpen={assistantOpen} />
      </main>
      <SiteFooter />
    </div>
  );
}
