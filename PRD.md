---
type: prd
project: devchip
status: done
author: Aldo Saman
version: 1.0.0
last_updated: 2026-12-14
---

# PRD: DevChip

## 1. Ringkasan
**DevChip** adalah aplikasi web bertema *Pixel Industrial* yang mengubah profil GitHub dan gaya ngoding (*vibe coding*) seorang developer menjadi **kartu microchip kolektor** lengkap dengan *Archetype*, *Rarity Tier*, dan *Radar Chart* statistik. Aplikasi ini ditujukan bagi mahasiswa IT dan developer yang ingin memamerkan identitas ngoding mereka secara seru, sekaligus menjadi proyek UAS Komputasi Awan berbasis Docker (Web Server + Database Server).

## 2. Problem Statement
- **Masalah:** Generator kartu atau rekap profil developer yang ada (seperti *Git Wrapped* atau *github-readme-stats*) hanya membaca metrik commit GitHub mentah, sehingga hasilnya terasa kaku, kurang personal, dan membosankan bagi mahasiswa/developer yang repositori GitHub-nya belum banyak.
- **Cara saat ini:** Pengguna menempelkan widget statistik GitHub polos di README, atau membuat kartu profil secara manual di Figma/Canva yang bersifat statis dan tidak terhubung ke galeri komunitas.
- **Dampak:** Tidak ada pengalaman interaktif untuk mengekspresikan budaya *vibe coding* dan kepribadian teknis dalam satu kartu kolektor yang hidup dan tersimpan di database.

## 3. Goals & Success Metrics
**Tujuan MVP:** Menghadirkan aplikasi web *Pixel Industrial* berbasis Docker (Nginx + Node.js + PostgreSQL) yang memungkinkan user memvalidasi akun GitHub, menyelesaikan kuis *vibe coding*, mencetak kartu DevChip ke database, dan berinteraksi di galeri komunitas.

| Metrik | Target | Cara mengukur |
| :--- | :--- | :--- |
| Waktu menyelesaikan alur profil GitHub + kuis | < 90 detik | Uji coba langsung dengan stopwatch saat dry run demo |
| Pengguna uji berhasil mencetak & melihat kartu di galeri tanpa dibantu | 4 dari 5 orang | Uji coba ke 5 teman/penguji pada instance Docker lokal |
| Startup penuh di Docker Desktop (`docker compose up -d --build`) | 1 perintah, 0 error | Menjalankan `docker compose up -d --build` dari fresh clone |

**Non-goals:**
- Bukan platform manajemen proyek/keuangan/sistem informasi CRUD biasa.
- Tidak menyediakan login OAuth penuh atau akses ke repositori *private* GitHub.
- Tidak ditujukan untuk monetisasi/langganan berbayar pada tahap MVP.

## 4. Target Users
| Peran | Profil | Kebutuhan utama | Konteks pemakaian |
| :--- | :--- | :--- | :--- |
| Developer / Mahasiswa IT (Pengguna Utama) | Mahasiswa atau developer yang aktif di GitHub dan akrab dengan budaya *vibe coding* | Membuat kartu identitas developer yang unik, lucu, dan bisa di-download/dibagikan | Browser desktop maupun mobile (min 360 px) |
| Dosen / Penguji UAS | Penguji mata kuliah Komputasi Awan | Menjalankan aplikasi dengan mudah di Docker Desktop dan memverifikasi Web Server + Database Server | Laptop/PC penguji via `docker compose up` dan browser |

## 5. User Stories & Acceptance Criteria
| ID | User Story | Prioritas | Acceptance Criteria |
| :--- | :--- | :--- | :--- |
| US-01 | Sebagai developer, aku mau memasukkan username GitHub (wajib) dan tech stack agar profilku tervalidasi dan disinkronkan sebelum kuis. | Must | 1. Jika username GitHub valid dan ditemukan di GitHub API (atau cache DB), avatar dan jumlah repo publik tampil lalu lanjut ke kuis.<br>2. Jika username kosong atau tidak ditemukan (404), muncul pesan error jelas dan tidak bisa lanjut.<br>3. Jika GitHub API terkena rate limit, muncul pesan informatif tanpa membuat server crash. |
| US-02 | Sebagai developer, aku mau menjawab 6 pertanyaan acak dari bank 60 skenario *vibe coding* agar mendapatkan Archetype, Rarity Tier, dan kartu DevChip pribadiku. | Must | 1. Setiap sesi kuis mengambil 6 pertanyaan acak (1 per kategori dari bank 60 soal).<br>2. Semua 6 pertanyaan wajib dijawab sebelum tombol cetak kartu aktif.<br>3. Setelah submit, backend menghitung Archetype, Rarity (`Rare`–`Mythic`), dan 5 stat RPG lalu menyimpannya ke PostgreSQL.<br>4. Kartu DevChip langsung tampil beserta Radar Chart dan slug unik (`?chip=<slug>`). |
| US-03 | Sebagai pengunjung, aku mau melihat, mencari, memfilter, dan memberi upvote pada kartu di Galeri Komunitas agar bisa mengapresiasi kartu developer lain. | Must | 1. Semua kartu yang tersimpan tampil di galeri dan tetap ada setelah halaman di-refresh.<br>2. Filter berdasarkan `Rarity` dan pencarian teks (`nama`/`stack`/`archetype`) menampilkan hasil yang sesuai.<br>3. Klik tombol upvote menambah jumlah upvote di database dan langsung memperbarui angka di UI. |
| US-04 | Sebagai developer, aku mau melihat Statistik Global dan mengunduh kartu sebagai PNG (atau menyalin link) untuk dibagikan. | Should | 1. Halaman Statistik menampilkan total kartu, total upvote, dan distribusi archetype/rarity dari PostgreSQL.<br>2. Klik salin link menyalin URL kartu unik ke clipboard.<br>3. Klik download menghasilkan file gambar kartu yang terbaca utuh. |

## 6. Functional Requirements
| ID | Kebutuhan | Terkait | Prioritas |
| :--- | :--- | :--- | :--- |
| FR-01 | Validasi & sinkronisasi profil GitHub publik (`GET /api/github/:username`) dengan caching di PostgreSQL | US-01 | Must |
| FR-02 | Penyajian 6 pertanyaan acak dari bank 60 soal (`GET /api/quiz`) serta evaluasi & penyimpanan kartu baru (`POST /api/chips`) | US-02 | Must |
| FR-03 | Daftar galeri kartu dengan pencarian & filter rarity (`GET /api/chips`), detail per slug (`GET /api/chips/:slug`), dan upvote (`POST /api/chips/:slug/upvote`) | US-03 | Must |
| FR-04 | Agregasi statistik global dari PostgreSQL (`GET /api/stats`) dan health check (`GET /api/health`) | US-04 | Must |
| FR-05 | Export kartu ke PNG di sisi client dan salin link shareable (`?chip=<slug>`) | US-04 | Should |
| FR-06 | Endpoint SVG dinamis (`GET /api/chips/:slug/badge.svg`) untuk embed di GitHub README | US-04 | Could |

**Aturan bisnis:**
- Username GitHub **wajib** diisi dan divalidasi sebelum mencetak kartu.
- Bank soal berisi **60 pertanyaan** (6 kategori × 10 variasi soal); setiap sesi kuis mengambil 6 pertanyaan acak (1 per kategori) agar tetap cepat namun selalu bervariasi.
- Setiap kartu mendapat `slug` unik; jika username GitHub yang sama dicetak ulang, kartu baru tetap mendapat `slug` berbeda agar riwayat tidak tertimpa.
- Data GitHub (`avatar`, `public_repos`, `bio`/`top_language`) di-cache di PostgreSQL (TTL 1 jam) untuk meminimalkan hit ke GitHub API.
- Skor stat berada pada rentang `45–99`; `Rarity Tier` ditentukan dari rata-rata skor (`Rare` < 72, `Epic` 72–81, `Legendary` 82–89, `Mythic` >= 90).

## 7. Non-Functional Requirements
- **Performa:** Halaman awal dimuat < 2 detik di localhost; request ke GitHub API memiliki timeout maksimal 4 detik.
- **Keamanan:** Validasi input di server (panjang string, format username GitHub `^[a-zA-Z0-9-]+$`, validasi opsi kuis); tidak ada secret/token hardcoded di frontend atau repositori; query PostgreSQL wajib memakai *parameterized query*.
- **Privasi:** Hanya menyimpan data publik (username GitHub, avatar URL, jumlah repo publik, tech stack, dan hasil kuis) di database lokal container.
- **Keandalan:** Container `app` menunggu `db` sehat (`pg_isready` healthcheck); data persisten tersimpan di Docker named volume sehingga tidak hilang saat container di-restart.
- **Responsif:** Nyaman dipakai mulai lebar layar `360 px` hingga desktop `1440 px`.
- **Aksesibilitas:** Kontras teks tinggi sesuai tema industrial, seluruh tombol/opsi kuis dapat dioperasikan dengan keyboard, dan indikator fokus terlihat jelas.

## 8. Alur & Tampilan
**Alur utama:** Buka aplikasi → Masukkan username GitHub (wajib) & stack → Jawab 6 skenario kuis → Lihat hasil kartu DevChip → Simpan otomatis ke PostgreSQL → Jelajahi Galeri & Statistik.

```mermaid
flowchart TD
    A[Buka Aplikasi] --> B[Form Identitas & GitHub]
    B --> C{GitHub Valid?}
    C -- Tidak --> D[Tampilkan Error Spesifik]
    D --> B
    C -- Ya --> E[Jawab 6 Pertanyaan Kuis]
    E --> F[Submit ke Backend API]
    F --> G[Hitung Archetype & Simpan ke PostgreSQL]
    G --> H[Tampilkan Kartu DevChip + Radar Chart]
    H --> I[Galeri Komunitas / Statistik / Share]
```

| Halaman / Tab | Isi utama | Aksi pengguna |
| :--- | :--- | :--- |
| **Forge (Buat Kartu)** | Form wajib username GitHub, preset tech stack, wizard 6 pertanyaan kuis, dan live preview kartu microchip | Validasi GitHub, pilih jawaban, cetak kartu, download PNG, salin link |
| **Galeri Komunitas** | Grid kartu DevChip dari PostgreSQL, kotak pencarian, filter rarity | Cari kartu, filter rarity, lihat detail kartu, klik upvote |
| **Statistik Global** | KPI ringkas (total kartu, total upvote, rata-rata skor), distribusi archetype & rarity | Refresh data statistik |

**Kondisi yang wajib ditangani:** kosong (belum ada kartu sesuai filter), loading (cek GitHub / simpan kartu), error (GitHub 404 / rate limit / server offline), berhasil (kartu tercetak / link tersalin).

**Gaya visual:** **Pixel Industrial** — terinspirasi perangkat keras retro (*pixel-art border*, label pin microchip, grid *dot-matrix* halus hanya di area relevan jika bermakna, tombol tactile tegas), palet warna industrial kontras tinggi (off-white/slate gelap atau warm industrial grey + aksen oranye/amber & hijau terminal), tipografi *monospaced* (`JetBrains Mono` / `Press Start 2P` atau `Silkscreen` untuk aksen pixel) dipadukan font UI bersih (`Inter` / `Space Grotesk`). Bebas dari *AI slop* (tanpa glow berlebihan atau gradient ungu-biru generik).

## 9. Data Model
| Entitas | Field | Tipe | Aturan |
| :--- | :--- | :--- | :--- |
| `chips` | id | serial | primary key, auto-increment |
| `chips` | slug | varchar(40) | unik, wajib |
| `chips` | display_name | varchar(80) | wajib |
| `chips` | github_username | varchar(60) | wajib, format username GitHub valid |
| `chips` | github_avatar | text | opsional (URL dari GitHub API) |
| `chips` | github_repos | integer | default 0, >= 0 |
| `chips` | primary_stack | varchar(80) | wajib |
| `chips` | archetype_key | varchar(40) | wajib |
| `chips` | archetype_title | varchar(80) | wajib |
| `chips` | archetype_tagline | varchar(180) | wajib |
| `chips` | rarity | varchar(20) | `Rare` / `Epic` / `Legendary` / `Mythic` |
| `chips` | vibe_score | integer | 45–99 |
| `chips` | stats | jsonb | objek `{vibe, debug, speed, architecture, caffeine}` |
| `chips` | traits | jsonb | array string maksimal 3 trait |
| `chips` | upvotes | integer | default 0, >= 0 |
| `chips` | views | integer | default 0, >= 0 |
| `chips` | created_at | timestamptz | default `NOW()` |
| `github_cache` | username | varchar(60) | primary key (lowercase) |
| `github_cache` | payload | jsonb | data profil publik GitHub |
| `github_cache` | cached_at | timestamptz | default `NOW()` |

```mermaid
erDiagram
    GITHUB_CACHE ||--o{ CHIPS : menyuplai_profil
    GITHUB_CACHE {
        string username PK
        jsonb payload
        timestamptz cached_at
    }
    CHIPS {
        int id PK
        string slug UK
        string display_name
        string github_username FK
        string rarity
        int vibe_score
        jsonb stats
        int upvotes
        timestamptz created_at
    }
```

## 10. Tech Stack
| Bagian | Pilihan | Alasan |
| :--- | :--- | :--- |
| Web Server | Nginx (`nginx:1.27-alpine`) | Web server ringan, cepat menyajikan aset statis dan reverse proxy `/api/` ke backend |
| Frontend | HTML, Tailwind CSS, Vanilla JS, Lucide Icons | Cepat dikembangkan, konsisten dengan design tokens, dan ikon tajam tanpa aset berat |
| Backend | Node.js 20 + Express | Ringan di container Alpine, mudah menangani REST API & fetch GitHub API |
| Penyimpanan | PostgreSQL 16 (`postgres:16-alpine`) | Database server standar industri dengan dukungan `JSONB` dan persistent Docker volume |
| Deploy | Docker Compose + Docker Hub | Memenuhi syarat UAS berjalan langsung di Docker Desktop dan distribusi image via Docker Hub |

**Arsitektur:**

```mermaid
flowchart LR
    U[Browser Pengguna] --> WEB[Web Server: Nginx :8080]
    WEB -->|/ statis| FE[Frontend Pixel Industrial]
    WEB -->|/api/*| APP[App Server: Node.js Express :3000]
    APP --> DB[(Database Server: PostgreSQL 16)]
    APP -.->|Validasi & Sync Profil| GH[GitHub Public API]
```

## 11. Scope
**In Scope (MVP):**
- Arsitektur 3 container Docker (`web`, `app`, `db`) dengan `docker-compose.yml` dan seed data awal (`init.sql`).
- Validasi & sinkronisasi wajib username GitHub + caching PostgreSQL.
- Bank 60 soal skenario *vibe coding* (6 soal acak per sesi), generator kartu **DevChip** (*Pixel Industrial* + SVG Radar Chart).
- Galeri Komunitas (pencarian, filter rarity, upvote) & Statistik Global.
- Export kartu PNG & salin link unik (`?chip=<slug>`).

**Out of Scope (ditunda):**
- Login / OAuth GitHub & akses private repository.
- Fitur Battle / Compare 2 kartu *head-to-head*.
- Dynamic SVG README Badge (bisa ditambahkan sebagai bonus jika waktu MVP masih tersisa).

## 12. Rencana Pengerjaan
- [x] **M1, Fondasi:** Setup repo Git, `DESIGN.md`, struktur folder `devchip`, `docker-compose.yml`, `nginx`, `db/init.sql`, dan healthcheck backend.
- [x] **M2, Fitur inti:** FR-01 (validasi & cache GitHub API), FR-02 (kuis & generator kartu DevChip), serta tampilan Pixel Industrial kartu & Radar Chart.
- [x] **M3, Pelengkap:** FR-03 & FR-04 (Galeri Komunitas, filter/search, upvote, Statistik Global), FR-05 (download PNG & share link), serta penanganan semua state (empty/loading/error).
- [x] **M4, Rilis:** Uji semua acceptance criteria di Docker Desktop, audit keamanan & anti-slop, tulis `README.md`, push ke GitHub & siapkan rilis Docker Hub.

## 13. Definition of Done
- [ ] Semua user story **Must** lulus acceptance criteria
- [ ] Tidak ada error di console browser maupun log container Docker
- [ ] Sudah diuji di layar HP (360 px) dan desktop
- [ ] Tidak ada API key atau password sensitif di repositori
- [ ] `docker compose up -d --build` berjalan mulus di Docker Desktop
- [ ] Image ter-upload ke Docker Hub pribadi & kode ter-upload ke GitHub pribadi
- [ ] `README.md` berisi cara menjalankan proyek dan URL video YouTube presentasi

## 14. Risiko, Asumsi, dan Pertanyaan Terbuka
| Jenis | Isi | Tindakan |
| :--- | :--- | :--- |
| Risiko | Rate limit GitHub Public API (60 req/jam per IP) | Gunakan tabel `github_cache` di PostgreSQL dan pesan error jelas saat limit tercapai |
| Risiko | Export PNG (`html2canvas`) bermasalah pada avatar eksternal | Aktifkan `useCORS: true` dan sediakan fallback avatar pixel lokal |
| Asumsi | Pengguna uji memiliki koneksi internet saat menguji validasi username GitHub | Sediakan juga data seed awal di `init.sql` agar galeri tetap berjalan saat offline |
| Pertanyaan | Apakah ingin langsung membuat `DESIGN.md` & `AGENTS.md` setelah PRD ini disetujui? | Konfirmasi ke user sebelum masuk tahap M1 |

## 15. Changelog
| Tanggal | Versi | Perubahan |
| :--- | :--- | :--- |
| 2026-12-14 | 0.1 | Draf pertama PRD DevChip sesuai template |
| 2026-12-14 | 0.2 | Pembaruan bank soal menjadi 60 pertanyaan (6 soal acak per sesi) |
| 2026-12-14 | 1.0.0 | Rilis MVP lengkap: 3 container Docker, 60 soal, Galeri, Statistik, Share Link, & Export PNG |
