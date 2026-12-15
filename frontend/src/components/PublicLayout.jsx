import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { readSession } from "../session.js";
import PavoAssistant from "./PavoAssistant.jsx";

export default function PublicLayout() {
  const [assistantOpen, setAssistantOpen] = useState(false);
  // Login writes the session before navigating back to the public site.
  useLocation();
  const session = readSession();
  const sessionKey = session ? `${session.user.role}:${session.user.id}` : "guest";

  return (
    <>
      <Outlet context={{ assistantOpen, openAssistant: () => setAssistantOpen(true) }} />
      <PavoAssistant key={sessionKey} session={session} open={assistantOpen} setOpen={setAssistantOpen} />
    </>
  );
}
