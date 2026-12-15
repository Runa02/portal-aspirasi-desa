const express = require("express");
const pool = require("../db");

const router = express.Router();
const categoryIcons = new Set([
  "folder-tree", "construction", "droplets", "shield", "trash", "hospital",
  "graduation-cap", "lightbulb", "users", "trees", "bus", "wifi",
]);

const readCategory = (body) => ({
  name: typeof body?.name === "string" ? body.name.trim() : "",
  description: typeof body?.description === "string" ? body.description.trim() : "",
  icon: body?.icon,
});

router.get("/", async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const values = [];
  let where = "";
  if (search) {
    values.push(`%${search}%`);
    where = "WHERE c.name ILIKE $1 OR COALESCE(c.description, '') ILIKE $1";
  }

  try {
    const result = await pool.query(
      `SELECT c.id, c.name, c.description, to_jsonb(c)->>'icon' AS icon,
              COUNT(r.id)::INTEGER AS report_count
       FROM categories c
       LEFT JOIN reports r ON r.category_id = c.id
       ${where}
       GROUP BY c.id
       ORDER BY c.name ASC`,
      values,
    );
    return res.json({ data: result.rows });
  } catch (error) {
    console.error("Get categories error:", error);
    return res.status(500).json({ message: "Gagal mengambil data kategori." });
  }
});

router.post("/", async (req, res) => {
  const { name, description, icon } = readCategory(req.body);
  if (!name) return res.status(400).json({ message: "Nama kategori wajib diisi." });
  if (icon !== undefined && !categoryIcons.has(icon)) {
    return res.status(400).json({ message: "Pilihan ikon kategori tidak valid." });
  }
  try {
    const result = icon === undefined
      ? await pool.query(
        "INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING *",
        [name, description || null],
      )
      : await pool.query(
        "INSERT INTO categories (name, description, icon) VALUES ($1, $2, $3) RETURNING id, name, description, icon",
        [name, description || null, icon],
      );
    return res.status(201).json({ message: "Kategori berhasil ditambahkan.", data: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Nama kategori sudah digunakan." });
    if (error.code === "42703") return res.status(503).json({ message: "Jalankan migrasi ikon kategori terlebih dahulu." });
    console.error("Create category error:", error);
    return res.status(500).json({ message: "Gagal menambahkan kategori." });
  }
});

router.put("/:id", async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const { name, description, icon } = readCategory(req.body);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ message: "ID kategori tidak valid." });
  if (!name) return res.status(400).json({ message: "Nama kategori wajib diisi." });
  if (icon !== undefined && !categoryIcons.has(icon)) {
    return res.status(400).json({ message: "Pilihan ikon kategori tidak valid." });
  }
  try {
    const result = icon === undefined
      ? await pool.query(
        "UPDATE categories SET name = $1, description = $2 WHERE id = $3 RETURNING *",
        [name, description || null, id],
      )
      : await pool.query(
        "UPDATE categories SET name = $1, description = $2, icon = $3 WHERE id = $4 RETURNING id, name, description, icon",
        [name, description || null, icon, id],
      );
    if (!result.rows[0]) return res.status(404).json({ message: "Kategori tidak ditemukan." });
    return res.json({ message: "Kategori berhasil diperbarui.", data: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ message: "Nama kategori sudah digunakan." });
    if (error.code === "42703") return res.status(503).json({ message: "Jalankan migrasi ikon kategori terlebih dahulu." });
    console.error("Update category error:", error);
    return res.status(500).json({ message: "Gagal memperbarui kategori." });
  }
});

router.delete("/:id", async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({ message: "ID kategori tidak valid." });
  try {
    const result = await pool.query("DELETE FROM categories WHERE id = $1 RETURNING id", [id]);
    if (!result.rows[0]) return res.status(404).json({ message: "Kategori tidak ditemukan." });
    return res.json({ message: "Kategori berhasil dihapus." });
  } catch (error) {
    if (error.code === "23503") return res.status(409).json({ message: "Kategori tidak dapat dihapus karena sudah dipakai oleh laporan." });
    console.error("Delete category error:", error);
    return res.status(500).json({ message: "Gagal menghapus kategori." });
  }
});

module.exports = router;
