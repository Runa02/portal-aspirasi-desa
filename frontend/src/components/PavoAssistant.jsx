import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bot, Clock3, MessageCircle, Send, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "./PavoAssistant.css";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000/api/reports").replace(/\/$/, "");
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? API_URL.replace(/\/reports$/, "")).replace(/\/$/, "");

const statusLabel = {
  diajukan: "Menunggu Verifikasi",
  diproses: "Sedang Diproses",
  selesai: "Selesai",
  ditolak: "Ditolak",
};

const quickReplies = [
  "Bantu saya membuat pengaduan baru",
  "Laporan saya yang belum selesai apa saja?",
  "Bagaimana cara melapor?",
];

function makeReportLink(type, values) {
  const params = new URLSearchParams({ assistant: "1" });
  Object.entries(values).forEach(([key, value]) => {
    if (!value) return;
    const queryKey =
      key === "category"
        ? "category_name"
        : key === "area"
          ? "area_name"
          : key === "categoryId"
            ? "category_id"
            : key === "areaId"
              ? "area_id"
              : key;
    params.set(queryKey, value);
  });
  return `/warga/${type}/tambah?${params.toString()}`;
}

function Message({ children, mine = false }) {
  return <div className={`pavo-message ${mine ? "mine" : "assistant"}`}>{children}</div>;
}

export default function PavoAssistant({ open, setOpen, session }) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      id: 1,
      mine: false,
      content: (
        <>
          Halo{session?.user?.full_name ? `, ${session.user.full_name}` : ""}! 👋
          <br />
          Ada yang bisa saya bantu hari ini?
        </>
      ),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [options, setOptions] = useState({ categories: [], areas: [] });
  const [flow, setFlow] = useState(null);
  const [draft, setDraft] = useState({
    type: "pengaduan",
    category: "",
    categoryId: "",
    title: "",
    date: "",
    area: "",
    areaId: "",
    location: "",
    description: "",
  });
  const endRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`${API_BASE_URL}/categories`, { signal: controller.signal }),
      fetch(`${API_BASE_URL}/wilayahs`, { signal: controller.signal }),
    ])
      .then(async ([categoriesResponse, areasResponse]) => {
        const categoriesResult = await categoriesResponse.json();
        const areasResult = await areasResponse.json();
        if (!categoriesResponse.ok || !areasResponse.ok)
          throw new Error("Pilihan kategori atau wilayah gagal dimuat.");
        setOptions({ categories: categoriesResult.data || [], areas: areasResult.data || [] });
      })
      .catch((error) => {
        if (error.name !== "AbortError")
          addMessage("Pilihan kategori dan wilayah belum tersedia. Silakan coba lagi nanti.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setOptionsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const addMessage = (content, mine = false) =>
    setMessages((current) => [...current, { id: Date.now() + Math.random(), mine, content }]);

  const showReports = async () => {
    if (!session) {
      addMessage(
        <>
          Untuk melihat laporan pribadi, silakan <Link to="/login">masuk terlebih dahulu</Link>.
        </>,
      );
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/mine`, { headers: { Authorization: `Bearer ${session.token}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Laporan gagal dimuat.");
      const unfinished = (result.data || []).filter((report) => !["selesai", "ditolak"].includes(report.status));
      addMessage(
        unfinished.length ? (
          <>
            Berdasarkan data terbaru, ada <b>{unfinished.length} laporan</b> yang belum selesai.
            <div className="pavo-report-results">
              {unfinished.slice(0, 3).map((report) => (
                <div className="pavo-report-result" key={report.id}>
                  <small>
                    #{String(report.id).padStart(4, "0")} · {report.category || "Umum"}
                  </small>
                  <b>{report.title}</b>
                  <span className={`pavo-status ${report.status}`}>
                    <Clock3 size={11} /> {statusLabel[report.status] || report.status}
                  </span>
                  <Link
                    to={`/warga/${report.report_type === "aspirasi" ? "aspirasi" : "pengaduan"}/${report.id}`}
                    onClick={() => setOpen(false)}
                  >
                    Lihat detail <ArrowRight size={12} />
                  </Link>
                </div>
              ))}
            </div>
            {unfinished.length > 3 && (
              <Link className="pavo-inline-link" to="/warga" onClick={() => setOpen(false)}>
                Lihat semua laporan <ArrowRight size={12} />
              </Link>
            )}
          </>
        ) : (
          <>Semua laporan Anda sudah selesai atau ditutup. Terima kasih sudah ikut memantau desa. ✅</>
        ),
      );
    } catch (error) {
      addMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const startReport = () => {
    if (!session) {
      addMessage(
        <>
          Untuk membuat laporan dari dashboard, silakan <Link to="/login">masuk terlebih dahulu</Link>.
        </>,
      );
      return;
    }
    if (optionsLoading) {
      addMessage("Sebentar, saya sedang memuat pilihan kategori dan wilayah.");
      return;
    }
    if (!options.categories.length || !options.areas.length) {
      addMessage("Pilihan kategori atau wilayah belum tersedia. Silakan coba lagi beberapa saat.");
      return;
    }
    setFlow("type");
    addMessage(<>Baik. Ini pengaduan masalah atau aspirasi/usulan?</>);
  };

  const numberedOptions = (items) => (
    <div className="pavo-numbered-options">
      {items.map((item, index) => (
        <span key={item.id}>
          <b>{index + 1}.</b> {item.name}
        </span>
      ))}
    </div>
  );

  const confirmReport = (reportDraft = draft) => {
    const link = makeReportLink(reportDraft.type, reportDraft);
    setFlow(null);
    addMessage(<>Baik, saya membuka formulirnya. Data yang sudah dikumpulkan akan otomatis terisi.</>);
    setTimeout(() => navigate(link), 150);
  };

  const editReport = () => {
    setDraft({
      type: "pengaduan",
      category: "",
      categoryId: "",
      title: "",
      date: "",
      area: "",
      areaId: "",
      location: "",
      description: "",
    });
    setFlow("type");
    addMessage(<>Baik, kita ulangi dari awal. Ini pengaduan masalah atau aspirasi/usulan?</>);
  };

  const cancelReport = () => {
    setDraft({
      type: "pengaduan",
      category: "",
      categoryId: "",
      title: "",
      date: "",
      area: "",
      areaId: "",
      location: "",
      description: "",
    });
    setFlow(null);
    addMessage("Proses membuat laporan dibatalkan. Kalau membutuhkan bantuan lain, saya siap membantu.");
  };

  const continueFlow = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (flow === "type") {
      const type = /aspirasi|usulan/i.test(trimmed) ? "aspirasi" : "pengaduan";
      setDraft((current) => ({ ...current, type }));
      setFlow("category");
      addMessage(
        <>
          Siap, {type === "aspirasi" ? "aspirasi" : "pengaduan"}. Pilih nomor kategorinya:
          {numberedOptions(options.categories)}
        </>,
      );
    } else if (flow === "category") {
      const selected = options.categories[Number(trimmed) - 1];
      if (!selected) {
        addMessage(
          <>Nomor kategori tidak tersedia. Silakan pilih salah satu:{numberedOptions(options.categories)}</>,
        );
        return;
      }
      setDraft((current) => ({ ...current, category: selected.name, categoryId: String(selected.id) }));
      setFlow("title");
      addMessage(
        <>
          Kategori <b>{selected.name}</b> dipilih. Apa judul singkat laporan atau usulannya?
        </>,
      );
    } else if (flow === "title") {
      setDraft((current) => ({ ...current, title: trimmed }));
      setFlow("date");
      addMessage(
        <>
          Kapan kejadian atau usulan ini berlangsung? Gunakan format <b>YYYY-MM-DD</b>, atau ketik “lewati”.
        </>,
      );
    } else if (flow === "date") {
      setDraft((current) => ({ ...current, date: /lewati|skip|tidak tahu/i.test(trimmed) ? "" : trimmed }));
      setFlow("area");
      addMessage(<>Ketik nomor dusun atau wilayah yang dipilih:{numberedOptions(options.areas)}</>);
    } else if (flow === "area") {
      const selected = options.areas[Number(trimmed) - 1];
      if (!selected) {
        addMessage(<>Nomor wilayah tidak tersedia. Silakan pilih salah satu:{numberedOptions(options.areas)}</>);
        return;
      }
      setDraft((current) => ({ ...current, area: selected.name, areaId: String(selected.id) }));
      setFlow("location");
      addMessage(
        <>
          Wilayah <b>{selected.name}</b> dipilih. Tuliskan detail alamat atau patokan lokasi, misalnya dekat balai
          desa atau depan masjid.
        </>,
      );
    } else if (flow === "location") {
      setDraft((current) => ({ ...current, location: trimmed }));
      setFlow("description");
      addMessage(<>Ceritakan kondisi atau usulan lengkapnya.</>);
    } else if (flow === "description") {
      const nextDraft = { ...draft, description: trimmed };
      setDraft(nextDraft);
      const typeLabel = nextDraft.type === "aspirasi" ? "aspirasi" : "pengaduan";
      setFlow("confirm");
      addMessage(
        <>
          Data awal {typeLabel} sudah siap. Mohon cek kembali sebelum lanjut.
          <div className="pavo-draft-summary">
            <div>
              <small>Jenis</small>
              <b>{typeLabel}</b>
            </div>
            <div>
              <small>Kategori</small>
              <b>{nextDraft.category}</b>
            </div>
            <div>
              <small>Judul</small>
              <b>{nextDraft.title}</b>
            </div>
            <div>
              <small>Tanggal</small>
              <b>{nextDraft.date || "Tidak diisi"}</b>
            </div>
            <div>
              <small>Wilayah</small>
              <b>{nextDraft.area}</b>
            </div>
            <div>
              <small>Lokasi</small>
              <b>{nextDraft.location}</b>
            </div>
            <div>
              <small>Deskripsi</small>
              <b>{nextDraft.description}</b>
            </div>
          </div>
          <div className="pavo-confirm-actions">
            <button type="button" className="primary" onClick={() => confirmReport(nextDraft)}>
              Lanjut ke Form <ArrowRight size={12} />
            </button>
            <button type="button" onClick={editReport}>
              Ubah Jawaban
            </button>
            <button type="button" onClick={cancelReport}>
              Batalkan
            </button>
          </div>
        </>,
      );
    } else if (flow === "confirm") {
      addMessage("Silakan pilih tombol Lanjut ke Form, Ubah Jawaban, atau Batalkan.");
    }
  };

  const handleSend = async (event, directValue = "") => {
    event?.preventDefault();
    const value = (directValue || input).trim();
    if (!value || loading) return;
    setInput("");
    addMessage(value, true);
    if (flow) {
      continueFlow(value);
      return;
    }
    if (/belum selesai|status laporan|laporan saya/i.test(value)) return showReports();
    if (/buat|pengaduan baru|lapor|aspirasi baru/i.test(value)) return startReport();
    if (/cara|bagaimana.*lapor|melapor/i.test(value)) {
      addMessage(
        <>
          Pilih jenis laporan, isi kategori, judul, lokasi, dan deskripsi. Tambahkan foto bila ada, lalu kirim.{" "}
          <Link to="/warga/pengaduan/tambah" onClick={() => setOpen(false)}>
            Buka formulir <ArrowRight size={12} />
          </Link>
        </>,
      );
      return;
    }
    if (/kategori|jenis laporan/i.test(value)) {
      addMessage(
        "Pengaduan digunakan untuk masalah atau kerusakan yang perlu ditangani. Aspirasi digunakan untuk ide, usulan, atau rencana pembangunan desa.",
      );
      return;
    }
    if (/halo|hai|hi/i.test(value)) {
      addMessage(
        "Halo! Saya bisa membantu membuat laporan, mengecek status laporan, atau menjawab pertanyaan seputar PAVO.",
      );
      return;
    }
    addMessage(
      <>
        Saya bisa membantu membuat laporan, mengecek laporan yang belum selesai, atau menjelaskan cara melapor.
        Silakan pilih salah satu bantuan di bawah.
      </>,
    );
  };

  return (
    <div className={`pavo-assistant ${open ? "is-open" : ""}`}>
      {open && (
        <section className="pavo-chat-panel" id="pavo-chat-panel" aria-label="PAVO Assistant">
          <header className="pavo-chat-header">
            <span className="pavo-bot-icon">
              <img className="admin-brand-logo" src="/logo/bot-icon.png" alt="Pavo" />
            </span>
            <div>
              <b>PAVO Assistant</b>
              <small>Asisten Digital Warga</small>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup PAVO Assistant">
              <X size={17} />
            </button>
          </header>
          <div className="pavo-chat-body">
            {messages.map((message) => (
              <Message key={message.id} mine={message.mine}>
                {message.content}
              </Message>
            ))}
            {loading && (
              <Message>
                <span className="pavo-loading">Sedang memeriksa laporan…</span>
              </Message>
            )}
            <div ref={endRef} />
          </div>
          {!flow && (
            <div className="pavo-quick-replies">
              {quickReplies.map((reply) => (
                <button key={reply} type="button" onClick={() => handleSend(null, reply)}>
                  {reply}
                </button>
              ))}
            </div>
          )}
          <form className="pavo-chat-input" onSubmit={handleSend}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                flow === "confirm" ? "Pilih tombol di atas…" : flow ? "Ketik jawaban Anda…" : "Ketik pesan Anda…"
              }
              aria-label="Pesan untuk PAVO Assistant"
            />
            <button type="submit" aria-label="Kirim pesan" disabled={!input.trim() || loading}>
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
      {!open && <span className="pavo-help-label">Butuh bantuan? Tanya PAVO!</span>}
      <button
        className="pavo-fab"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Tutup PAVO Assistant" : "Buka PAVO Assistant"}
      >
        {open ? <X size={21} /> : <img className="admin-brand-logo" src="/logo/bot-icon.png" alt="Pavo" />}
      </button>
    </div>
  );
}
