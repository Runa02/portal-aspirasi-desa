CREATE TABLE IF NOT EXISTS site_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  village_name VARCHAR(160) NOT NULL DEFAULT 'Desa Sukamaju Berseri',
  description TEXT NOT NULL DEFAULT 'Sistem saluran aspirasi dan pengaduan terintegrasi, transparan, dan terpercaya bagi kemajuan masyarakat desa.',
  admin_email VARCHAR(180),
  phone VARCHAR(25),
  whatsapp VARCHAR(25),
  address TEXT,
  weekday_hours VARCHAR(120) NOT NULL DEFAULT 'Senin - Kamis: 08.00 - 15.30 WIB',
  friday_hours VARCHAR(120) NOT NULL DEFAULT 'Jumat: 08.00 - 11.30 WIB',
  weekend_hours VARCHAR(120) NOT NULL DEFAULT 'Sabtu - Minggu: Tutup (Online Aktif)',
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;
