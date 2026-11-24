import { ChevronDown, Download, Filter, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdminSidebar from "../components/AdminSidebar.jsx";
import AdminTopbar from "../components/AdminTopbar.jsx";
import UserFilters from "./components/UserFilters.jsx";
import UserTable from "./components/UserTable.jsx";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api";

function UserToolbar() {
  return (
    <div className="reports-toolbar">
      <div className="reports-actions">
        <Link to="/admin/pengguna/tambah" className="manual-report">
          <Plus size={13} /> Tambah Pengguna
        </Link>
      </div>
    </div>
  );
}

export default function IndexUsers() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState("Semua Dusun");
  const [status, setStatus] = useState("Semua Status");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: "10" });
    if (query.trim()) params.set("search", query.trim());
    if (place !== "Semua Dusun") params.set("wilayah", place);
    if (status !== "Semua Status") params.set("status", status);

    setLoading(true);
    fetch(`${API_BASE_URL}/users?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok)
          throw new Error(body.message || "Gagal mengambil data warga.");
        return body;
      })
      .then((body) => {
        setUsers(body.data || []);
        setPagination(body.pagination || {});
        setError("");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, query, place, status]);

  const places = useMemo(
    () => [...new Set(users.map((user) => user.wilayah).filter(Boolean))],
    [users],
  );
  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <div className="admin-page reports-page user-page">
      <AdminSidebar open={sidebarOpen} setOpen={setSidebarOpen} />
      <div className="admin-content">
        <AdminTopbar setOpen={setSidebarOpen} />
        <main className="admin-main reports-main">
          <div className="admin-heading">
            <div>
              <h1>Manajemen Pengguna</h1>
              <p>
                Kelola data warga, hak akses, dan validasi akun yang terdaftar
                di Portal Pavo.
              </p>
            </div>
          </div>
          <UserToolbar />
          <UserFilters
            query={query}
            place={place}
            status={status}
            places={places}
            onQueryChange={updateFilter(setQuery)}
            onPlaceChange={updateFilter(setPlace)}
            onStatusChange={updateFilter(setStatus)}
          />
          {error && <p className="reports-empty">{error}</p>}
          <UserTable
            users={users}
            loading={loading}
            page={page}
            totalPages={pagination.totalPages || 1}
            totalItems={pagination.total || 0}
            pageSize={pagination.limit || 10}
            onPageChange={setPage}
          />
        </main>
      </div>
    </div>
  );
}
