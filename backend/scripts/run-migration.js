const fs = require("fs");
const path = require("path");
const pool = require("../db");

const migrations = {
  "user-verification": "002_add_user_verification.sql",
  "report-number": "003_add_number_report_to_reports.sql",
  "category-icon": "004_add_icon_to_categories.sql",
  "report-evidence": "005_add_report_attachment_purpose.sql",
  "site-settings": "006_add_site_settings.sql",
};

async function run() {
  const name = process.argv[2] ?? "user-verification";
  if (!Object.hasOwn(migrations, name)) throw new Error(`Migrasi tidak dikenal: ${name}`);
  const migrationPath = path.join(__dirname, "..", "database", "migrations", migrations[name]);
  const sql = fs.readFileSync(migrationPath, "utf8");
  const client = await pool.connect();
  try {
    await client.query(sql);
    console.log(`Migration berhasil dijalankan: ${name}`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

run()
  .catch((error) => {
    console.error("Migration gagal:", error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
