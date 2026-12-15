import {
  Activity,
  AlertCircle,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  CircleUserRound,
  ClipboardCheck,
  FileText,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import Icon from "../../components/Icon.jsx";
import { useNavigate } from "react-router-dom";

const kpis = [
  ["TOTAL PENGADUAN", "1.428", "+12.4%", "Stabil vs bulan lalu", FileText, "green"],
  ["PERLU VERIFIKASI SEGERA", "14", "SLA < 24 Jam", "4 Prioritas Mendesak", AlertCircle, "orange"],
  ["SEDANG DIKERJAKAN", "34", "Dalam Pengerjaan", "8 Tim PUPR/Kesra", BriefcaseBusiness, "blue"],
  ["SELESAI DITUNTASKAN", "1.380", "96.8% Tuntas", "Kepuasan 4.8/5", ClipboardCheck, "mint"],
  ["RATA-RATA DURASI SLA", "2.3", "Hari", "Target SOP ≤ 3.0 Hari", Activity, "purple"],
];
const bars = [
  { month: "Mei (184)", received: 245, done: 205 },
  { month: "Jun (210)", received: 285, done: 252 },
  { month: "Jul (230)", received: 325, done: 296 },
  { month: "Agu (255)", received: 372, done: 333 },
  { month: "Sep (280)", received: 418, done: 390 },
  { month: "Okt (312)", received: 470, done: 425 },
];

function KpiCard({ data }) {
  const [label, value, tag, note, KpiIcon, tone] = data;
  return (
    <article className="admin-kpi">
      <div className="kpi-title">
        <span>{label}</span>
        <KpiIcon size={16} />
      </div>
      <strong>{value}</strong>
      <div className="kpi-note">
        <b className={tone}>{tag}</b>
        <span>{note}</span>
      </div>
    </article>
  );
}

function TrendChart({ bars = [] }) {
  const max = 500;
  return (
    <div className="trend-chart">
      <div className="chart-legend">
        <span>
          <i className="legend-received" /> Laporan Diterima
        </span>
        <span>
          <i className="legend-done" /> Laporan Selesai
        </span>
      </div>
      <div className="chart-grid">
        <div className="y-labels">
          <span>500</span>
          <span>400</span>
          <span>300</span>
          <span>200</span>
          <span>100</span>
          <span>0</span>
        </div>
        <div className="bars">
          {bars.map((bar) => (
            <div className="bar-group" key={bar.month}>
              <div className="bar-pair">
                <i style={{ height: `${(bar.received / max) * 100}%` }} title={`${bar.received} diterima`} />
                <i style={{ height: `${(bar.done / max) * 100}%` }} title={`${bar.done} selesai`} />
              </div>
              <small>{bar.month}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CategoryChart({ categories = [] }) {
  const total = categories.reduce((sum, item) => sum + Number(item.total || 0), 0);
  const top = categories[0];
  const colors = ["dot-infra", "dot-env", "dot-fasum", "dot-admin", "dot-extra", "dot-extra"];
  return (
    <div className="category-chart">
      <div className="donut">
        <div>
          <b>{top && total ? `${Math.round((top.total / total) * 100)}%` : "0%"}</b>
          <small>{top?.name?.toUpperCase() || "BELUM ADA DATA"}</small>
        </div>
      </div>
      <ul>
        {categories.map((category, index) => (
          <li key={category.name}>
            <i className={colors[index]} /> {category.name}{" "}
            <b>
              {total ? Math.round((category.total / total) * 100) : 0}%<small>({category.total})</small>
            </b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [dashboardError, setDashboardError] = useState("");
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports"}/dashboard-summary`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Gagal memuat dashboard.");
        return body;
      })
      .then((body) => setDashboard(body.data))
      .catch((error) => setDashboardError(error.message));
  }, []);
  const summary = dashboard?.kpis ?? { total: 0, waiting: 0, processing: 0, done: 0, avg_days: 0 };
  const dashboardBars = (dashboard?.trend ?? []).map((item) => ({
    month: item.month,
    received: Number(item.received),
    done: Number(item.done),
  }));
  const dashboardCategories = dashboard?.categories ?? [];
  const dashboardKpis = [
    [
      "TOTAL PENGADUAN",
      Number(summary.total).toLocaleString("id-ID"),
      "Data realtime",
      "Dari database laporan",
      FileText,
      "green",
    ],
    [
      "PERLU VERIFIKASI SEGERA",
      Number(summary.waiting).toLocaleString("id-ID"),
      "Status diajukan",
      "Menunggu tindakan",
      AlertCircle,
      "orange",
    ],
    [
      "SEDANG DIKERJAKAN",
      Number(summary.processing).toLocaleString("id-ID"),
      "Status diproses",
      "Dalam penanganan",
      BriefcaseBusiness,
      "blue",
    ],
    [
      "SELESAI DITUNTASKAN",
      Number(summary.done).toLocaleString("id-ID"),
      "Status selesai",
      "Laporan tertangani",
      ClipboardCheck,
      "mint",
    ],
    [
      "RATA-RATA DURASI SLA",
      Number(summary.avg_days).toFixed(1),
      "Hari",
      "Berdasarkan laporan selesai",
      Activity,
      "purple",
    ],
  ];
  return (
        <main className="admin-main">
          <div className="admin-eyebrow">
            <ShieldCheck size={14} /> PORTAL ADMINISTRASI DESA TERPADU
          </div>
          <div className="admin-heading">
            <div>
              <h1>Pusat Komando & Ringkasan Pelayanan Warga</h1>
              <p>
                Pantau kinerja penanganan aspirasi, verifikasi pengaduan masuk, dan SLA tindak lanjut aparatur desa
                secara realtime.
              </p>
            </div>
            <span className="date-filter">
              <CalendarDays size={14} /> 30 Hari Terakhir (Oktober 2024)
            </span>
          </div>
          {dashboardError && <p className="reports-empty">{dashboardError}</p>}
          <section className="kpi-grid">
            {dashboardKpis.map((kpi) => (
              <KpiCard data={kpi} key={kpi[0]} />
            ))}
          </section>
          <section className="admin-visuals">
            <article className="visual-card trend-card">
              <h2>Tren Masuk & Penyelesaian Laporan</h2>
              <p>Periode semester berjalan (Mei - Oktober 2024)</p>
              <TrendChart bars={dashboardBars} />
            </article>
            <article className="visual-card category-card">
              <div className="visual-title">
                <div>
                  <h2>Distribusi Kategori</h2>
                  <p>Berdasarkan klasifikasi aduan masyarakat</p>
                </div>
                <span>1.428 Total</span>
              </div>
              <CategoryChart categories={dashboardCategories} />
            </article>
          </section>
          <section className="admin-bottom-grid">
            <article className="active-area">
              <div>
                <MapPin size={16} />
                <b>Wilayah Teraktif: {dashboard?.activeArea?.name || "Belum ada data"}</b>
                <small>{dashboard?.activeArea?.total || 0} laporan aktif dalam penanganan tim</small>
              </div>
              <button>
                Cek Peta <ChevronDown size={13} />
              </button>
            </article>
            <article className="quick-admin">
              <div>
                <BarChart3 size={19} />
                <b>Ringkasan Cepat</b>
              </div>
              <p>{summary.waiting} laporan perlu verifikasi segera untuk menjaga target SLA pelayanan warga.</p>
              <button onClick={() => navigate("/admin/reports")}>
                Buka Antrean Verifikasi <ChevronDown size={13} />
              </button>
            </article>
          </section>
        </main>
  );
}
