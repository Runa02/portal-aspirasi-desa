import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import "./HomeHero.css";

const backgrounds = [
  "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2000&q=85",
  "https://images.unsplash.com/photo-1711948699135-779c6ba1f805?auto=format&fit=crop&w=2000&q=80",
  "https://images.unsplash.com/photo-1564869115811-96da66f0557f?auto=format&fit=crop&w=2000&q=80",
];

export default function HomeHero() {
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState([0]);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || loaded.length < 2) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActive(loaded[(loaded.indexOf(active) + 1) % loaded.length]);
      }
    }, 8000);
    return () => window.clearInterval(timer);
  }, [active, loaded, reducedMotion]);

  const move = (offset) => {
    const next = (loaded.indexOf(active) + offset + loaded.length) % loaded.length;
    setActive(loaded[next]);
  };

  const markLoaded = (index) => {
    setLoaded((current) => current.includes(index) ? current : [...current, index].sort((a, b) => a - b));
  };

  return (
    <section className="hero home-carousel" aria-labelledby="home-hero-title">
      <div className="home-carousel-backgrounds" aria-hidden="true">
        {backgrounds.map((src, index) => (
          <img
            key={src}
            className={index === active ? "is-active" : undefined}
            src={src}
            alt=""
            fetchPriority={index === 0 ? "high" : "low"}
            onLoad={() => markLoaded(index)}
          />
        ))}
      </div>

      <div className="hero-content">
        <h1 id="home-hero-title">
          Suara Warga,<br />
          <em>Langkah Nyata</em> untuk Desa
        </h1>
        <p>
          Sampaikan aspirasi pembangunan dan pengaduan fasilitas lingkungan Anda dengan mudah, aman, dan transparan.
          Bersama wujudkan desa yang maju, tanggap, dan berdaya.
        </p>
        <div className="hero-buttons">
          <Link className="button button-primary" to="/lapor">
            <FileText size={14} aria-hidden="true" /> Buat Laporan Sekarang
          </Link>
          <a className="button button-outline" href="#cara">
            <Clock3 size={14} aria-hidden="true" /> Lihat Alur Kerja &amp; Verifikasi
          </a>
        </div>
      </div>

      {loaded.length > 1 && (
        <div className="home-carousel-controls" aria-label="Ganti foto latar" role="group">
          <button type="button" onClick={() => move(-1)} aria-label="Foto sebelumnya"><ChevronLeft size={19} /></button>
          {loaded.map((index) => (
            <button
              key={index}
              className="home-carousel-dot"
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Foto latar ${index + 1}`}
              aria-current={active === index ? "true" : undefined}
            />
          ))}
          <button type="button" onClick={() => move(1)} aria-label="Foto berikutnya"><ChevronRight size={19} /></button>
        </div>
      )}
    </section>
  );
}
