import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Eye,
  MoreVertical,
  UserCog,
} from "lucide-react";

function UserBadge({ tone = "gray", children }) {
  return (
    <span className={`reports-badge ${tone}`}>
      <i />
      {children}
    </span>
  );
}

function maskNik(nik) {
  return nik ? `${nik.slice(0, 6)}******${nik.slice(-4)}` : "-";
}

function getInitials(name = "") {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "W"
  );
}

function formatActivity(value) {
  if (!value) return "Belum ada aktivitas";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function UserRow({ user, onAction }) {
  const verified = user.validation_status === "Terverifikasi";
  const area =
    [user.rt && `RT ${user.rt}`, user.rw && `RW ${user.rw}`]
      .filter(Boolean)
      .join(" / ") || "RT/RW belum diisi";
  const phone = user.phone
    ? user.phone.startsWith("0")
      ? `+62 ${user.phone.slice(1)}`
      : user.phone
    : "-";

  return (
    <tr>
      <td className="user-number">{user.rowNumber}</td>
      <td>
        <div className="user-profile-cell">
          <span className="user-avatar mint">{getInitials(user.name)}</span>
          <div>
            <b>
              {user.name} {verified}
            </b>
            <small>{user.email || "Email belum diisi"}</small>
            <small className="user-nik-inline">NIK: {maskNik(user.nik)}</small>
          </div>
        </div>
      </td>
      <td>
        <div className="user-place">
          <b>{user.wilayah || "Wilayah belum diisi"}</b>
          <small>{area}</small>
        </div>
      </td>
      <td>
        <a
          className="user-phone"
          href={
            user.phone ? `tel:${user.phone.replace(/[^0-9]/g, "")}` : undefined
          }
        >
          ☎ {phone}
        </a>
      </td>
      <td>
        <div className="user-activity">
          <b>{formatActivity(user.last_activity)}</b>
          <small>{user.report_count} laporan warga</small>
        </div>
      </td>
      <td>
        <UserBadge tone={verified ? "mint" : "orange"}>
          {user.validation_status}
        </UserBadge>
      </td>
      <td>
        <div className="user-actions">
          <button
            type="button"
            aria-label={`Edit ${user.name}`}
            onClick={() => onAction?.("edit", user)}
          >
            <Edit size={15} />
          </button>
          {!verified && (
            <button
              type="button"
              className="validate-action"
              aria-label={`Verifikasi ${user.name}`}
              onClick={() => onAction?.("verify", user)}
            >
              <UserCog size={14} />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function UserTable({
  users = [],
  onAction = () => {},
  loading = false,
  page = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
}) {
  const start = totalItems > 0 ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <section className="reports-table-card user-table-card">
      <div className="reports-table-wrapper">
        <table className="reports-table users-table">
          <thead>
            <tr>
              <th>NO.</th>
              <th>PROFIL &amp; NAMA LENGKAP</th>
              <th>WILAYAH DUSUN &amp; RT/RW</th>
              <th>NO. WHATSAPP</th>
              <th>AKTIVITAS TERAKHIR</th>
              <th>STATUS VALIDASI</th>
              <th>AKSI OTORITAS</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="reports-empty">
                  Memuat data warga...
                </td>
              </tr>
            ) : users.length > 0 ? (
              users.map((user, index) => (
                <UserRow
                  key={user.id}
                  user={{ ...user, rowNumber: start + index }}
                  onAction={onAction}
                />
              ))
            ) : (
              <tr>
                <td colSpan={7} className="reports-empty">
                  Tidak ada warga ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="report-table-footer user-table-footer">
        <span>
          Menampilkan{" "}
          <b>
            {start}–{end}
          </b>{" "}
          dari <b>{totalItems}</b> warga
        </span>
        <div className="report-pagination">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => onPageChange?.(page - 1)}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft size={14} />
          </button>
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => onPageChange?.(page + 1)}
            aria-label="Halaman berikutnya"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
