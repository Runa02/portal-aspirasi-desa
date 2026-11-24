import {
  Bell,
  CircleUserRound,
  FileBarChart,
  Menu,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";

export default function AdminTopbar({ setOpen }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const date = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);
  const time = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(now);

  return (
    <header className="admin-topbar">
      <button
        className="admin-mobile-menu"
        onClick={() => setOpen(true)}
        aria-label="Buka sidebar"
      >
        <Menu size={19} />
      </button>
      <span className="server-status">
        <i /> {date} • {time} WIB
      </span>
      <button className="admin-bell" aria-label="Notifikasi">
        <Bell size={17} />
        <i>3</i>
      </button>
      <div className="admin-user">
        <div>
          <b>Tri Handoko</b>
          <small>Sekretaris Desa</small>
        </div>
        <span>Super Admin</span>
        <CircleUserRound size={22} />
      </div>
    </header>
  );
}
