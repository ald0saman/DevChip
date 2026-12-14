# DESIGN.md — Design Brief: DevChip (Pixel Industrial Field Unit)

## 0. Ringkasan Strategi
DevChip ditujukan untuk mahasiswa IT dan developer yang bosan dengan widget statistik GitHub yang kaku serta penguji UAS Komputasi Awan yang menilai arsitektur web + database Docker. Masalah utamanya adalah generator profil seperti Git Wrapped hanya mengandalkan riwayat commit sehingga terasa hambar bagi pemula dan tidak menangkap budaya *vibe coding*. DevChip menjanjikan konversi profil GitHub + 6 skenario kuis acak (dari bank 60 soal) menjadi kartu microchip kolektor dalam waktu di bawah 90 detik. Taruhan desain terbesarnya adalah menolak *dark-mode* dan gradient ungu-biru generik AI dengan mengadopsi estetika **Pixel Industrial Field Unit** (latar hangat `#F4F3EE`, garis tegas 2px, warna solid tanpa gradient, dan tombol mekanik tactile).

---

## 1. Design Principles

1. **Solid & Tactile, Zero Slop**
   - *Penjelasan:* Setiap permukaan, kartu, dan tombol menggunakan warna solid dengan border tegas `2px` dan *hard offset shadow* layaknya modul perangkat keras fisik.
   - *Lakukan:* Gunakan warna datar `#FFFFFF` / `#F4F3EE` dengan shadow `4px 4px 0 #141413` dan efek tekan `translate(2px, 2px)`.
   - *Jangan:* Jangan gunakan `linear-gradient`, `backdrop-filter: blur`, atau soft shadow kabur.
   - *Cara uji:* Inspeksi CSS; jika ditemukan deklarasi `gradient`, `blur(`, atau `box-shadow` dengan nilai blur > `0px`, screen dinyatakan melanggar.

2. **Hardware Telemetry Clarity**
   - *Penjelasan:* Informasi status sistem (koneksi GitHub, database Docker, skor stat, slug chip) disajikan seperti label teknis PCB agar langsung terbaca tanpa narasi panjang.
   - *Lakukan:* Tampilkan status dalam format ringkas (`DB: ONLINE`, `VIBE 88`, `CHIP #aldo-4f2a`) dengan font monospace.
   - *Jangan:* Jangan menaruh paragraf marketing atau klaim palsu di atas lipatan layar (*above the fold*).
   - *Cara uji:* Pastikan setiap label angka di kartu atau header merujuk pada data nyata dari API/PostgreSQL, bukan teks dekoratif statis.

3. **One Primary Action per View**
   - *Penjelasan:* Setiap langkah alur hanya menonjolkan satu aksi utama berwarna `--accent-orange` agar pengguna bergerak cepat dari input GitHub → kuis → kartu → galeri.
   - *Lakukan:* Gunakan `Button Primary` (`#FF4D00`) hanya untuk *Validasi GitHub*, *Lanjut/Cetak Chip*, dan *Upvote/Preview*.
   - *Jangan:* Jangan meletakkan dua tombol primer berdampingan dalam satu panel.
   - *Cara uji:* Hitung tombol dengan background `#FF4D00` pada tiap screen aktif; jumlahnya tidak boleh lebih dari satu per viewport utama.

---

## 2. Visual Direction
- **Mood:** Industrial, Tactile, Retro-Hardware, Crisp, Playful-Technical.
  - *Keputusan:* Memakai mode terang hangat (*Warm Alabaster*) dengan aksen oranye mekanik.
  - *Alasan riset:* Mayoritas tool developer (termasuk Git Wrapped) memakai *dark mode* neon; mode terang industrial membuat DevChip langsung berbeda saat demo dan ramah bagi proyektor/rekaman video YouTube.
  - *Alternatif ditolak:* *Dark mode cyberpunk* (#0B0F19 + neon cyan/purple) ditolak karena identik dengan template AI generik.
- **Referensi:**
  1. **Teenage Engineering (OP-1 / Field Series):** Diambil komposisi panel datar, warna off-white hangat, dan aksen oranye fungsional untuk tombol aksi utama.
  2. **Game Boy / Cartridge Hardware:** Diambil siluet persegi tajam, pin kaki microchip pada kartu, dan badge kode seri.
  3. **Nothing OS / Dot-Matrix Telemetry:** Diambil pemakaian font monospaced untuk angka skor dan indikator status koneksi.
- **Yang Dihindari:**
  1. *Gradient ungu-biru/cyan-pink:* Terlalu identik dengan hasil AI generik (*slop*).
  2. *Glassmorphism (`backdrop-filter: blur`):* Mengurangi ketajaman kontras dan terasa seperti template SaaS biasa.
  3. *Radius seragam `16px–24px` di semua elemen:* Melemahkan karakter hardware/pixel yang seharusnya bersudut tajam (`2px–4px`).
  4. *Latar grid/glow penuh layar:* Mengganggu keterbacaan teks kuis dan memicu kepadatan visual tanpa fungsi.
  5. *Ilustrasi maskot 3D/AI generik:* Diganti dengan ikon pixel SVG sederhana dan avatar GitHub asli.
- **Gaya Ikon, Ilustrasi, Foto, & Motion:**
  - *Ikon:* **Lucide Icons** (`lucide`) dengan stroke `2px` konsisten (`16px`–`20px`) agar tajam dan selaras dengan garis border `2px` industrial; ornamen pin kaki microchip memakai SVG/CSS blok solid.
  - *Framework Styling:* **Tailwind CSS** dikonfigurasi mengikuti seluruh token warna, font, dan shadow pada bagian 3 (tanpa memakai class gradient atau blur bawaan Tailwind).
  - *Foto/Avatar:* Avatar GitHub asli dibingkai kotak `2px solid #141413` dengan fallback inisial pixel.
  - *Motion:* Snap mekanik cepat (`120ms cubic-bezier(0.2, 0, 0, 1)`) untuk hover/tekan tombol; transisi tab instan (`0ms` atau fade `150ms`) tanpa animasi lambat.

---

## 3. Design Tokens

| Kategori | Token | Nilai | Peran & Alasan |
| :--- | :--- | :--- | :--- |
| **Warna** | `--color-primary` | `#FF4D00` | Signal Orange; tombol aksi utama & highlight aktif agar kontras di atas alabaster |
| | `--color-primary-hover` | `#E04300` | Hover state tombol primer |
| | `--color-secondary` | `#1D4ED8` | Industrial Cobalt; link, stat bar, dan tier `Rare` |
| | `--color-neutral-50` | `#FFFFFF` | Permukaan panel & kartu utama |
| | `--color-neutral-100` | `#F4F3EE` | Canvas latar halaman (Warm Alabaster, tidak silau) |
| | `--color-neutral-200` | `#E8E6DF` | Area input recessed, progress track, kotak archetype |
| | `--color-neutral-400` | `#A8A69E` | Border sekunder / disabled border |
| | `--color-neutral-600` | `#575650` | Teks sekunder / caption (kontras > 5.5:1 di `#F4F3EE`) |
| | `--color-neutral-900` | `#141413` | Charcoal Ink; teks utama, border `2px`, dan hard shadow |
| | `--color-success` | `#008A56` | Terminal Green; status DB/GitHub valid & tier `Epic` |
| | `--color-warning` | `#D97706` | Amber; peringatan rate limit & tier `Legendary` |
| | `--color-error` | `#DC2626` | Crimson; error validasi & tier `Mythic` |
| | `--color-info` | `#0284C7` | Info banner |
| **Tipografi** | `--font-pixel` | `'Silkscreen', monospace` | Badge rarity, kode chip (`CHIP-01`), label step; memberi identitas pixel lucu |
| | `--font-heading` | `'Space Grotesk', sans-serif` | Judul halaman & pertanyaan kuis; geometris modern, tegas (menolak Inter/Roboto default) |
| | `--font-mono` | `'JetBrains Mono', monospace` | Handle GitHub, angka stat, status Docker, slug |

```css
:root {
  /* Colors */
  --color-primary: #FF4D00;
  --color-primary-hover: #E04300;
  --color-secondary: #1D4ED8;
  --color-neutral-50: #FFFFFF;
  --color-neutral-100: #F4F3EE;
  --color-neutral-200: #E8E6DF;
  --color-neutral-400: #A8A69E;
  --color-neutral-600: #575650;
  --color-neutral-900: #141413;
  --color-success: #008A56;
  --color-warning: #D97706;
  --color-error: #DC2626;
  --color-info: #0284C7;

  /* Typography */
  --font-pixel: 'Silkscreen', 'JetBrains Mono', monospace;
  --font-heading: 'Space Grotesk', system-ui, sans-serif;
  --font-body: 'Space Grotesk', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;

  --text-display: 2rem;      /* 32px, lh 1.15, fw 700, ls -0.02em */
  --text-h2: 1.375rem;       /* 22px, lh 1.25, fw 700, ls -0.01em */
  --text-h3: 1.0625rem;      /* 17px, lh 1.35, fw 700 */
  --text-body: 0.9375rem;    /* 15px, lh 1.55, fw 400 */
  --text-caption: 0.75rem;   /* 12px, lh 1.4, fw 500, ls 0.04em */

  /* Spacing (4px base) */
  --space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
  --space-5: 20px;  --space-6: 24px;  --space-8: 32px;  --space-10: 40px;

  /* Radius */
  --radius-none: 0px;
  --radius-xs: 2px;
  --radius-sm: 4px;

  /* Hard Offset Shadows */
  --shadow-sm: 2px 2px 0px #141413;
  --shadow-md: 4px 4px 0px #141413;
  --shadow-lg: 6px 6px 0px #141413;

  /* Breakpoints & Z-Index & Motion */
  --bp-sm: 360px;  --bp-md: 768px;  --bp-lg: 1080px;
  --z-base: 1;     --z-sticky: 20;  --z-modal: 40;  --z-toast: 60;
  --motion-snap: 120ms cubic-bezier(0.2, 0, 0, 1);
}
```
*Aturan radius:* `--radius-xs` (`2px`) untuk badge/tag/chip; `--radius-sm` (`4px`) untuk button, input, panel, dan card; `--radius-none` untuk progress bar internal. *Dark mode tidak disertakan pada MVP* agar fokus pada konsistensi kontras Industrial Field Unit.

---

## 4. Screen Inventory

| Nama Screen | Tujuan | Pengguna | Entry Point | Prioritas |
| :--- | :--- | :--- | :--- | :--- |
| **Forge — Identitas & Kuis** | Validasi wajib GitHub + jawab 6 soal acak (dari 60 soal) | Developer, Penguji | `/` (Tab `Forge`) | MVP |
| **Forge — Hasil Kartu DevChip** | Menampilkan kartu microchip, Radar Chart, download PNG, & share link | Developer, Penguji | Setelah submit kuis atau `/?chip=<slug>` | MVP |
| **Galeri Komunitas** | Menjelajahi, mencari, memfilter rarity, & upvote kartu tersimpan | Semua pengunjung | Tab `Galeri` | MVP |
| **Statistik Global** | Menampilkan KPI jumlah chip, upvote, & distribusi archetype/rarity | Penguji, Developer | Tab `Statistik` | MVP |
| **Modal Detail Kartu** | Melihat kartu penuh dari galeri tanpa meninggalkan halaman galeri | Semua pengunjung | Klik `Preview` di Galeri | MVP |
| **Head-to-Head Compare** | Membandingkan Radar Chart 2 kartu developer | Developer | `/compare` | Berikutnya |

---

## 5. User Flow

### Journey 1: Validasi GitHub & Cetak Kartu (Core Flow)
1. **Pemicu:** User membuka `/` (`Forge`).
2. User mengisi `Nama`, `Username GitHub` (wajib), dan memilih `Tech Stack` → klik `Validasi & Mulai Kuis`.
3. **Titik Keputusan:** Backend cek `github_cache` (PostgreSQL) atau fetch GitHub Public API.
   - *Jalur Gagal:* Username kosong/format salah/404/rate limit → tampil banner error spesifik; user tetap di step profil dan dapat memperbaiki input.
   - *Jalur Sukses:* Avatar & jumlah repo tampil di preview chip; backend kirim 6 pertanyaan acak (1 per kategori dari bank 60 soal) → masuk ke step kuis.
4. User menjawab 6 pertanyaan satu per satu → klik `Cetak DevChip`.
5. **Kondisi Sukses:** Backend hitung Archetype, Rarity, dan 5 stat, simpan ke tabel `chips`, tampilkan kartu lengkap + tombol `Download PNG` & `Salin Link`.

### Journey 2: Eksplorasi & Apresiasi di Galeri Komunitas
1. **Pemicu:** User klik tab `Galeri` di `Topbar`.
2. Sistem memanggil `GET /api/chips` → merender grid kartu ringkas.
3. User mengetik kata kunci atau memilih `Rarity` di `Select` → daftar tersaring otomatis.
4. User klik `▲ Upvote` → `POST /api/chips/:slug/upvote` memperbarui database dan angka pada tombol.
   - *Jalur Gagal:* Jika koneksi gagal, angka tidak berubah dan muncul `Toast` error.

### Journey 3: Buka Link Kartu Unik & Cek Statistik Global
1. **Pemicu:** User membuka URL `/?chip=<slug>` atau klik tab `Statistik`.
2. Jika ada parameter `?chip=`, sistem memanggil `GET /api/chips/:slug` (menambah `views`) dan langsung menampilkan kartu tersebut di `Forge` (atau menampilkan Empty/Error state jika slug tidak ditemukan).
3. Di tab `Statistik`, sistem memanggil `GET /api/stats` dan merender 4 KPI + grafik bar distribusi archetype dan rarity.

---

## 6. Layout per Screen

### Screen 1: Forge (Identitas, Kuis, & Hasil Kartu)
- **Urutan Section:** `Topbar` → `Hero Strip Ringkas` (1 judul + 1 kalimat) → Grid 2 Kolom: Kiri `Panel Step (Profil / Kuis / Selesai)`, Kanan `DevChip Card Preview`.
- **Hierarki Visual:** (1) Kartu DevChip + Rarity badge, (2) Judul step/pertanyaan aktif, (3) Tombol CTA oranye.
- **Primary Action:** `Validasi & Mulai Kuis` (di step 1) / `Lanjut` atau `Cetak DevChip` (di step 2) / `Download PNG` (di step 3).
- **Aksi Sekunder:** Chip preset tech stack, tombol `Kembali`, `Salin Link`, `Buat Kartu Baru`.
- **Komponen dipakai:** `Topbar`, `Input`, `Badge`, `Button`, `Card (DevChip)`, `Toast`.
- **Sengaja disembunyikan:** Daftar 60 soal lengkap, form admin, dan navigasi sekunder agar fokus ke penyelesaian kuis < 90 detik.

### Screen 2: Galeri Komunitas
- **Urutan Section:** `Topbar` → `Filter Bar` (Judul + `Input` cari + `Select` rarity) → `Card Grid` (3 kolom desktop) / `Empty State`.
- **Hierarki Visual:** (1) Nama & Archetype pada tiap mini-card, (2) Rarity Badge, (3) Tombol Upvote.
- **Primary Action:** `▲ Upvote` (per kartu) / `Reset Filter` (saat kosong).
- **Aksi Sekunder:** `Preview` (membuka `Modal Detail Kartu`), pencarian, filter dropdown.
- **Komponen dipakai:** `Topbar`, `Input`, `Select`, `Card (Mini)`, `Badge`, `Button`, `Modal`, `Empty State`, `Toast`.
- **Sengaja disembunyikan:** Radar chart besar di dalam grid kartu (dipindahkan ke modal preview agar grid tetap ringkas).

### Screen 3: Statistik Global
- **Urutan Section:** `Topbar` → `Header + Tombol Refresh` → `KPI Row (4 Kartu Metrik)` → `2-Kolom Breakdown Table/Bar (Archetype & Rarity)`.
- **Hierarki Visual:** (1) Angka KPI besar (`--font-pixel`), (2) Bar distribusi Archetype, (3) Bar distribusi Rarity.
- **Primary Action:** `Refresh Data`.
- **Aksi Sekunder:** Tidak ada.
- **Komponen dipakai:** `Topbar`, `Card (KPI)`, `Tabel/List Breakdown`, `Button`, `Toast`.

---

## 7. Component Library

1. **Button**
   - *Kegunaan:* Memicu aksi utama, navigasi step, atau upvote.
   - *Anatomi:* Label teks + ikon opsional, border `2px solid #141413`, shadow `--shadow-sm`.
   - *Variant:* `primary` (`#FF4D00`), `secondary` (`#FFFFFF`), `ghost` (`#E8E6DF`); ukuran `md` (tinggi `44px`), `sm` (tinggi `36px`, khusus aksi dalam kartu).
   - *State:* default, hover (geser warna `#E04300`/`#E8E6DF`), focus (ring `2px solid #FF4D00`), active (`translate(2px, 2px)`), disabled (`opacity: 0.5`, tanpa shadow), loading (teks status).
   - *Aturan:* Maksimal 1 `primary` per panel aktif.

2. **Input**
   - *Kegunaan:* Input teks nama, username GitHub, tech stack, dan kotak pencarian.
   - *Anatomi:* Label di atas + prefix opsional (`github.com/`) + field `2px solid #141413` + teks bantuan/error di bawah.
   - *Variant:* `text`, `search`, `prefixed`.
   - *State:* default, focus (outline `#FF4D00`), disabled, error (border `#DC2626` + pesan teks).
   - *Aturan:* Selalu sertakan `<label>` eksplisit, bukan hanya placeholder.

3. **Select**
   - *Kegunaan:* Memilih filter `Rarity` di Galeri Komunitas.
   - *Anatomi:* Native `<select>` bergaya industrial `2px solid #141413` dengan panah tajam.
   - *State:* default, focus, disabled.
   - *Aturan:* Gunakan untuk pilihan <= 6 opsi; untuk preset stack di `Forge`, gunakan chip pilihan cepat.

4. **Card (DevChip & Mini-Card & KPI)**
   - *Kegunaan:* Wadah kartu kolektor utama (dengan pin kaki microchip + Radar SVG), kartu ringkas galeri, dan metrik KPI.
   - *Anatomi:* Border `2px solid #141413`, `--shadow-lg` (utama) atau `--shadow-md` (galeri), header badge rarity, isi, footer meta.
   - *Variant:* `devchip-full`, `mini-gallery`, `kpi-box`.
   - *State:* default, hover (pada `mini-gallery` shadow naik ke `--shadow-lg`).

5. **Navigasi (`Topbar`)**
   - *Kegunaan:* Perpindahan 3 screen utama dan pemantau status `Docker + DB`.
   - *Anatomi:* Logo pixel DevChip + 3 tab tombol + status pill (`DB: ONLINE`).
   - *State:* default, active (`#FF4D00` teks putih), focus.

6. **Modal (`Detail Kartu`)**
   - *Kegunaan:* Menampilkan kartu DevChip penuh + tombol Download PNG/Salin Link dari Galeri.
   - *Anatomi:* Overlay gelap solid `rgba(20,20,19,0.72)` (tanpa blur), kotak dialog `2px solid #141413`, tombol tutup `X` di kanan atas.
   - *State:* open, closed (tutup via `Esc`, tombol `X`, atau klik backdrop).

7. **Toast**
   - *Kegunaan:* Umpan balik singkat (link disalin, gagal upvote).
   - *Anatomi:* Kotak solid `#141413` teks `#FFFFFF` dengan strip kiri warna semantik (`#008A56` atau `#DC2626`).
   - *Aturan:* Hilang otomatis setelah 2.5 detik; gunakan `aria-live="polite"`.

8. **Tabel / List (`Breakdown List`)**
   - *Kegunaan:* Menampilkan daftar distribusi Archetype dan Rarity di `Statistik Global`.
   - *Anatomi:* Baris label + angka persentase monospace + bar solid proporsional.

9. **Badge**
   - *Kegunaan:* Menampilkan Rarity (`RARE`, `EPIC`, `LEGENDARY`, `MYTHIC`), nomor step, dan trait developer.
   - *Anatomi:* Padding `4px 8px`, font `--font-pixel`, border `1.5px solid #141413`.

10. **Empty State**
    - *Kegunaan:* Ditampilkan saat pencarian galeri tidak menemukan kartu atau database kosong.
    - *Anatomi:* Kotak border putus-putus `2px dashed #575650`, pesan jelas, dan tombol `Reset Filter`.

---

## 8. State per Screen Kunci

| Screen | Empty | Loading | Error | Success | Offline / Lambat |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Forge** | Preview awal memakai placeholder *Sample Chip* berlabel `PREVIEW` | Button teks `MEMVALIDASI GITHUB...` / `MENCETAK CHIP...` (tanpa skeleton agar tidak terasa fake) | Banner merah: *"Username GitHub tidak ditemukan (404). Periksa ejaan lalu coba lagi."* + fokus ke input | Banner hijau: *"DevChip #slug berhasil dicetak dan disimpan ke PostgreSQL."* | Timeout 4 dtk: *"Koneksi GitHub lambat/terbatas. Coba lagi dalam beberapa saat."* |
| **Galeri** | Kotak dashed: *"Tidak ada DevChip yang cocok dengan filter ini."* + tombol `Reset Filter` | Teks `MEMUAT DATA GALERI...` di area grid | *"Gagal mengambil data dari server. Klik Muat Ulang."* + tombol retry | Kartu tampil; klik upvote langsung memperbarui angka & toast *"Upvote tercatat!"* | *"Koneksi lambat, memuat ulang daftar kartu..."* |
| **Statistik** | *"Belum ada data kartu tercatat di PostgreSQL."* | Angka KPI menampilkan `--` dengan label `MEMUAT...` | *"Gagal memuat statistik database."* + tombol `Refresh Data` | 4 KPI & bar breakdown tampil penuh | Menampilkan data terakhir atau pesan timeout dengan tombol `Refresh Data` |

---

## 9. Responsive Behavior

| Breakpoint | Layout & Navigasi | Tap Target & Komponen | Prioritas Konten |
| :--- | :--- | :--- | :--- |
| **Mobile (`360px–767px`)** | `Forge` bertumpuk 1 kolom (Form/Kuis di atas, Kartu Preview di bawah); `Topbar` tab pindah ke baris kedua penuh | Tinggi tombol & opsi kuis minimal `44px`; kartu lebar `100%` (maks `380px`) | Form input & pertanyaan kuis tampil penuh di atas; status pill Docker diringkas jadi `DB: OK` |
| **Tablet (`768px–1079px`)** | `Forge` 1 atau 2 kolom sempit; Galeri 2 kolom | Filter bar galeri rata kiri-kanan | Semua elemen utama tampil seimbang |
| **Desktop (`>= 1080px`)** | `Forge` 2 kolom (`1.05fr` Form/Kuis : `0.95fr` Kartu Preview); Galeri 3 kolom | Lebar container maks `1160px`; Modal preview terpusat | Kartu preview selalu terlihat berdampingan saat user mengisi kuis |

---

## 10. Accessibility (Target WCAG 2.2 AA)
- **Rasio Kontras Aktual:**
  - Teks `#141413` di atas `#F4F3EE`: **~16.4:1** (Lulus AAA).
  - Teks `#141413` di atas `#FFFFFF`: **~18.5:1** (Lulus AAA).
  - Teks `#575650` di atas `#F4F3EE`: **~6.6:1** (Lulus AA).
  - Teks `#FFFFFF` di atas `#008A56` (Success): **~4.52:1** (Lulus AA untuk teks normal; gunakan `font-weight: 700` agar makin terbaca).
  - Teks `#141413` di atas `#FF4D00` (CTA): **~5.4:1** — **Catatan penting:** gunakan teks `#141413` (hitam pekat, bold) atau gelapkan tombol menjadi `#D93E00` jika memakai teks `#FFFFFF` agar rasio tetap >= 4.5:1! *(Keputusan: gunakan teks `#141413` bold pada tombol `#FF4D00` atau `#FFFFFF` pada `#D93E00` — pilih `#141413` bold di atas `#FF4D00` karena paling kontras dan khas Teenage Engineering).*
- **Focus Ring & Urutan Fokus:** `outline: 2px solid #FF4D00; outline-offset: 2px;` pada `:focus-visible`. Urutan tab: `Topbar` → `Form/Opsi Kuis` → `Tombol Aksi` → `Kartu Preview`.
- **Keyboard Navigation:** `Tab`/`Shift+Tab` berpindah antar kontrol; `Enter`/`Space` memilih opsi kuis atau tombol; `Esc` menutup `Modal Detail Kartu`.
- **ARIA & Non-Color Error:** Tab memakai `role="tablist"`, `role="tab"`, `aria-selected`; modal memakai `role="dialog"` & `aria-modal="true"`; toast memakai `aria-live="polite"`; error selalu disertai ikon/label teks `[ERROR]` bukan hanya warna merah.
- **Reduced Motion & Zoom 200%:** Hormati `@media (prefers-reduced-motion: reduce)` dengan mematikan transisi; layout berbasis CSS Grid/Flexbox fleksibel aman hingga zoom 200% tanpa scroll horizontal.

---

## 11. Asumsi, Risiko, dan Pertanyaan Terbuka
- **Asumsi:** Pengguna memiliki akses internet saat validasi GitHub pertama kali; pengguna memahami istilah dasar developer (*commit*, *deploy*, *debug*) dalam bahasa Indonesia santai.
- **Risiko Desain Terbesar:**
  1. Teks `#FFFFFF` di atas `#FF4D00` memiliki kontras di bawah 4.5:1 — dimitigasi dengan memakai teks `#141413` (bold) di atas tombol `#FF4D00`.
  2. Avatar GitHub beresolusi rendah atau gagal dimuat saat export PNG — dimitigasi dengan fallback avatar inisial SVG lokal.
- **Validasi via User Testing:** Uji apakah 6 pertanyaan acak dari bank 60 soal terasa variatif dan cukup cepat (< 90 detik), serta uji keterbacaan font pixel `--font-pixel` di layar HP 360px.

---

## 12. Serah Terima ke Developer
- **Urutan Pengerjaan Disarankan:**
  1. Setup `docker-compose.yml` (`nginx`, `app`, `db`), `db/init.sql` (tabel `chips`, `github_cache`, dan seed bank 60 soal `quiz_questions`).
  2. Bangun komponen CSS token & library (`Button`, `Input`, `Select`, `Card`, `Badge`, `Modal`, `Toast`, `Empty State`) sesuai bagian 3 dan 7.
  3. Implementasi API backend (`/api/health`, `/api/github/:username`, `/api/quiz`, `/api/chips`, `/api/chips/:slug/upvote`, `/api/stats`).
  4. Hubungkan alur `Forge` → `Galeri` → `Statistik` + export PNG dan verifikasi di semua state & breakpoint.
- **Checklist Kualitas Sebelum Rilis:**
  - [ ] Tidak ada gradient dekoratif, blur, atau shadow kabur di CSS
  - [ ] Semua komponen pada bagian 6 memakai token bagian 3 dan komponen bagian 7
  - [ ] Kontras tombol primer (`#141413` di atas `#FF4D00`) dan seluruh teks >= 4.5:1
  - [ ] Seluruh state (empty, loading, error, success) teruji di `360px` dan desktop
  - [ ] `docker compose up -d --build` berjalan bersih tanpa error
