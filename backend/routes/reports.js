const express = require("express");
const crypto = require("crypto");
const path = require("path");
const pool = require("../db");
const { requireSession } = require("../session");

const router = express.Router();

const validText = (value, maxLength) =>
  typeof value === "string" && value.trim().length > 0 && (!maxLength || value.length <= maxLength);

const validId = (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0;

const validStatus = ["diajukan", "diproses", "selesai", "ditolak"];
const validReportType = ["pengaduan", "aspirasi"];
const allowedAttachmentTypes = new Set(["image/png", "image/jpeg"]);
const allowedAttachmentExtensions = new Set(["png", "jpg", "jpeg"]);
const maxAttachments = 5;
const maxAttachmentBytes = 5 * 1024 * 1024;

function getStorageConfig() {
  const baseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_BUCKET;
  if (!baseUrl || !secretKey || !bucket) {
    const error = new Error(
      "Konfigurasi Supabase Storage belum lengkap. Periksa URL, secret key, dan nama bucket di env backend.",
    );
    error.status = 500;
    error.publicMessage = error.message;
    throw error;
  }
  if (!secretKey.startsWith("sb_secret_") && !secretKey.startsWith("eyJ")) {
    const error = new Error(
      "SUPABASE_SECRET_KEY harus berisi Secret API key Supabase (sb_secret_...) atau SUPABASE_SERVICE_ROLE_KEY lama (JWT). Key publishable, Storage password, dan JWT signing secret tidak dapat dipakai untuk upload admin.",
    );
    error.status = 500;
    error.publicMessage = error.message;
    throw error;
  }
  return { baseUrl, secretKey, bucket };
}

function storageHeaders(secretKey, extra = {}) {
  return {
    apikey: secretKey,
    ...(secretKey.startsWith("eyJ") ? { Authorization: `Bearer ${secretKey}` } : {}),
    ...extra,
  };
}

async function uploadAttachment(attachment, reportId) {
  const { baseUrl, secretKey, bucket } = getStorageConfig();
  const extension = path.extname(attachment.name).slice(1).toLowerCase();
  const objectPath = `reports/${reportId}/${crypto.randomUUID()}.${extension}`;
  const encodedBucket = encodeURIComponent(bucket);
  const encodedObjectPath = objectPath.split("/").map(encodeURIComponent).join("/");
  let response;
  try {
    response = await fetch(`${baseUrl}/storage/v1/object/${encodedBucket}/${encodedObjectPath}`, {
      method: "POST",
      headers: storageHeaders(secretKey, {
        "Content-Type": attachment.type,
        "x-upsert": "false",
      }),
      body: Buffer.from(attachment.data.split(",")[1], "base64"),
    });
  } catch (cause) {
    const error = new Error(
      "Backend tidak dapat terhubung ke Supabase Storage. Periksa URL proyek dan koneksi internet backend.",
    );
    error.status = 502;
    error.publicMessage = error.message;
    error.cause = cause;
    throw error;
  }
  if (!response.ok) {
    const detail = await response.text();
    let reason = detail;
    try {
      const parsed = JSON.parse(detail);
      reason = parsed.message || parsed.error || parsed.error_description || detail;
    } catch {
      // Keep the upstream response text when it is not JSON.
    }
    const error = new Error(`Supabase Storage menolak upload (HTTP ${response.status}): ${reason.slice(0, 300)}`);
    error.status = 502;
    error.publicMessage = error.message;
    throw error;
  }
  return objectPath;
}

async function removeStorageObject(objectPath) {
  if (!objectPath) return;
  try {
    const { baseUrl, secretKey, bucket } = getStorageConfig();
    const encodedObjectPath = objectPath.split("/").map(encodeURIComponent).join("/");
    await fetch(`${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedObjectPath}`, {
      method: "DELETE",
      headers: storageHeaders(secretKey),
    });
  } catch (error) {
    console.error("Gagal membersihkan file Supabase Storage:", error.message);
  }
}

async function createSignedAttachmentUrl(objectPath) {
  if (!objectPath) return null;
  const normalizedPath = objectPath.replace(/\\/g, "/");
  if (/^\/?uploads\//.test(normalizedPath)) {
    return `/${normalizedPath.replace(/^\//, "")}`;
  }
  const { baseUrl, secretKey, bucket } = getStorageConfig();
  const encodedObjectPath = objectPath.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(
    `${baseUrl}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${encodedObjectPath}`,
    {
      method: "POST",
      headers: storageHeaders(secretKey, { "Content-Type": "application/json" }),
      body: JSON.stringify({ expiresIn: 60 * 60 * 24 }),
    },
  );
  if (!response.ok) throw new Error(`Gagal membuat tautan foto Supabase: ${await response.text()}`);
  const result = await response.json();
  const signedPath = result.signedURL || result.signedUrl;
  if (!signedPath) throw new Error("Supabase tidak mengembalikan tautan foto.");
  if (/^https?:\/\//i.test(signedPath)) return signedPath;
  return `${baseUrl}${signedPath.startsWith("/storage/v1/") ? "" : "/storage/v1"}${signedPath.startsWith("/") ? signedPath : `/${signedPath}`}`;
}

function validateAttachment(attachment) {
  if (
    !attachment ||
    typeof attachment.name !== "string" ||
    typeof attachment.type !== "string" ||
    typeof attachment.data !== "string" ||
    !allowedAttachmentTypes.has(attachment.type) ||
    !allowedAttachmentExtensions.has(path.extname(attachment.name).slice(1).toLowerCase())
  ) {
    return "File bukti hanya boleh berupa PNG atau JPG/JPEG.";
  }
  const dataUrl = /^data:(image\/(?:png|jpeg));base64,([a-zA-Z0-9+/]+={0,2})$/.exec(attachment.data);
  if (!dataUrl || dataUrl[1] !== attachment.type || dataUrl[2].length % 4 !== 0) {
    return "Format data file bukti tidak valid.";
  }
  const size = Buffer.byteLength(dataUrl[2], "base64");
  if (size <= 0 || size > maxAttachmentBytes) {
    return "Ukuran file bukti maksimal 5 MB.";
  }
  if (size !== Number(attachment.size)) return "Ukuran file bukti tidak sesuai.";
  return null;
}

function readAttachmentList({ attachments, attachment }) {
  // Older clients send one photo as `attachment`.
  const files = attachments === undefined ? (attachment ? [attachment] : []) : attachments;
  if (!Array.isArray(files) || files.length > maxAttachments) {
    return { error: `Maksimal ${maxAttachments} foto per pengiriman.` };
  }
  for (const file of files) {
    const error = validateAttachment(file);
    if (error) return { error };
  }
  return { files };
}

function handleError(error, res) {
  console.error("Database Error:", error);

  if (error.publicMessage) {
    return res.status(error.status || 500).json({ message: error.publicMessage });
  }

  if (error.code === "23503") {
    return res.status(400).json({
      message: "User ID atau Category ID tidak ditemukan",
    });
  }

  return res.status(500).json({
    message: "Terjadi kesalahan pada server",
  });
}

router.get("/", async (req, res) => {
  const reportType = validReportType.includes(req.query.report_type) ? req.query.report_type : "pengaduan";
  const limit = req.query.limit === undefined ? null : Number(req.query.limit);
  if (limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > 50)) {
    return res.status(400).json({ message: "Batas laporan harus antara 1 dan 50." });
  }

  try {
    const result = await pool.query(
      `
      SELECT
        r.id,
        r.user_id,
        r.title,
        r.description,
        r.location,
        r.status,
        r.report_type,
        r.created_at,
        r.updated_at,

        u.name AS reporter,
        up.phone,
        c.name AS category,
        to_jsonb(c)->>'icon' AS category_icon,

        COALESCE(att.photos, 0)::INTEGER AS photos,
        latest_photo.file_path AS photo_path,
        latest_photo.file_name AS photo_name

      FROM reports r

      JOIN users u
        ON r.user_id = u.id

      LEFT JOIN user_profiles up
        ON u.id = up.user_id

      JOIN categories c
        ON r.category_id = c.id

      LEFT JOIN (
        SELECT
          report_id,
          COUNT(*) AS photos
        FROM report_attachments
        GROUP BY report_id
      ) att ON r.id = att.report_id

      LEFT JOIN LATERAL (
        SELECT file_path, file_name
        FROM report_attachments
        WHERE report_id = r.id AND file_type LIKE 'image/%'
        ORDER BY uploaded_at DESC
        LIMIT 1
      ) latest_photo ON TRUE

      WHERE r.report_type = $1

      ORDER BY r.created_at DESC, r.id DESC
      LIMIT $2
    `,
      [reportType, limit],
    );

    const data = await Promise.all(
      result.rows.map(async ({ photo_path, photo_name, ...report }) => {
        let photoUrl = null;
        if (photo_path) {
          if (photo_path.startsWith("uploads/")) {
            photoUrl = `/${photo_path.replace(/\\/g, "/")}`;
          } else {
            try {
              photoUrl = await createSignedAttachmentUrl(photo_path);
            } catch (error) {
              console.error("Gagal membuat signed URL foto laporan:", error.message);
            }
          }
        }
        return { ...report, photo_url: photoUrl, photo_name: photo_name || null };
      }),
    );

    res.status(200).json({
      message: "Berhasil mengambil semua pengaduan",
      data,
    });
  } catch (error) {
    handleError(error, res);
  }
});

router.get("/counts", async (req, res) => {
  const reportType = validReportType.includes(req.query.report_type) ? req.query.report_type : "pengaduan";

  try {
    const result = await pool.query(
      `
      SELECT
        COUNT(*)::INTEGER AS total_pengaduan,
        COUNT(*) FILTER (
          WHERE status = 'diajukan'
        )::INTEGER AS perlu_verifikasi,
        COUNT(*) FILTER (
          WHERE status = 'diproses'
        )::INTEGER AS sedang_diproses,
        COUNT(*) FILTER (
          WHERE status = 'selesai'
        )::INTEGER AS selesai,
        COUNT(*) FILTER (
          WHERE status = 'ditolak'
        )::INTEGER AS ditolak
      FROM reports
      WHERE report_type = $1
    `,
      [reportType],
    );

    res.status(200).json({
      message: "Berhasil mengambil statistik pengaduan",
      data: result.rows[0],
    });
  } catch (error) {
    handleError(error, res);
  }
});

router.get("/dashboard-summary", async (req, res) => {
  try {
    const [kpis, trend, categories, areas] = await Promise.all([
      pool.query(`SELECT COUNT(*)::INTEGER AS total,
        COUNT(*) FILTER (WHERE status = 'diajukan')::INTEGER AS waiting,
        COUNT(*) FILTER (WHERE status = 'diproses')::INTEGER AS processing,
        COUNT(*) FILTER (WHERE status = 'selesai')::INTEGER AS done,
        COALESCE(AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 86400) FILTER (WHERE status = 'selesai'), 0)::NUMERIC(10,1) AS avg_days
        FROM reports WHERE report_type = 'pengaduan'`),
      pool.query(`SELECT TO_CHAR(month_start, 'Mon') AS month, received, done FROM (
        SELECT DATE_TRUNC('month', month_start)::DATE AS month_start,
          (SELECT COUNT(*) FROM reports r WHERE r.report_type = 'pengaduan' AND r.created_at >= month_start AND r.created_at < month_start + INTERVAL '1 month')::INTEGER AS received,
          (SELECT COUNT(*) FROM reports r WHERE r.report_type = 'pengaduan' AND r.status = 'selesai' AND r.updated_at >= month_start AND r.updated_at < month_start + INTERVAL '1 month')::INTEGER AS done
        FROM generate_series(DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months', DATE_TRUNC('month', CURRENT_DATE), INTERVAL '1 month') month_start
      ) monthly ORDER BY month_start`),
      pool.query(
        `SELECT c.name, COUNT(r.id)::INTEGER AS total FROM categories c LEFT JOIN reports r ON r.category_id = c.id AND r.report_type = 'pengaduan' GROUP BY c.id ORDER BY total DESC, c.name ASC LIMIT 6`,
      ),
      pool.query(
        `SELECT w.name, COUNT(r.id)::INTEGER AS total FROM reports r JOIN user_profiles up ON up.user_id = r.user_id JOIN wilayahs w ON w.id = up.wilayah_id WHERE r.report_type = 'pengaduan' AND r.status = 'diproses' GROUP BY w.id ORDER BY total DESC LIMIT 1`,
      ),
    ]);
    return res.json({
      data: { kpis: kpis.rows[0], trend: trend.rows, categories: categories.rows, activeArea: areas.rows[0] || null },
    });
  } catch (error) {
    console.error("Get dashboard summary error:", error);
    return res.status(500).json({ message: "Gagal mengambil ringkasan dashboard." });
  }
});

router.get("/options", async (req, res) => {
  try {
    const [categories, users] = await Promise.all([
      pool.query("SELECT id, name, description FROM categories ORDER BY name ASC"),
      pool.query("SELECT id, name, email, role FROM users ORDER BY name ASC"),
    ]);

    res.status(200).json({
      categories: categories.rows,
      users: users.rows,
    });
  } catch (error) {
    handleError(error, res);
  }
});

router.get("/mine", requireSession, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.id, r.number_report, r.title, r.location, r.status, r.report_type, c.name AS category
       FROM reports r
       JOIN categories c ON c.id = r.category_id
       WHERE r.user_id = $1
       ORDER BY r.created_at DESC, r.id DESC`,
      [req.session.sub],
    );
    return res.json({ data: rows });
  } catch (error) {
    return handleError(error, res);
  }
});

router.get("/mine/:type/:id", requireSession, (req, res) => {
  const { id, type } = req.params;
  if (!validReportType.includes(type)) {
    return res.status(400).json({ message: "Jenis laporan tidak valid" });
  }
  return getReportDetail(id, res, { userId: req.session.sub, type });
});

router.get("/:id", (req, res) => getReportDetail(req.params.id, res));

async function getReportDetail(id, res, owner) {
  if (!validId(id)) {
    return res.status(400).json({ message: "ID tidak valid" });
  }

  try {
    const result = await pool.query(
      `SELECT
        r.*,
        u.name AS reporter,
        up.phone,
        up.address,
        w.name AS village,
        c.name AS category
       FROM reports r
       JOIN users u ON r.user_id = u.id
       LEFT JOIN user_profiles up ON u.id = up.user_id
       LEFT JOIN wilayahs w ON up.wilayah_id = w.id
       JOIN categories c ON r.category_id = c.id
       WHERE r.id = $1${owner ? " AND r.user_id = $2 AND r.report_type = $3" : ""}`,
      owner ? [id, owner.userId, owner.type] : [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan",
      });
    }

    const [history, assignments, attachments, comments] = await Promise.all([
      pool.query(
        `SELECT h.*, u.name AS changed_by_name
         FROM report_status_history h
         JOIN users u ON h.changed_by = u.id
         WHERE h.report_id = $1
         ORDER BY h.changed_at DESC`,
        [id],
      ),
      pool.query(
        `SELECT a.*, u.name AS officer_name, admin.name AS assigned_by_name
         FROM report_assignments a
         JOIN users u ON a.officer_id = u.id
         JOIN users admin ON a.assigned_by = admin.id
         WHERE a.report_id = $1
         ORDER BY a.assigned_at DESC`,
        [id],
      ),
      pool.query("SELECT * FROM report_attachments WHERE report_id = $1 ORDER BY uploaded_at DESC", [id]),
      pool.query(
        `SELECT c.*, u.name AS user_name, u.role AS user_role
         FROM comments c
         JOIN users u ON c.user_id = u.id
         WHERE c.report_id = $1
         ORDER BY c.created_at DESC`,
        [id],
      ),
    ]);

    const signedAttachments = await Promise.all(
      attachments.rows.map(async (attachment) => {
        try {
          return { ...attachment, file_path: await createSignedAttachmentUrl(attachment.file_path) };
        } catch (error) {
          console.error("Gagal membuat signed URL lampiran:", error.message);
          return { ...attachment, file_path: null };
        }
      }),
    );

    res.status(200).json({
      message: "Berhasil mengambil laporan",
      data: {
        ...result.rows[0],
        history: history.rows,
        assignments: assignments.rows,
        attachments: signedAttachments,
        comments: comments.rows,
      },
    });
  } catch (error) {
    handleError(error, res);
  }
}

router.post("/", (req, res) => createReport(req.body, res));

router.post("/mine/:type", requireSession, (req, res) => {
  return createReport(
    {
      ...req.body,
      user_id: req.session.sub,
      status: "diajukan",
      report_type: req.params.type,
    },
    res,
  );
});

function insertAttachment(client, reportId, attachment, objectPath, purpose) {
  const values = [reportId, attachment.name, objectPath, attachment.type, Number(attachment.size)];
  if (purpose === "after") {
    return client.query(
      `INSERT INTO report_attachments (report_id, file_name, file_path, file_type, file_size, purpose)
       VALUES ($1, $2, $3, $4, $5, 'after')`,
      values,
    );
  }
  return client.query(
    `INSERT INTO report_attachments (report_id, file_name, file_path, file_type, file_size)
     VALUES ($1, $2, $3, $4, $5)`,
    values,
  );
}

async function saveAttachments(client, reportId, files, uploadedPaths, purpose) {
  for (const file of files) {
    const objectPath = await uploadAttachment(file, reportId);
    uploadedPaths.push(objectPath);
    await insertAttachment(client, reportId, file, objectPath, purpose);
  }
}

router.patch("/mine/:type/:id", requireSession, async (req, res) => {
  const { type, id } = req.params;
  const { category_id, title, description, location } = req.body || {};
  if (
    !validReportType.includes(type) ||
    !validId(id) ||
    !validId(category_id) ||
    !validText(title, 200) ||
    !validText(description) ||
    !validText(location)
  ) {
    return res.status(400).json({ message: "Data laporan tidak valid atau tidak lengkap." });
  }
  const { files, error: attachmentError } = readAttachmentList(req.body || {});
  if (attachmentError) return res.status(400).json({ message: attachmentError });

  try {
    const client = await pool.connect();
    const uploadedPaths = [];
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `UPDATE reports
         SET category_id = $1, title = $2, description = $3, location = $4, updated_at = NOW()
         WHERE id = $5 AND user_id = $6 AND report_type = $7 AND status = 'diajukan'
         RETURNING id`,
        [category_id, title.trim(), description.trim(), location.trim(), id, req.session.sub, type],
      );
      if (!rows.length) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          message:
            "Laporan tidak tersedia untuk diedit. Hanya laporan milik Anda yang menunggu verifikasi yang dapat diedit.",
        });
      }
      await saveAttachments(client, id, files, uploadedPaths);
      await client.query("COMMIT");
      return res.json({ message: "Laporan berhasil diperbarui." });
    } catch (error) {
      await client.query("ROLLBACK");
      await Promise.all(uploadedPaths.map(removeStorageObject));
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    return handleError(error, res);
  }
});

async function createReport(body, res) {
  const {
    user_id,
    category_id,
    title,
    description,
    location,
    status = "diajukan",
    report_type = "pengaduan",
  } = body || {};

  if (
    !validId(user_id) ||
    !validId(category_id) ||
    !validText(title, 200) ||
    !validText(description) ||
    !validText(location) ||
    !validStatus.includes(status) ||
    !validReportType.includes(report_type)
  ) {
    return res.status(400).json({
      message: "Data laporan tidak valid atau tidak lengkap",
    });
  }

  const { files, error: attachmentError } = readAttachmentList(body || {});
  if (attachmentError) return res.status(400).json({ message: attachmentError });

  try {
    const client = await pool.connect();
    let result;
    const uploadedPaths = [];
    try {
      await client.query("BEGIN");
      result = await client.query(
        `INSERT INTO reports
        (user_id, category_id, title, description, location, status, report_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
        [user_id, category_id, title.trim(), description.trim(), location.trim(), status, report_type],
      );

      await saveAttachments(client, result.rows[0].id, files, uploadedPaths);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      await Promise.all(uploadedPaths.map(removeStorageObject));
      throw error;
    } finally {
      client.release();
    }

    res.status(201).json({
      message: "Laporan berhasil dibuat",
      data: result.rows[0],
    });
  } catch (error) {
    handleError(error, res);
  }
}

// Update status laporan tanpa harus mengirim ulang seluruh detail laporan.
router.patch("/:id/status", requireSession, async (req, res) => {
  if (req.session.role !== "admin") {
    return res.status(403).json({ message: "Hanya admin yang dapat mengubah status laporan." });
  }

  const { status, note = "", officer_id = null, resolution_photo } = req.body || {};
  const changed_by = req.session.sub;

  if (
    !validId(req.params.id) ||
    !validStatus.includes(status) ||
    typeof note !== "string" ||
    note.length > 2000 ||
    (officer_id !== null && !validId(officer_id))
  ) {
    return res.status(400).json({ message: "Status laporan tidak valid" });
  }
  if (status === "selesai") {
    if (!resolution_photo) return res.status(400).json({ message: "Foto hasil penanganan wajib diunggah." });
    const attachmentError = validateAttachment(resolution_photo);
    if (attachmentError) return res.status(400).json({ message: attachmentError });
  }

  try {
    const client = await pool.connect();
    let result;
    const uploadedPaths = [];
    try {
      await client.query("BEGIN");
      const current = await client.query("SELECT status FROM reports WHERE id = $1 FOR UPDATE", [req.params.id]);
      if (current.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ message: "Laporan tidak ditemukan" });
      }

      const previousStatus = current.rows[0].status;
      result = await client.query(
        `UPDATE reports
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [status, req.params.id],
      );
      await client.query(
        `INSERT INTO report_status_history
          (report_id, changed_by, previous_status, new_status, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [req.params.id, changed_by, previousStatus, status, note.trim() || null],
      );

      if (status === "diproses" && officer_id !== null) {
        await client.query(
          `INSERT INTO report_assignments
            (report_id, officer_id, assigned_by, note)
           VALUES ($1, $2, $3, $4)`,
          [req.params.id, officer_id, changed_by, note.trim() || null],
        );
      }
      if (status === "selesai") {
        await saveAttachments(client, req.params.id, [resolution_photo], uploadedPaths, "after");
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      await Promise.all(uploadedPaths.map(removeStorageObject));
      throw error;
    } finally {
      client.release();
    }

    res.status(200).json({
      message: "Status laporan berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    if (status === "selesai" && error.code === "42703") {
      return res.status(503).json({ message: "Jalankan migrasi lampiran hasil penanganan terlebih dahulu." });
    }
    handleError(error, res);
  }
});

// 4. PUT - Update laporan
router.put("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: "ID tidak valid" });
  }

  const { user_id, category_id, title, description, location, status, report_type = "pengaduan" } = req.body || {};

  if (
    !validId(user_id) ||
    !validId(category_id) ||
    !validText(title, 200) ||
    !validText(description) ||
    !validText(location) ||
    !validStatus.includes(status) ||
    !validReportType.includes(report_type)
  ) {
    return res.status(400).json({
      message: "Data laporan tidak valid atau tidak lengkap",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE reports SET
        user_id = $1,
        category_id = $2,
        title = $3,
        description = $4,
        location = $5,
        status = $6,
        report_type = $7,
        updated_at = NOW()
       WHERE id = $8
       RETURNING *`,
      [user_id, category_id, title.trim(), description.trim(), location.trim(), status, report_type, req.params.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan",
      });
    }

    res.status(200).json({
      message: "Laporan berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    handleError(error, res);
  }
});

// 5. DELETE - Hapus laporan
router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: "ID tidak valid" });
  }

  try {
    const result = await pool.query("DELETE FROM reports WHERE id = $1 RETURNING *", [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan",
      });
    }

    res.status(200).json({
      message: "Laporan berhasil dihapus",
      data: result.rows[0],
    });
  } catch (error) {
    handleError(error, res);
  }
});

module.exports = router;
