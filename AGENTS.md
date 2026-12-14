# AGENTS.md — DevChip

## 1. Ringkasan Tech Stack
DevChip adalah aplikasi web berbasis Docker yang menggunakan Nginx (`nginx:1.27-alpine`) sebagai Web Server & reverse proxy port `8080`, Node.js 20 + Express sebagai App Server, dan PostgreSQL 16 (`postgres:16-alpine`) sebagai Database Server. Frontend dibangun dengan HTML, Tailwind CSS, Vanilla JS, dan Lucide Icons mengikuti sistem desain Pixel Industrial di `DESIGN.md`.

## 2. Struktur Folder
```text
DevChip/
├── PRD.md                 # Spesifikasi produk, user stories, dan data model
├── DESIGN.md              # Design brief, tokens, komponen, dan aturan anti-slop
├── AGENTS.md              # Panduan teknis untuk AI coding assistant
├── docker-compose.yml     # Orkestrasi container web, app, dan db (TODO: buat saat M1)
├── nginx/                 # Konfigurasi Web Server & reverse proxy /api/ (TODO: buat saat M1)
├── backend/               # App Server Node.js 20 + Express (TODO: buat saat M1)
├── frontend/              # HTML, Tailwind CSS, Vanilla JS, Lucide Icons (TODO: buat saat M1)
└── db/                    # Skrip inisialisasi schema & seed PostgreSQL (TODO: buat saat M1)
```

## 3. Konvensi Kode
- **Naming:** `camelCase` untuk variabel/fungsi JS, `kebab-case` untuk nama file/folder dan CSS custom properties, `snake_case` untuk tabel dan kolom PostgreSQL.
- **Style:**
  - Terapkan seluruh design tokens (`--color-*`, `--font-*`, `--shadow-*`) dan larangan anti-slop dari `DESIGN.md`.
  - Gunakan format 2 spasi, semicolon konsisten di JS, dan komentar singkat hanya untuk logika non-trivial.
- **Pola Wajib:**
  - Validasi semua input user di server (termasuk format username GitHub `^[a-zA-Z0-9-]+$` dan validasi opsi kuis).
  - Gunakan *parameterized query* untuk seluruh query PostgreSQL.
  - Pasang timeout maksimal 4 detik untuk request ke GitHub Public API dan gunakan tabel `github_cache` (TTL 1 jam).
  - Tangani seluruh state UI wajib (`empty`, `loading`, `error`, `success`, `offline`) sesuai `DESIGN.md`.
  - Sanitasi output dinamis di DOM untuk mencegah XSS.
  - Simpan bank 60 soal di tabel `quiz_questions` PostgreSQL agar dapat diubah/ditambah tanpa ubah logika backend.

## 4. Perintah
| Kebutuhan | Perintah |
| :--- | :--- |
| Install dependencies | `cd backend && npm install` |
| Run (Docker full stack) | `docker compose up -d --build` |
| Run (dev lokal) | `cd backend && npm start` |
| Test (semua & satu file) | `cd backend && node --test` / `cd backend && node --test tests/<file>.test.js` |
| Lint / Syntax check | `cd backend && node --check src/index.js` |
| Build | `docker compose build` |

## 5. Yang TIDAK Boleh Dilakukan
- Jangan mengimplementasikan login/OAuth GitHub atau akses private repository (out of scope MVP).
- Jangan membangun fitur Head-to-Head Compare 2 kartu atau Dynamic SVG README Badge sebelum MVP selesai (out of scope / ditunda).
- Jangan menggunakan `linear-gradient`, `radial-gradient`, `backdrop-filter: blur`, atau soft shadow kabur di CSS/Tailwind (melanggar `DESIGN.md`).
- Jangan menaruh API key, token, atau password di kode frontend maupun repositori; jangan commit file `.env`.
- Jangan mengubah skema tabel `chips`, `github_cache`, atau `quiz_questions` tanpa memperbarui skrip inisialisasi/migrasi di `db/`.
- Jangan menambah dependency baru tanpa persetujuan eksplisit.
