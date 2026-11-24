import {
  ChevronDown,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";

export default function UserFilters({
  query,
  place,
  status,
  places,
  onQueryChange,
  onPlaceChange,
  onStatusChange,
  onReset,
}) {
  return (
    <section className="reports-filter user-filter">
      <label className="report-search">
        <Search size={14} />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Cari NIK, Nama Lengkap, No WhatsApp, atau Dusun..."
        />
      </label>
      <label className="user-select">
        <select
          value={place}
          onChange={(event) => onPlaceChange(event.target.value)}
        >
          <option>Semua Dusun</option>
          {places.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <ChevronDown size={13} />
      </label>
      <label className="user-select">
        <select
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
        >
          <option>Semua Status</option>
          <option>Terverifikasi</option>
          <option>Belum Lengkap</option>
        </select>
        <SlidersHorizontal size={13} />
      </label>
    </section>
  );
}
