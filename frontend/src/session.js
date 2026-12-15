export function readSession() {
  for (const storage of [localStorage, sessionStorage]) {
    const token = storage.getItem("suara_desa_token");
    if (!token) continue;

    try {
      const user = JSON.parse(storage.getItem("suara_desa_user"));
      if (user?.id && ["admin", "warga", "petugas"].includes(user.role)) {
        return { token, user };
      }
    } catch {
      // An incomplete session cannot open the dashboard.
    }
  }
  return null;
}

export function syncSessionProfile(token, user, { name, email, phone }) {
  const updatedUser = { ...user, name, email, phone };
  for (const storage of [localStorage, sessionStorage]) {
    if (storage.getItem("suara_desa_token") === token) {
      storage.setItem("suara_desa_user", JSON.stringify(updatedUser));
    }
  }
  return updatedUser;
}
