const express = require("express");
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const pool = require("../db");

const router = express.Router();

const validText = (value, maxLength) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  (!maxLength || value.length <= maxLength);

const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;

const validStatus = ["diajukan", "diproses", "selesai", "ditolak"];
const validReportType = ["pengaduan", "aspirasi"];
const allowedAttachmentTypes = new Set(["image/png", "image/jpeg"]);
const allowedAttachmentExtensions = new Set(["png", "jpg", "jpeg"]);

function validateAttachment(attachment) {
  if (!attachment) return null;
  if (
    typeof attachment.name !== "string" ||
    typeof attachment.type !== "string" ||
    typeof attachment.data !== "string" ||
    !allowedAttachmentTypes.has(attachment.type) ||
    !allowedAttachmentExtensions.has(path.extname(attachment.name).slice(1).toLowerCase())
  ) {
    return "File bukti hanya boleh berupa PNG atau JPG/JPEG.";
  }
  if (!/^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(attachment.data)) {
    return "Format data file bukti tidak valid.";
  }
  if (!Number.isSafeInteger(Number(attachment.size)) || Number(attachment.size) <= 0 || Number(attachment.size) > 5 * 1024 * 1024) {
    return "Ukuran file bukti maksimal 5 MB.";
  }
  return null;
}

function handleError(error, res) {
  console.error("Database Error:", error);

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
  const reportType = validReportType.includes(req.query.report_type)
    ? req.query.report_type
    : "pengaduan";

  try {
    const result = await pool.query(`
      SELECT
        r.id,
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

        COALESCE(att.photos, 0)::INTEGER AS photos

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

      WHERE r.report_type = $1

      ORDER BY r.created_at DESC
    `, [reportType]);

    res.status(200).json({
      message: "Berhasil mengambil semua pengaduan",
      data: result.rows,
    });
  } catch (error) {
    handleError(error, res);
  }
});

router.get("/counts", async (req, res) => {
  const reportType = validReportType.includes(req.query.report_type)
    ? req.query.report_type
    : "pengaduan";

  try {
    const result = await pool.query(`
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
    `, [reportType]);

    res.status(200).json({
      message: "Berhasil mengambil statistik pengaduan",
      data: result.rows[0],
    });
  } catch (error) {
    handleError(error, res);
  }
});

router.get("/options", async (req, res) => {
  try {
    const [categories, users] = await Promise.all([
      pool.query(
        "SELECT id, name, description FROM categories ORDER BY name ASC",
      ),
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

router.get("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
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
       WHERE r.id = $1`,
      [req.params.id],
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
        [req.params.id],
      ),
      pool.query(
        `SELECT a.*, u.name AS officer_name, admin.name AS assigned_by_name
         FROM report_assignments a
         JOIN users u ON a.officer_id = u.id
         JOIN users admin ON a.assigned_by = admin.id
         WHERE a.report_id = $1
         ORDER BY a.assigned_at DESC`,
        [req.params.id],
      ),
      pool.query(
        "SELECT * FROM report_attachments WHERE report_id = $1 ORDER BY uploaded_at DESC",
        [req.params.id],
      ),
      pool.query(
        `SELECT c.*, u.name AS user_name
         FROM comments c
         JOIN users u ON c.user_id = u.id
         WHERE c.report_id = $1
         ORDER BY c.created_at DESC`,
        [req.params.id],
      ),
    ]);

    res.status(200).json({
      message: "Berhasil mengambil laporan",
      data: {
        ...result.rows[0],
        history: history.rows,
        assignments: assignments.rows,
        attachments: attachments.rows,
        comments: comments.rows,
      },
    });
  } catch (error) {
    handleError(error, res);
  }
});

router.post("/", async (req, res) => {
  const {
    user_id,
    category_id,
    title,
    description,
    location,
    status = "diajukan",
    report_type = "pengaduan",
    attachment = null,
  } = req.body || {};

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

  const attachmentError = validateAttachment(attachment);
  if (attachmentError) return res.status(400).json({ message: attachmentError });

  try {
    const client = await pool.connect();
    let result;
    try {
      await client.query("BEGIN");
      result = await client.query(
      `INSERT INTO reports
        (user_id, category_id, title, description, location, status, report_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        user_id,
        category_id,
        title.trim(),
        description.trim(),
        location.trim(),
        status,
        report_type,
      ],
      );

      if (attachment) {
        const extension = path.extname(attachment.name).slice(1).toLowerCase();
        const storedName = `${crypto.randomUUID()}.${extension}`;
        const relativePath = path.join("uploads", "report-attachments", storedName);
        const absoluteDirectory = path.join(__dirname, "..", "uploads", "report-attachments");
        await fs.mkdir(absoluteDirectory, { recursive: true });
        await fs.writeFile(path.join(absoluteDirectory, storedName), Buffer.from(attachment.data.split(",")[1], "base64"));
        await client.query(
          `INSERT INTO report_attachments (report_id, file_name, file_path, file_type, file_size)
           VALUES ($1, $2, $3, $4, $5)`,
          [result.rows[0].id, attachment.name, relativePath, attachment.type, Number(attachment.size)],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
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
});

// Update status laporan tanpa harus mengirim ulang seluruh detail laporan.
router.patch("/:id/status", async (req, res) => {
  const { status, note = "", changed_by, officer_id = null } = req.body || {};

  if (
    !validId(req.params.id) ||
    !validStatus.includes(status) ||
    !validId(changed_by) ||
    typeof note !== "string" ||
    note.length > 2000 ||
    (officer_id !== null && !validId(officer_id))
  ) {
    return res.status(400).json({ message: "Status laporan tidak valid" });
  }

  try {
    const client = await pool.connect();
    let result;
    try {
      await client.query("BEGIN");
      const current = await client.query(
        "SELECT status FROM reports WHERE id = $1 FOR UPDATE",
        [req.params.id],
      );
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
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    res.status(200).json({
      message: "Status laporan berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    handleError(error, res);
  }
});

// 4. PUT - Update laporan
router.put("/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: "ID tidak valid" });
  }

  const {
    user_id,
    category_id,
    title,
    description,
    location,
    status,
    report_type = "pengaduan",
  } = req.body || {};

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
      [
        user_id,
        category_id,
        title.trim(),
        description.trim(),
        location.trim(),
        status,
        report_type,
        req.params.id,
      ],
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
    const result = await pool.query(
      "DELETE FROM reports WHERE id = $1 RETURNING *",
      [req.params.id],
    );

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
