const express = require("express");
const pool = require("../db");
const { requireSession } = require("../session");

const router = express.Router();
const text = (value) => typeof value === "string" ? value.trim() : "";

router.get("/", async (_req, res) => {
  try {
    const { rows } = await pool.query("SELECT * FROM site_settings WHERE id = 1");
    return res.json({ data: rows[0] || null });
  } catch (error) {
    console.error("Get site settings error:", error.message);
    return res.status(500).json({ message: "Gagal mengambil pengaturan website." });
  }
});

router.put("/", requireSession, async (req, res) => {
  if (req.session.role !== "admin") return res.status(403).json({ message: "Hanya admin yang dapat mengubah pengaturan website." });

  const body = req.body || {};
  const values = {
    village_name: text(body.village_name),
    description: text(body.description),
    admin_email: text(body.admin_email).toLowerCase(),
    phone: text(body.phone),
    whatsapp: text(body.whatsapp),
    address: text(body.address),
    weekday_hours: text(body.weekday_hours),
    friday_hours: text(body.friday_hours),
    weekend_hours: text(body.weekend_hours),
    latitude: text(body.latitude),
    longitude: text(body.longitude),
  };

  if (!values.village_name || values.village_name.length > 160) return res.status(400).json({ message: "Nama desa wajib diisi dan maksimal 160 karakter." });
  if (values.description.length > 1000 || values.address.length > 1000) return res.status(400).json({ message: "Deskripsi dan alamat maksimal 1000 karakter." });
  if (values.admin_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.admin_email)) return res.status(400).json({ message: "Format email admin tidak valid." });
  if (values.latitude && (!Number.isFinite(Number(values.latitude)) || Math.abs(Number(values.latitude)) > 90)) return res.status(400).json({ message: "Latitude tidak valid." });
  if (values.longitude && (!Number.isFinite(Number(values.longitude)) || Math.abs(Number(values.longitude)) > 180)) return res.status(400).json({ message: "Longitude tidak valid." });

  try {
    const { rows } = await pool.query(
      `INSERT INTO site_settings
        (id, village_name, description, admin_email, phone, whatsapp, address, weekday_hours, friday_hours, weekend_hours, latitude, longitude, updated_at)
       VALUES (1, $1, $2, NULLIF($3, ''), NULLIF($4, ''), NULLIF($5, ''), NULLIF($6, ''), $7, $8, $9, NULLIF($10, '')::numeric, NULLIF($11, '')::numeric, NOW())
       ON CONFLICT (id) DO UPDATE SET
        village_name = EXCLUDED.village_name, description = EXCLUDED.description, admin_email = EXCLUDED.admin_email,
        phone = EXCLUDED.phone, whatsapp = EXCLUDED.whatsapp, address = EXCLUDED.address,
        weekday_hours = EXCLUDED.weekday_hours, friday_hours = EXCLUDED.friday_hours, weekend_hours = EXCLUDED.weekend_hours,
        latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, updated_at = NOW()
       RETURNING *`,
      [values.village_name, values.description, values.admin_email, values.phone, values.whatsapp, values.address,
        values.weekday_hours, values.friday_hours, values.weekend_hours, values.latitude, values.longitude],
    );
    return res.json({ message: "Pengaturan website berhasil disimpan.", data: rows[0] });
  } catch (error) {
    console.error("Update site settings error:", error.message);
    return res.status(500).json({ message: "Gagal menyimpan pengaturan website." });
  }
});

module.exports = router;
