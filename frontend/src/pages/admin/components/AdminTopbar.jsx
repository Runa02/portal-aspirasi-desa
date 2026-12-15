import { CircleUserRound, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { readSession } from "../../../session.js";

export default function AdminTopbar({ setOpen, user }) {
  const [now, setNow] = useState(() => new Date());
  const currentUser = user ?? readSession()?.user;
  const isAdmin = !currentUser || currentUser.role === "admin";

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
      <button className="admin-mobile-menu" onClick={() => setOpen(true)} aria-label="Buka sidebar">
        <Menu size={19} />
      </button>
      <span className="server-status">
        <i /> {date} • {time} WIB
      </span>
      <div className="admin-user">
        <span className="admin-avatar"><CircleUserRound size={19} /></span>
        <div className="admin-user-copy">
          <div className="admin-user-name-row">
            <b>{currentUser?.name || currentUser?.admin || "Admin"}</b>
          </div>
          {isAdmin && <small>Sekretaris Desa</small>}
        </div>
      </div>
    </header>
  );
}
