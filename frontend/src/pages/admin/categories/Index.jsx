import { Edit3, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar.jsx";
import AdminTopbar from "../components/AdminTopbar.jsx";
import { useToast } from "../../../components/Toast.jsx";
import { defaultIcon, icons } from "../../../data/categoryIcons.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";
const tones = ["mint", "blue", "orange", "purple", "peach"];

function CategoryGlyph({ name, size }) {
  const { Icon } = icons.get(name) ?? icons.get(defaultIcon);
  return <Icon size={size} aria-hidden="true" />;
}

export default function IndexCategories() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", icon: defaultIcon });
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());

    setLoading(true);
    fetch(`${API_BASE_URL}/categories?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Gagal mengambil kategori.");
        return body;
      })
      .then((body) => {
        setCategories(body.data || []);
        setError("");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query]);

  const openForm = (category = null) => {
    setError("");
    setForm({
      name: category?.name || "",
      description: category?.description || "",
      icon: icons.has(category?.icon) ? category.icon : defaultIcon,
    });
    setModal({ type: category ? "edit" : "add", category });
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(
        modal.type === "edit" ? `${API_BASE_URL}/categories/${modal.category.id}` : `${API_BASE_URL}/categories`,
        {
          method: modal.type === "edit" ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Gagal menyimpan kategori.");
      setModal(null);
      setCategories((current) =>
        modal.type === "edit"
          ? current.map((category) => (category.id === modal.category.id ? { ...category, ...body.data } : category))
          : [...current, { ...body.data, report_count: 0 }].sort((a, b) => a.name.localeCompare(b.name)),
      );
      showToast(modal.type === "edit" ? "Kategori berhasil diperbarui." : "Kategori berhasil ditambahkan.");
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async () => {
    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/categories/${modal.category.id}`, { method: "DELETE" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Gagal menghapus kategori.");
      setModal(null);
      setCategories((current) => current.filter((category) => category.id !== modal.category.id));
      showToast("Kategori berhasil dihapus.");
    } catch (requestError) {
      setError(requestError.message);
      showToast(requestError.message, "error");
      setModal(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page reports-page management-page">
      <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />
      <div className="admin-content">
        <AdminTopbar setOpen={setSidebarOpen} />
        <main className="admin-main reports-main">
          <div className="admin-heading">
            <div>
              <h1>Kategori Laporan</h1>
              <p>Kelola klasifikasi laporan dan aspirasi yang digunakan dalam pelayanan warga.</p>
            </div>
          </div>
          {error && <p className="reports-empty">{error}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "10px" }}>
            <button className="btn-primary" type="button" onClick={() => openForm()}>
              <Plus size={13} /> Tambah Kategori
            </button>
          </div>
          <section className="reports-table-card category-panel category-only-panel">
            <div className="reports-list-heading">
              <div className="category-header-actions">
                <label className="report-search category-search">
                  <Search size={13} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari kategori..."
                  />
                </label>
                <button
                  className="category-refresh-button"
                  type="button"
                  onClick={() => setQuery((current) => current)}
                  aria-label="Muat ulang kategori"
                >
                  <RefreshCw size={12} />
                </button>
              </div>
            </div>
            <div className="category-list">
              {loading ? (
                <p className="reports-empty">Memuat kategori...</p>
              ) : categories.length === 0 ? (
                <p className="reports-empty">Belum ada kategori ditemukan.</p>
              ) : (
                categories.map((category, index) => (
                  <div className="category-item" key={category.id}>
                    <span className={`category-icon ${tones[index % tones.length]}`}>
                      <CategoryGlyph name={category.icon} size={16} />
                    </span>
                    <div>
                      <b>{category.name}</b>
                      <small>{category.description || "Belum ada deskripsi kategori."}</small>
                    </div>
                    <span className={`reports-badge ${tones[index % tones.length]}`}>
                      {category.report_count} laporan
                    </span>
                    <button type="button" aria-label={`Edit ${category.name}`} onClick={() => openForm(category)}>
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="category-delete-button"
                      aria-label={`Hapus ${category.name}`}
                      onClick={() => setModal({ type: "delete", category })}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
          <div className="category-note">
            <span>
              <b>Data kategori berasal dari tabel categories.</b> Jumlah laporan dihitung dari relasi
              reports.category_id.
            </span>
          </div>
        </main>
        {modal && (
          <div
            className="category-modal-backdrop"
            onMouseDown={(event) => event.target === event.currentTarget && !saving && setModal(null)}
          >
            {modal.type === "delete" ? (
              <section className="category-modal" role="dialog" aria-modal="true">
                <button
                  className="category-modal-close"
                  type="button"
                  onClick={() => setModal(null)}
                  disabled={saving}
                >
                  <X size={16} />
                </button>
                <div className="category-modal-icon danger">
                  <Trash2 size={22} />
                </div>
                <h2>Hapus Kategori?</h2>
                <p>
                  Kategori <strong>{modal.category.name}</strong> akan dihapus. Kategori yang sudah dipakai laporan
                  tidak dapat dihapus.
                </p>
                <div className="category-modal-actions">
                  <button type="button" className="admin-form-cancel" onClick={() => setModal(null)}>
                    Batal
                  </button>
                  <button type="button" className="category-danger-submit" onClick={deleteCategory} disabled={saving}>
                    {saving ? "Menghapus..." : "Hapus"}
                  </button>
                </div>
              </section>
            ) : (
              <section className="category-modal" role="dialog" aria-modal="true">
                <button
                  className="category-modal-close"
                  type="button"
                  onClick={() => setModal(null)}
                  disabled={saving}
                >
                  <X size={16} />
                </button>
                <div className="category-modal-icon">
                  <CategoryGlyph name={form.icon} size={22} />
                </div>
                <h2>{modal.type === "edit" ? "Edit Kategori" : "Tambah Kategori"}</h2>
                <form onSubmit={submitForm}>
                  <label className="category-modal-field">
                    <span>Nama Kategori</span>
                    <input
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      required
                      placeholder="Contoh: Infrastruktur"
                    />
                  </label>
                  <label className="category-modal-field">
                    <span>Deskripsi</span>
                    <textarea
                      value={form.description}
                      onChange={(event) => setForm({ ...form, description: event.target.value })}
                      rows={4}
                      placeholder="Jelaskan klasifikasi kategori"
                    />
                  </label>
                  <fieldset className="category-icon-field" disabled={saving}>
                    <legend>Ikon Kategori</legend>
                    <div className="category-icon-options">
                      {Array.from(icons, ([value, { label, Icon }]) => (
                        <label className="category-icon-option" key={value}>
                          <input
                            type="radio"
                            name="category-icon"
                            value={value}
                            checked={form.icon === value}
                            onChange={() => setForm((current) => ({ ...current, icon: value }))}
                          />
                          <Icon size={17} aria-hidden="true" />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="category-modal-actions">
                    <button type="button" className="admin-form-cancel" onClick={() => setModal(null)}>
                      Batal
                    </button>
                    <button type="submit" className="admin-form-submit" disabled={saving}>
                      {saving ? "Menyimpan..." : "Simpan"}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
