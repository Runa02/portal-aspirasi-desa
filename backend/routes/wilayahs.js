const express = require("express");
const pool = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const values = [];
  let where = "";
  if (search) {
    values.push(`%${search}%`);
    where = "WHERE w.name ILIKE $1";
  }
  try {
    const result = await pool.query(
      `SELECT w.id, w.name,
              COUNT(DISTINCT up.user_id)::INTEGER AS citizen_count,
              COUNT(DISTINCT r.id)::INTEGER AS report_count
       FROM wilayahs w
       LEFT JOIN user_profiles up ON up.wilayah_id = w.id
       LEFT JOIN reports r ON r.user_id = up.user_id
       ${where}
       GROUP BY w.id
       ORDER BY w.name ASC`,
      values,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Get wilayahs error:", error);
    return res.status(500).json({ message: "Gagal mengambil data wilayah." });
  }
});

router.post("/", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!name) return res.status(400).json({ message: "Nama wilayah wajib diisi." });
  try {
    const result = await pool.query("INSERT INTO wilayahs (name) VALUES ($1) RETURNING id, name", [name]);
    return res.status(201).json({ message: "Wilayah berhasil ditambahkan.", data: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Nama wilayah sudah digunakan." });
    console.error("Create wilayah error:", error);
    return res.status(500).json({ message: "Gagal menambahkan wilayah." });
  }
});

router.put("/:id", async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ message: "ID wilayah tidak valid." });
  if (!name) return res.status(400).json({ message: "Nama wilayah wajib diisi." });
  try {
    const result = await pool.query("UPDATE wilayahs SET name = $1 WHERE id = $2 RETURNING id, name", [name, id]);
    if (!result.rows[0]) return res.status(404).json({ message: "Wilayah tidak ditemukan." });
    return res.json({ message: "Wilayah berhasil diperbarui.", data: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Nama wilayah sudah digunakan." });
    console.error("Update wilayah error:", error);
    return res.status(500).json({ message: "Gagal memperbarui wilayah." });
  }
});

router.delete("/:id", async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ message: "ID wilayah tidak valid." });
  try {
    const result = await pool.query("DELETE FROM wilayahs WHERE id = $1 RETURNING id", [id]);
    if (!result.rows[0]) return res.status(404).json({ message: "Wilayah tidak ditemukan." });
    return res.json({ message: "Wilayah berhasil dihapus." });
  } catch (error) {
    if (error.code === "23503") return res.status(409).json({ message: "Wilayah tidak dapat dihapus karena masih digunakan oleh data warga." });
    console.error("Delete wilayah error:", error);
    return res.status(500).json({ message: "Gagal menghapus wilayah." });
  }
});

module.exports = router;
