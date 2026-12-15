const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");
const { requireSession } = require("../session");

const router = express.Router();
const residentRoles = ["warga", "petugas"];
const textField = (body, field) => typeof body?.[field] === "string" ? body[field].trim() : "";
const phoneDigits = (phone) => (phone || "").replace(/\D/g, "");
const canonicalPhone = (phone) => phoneDigits(phone).replace(/^62/, "0");

function ownProfileQuery(db, id) {
  return db.query(
    `SELECT u.id, u.name, u.email, up.nik, up.phone, up.address, up.rt, up.rw,
            up.wilayah_id, w.name AS wilayah
     FROM users u
     LEFT JOIN user_profiles up ON up.user_id = u.id
     LEFT JOIN wilayahs w ON w.id = up.wilayah_id
     WHERE u.id = $1 AND u.role IN ('warga', 'petugas')`,
    [id],
  );
}

router.get("/me", requireSession, async (req, res) => {
  if (!residentRoles.includes(req.session.role)) return res.status(403).json({ message: "Akses profil warga tidak tersedia." });
  try {
    const { rows } = await ownProfileQuery(pool, req.session.sub);
    if (!rows[0]) return res.status(404).json({ message: "Profil tidak ditemukan." });
    return res.json({ data: rows[0] });
  } catch (error) {
    console.error("Get own profile error:", error.message);
    return res.status(500).json({ message: "Gagal mengambil profil." });
  }
});

router.put("/me", requireSession, async (req, res) => {
  if (!residentRoles.includes(req.session.role)) return res.status(403).json({ message: "Akses profil warga tidak tersedia." });
  const body = req.body;
  const name = textField(body, "name");
  const email = textField(body, "email").toLowerCase();
  const phone = textField(body, "phone");
  const address = textField(body, "address");
  const rt = textField(body, "rt");
  const rw = textField(body, "rw");
  const area = textField(body, "wilayah_id");

  if (!name || name.length > 120 || email.length > 180 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Isi nama dan alamat email yang valid." });
  }
  if (!/^\+?[0-9 ().-]+$/.test(phone) || phone.length > 25 || !/^\d{8,15}$/.test(phoneDigits(phone))) {
    return res.status(400).json({ message: "Isi nomor WhatsApp yang valid." });
  }
  if (!/^[1-9]\d*$/.test(area) || !Number.isSafeInteger(Number(area)) || !/^\d{0,3}$/.test(rt) || !/^\d{0,3}$/.test(rw) || address.length > 1000) {
    return res.status(400).json({ message: "Pilih wilayah yang valid. RT dan RW maksimal 3 digit, alamat maksimal 1000 karakter." });
  }

  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows: [account] } = await client.query(
        `SELECT u.id, u.email, u.password, up.phone
         FROM users u LEFT JOIN user_profiles up ON up.user_id = u.id
         WHERE u.id = $1 AND u.role IN ('warga', 'petugas')
         FOR UPDATE OF u`,
        [req.session.sub],
      );
      if (!account) {
        await client.query("ROLLBACK");
        return res.status(404).json({ message: "Profil tidak ditemukan." });
      }

      const phoneChanged = phoneDigits(phone) !== phoneDigits(account.phone);
      const emailChanged = email !== account.email.toLowerCase();
      const password = body?.current_password;
      if ((emailChanged || phoneChanged) &&
        (typeof password !== "string" || !account.password || !(await bcrypt.compare(password, account.password)))) {
        await client.query("ROLLBACK");
        return res.status(400).json({ message: "Masukkan kata sandi saat ini yang benar untuk mengubah email atau WhatsApp." });
      }

      if (emailChanged || phoneChanged) {
        if (phoneChanged) {
          await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`profile-phone:${canonicalPhone(phone)}`]);
        }
        const duplicate = await client.query(
          `SELECT 1 FROM users u LEFT JOIN user_profiles up ON up.user_id = u.id
           WHERE u.id <> $1
             AND (($4 AND LOWER(u.email) = $2)
               OR ($5 AND regexp_replace(regexp_replace(COALESCE(up.phone, ''), '[^0-9]', '', 'g'), '^62', '0') = $3))
           LIMIT 1`,
          [account.id, email, canonicalPhone(phone), emailChanged, phoneChanged],
        );
        if (duplicate.rows.length) {
          await client.query("ROLLBACK");
          return res.status(409).json({ message: "Email atau nomor WhatsApp sudah dipakai oleh akun lain." });
        }
      }

      await client.query("UPDATE users SET name = $1, email = $2 WHERE id = $3", [name, emailChanged ? email : account.email, account.id]);
      await client.query(
        `INSERT INTO user_profiles (user_id, wilayah_id, phone, address, rt, rw)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id) DO UPDATE SET
           wilayah_id = EXCLUDED.wilayah_id, phone = EXCLUDED.phone,
           address = EXCLUDED.address, rt = EXCLUDED.rt, rw = EXCLUDED.rw`,
        [account.id, area, phone, address || null, rt || null, rw || null],
      );
      const { rows } = await ownProfileQuery(client, account.id);
      await client.query("COMMIT");
      return res.json({ message: "Profil berhasil diperbarui.", data: rows[0] });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Email atau nomor WhatsApp sudah dipakai." });
    if (error.code === "23503") return res.status(400).json({ message: "Wilayah yang dipilih tidak ditemukan." });
    console.error("Update own profile error:", error.message);
    return res.status(500).json({ message: "Gagal menyimpan profil." });
  }
});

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
  const role = ["warga", "petugas"].includes(req.body?.role) ? req.body.role : "warga";

  if (!name || !email || !password || !/^\d{16}$/.test(nik) || !phone || !Number.isSafeInteger(wilayahId) || wilayahId <= 0) {
    return res.status(400).json({ message: "Lengkapi nama, email, password, NIK 16 digit, nomor WhatsApp, dan wilayah." });
  }
  if (password.length < 6) return res.status(400).json({ message: "Password minimal 6 karakter." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const hashedPassword = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role`,
      [name, email, hashedPassword, role],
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

router.get("/:id", async (req, res) => {
  const userId = Number.parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(400).json({ message: "ID pengguna tidak valid." });
  }

  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, up.nik, up.phone, up.wilayah_id, up.rt, up.rw, up.address, up.is_verified
       FROM users u
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE u.id = $1 AND u.role = 'warga'`,
      [userId],
    );
    if (!result.rows[0]) return res.status(404).json({ message: "Warga tidak ditemukan." });
    return res.json({ data: result.rows[0] });
  } catch (error) {
    console.error("Get warga detail error:", error);
    return res.status(500).json({ message: "Gagal mengambil detail warga." });
  }
});

router.patch("/:id/verify", async (req, res) => {
  const userId = Number.parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(userId) || userId <= 0) return res.status(400).json({ message: "ID pengguna tidak valid." });

  try {
    const result = await pool.query(
      `UPDATE user_profiles
       SET is_verified = TRUE
       WHERE user_id = $1 AND nik IS NOT NULL AND phone IS NOT NULL
       RETURNING user_id`,
      [userId],
    );
    if (!result.rows[0]) return res.status(400).json({ message: "Data warga belum lengkap untuk diverifikasi." });
    return res.json({ message: "Pengguna berhasil diverifikasi." });
  } catch (error) {
    console.error("Verify warga error:", error);
    return res.status(500).json({ message: "Gagal memverifikasi pengguna." });
  }
});

router.put("/:id", requireSession, async (req, res) => {
  if (req.session.role !== "admin") return res.status(403).json({ message: "Hanya admin yang dapat mengubah profil warga lain." });
  const userId = Number.parseInt(req.params.id, 10);
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const nik = typeof req.body?.nik === "string" ? req.body.nik.replace(/\D/g, "") : "";
  const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
  const address = typeof req.body?.address === "string" ? req.body.address.trim() : "";
  const rt = typeof req.body?.rt === "string" ? req.body.rt.trim() : "";
  const rw = typeof req.body?.rw === "string" ? req.body.rw.trim() : "";
  const wilayahId = Number(req.body?.wilayah_id);

  if (!Number.isSafeInteger(userId) || userId <= 0) return res.status(400).json({ message: "ID pengguna tidak valid." });
  if (!name || !email || !/^\d{16}$/.test(nik) || !phone || !Number.isSafeInteger(wilayahId) || wilayahId <= 0) {
    return res.status(400).json({ message: "Lengkapi nama, email, NIK 16 digit, nomor WhatsApp, dan wilayah." });
  }
  if (password && password.length < 6) return res.status(400).json({ message: "Password minimal 6 karakter." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const hashedPassword = password ? await bcrypt.hash(password, 10) : null;
    const userResult = await client.query(
      `UPDATE users SET name = $1, email = $2${password ? ", password = $3" : ""}
       WHERE id = $${password ? 4 : 3} AND role = 'warga'
       RETURNING id, name, email, role`,
      password ? [name, email, hashedPassword, userId] : [name, email, userId],
    );
    if (!userResult.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Warga tidak ditemukan." });
    }
    await client.query(
      `UPDATE user_profiles SET wilayah_id = $1, phone = $2, address = $3, rt = $4, rw = $5, nik = $6 WHERE user_id = $7`,
      [wilayahId, phone, address || null, rt || null, rw || null, nik, userId],
    );
    await client.query("COMMIT");
    return res.json({ message: "Data warga berhasil diperbarui.", data: userResult.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update warga error:", error);
    if (error.code === "23505") return res.status(409).json({ message: "Email atau NIK sudah terdaftar." });
    if (error.code === "23503") return res.status(400).json({ message: "Wilayah yang dipilih tidak ditemukan." });
    return res.status(500).json({ message: "Gagal memperbarui data warga." });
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
  const role = ["warga", "petugas"].includes(req.query.role) ? req.query.role : "warga";

  const values = [];
  const conditions = [`u.role = '${role}'`];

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
        ? "up.is_verified = TRUE"
        : "COALESCE(up.is_verified, FALSE) = FALSE",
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
          WHEN up.is_verified = TRUE THEN 'Terverifikasi'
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
