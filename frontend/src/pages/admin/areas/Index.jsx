import { Edit3, MapPin, Plus, RefreshCw, Search, Trash2, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import AdminSidebar from "../components/AdminSidebar.jsx";
import AdminTopbar from "../components/AdminTopbar.jsx";
import { useToast } from "../../../components/Toast.jsx";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";

export default function IndexAreas() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    setLoading(true);
    fetch(API_BASE_URL + "/wilayahs?" + params, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Gagal mengambil data wilayah.");
        return body;
      })
      .then((body) => {
        setAreas(body.data || []);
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

  const openForm = (area = null) => {
    setName(area?.name || "");
    setModal({ type: area ? "edit" : "add", area });
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(
        modal.type === "edit" ? API_BASE_URL + "/wilayahs/" + modal.area.id : API_BASE_URL + "/wilayahs",
        {
          method: modal.type === "edit" ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Gagal menyimpan wilayah.");
      setAreas((current) =>
        modal.type === "edit"
          ? current.map((area) => (area.id === modal.area.id ? { ...area, ...body.data } : area))
          : [...current, { ...body.data, citizen_count: 0, report_count: 0 }].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
      );
      setModal(null);
      showToast(modal.type === "edit" ? "Wilayah berhasil diperbarui." : "Wilayah berhasil ditambahkan.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      const response = await fetch(API_BASE_URL + "/wilayahs/" + modal.area.id, { method: "DELETE" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Gagal menghapus wilayah.");
      setAreas((current) => current.filter((area) => area.id !== modal.area.id));
      setModal(null);
      showToast("Wilayah berhasil dihapus.");
    } catch (requestError) {
      setError(requestError.message);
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
              <h1>Manajemen Wilayah</h1>
              <p>Kelola daftar dusun atau wilayah pelayanan Desa Sukamaju.</p>
            </div>
          </div>
          {error && <p className="reports-empty">{error}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "10px" }}>
            <button className="btn-primary" type="button" onClick={() => openForm()}>
              <Plus size={13} /> Tambah Wilayah
            </button>
          </div>
          <section className="reports-table-card category-panel category-only-panel">
            <div className="reports-list-heading">
              <h2>
                <MapPin size={15} /> Daftar Wilayah Desa
              </h2>
              <div className="category-header-actions">
                <label className="report-search category-search">
                  <Search size={13} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari wilayah..."
                  />
                </label>
                <button
                  className="category-refresh-button"
                  type="button"
                  onClick={() => setQuery((current) => current)}
                  aria-label="Muat ulang wilayah"
                >
                  <RefreshCw size={12} />
                </button>
              </div>
            </div>
            <div className="category-list">
              {loading ? (
                <p className="reports-empty">Memuat wilayah...</p>
              ) : areas.length === 0 ? (
                <p className="reports-empty">Belum ada wilayah ditemukan.</p>
              ) : (
                areas.map((area) => (
                  <div className="category-item wilayah-item" key={area.id}>
                    <span className="category-icon mint">
                      <MapPin size={16} />
                    </span>
                    <div>
                      <b>{area.name}</b>
                      <small>{area.citizen_count} warga terdaftar</small>
                    </div>
                    <span className="reports-badge blue">{area.report_count} laporan</span>
                    <button type="button" aria-label={"Edit " + area.name} onClick={() => openForm(area)}>
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="category-delete-button"
                      aria-label={"Hapus " + area.name}
                      onClick={() => setModal({ type: "delete", area })}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
          <div className="category-note">
            <Users size={15} />
            <span>
              <b>Data wilayah berasal dari tabel wilayahs.</b> Jumlah warga dan laporan dihitung dari relasi database.
            </span>
          </div>
        </main>
        {modal && (
          <div
            className="category-modal-backdrop"
            onMouseDown={(event) => event.target === event.currentTarget && !saving && setModal(null)}
          >
            <section className="category-modal" role="dialog" aria-modal="true">
              <button className="category-modal-close" type="button" onClick={() => setModal(null)} disabled={saving}>
                <X size={16} />
              </button>
              {modal.type === "delete" ? (
                <>
                  <div className="category-modal-icon danger">
                    <Trash2 size={22} />
                  </div>
                  <h2>Hapus Wilayah?</h2>
                  <p>
                    Wilayah <strong>{modal.area.name}</strong> akan dihapus. Wilayah yang masih dipakai warga tidak
                    dapat dihapus.
                  </p>
                  <div className="category-modal-actions">
                    <button className="admin-form-cancel" type="button" onClick={() => setModal(null)}>
                      Batal
                    </button>
                    <button className="category-danger-submit" type="button" onClick={remove} disabled={saving}>
                      {saving ? "Menghapus..." : "Hapus"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="category-modal-icon">
                    <MapPin size={22} />
                  </div>
                  <h2>{modal.type === "edit" ? "Edit Wilayah" : "Tambah Wilayah"}</h2>
                  <form onSubmit={submit}>
                    <label className="category-modal-field">
                      <span>Nama Wilayah / Dusun</span>
                      <input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        placeholder="Contoh: Dusun Melati"
                      />
                    </label>
                    <div className="category-modal-actions">
                      <button className="admin-form-cancel" type="button" onClick={() => setModal(null)}>
                        Batal
                      </button>
                      <button className="admin-form-submit" type="submit" disabled={saving}>
                        {saving ? "Menyimpan..." : "Simpan"}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
