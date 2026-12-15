import { Check, Inbox, Lightbulb, Settings } from "lucide-react";
import { useEffect, useState } from "react";

const reportsUrl = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
const number = new Intl.NumberFormat("id-ID");
const percent = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 1 });
const types = ["pengaduan", "aspirasi"];

async function fetchCounts(type, signal) {
  const response = await fetch(`${reportsUrl}/counts?report_type=${type}`, { signal });
  if (!response.ok) throw new Error("Statistik tidak tersedia.");
  const { data } = await response.json();
  const fields = type === "aspirasi" ? ["total_pengaduan"] : ["total_pengaduan", "sedang_diproses", "selesai"];
  if (!fields.every((field) => Number.isInteger(data?.[field]) && data[field] >= 0)) {
    throw new Error("Statistik tidak tersedia.");
  }
  return data;
}

export default function HomeStats() {
  const [counts, setCounts] = useState({});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    for (const type of types) {
      fetchCounts(type, controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setCounts((current) => ({ ...current, [type]: data }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setErrors((current) => ({ ...current, [type]: true }));
        });
    }
    return () => controller.abort();
  }, []);

  const complaints = counts.pengaduan;
  const completionNote = complaints?.total_pengaduan
    ? `${percent.format(complaints.selesai / complaints.total_pengaduan)} dari seluruh pengaduan`
    : "Pengaduan yang sudah selesai";
  const cards = [
    { label: "Total Pengaduan Warga", type: "pengaduan", field: "total_pengaduan", note: "Seluruh pengaduan tercatat", Icon: Inbox },
    { label: "Sedang Ditindaklanjuti", type: "pengaduan", field: "sedang_diproses", note: "Pengaduan dalam penanganan", Icon: Settings, tone: "amber" },
    { label: "Selesai Ditangani", type: "pengaduan", field: "selesai", note: completionNote, Icon: Check },
    { label: "Aspirasi Terkumpul", type: "aspirasi", field: "total_pengaduan", note: "Seluruh aspirasi tercatat", Icon: Lightbulb },
  ];

  return (
    <section className="stats-section" id="aspirasi" aria-labelledby="home-stats-title">
      <div className="section-kicker">TRANSPARANSI KINERJA PUBLIK</div>
      <div className="section-heading split">
        <h2 id="home-stats-title">Capaian Aspirasi &amp; Penanganan</h2>
      </div>
      <div className="stat-grid">
        {cards.map(({ label, type, field, note, Icon, tone }) => {
          const data = counts[type];
          return (
            <article className="stat-card" key={label}>
              <div className="stat-top">
                <span>{label}</span>
                <i className={tone ?? "mint"}><Icon size={15} aria-hidden="true" /></i>
              </div>
              <strong className={tone === "amber" ? "orange-number" : undefined}>
                {data ? number.format(data[field]) : "—"}
              </strong>
              <small>{data ? note : errors[type] ? "Data belum tersedia" : "Memuat data…"}</small>
            </article>
          );
        })}
      </div>
    </section>
  );
}
