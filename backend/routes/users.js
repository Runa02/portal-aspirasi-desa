const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");

const router = express.Router();

router.get("/options", async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name FROM wilayahs ORDER BY name ASC");
    return res.json({ wilayahs: result.rows });
  } catch (error) {
    console.error("Get user form options error:", error);
    return res.status(500).json({ message: "Gagal mengambil pilihan wilayah." });
  }
});

router.post("/", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const nik = typeof req.body?.nik === "string" ? req.body.nik.replace(/\D/g, "") : "";
  const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
  const address = typeof req.body?.address === "string" ? req.body.address.trim() : "";
  const rt = typeof req.body?.rt === "string" ? req.body.rt.trim() : "";
  const rw = typeof req.body?.rw === "string" ? req.body.rw.trim() : "";
  const wilayahId = Number(req.body?.wilayah_id);

  if (!name || !email || !password || !/^\d{16}$/.test(nik) || !phone || !Number.isSafeInteger(wilayahId) || wilayahId <= 0) {
    return res.status(400).json({ message: "Lengkapi nama, email, password, NIK 16 digit, nomor WhatsApp, dan wilayah." });
  }
  if (password.length < 6) return res.status(400).json({ message: "Password minimal 6 karakter." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const hashedPassword = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, 'warga') RETURNING id, name, email, role`,
      [name, email, hashedPassword],
    );
    await client.query(
      `INSERT INTO user_profiles (user_id, wilayah_id, phone, address, rt, rw, nik) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [userResult.rows[0].id, wilayahId, phone, address || null, rt || null, rw || null, nik],
    );
    await client.query("COMMIT");
    return res.status(201).json({ message: "Warga berhasil ditambahkan.", data: userResult.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Create warga error:", error);
    if (error.code === "23505") return res.status(409).json({ message: "Email atau NIK sudah terdaftar." });
    if (error.code === "23503") return res.status(400).json({ message: "Wilayah yang dipilih tidak ditemukan." });
    return res.status(500).json({ message: "Gagal menyimpan warga." });
  } finally {
    client.release();
  }
});

const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

router.get("/", async (req, res) => {
  const page = toPositiveInt(req.query.page, 1);
  const limit = Math.min(toPositiveInt(req.query.limit, 10), 100);
  const offset = (page - 1) * limit;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const wilayah = typeof req.query.wilayah === "string" ? req.query.wilayah.trim() : "";
  const validationStatus = typeof req.query.status === "string" ? req.query.status.trim() : "";

  const values = [];
  const conditions = ["u.role = 'warga'"];

  if (search) {
    values.push(`%${search}%`);
    const searchIndex = values.length;
    conditions.push(`(
      u.name ILIKE $${searchIndex}
      OR COALESCE(u.email, '') ILIKE $${searchIndex}
      OR COALESCE(up.nik, '') ILIKE $${searchIndex}
      OR COALESCE(up.phone, '') ILIKE $${searchIndex}
      OR COALESCE(w.name, '') ILIKE $${searchIndex}
    )`);
  }

  if (wilayah) {
    values.push(wilayah);
    conditions.push(`w.name = $${values.length}`);
  }

  if (["Terverifikasi", "Belum Lengkap"].includes(validationStatus)) {
    conditions.push(
      validationStatus === "Terverifikasi"
        ? "up.nik IS NOT NULL AND up.phone IS NOT NULL"
        : "(up.nik IS NULL OR up.phone IS NULL)",
    );
  }

  const whereClause = conditions.join(" AND ");
  const baseQuery = `
    FROM users u
    LEFT JOIN user_profiles up ON up.user_id = u.id
    LEFT JOIN wilayahs w ON w.id = up.wilayah_id
    LEFT JOIN (
      SELECT user_id, COUNT(*)::INTEGER AS report_count, MAX(updated_at) AS last_activity
      FROM reports
      GROUP BY user_id
    ) report_stats ON report_stats.user_id = u.id
    WHERE ${whereClause}
  `;

  try {
    const countResult = await pool.query(`SELECT COUNT(*)::INTEGER AS total ${baseQuery}`, values);
    const total = countResult.rows[0].total;

    const dataValues = [...values, limit, offset];
    const result = await pool.query(
      `SELECT
        u.id,
        u.name,
        u.email,
        u.role,
        u.created_at,
        up.nik,
        up.phone,
        up.rt,
        up.rw,
        w.name AS wilayah,
        COALESCE(report_stats.report_count, 0)::INTEGER AS report_count,
        report_stats.last_activity,
        CASE
          WHEN up.nik IS NOT NULL AND up.phone IS NOT NULL THEN 'Terverifikasi'
          ELSE 'Belum Lengkap'
        END AS validation_status
       ${baseQuery}
       ORDER BY u.created_at DESC, u.id DESC
       LIMIT $${dataValues.length - 1} OFFSET $${dataValues.length}`,
      dataValues,
    );

    return res.json({
      data: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get warga error:", error);
    return res.status(500).json({ message: "Gagal mengambil data warga dari database." });
  }
});

module.exports = router;
