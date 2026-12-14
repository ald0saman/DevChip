-- DevChip PostgreSQL Schema & Seed Data
-- Issue #2: github_cache, chips, quiz_questions (60 questions + 4 seed chips)

CREATE TABLE IF NOT EXISTS github_cache (
  username VARCHAR(60) PRIMARY KEY,
  payload JSONB NOT NULL,
  cached_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chips (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(40) UNIQUE NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  github_username VARCHAR(60) NOT NULL,
  github_avatar TEXT,
  github_repos INTEGER NOT NULL DEFAULT 0 CHECK (github_repos >= 0),
  primary_stack VARCHAR(80) NOT NULL,
  archetype_key VARCHAR(40) NOT NULL,
  archetype_title VARCHAR(80) NOT NULL,
  archetype_tagline VARCHAR(180) NOT NULL,
  rarity VARCHAR(20) NOT NULL CHECK (rarity IN ('Rare', 'Epic', 'Legendary', 'Mythic')),
  vibe_score INTEGER NOT NULL CHECK (vibe_score BETWEEN 45 AND 99),
  stats JSONB NOT NULL,
  traits JSONB NOT NULL,
  upvotes INTEGER NOT NULL DEFAULT 0 CHECK (upvotes >= 0),
  views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chips_created_at ON chips (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chips_rarity ON chips (rarity);
CREATE INDEX IF NOT EXISTS idx_chips_archetype ON chips (archetype_key);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id SERIAL PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  category VARCHAR(40) NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Seed: 60 Quiz Questions (6 categories x 10 questions)
INSERT INTO quiz_questions (code, category, question, options) VALUES
-- 1. Vibe Coding (vc-01 .. vc-10)
('vc-01', 'Vibe Coding', 'Saat mulai bikin fitur baru dari nol, langkah pertamamu biasanya apa?', $$[
  {"id":"a","text":"Tulis prompt ke AI lalu langsung test hasil kodenya","scores":{"vibe":20,"debug":8,"speed":18,"architecture":6,"caffeine":14},"archetype":"prompt-sorcerer"},
  {"id":"b","text":"Gambar diagram arsitektur dan skema DB dulu di catatan","scores":{"vibe":12,"debug":14,"speed":8,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"c","text":"Buka halaman kosong, pasang grid pixel, lalu atur warna","scores":{"vibe":18,"debug":10,"speed":12,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Copas boilerplate repo lama dan langsung jalankan di lokal","scores":{"vibe":14,"debug":10,"speed":20,"architecture":8,"caffeine":16},"archetype":"production-daredevil"}
]$$::jsonb),
('vc-02', 'Vibe Coding', 'Jam menunjukkan pukul 01.30 pagi dan fitur belum kelar. Bagaimana reaksimu?', $$[
  {"id":"a","text":"Seduh kopi kedua, nyalakan lo-fi, dan lanjut refactor bersih","scores":{"vibe":16,"debug":14,"speed":10,"architecture":18,"caffeine":20},"archetype":"midnight-architect"},
  {"id":"b","text":"Minta AI bantu pecah tugas jadi potongan kecil biar cepat kelar","scores":{"vibe":20,"debug":10,"speed":18,"architecture":10,"caffeine":12},"archetype":"prompt-sorcerer"},
  {"id":"c","text":"Push dulu seadanya yang penting jalan, besok pagi dirapikan","scores":{"vibe":14,"debug":8,"speed":20,"architecture":6,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Cek ulang container dan environment biar tidak ada bug siluman","scores":{"vibe":12,"debug":18,"speed":10,"architecture":16,"caffeine":14},"archetype":"docker-alchemist"}
]$$::jsonb),
('vc-03', 'Vibe Coding', 'AI ngasih kode 120 baris yang langsung jalan, tapi kamu kurang paham bagian tengahnya. Sikapmu?', $$[
  {"id":"a","text":"Baca baris demi baris dan tulis ulang bagian yang meragukan","scores":{"vibe":12,"debug":18,"speed":8,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"b","text":"Tanya balik ke AI minta penjelasan singkat per fungsi","scores":{"vibe":18,"debug":14,"speed":14,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"},
  {"id":"c","text":"Selama lulus tes dan tidak error, langsung lanjut fitur berikutnya","scores":{"vibe":16,"debug":8,"speed":20,"architecture":6,"caffeine":14},"archetype":"production-daredevil"},
  {"id":"d","text":"Tambahkan log di titik kritis untuk memastikan alurnya benar","scores":{"vibe":12,"debug":20,"speed":12,"architecture":12,"caffeine":14},"archetype":"console-detective"}
]$$::jsonb),
('vc-04', 'Vibe Coding', 'Gaya penamaan commit Git favoritmu saat ngebut mengerjakan tugas?', $$[
  {"id":"a","text":"Conventional commit rapi lengkap dengan scope dan nomor issue","scores":{"vibe":12,"debug":14,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Pesan singkat jelas seperti fix bug login atau update card","scores":{"vibe":16,"debug":12,"speed":18,"architecture":12,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"wip, fix lagi, atau bismillah jalan","scores":{"vibe":20,"debug":6,"speed":20,"architecture":4,"caffeine":18},"archetype":"production-daredevil"},
  {"id":"d","text":"Pakai ringkasan otomatis dari diff yang dirapikan bareng AI","scores":{"vibe":18,"debug":10,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('vc-05', 'Vibe Coding', 'Saat menemui library baru yang dokumentasinya panjang banget, kamu pilih?', $$[
  {"id":"a","text":"Minta AI buatkan contoh minimal sesuai kasusku lalu eksperimen","scores":{"vibe":20,"debug":10,"speed":18,"architecture":10,"caffeine":12},"archetype":"prompt-sorcerer"},
  {"id":"b","text":"Baca bagian Quickstart dan API reference intinya saja","scores":{"vibe":14,"debug":14,"speed":14,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Langsung install, coba panggil, dan baca pesan error-nya","scores":{"vibe":14,"debug":16,"speed":18,"architecture":8,"caffeine":16},"archetype":"console-detective"},
  {"id":"d","text":"Uji dulu di container terpisah supaya proyek utama tetap aman","scores":{"vibe":12,"debug":14,"speed":10,"architecture":18,"caffeine":12},"archetype":"docker-alchemist"}
]$$::jsonb),
('vc-06', 'Vibe Coding', 'Seberapa sering kamu melakukan refactor kode yang sebenarnya sudah jalan?', $$[
  {"id":"a","text":"Selalu, kalau ada duplikasi atau fungsi terlalu panjang","scores":{"vibe":12,"debug":16,"speed":8,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"b","text":"Kalau menyentuh tampilan UI biar komponennya makin konsisten","scores":{"vibe":18,"debug":12,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"c","text":"Jarang, prinsipku: kalau sudah jalan jangan disentuh dulu","scores":{"vibe":16,"debug":8,"speed":20,"architecture":6,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Minta AI review singkat lalu rapikan bagian yang paling berisiko","scores":{"vibe":18,"debug":14,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('vc-07', 'Vibe Coding', 'Teman satu tim minta bantuan mendadak karena demonya 30 menit lagi. Peranmu?', $$[
  {"id":"a","text":"Jadi navigator, cari akar error di log dan network tab","scores":{"vibe":14,"debug":20,"speed":14,"architecture":12,"caffeine":16},"archetype":"console-detective"},
  {"id":"b","text":"Langsung hotfix jalur utama supaya alur demo aman dulu","scores":{"vibe":16,"debug":12,"speed":20,"architecture":8,"caffeine":18},"archetype":"production-daredevil"},
  {"id":"c","text":"Rapikan container dan env lokal biar aplikasi nyala tanpa error","scores":{"vibe":12,"debug":16,"speed":14,"architecture":16,"caffeine":14},"archetype":"docker-alchemist"},
  {"id":"d","text":"Poles tampilan tombol dan pesan error biar tidak memalukan pas demo","scores":{"vibe":18,"debug":10,"speed":14,"architecture":14,"caffeine":12},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('vc-08', 'Vibe Coding', 'Menurutmu, tanda kode yang bikin hati tenang itu seperti apa?', $$[
  {"id":"a","text":"Struktur folder jelas, fungsi kecil, dan mudah diuji ulang","scores":{"vibe":14,"debug":16,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Bisa langsung jalan di mesin siapa saja dengan satu perintah","scores":{"vibe":14,"debug":14,"speed":14,"architecture":18,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"c","text":"UI-nya rapi, responsif di HP, dan tidak ada glitch visual","scores":{"vibe":20,"debug":10,"speed":12,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Selesai lebih cepat dari jadwal dengan prompt yang tepat sasaran","scores":{"vibe":20,"debug":8,"speed":20,"architecture":10,"caffeine":12},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('vc-09', 'Vibe Coding', 'Saat stuck di satu masalah lebih dari 45 menit, jurus andalanmu?', $$[
  {"id":"a","text":"Berdiri sebentar, bikin kopi, lalu baca ulang alur dari awal","scores":{"vibe":14,"debug":16,"speed":8,"architecture":18,"caffeine":20},"archetype":"midnight-architect"},
  {"id":"b","text":"Pasang log di setiap langkah untuk membuktikan asumsi mana yang salah","scores":{"vibe":12,"debug":20,"speed":12,"architecture":14,"caffeine":14},"archetype":"console-detective"},
  {"id":"c","text":"Tulis ulang konteks masalahnya dengan rapi ke AI untuk sudut pandang baru","scores":{"vibe":18,"debug":14,"speed":16,"architecture":12,"caffeine":12},"archetype":"prompt-sorcerer"},
  {"id":"d","text":"Coba pendekatan alternatif yang lebih sederhana biar cepat tembus","scores":{"vibe":16,"debug":10,"speed":20,"architecture":8,"caffeine":14},"archetype":"production-daredevil"}
]$$::jsonb),
('vc-10', 'Vibe Coding', 'Kalau proyekmu tiba-tiba viral dan banyak user baru, apa yang paling bikin deg-degan?', $$[
  {"id":"a","text":"Database dan cache kuat atau tidak menahan lonjakan request","scores":{"vibe":12,"debug":14,"speed":10,"architecture":20,"caffeine":16},"archetype":"docker-alchemist"},
  {"id":"b","text":"Ada edge case input aneh yang belum sempat divalidasi","scores":{"vibe":12,"debug":20,"speed":10,"architecture":16,"caffeine":14},"archetype":"console-detective"},
  {"id":"c","text":"Tampilannya tetap rapi di semua ukuran layar HP pengunjung","scores":{"vibe":18,"debug":10,"speed":12,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Santai saja, pantau log sambil siap deploy perbaikan cepat","scores":{"vibe":18,"debug":12,"speed":20,"architecture":8,"caffeine":18},"archetype":"production-daredevil"}
]$$::jsonb),

-- 2. Debugging (db-01 .. db-10)
('db-01', 'Debugging', 'Muncul error undefined is not a function di produksi. Senjata pertamamu?', $$[
  {"id":"a","text":"Buka stack trace, cek baris tepat sebelum error, dan reproduksi lokal","scores":{"vibe":12,"debug":20,"speed":12,"architecture":16,"caffeine":14},"archetype":"console-detective"},
  {"id":"b","text":"Tempel pesan error beserta potongan kode ke AI untuk diagnosa cepat","scores":{"vibe":18,"debug":14,"speed":18,"architecture":10,"caffeine":12},"archetype":"prompt-sorcerer"},
  {"id":"c","text":"Tambahkan optional chaining di tempat error lalu redeploy kilat","scores":{"vibe":14,"debug":8,"speed":20,"architecture":6,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Cek perbedaan versi Node/env antara container lokal dan server","scores":{"vibe":12,"debug":18,"speed":12,"architecture":16,"caffeine":12},"archetype":"docker-alchemist"}
]$$::jsonb),
('db-02', 'Debugging', 'Bug hanya muncul di HP penguji tapi di laptopmu selalu normal. Reaksimu?', $$[
  {"id":"a","text":"Buka DevTools mobile emulation dan cek lebar viewport 360px","scores":{"vibe":16,"debug":18,"speed":14,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Cek tab Network siapa tahu ada request API yang timeout atau CORS","scores":{"vibe":12,"debug":20,"speed":14,"architecture":14,"caffeine":14},"archetype":"console-detective"},
  {"id":"c","text":"Minta screenshot error lalu susun daftar kemungkinan penyebab bareng AI","scores":{"vibe":18,"debug":14,"speed":16,"architecture":10,"caffeine":12},"archetype":"prompt-sorcerer"},
  {"id":"d","text":"Pastikan proxy dan host header di Nginx meneruskan request dengan benar","scores":{"vibe":12,"debug":16,"speed":12,"architecture":18,"caffeine":12},"archetype":"docker-alchemist"}
]$$::jsonb),
('db-03', 'Debugging', 'Cara favoritmu melacak data yang hilang di tengah alur API ke database?', $$[
  {"id":"a","text":"Cek payload request, query SQL, dan isi tabel langsung di psql","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":14},"archetype":"console-detective"},
  {"id":"b","text":"Tulis unit test yang gagal dulu untuk mengunci skenario error-nya","scores":{"vibe":12,"debug":18,"speed":8,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"c","text":"Pasang console log berurutan dengan label langkah 1, 2, 3","scores":{"vibe":16,"debug":16,"speed":18,"architecture":8,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Cek log container app dan db secara bersamaan","scores":{"vibe":14,"debug":18,"speed":14,"architecture":16,"caffeine":14},"archetype":"docker-alchemist"}
]$$::jsonb),
('db-04', 'Debugging', 'Query PostgreSQL terasa makin lambat saat data bertambah. Tindakanmu?', $$[
  {"id":"a","text":"Jalankan EXPLAIN ANALYZE lalu pasang index di kolom filter utama","scores":{"vibe":12,"debug":18,"speed":10,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"b","text":"Tambahkan cache atau batasi jumlah baris dengan LIMIT dan pagination","scores":{"vibe":16,"debug":14,"speed":16,"architecture":16,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"c","text":"Minta AI analisis query dan usulkan index yang paling efektif","scores":{"vibe":18,"debug":14,"speed":18,"architecture":12,"caffeine":10},"archetype":"prompt-sorcerer"},
  {"id":"d","text":"Ukur waktu eksekusi endpoint dulu untuk cari bagian yang paling lama","scores":{"vibe":14,"debug":20,"speed":14,"architecture":14,"caffeine":14},"archetype":"console-detective"}
]$$::jsonb),
('db-05', 'Debugging', 'Request ke API eksternal seperti GitHub sering gagal saat koneksi tidak stabil. Solusimu?', $$[
  {"id":"a","text":"Pasang timeout 4 detik, cache hasil di DB, dan tampilkan pesan jelas","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"b","text":"Tambahkan tombol retry di UI supaya user bisa coba lagi dengan mudah","scores":{"vibe":18,"debug":12,"speed":14,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"c","text":"Log status code dan header rate-limit untuk memantau sisa kuota API","scores":{"vibe":12,"debug":20,"speed":14,"architecture":14,"caffeine":14},"archetype":"console-detective"},
  {"id":"d","text":"Siapkan data seed cadangan supaya aplikasi tetap hidup meski offline","scores":{"vibe":16,"debug":14,"speed":16,"architecture":16,"caffeine":12},"archetype":"docker-alchemist"}
]$$::jsonb),
('db-06', 'Debugging', 'Setelah memperbaiki satu bug, fitur lain malah ikut rusak. Pelajaran utamanya?', $$[
  {"id":"a","text":"Saatnya menulis regression test supaya kejadian ini tidak terulang","scores":{"vibe":12,"debug":18,"speed":8,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"b","text":"Cek semua pemanggil fungsi tersebut lewat grep sebelum mengedit","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":14},"archetype":"console-detective"},
  {"id":"c","text":"Rollback cepat dulu ke commit aman terakhir biar layanan tetap jalan","scores":{"vibe":14,"debug":12,"speed":20,"architecture":10,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Minta AI audit diff perubahan untuk cari efek samping tersembunyi","scores":{"vibe":18,"debug":14,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('db-07', 'Debugging', 'Error hanya muncul sekali tiap 20 kali percobaan (race condition). Sikapmu?', $$[
  {"id":"a","text":"Tulis skrip loop otomatis untuk memicu error itu berulang kali","scores":{"vibe":12,"debug":20,"speed":12,"architecture":16,"caffeine":16},"archetype":"console-detective"},
  {"id":"b","text":"Audit urutan async/await dan transaksi database yang berjalan paralel","scores":{"vibe":12,"debug":18,"speed":10,"architecture":20,"caffeine":14},"archetype":"midnight-architect"},
  {"id":"c","text":"Tambahkan pengunci tombol di UI agar user tidak klik dua kali","scores":{"vibe":18,"debug":12,"speed":16,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Restart service dulu sambil mencatat waktu kejadian di log","scores":{"vibe":14,"debug":10,"speed":20,"architecture":6,"caffeine":18},"archetype":"production-daredevil"}
]$$::jsonb),
('db-08', 'Debugging', 'Ketika melihat blok try-catch kosong tanpa penanganan error di kode orang lain, kamu?', $$[
  {"id":"a","text":"Langsung isi penanganan error yang jelas supaya kegagalan tidak senyap","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"b","text":"Pastikan pesan error aman untuk user dan tidak membocorkan stack trace","scores":{"vibe":14,"debug":16,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Biarkan dulu kalau bukan bagian tugas yang sedang dikerjakan","scores":{"vibe":14,"debug":8,"speed":20,"architecture":8,"caffeine":14},"archetype":"production-daredevil"},
  {"id":"d","text":"Minta AI tandai semua empty catch di file yang sedang diubah","scores":{"vibe":18,"debug":14,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('db-09', 'Debugging', 'Container backend terus restart tanpa sempat cetak log panjang. Cara cekmu?', $$[
  {"id":"a","text":"Jalankan docker compose logs --tail=100 app dan cek exit code-nya","scores":{"vibe":12,"debug":18,"speed":14,"architecture":18,"caffeine":14},"archetype":"docker-alchemist"},
  {"id":"b","text":"Jalankan node --check dan uji start lokal tanpa container dulu","scores":{"vibe":12,"debug":20,"speed":16,"architecture":14,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Cek apakah DB sudah healthy sebelum app mencoba koneksi pertama","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"d","text":"Rebuild paksa image tanpa cache lalu langsung coba lagi","scores":{"vibe":16,"debug":10,"speed":20,"architecture":8,"caffeine":16},"archetype":"production-daredevil"}
]$$::jsonb),
('db-10', 'Debugging', 'Saat form input gagal karena validasi server, tampilan apa yang kamu harapkan?', $$[
  {"id":"a","text":"Banner error spesifik dengan fokus otomatis ke kolom yang salah","scores":{"vibe":20,"debug":14,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Response HTTP 400 dengan pesan singkat yang mudah dipahami developer","scores":{"vibe":12,"debug":18,"speed":14,"architecture":18,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"c","text":"Yang penting server tidak crash dan input user tidak hilang","scores":{"vibe":14,"debug":16,"speed":18,"architecture":10,"caffeine":14},"archetype":"console-detective"},
  {"id":"d","text":"Toast notifikasi singkat yang langsung hilang setelah beberapa detik","scores":{"vibe":18,"debug":10,"speed":16,"architecture":12,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),

-- 3. Deployment (dp-01 .. dp-10)
('dp-01', 'Deployment', 'Waktu paling menegangkan saat deploy menurutmu ada di tahap mana?', $$[
  {"id":"a","text":"Menjalankan migrasi database tanpa bikin data lama hilang","scores":{"vibe":12,"debug":16,"speed":10,"architecture":20,"caffeine":16},"archetype":"midnight-architect"},
  {"id":"b","text":"Membangun Docker image dan memastikan semua container status healthy","scores":{"vibe":14,"debug":14,"speed":14,"architecture":18,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"c","text":"Menekan tombol deploy tepat 5 menit sebelum presentasi dimulai","scores":{"vibe":20,"debug":8,"speed":20,"architecture":6,"caffeine":20},"archetype":"production-daredevil"},
  {"id":"d","text":"Memastikan aset CSS dan font tetap termuat rapi di browser produksi","scores":{"vibe":18,"debug":12,"speed":12,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('dp-02', 'Deployment', 'Cara memastikan aplikasi bisa jalan di laptop dosen atau penguji tanpa drama?', $$[
  {"id":"a","text":"Bungkus semua di docker-compose.yml dan uji dari fresh clone","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"b","text":"Tulis README langkah demi langkah lengkap dengan perintah verifikasi","scores":{"vibe":14,"debug":14,"speed":10,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Rekam video cadangan dan siapkan juga versi live di cloud","scores":{"vibe":18,"debug":10,"speed":16,"architecture":14,"caffeine":14},"archetype":"production-daredevil"},
  {"id":"d","text":"Tambahkan status pill DB: ONLINE di header supaya langsung terbukti","scores":{"vibe":20,"debug":14,"speed":14,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('dp-03', 'Deployment', 'Kebiasaanmu terhadap file .env dan secret sebelum melakukan git push?', $$[
  {"id":"a","text":"Pastikan .env ada di .gitignore dan hanya commit .env.example","scores":{"vibe":12,"debug":18,"speed":12,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Cek ulang git diff --cached sebelum commit untuk memastikan bersih","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Pakai default aman khusus dev lokal di docker-compose untuk demo","scores":{"vibe":14,"debug":14,"speed":16,"architecture":16,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"d","text":"Pernah hampir ke-commit, untung ketahuan sebelum push","scores":{"vibe":16,"debug":10,"speed":18,"architecture":8,"caffeine":18},"archetype":"production-daredevil"}
]$$::jsonb),
('dp-04', 'Deployment', 'Saat build Docker terasa lambat karena selalu install ulang npm, trikmu?', $$[
  {"id":"a","text":"Pisahkan COPY package*.json dan RUN npm install sebelum COPY src","scores":{"vibe":14,"debug":14,"speed":16,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"b","text":"Pakai base image Alpine supaya ukuran image kecil dan cepat ditarik","scores":{"vibe":14,"debug":12,"speed":18,"architecture":16,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Sambil nunggu build selesai, seduh kopi dan siapkan skenario tes","scores":{"vibe":16,"debug":14,"speed":10,"architecture":12,"caffeine":20},"archetype":"console-detective"},
  {"id":"d","text":"Minta AI cek Dockerfile untuk memangkas layer yang tidak perlu","scores":{"vibe":18,"debug":12,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('dp-05', 'Deployment', 'Bagaimana sikapmu soal merge langsung ke branch main vs pakai branch fitur?', $$[
  {"id":"a","text":"Selalu kerja di branch fitur per issue lalu merge setelah audit bersih","scores":{"vibe":12,"debug":16,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Branch fitur untuk fitur besar, tapi kalau buru-buru kadang langsung main","scores":{"vibe":16,"debug":10,"speed":18,"architecture":10,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"c","text":"Pakai branch fitur biar riwayat eksperimen AI gampang di-rollback","scores":{"vibe":18,"debug":14,"speed":14,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"},
  {"id":"d","text":"Yang penting tiap commit dites dulu sebelum masuk ke main","scores":{"vibe":14,"debug":18,"speed":14,"architecture":16,"caffeine":12},"archetype":"console-detective"}
]$$::jsonb),
('dp-06', 'Deployment', 'Aplikasi baru saja live dan langsung ada perubahan kecil di teks tombol. Kamu?', $$[
  {"id":"a","text":"Edit, cek sintaks, rebuild container web saja, lalu verifikasi lagi","scores":{"vibe":14,"debug":16,"speed":16,"architecture":16,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"b","text":"Langsung perbaiki karena detail teks UI memengaruhi kesan pertama","scores":{"vibe":20,"debug":10,"speed":14,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"c","text":"Catat dulu di daftar perbaikan biar sekalian rilis berikutnya","scores":{"vibe":12,"debug":14,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Gas patch cepat dan langsung refresh browser di HP","scores":{"vibe":18,"debug":8,"speed":20,"architecture":8,"caffeine":16},"archetype":"production-daredevil"}
]$$::jsonb),
('dp-07', 'Deployment', 'Apa arti healthcheck di Docker Compose bagimu?', $$[
  {"id":"a","text":"Jaminan app tidak start sebelum database benar-benar siap menerima query","scores":{"vibe":12,"debug":16,"speed":12,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"b","text":"Endpoint /api/health wajib ada untuk bukti aplikasi hidup saat demo","scores":{"vibe":14,"debug":18,"speed":14,"architecture":16,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Pelengkap bagus, tapi di app juga tetap ku-pasang retry koneksi DB","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"d","text":"Biasanya baru kepikiran pasang setelah container pernah crash pas booting","scores":{"vibe":16,"debug":10,"speed":18,"architecture":8,"caffeine":16},"archetype":"production-daredevil"}
]$$::jsonb),
('dp-08', 'Deployment', 'Reverse proxy Nginx paling berguna untuk kasus apa di proyek web?', $$[
  {"id":"a","text":"Menyajikan frontend statis sekaligus meneruskan /api/ ke backend satu port","scores":{"vibe":14,"debug":14,"speed":14,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"b","text":"Menghilangkan ribetnya CORS beda port antara frontend dan API","scores":{"vibe":16,"debug":16,"speed":16,"architecture":16,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Menjaga arsitektur web server dan app server terpisah rapi","scores":{"vibe":12,"debug":14,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Minta AI buatkan config Nginx dasar lalu sesuaikan lokasi proxy-nya","scores":{"vibe":18,"debug":10,"speed":18,"architecture":12,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('dp-09', 'Deployment', 'Saat mengunggah image ke Docker Hub, hal apa yang paling kamu perhatikan?', $$[
  {"id":"a","text":"Tag versi jelas (bukan cuma latest) dan ukuran image tetap ramping","scores":{"vibe":12,"debug":14,"speed":12,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"b","text":"Pastikan tidak ada file .env atau data rahasia ikut terbawa ke image","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Tes pull ulang dari Docker Hub di compose terpisah untuk memastikan jalan","scores":{"vibe":14,"debug":16,"speed":10,"architecture":18,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"d","text":"Yang penting berhasil push sebelum batas waktu pengumpulan tugas","scores":{"vibe":18,"debug":8,"speed":20,"architecture":8,"caffeine":18},"archetype":"production-daredevil"}
]$$::jsonb),
('dp-10', 'Deployment', 'Jika server demo mendadak mati 10 detik sebelum giliran presentasi, rencanamu?', $$[
  {"id":"a","text":"Jalankan docker compose up -d lokal yang sudah teruji offline","scores":{"vibe":14,"debug":16,"speed":16,"architecture":18,"caffeine":14},"archetype":"docker-alchemist"},
  {"id":"b","text":"Buka log terakhir untuk lihat penyebabnya sambil restart container","scores":{"vibe":12,"debug":20,"speed":14,"architecture":14,"caffeine":16},"archetype":"console-detective"},
  {"id":"c","text":"Tetap tenang dan tunjukkan arsitektur serta hasil tes yang sudah terekam","scores":{"vibe":16,"debug":12,"speed":12,"architecture":18,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"d","text":"Improvisasi demo dari backup local build secepat kilat","scores":{"vibe":18,"debug":10,"speed":20,"architecture":8,"caffeine":20},"archetype":"production-daredevil"}
]$$::jsonb),

-- 4. UI & Aesthetics (ui-01 .. ui-10)
('ui-01', 'UI & Aesthetics', 'Reaksimu saat melihat website baru dengan gradient ungu-biru neon dan blur di mana-mana?', $$[
  {"id":"a","text":"Kelihatan seperti template AI generik, lebih suka warna solid kontras tinggi","scores":{"vibe":20,"debug":10,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Selama alurnya cepat dan tidak berat di browser, masih oke","scores":{"vibe":14,"debug":12,"speed":18,"architecture":12,"caffeine":12},"archetype":"production-daredevil"},
  {"id":"c","text":"Langsung cek kontras teksnya lulus standar aksesibilitas atau tidak","scores":{"vibe":16,"debug":16,"speed":10,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Minta AI ubah temanya jadi gaya hardware retro yang lebih berkarakter","scores":{"vibe":20,"debug":10,"speed":16,"architecture":12,"caffeine":12},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ui-02', 'UI & Aesthetics', 'Bagian UI yang paling sering kamu poles berulang kali sampai puas?', $$[
  {"id":"a","text":"Border, offset shadow, jarak antar elemen, dan efek tekan tombol","scores":{"vibe":20,"debug":12,"speed":10,"architecture":16,"caffeine":12},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Pesan error, loading state, dan empty state agar user tidak bingung","scores":{"vibe":16,"debug":18,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Tata letak grid 2 kolom desktop yang rapi berubah jadi 1 kolom di HP","scores":{"vibe":16,"debug":12,"speed":12,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Animasi dan transisi instan biar terasa responsif waktu diklik","scores":{"vibe":18,"debug":10,"speed":18,"architecture":12,"caffeine":12},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ui-03', 'UI & Aesthetics', 'Saat merancang tombol aksi utama (CTA) di sebuah halaman, aturanmu?', $$[
  {"id":"a","text":"Cukup satu tombol primer mencolok per panel agar user fokus","scores":{"vibe":18,"debug":12,"speed":12,"architecture":18,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Pastikan kontras teks dan warna tombol nyaman dibaca di proyektor","scores":{"vibe":16,"debug":14,"speed":10,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Langsung disable tombol saat loading supaya tidak terjadi klik ganda","scores":{"vibe":14,"debug":20,"speed":14,"architecture":16,"caffeine":12},"archetype":"console-detective"},
  {"id":"d","text":"Buat besar dan gampang di-tap dari layar HP 360px","scores":{"vibe":18,"debug":12,"speed":16,"architecture":14,"caffeine":10},"archetype":"production-daredevil"}
]$$::jsonb),
('ui-04', 'UI & Aesthetics', 'Pilihan tipografi favoritmu untuk aplikasi bertema developer?', $$[
  {"id":"a","text":"Kombinasi font geometris bersih untuk isi dan monospace untuk angka/kode","scores":{"vibe":20,"debug":10,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Font monospace penuh biar serasa terminal dan alat ukur teknis","scores":{"vibe":18,"debug":14,"speed":14,"architecture":14,"caffeine":14},"archetype":"console-detective"},
  {"id":"c","text":"Pakai system font saja supaya loading halaman di bawah 1 detik","scores":{"vibe":12,"debug":12,"speed":20,"architecture":14,"caffeine":10},"archetype":"production-daredevil"},
  {"id":"d","text":"Tambahkan sedikit font pixel untuk badge biar ada rasa kartu kolektor","scores":{"vibe":20,"debug":8,"speed":14,"architecture":12,"caffeine":12},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ui-05', 'UI & Aesthetics', 'Bagaimana caramu menangani gambar avatar eksternal yang gagal dimuat atau diblokir CORS?', $$[
  {"id":"a","text":"Sediakan fallback avatar inisial SVG lokal bergaya pixel","scores":{"vibe":18,"debug":16,"speed":12,"architecture":18,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Tangani event onerror pada img dan uji export PNG-nya langsung","scores":{"vibe":14,"debug":20,"speed":14,"architecture":16,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Cek header CORS atau proxy gambar lewat backend kalau perlu","scores":{"vibe":12,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"d","text":"Ganti placeholder kotak bertuliskan inisial agar tetap ringan","scores":{"vibe":16,"debug":12,"speed":18,"architecture":12,"caffeine":10},"archetype":"production-daredevil"}
]$$::jsonb),
('ui-06', 'UI & Aesthetics', 'Saat user membuka tab Galeri dan belum ada data yang cocok dengan pencarian, apa yang tampil?', $$[
  {"id":"a","text":"Kotak dashed rapi berisi pesan jelas dan tombol Reset Filter","scores":{"vibe":18,"debug":14,"speed":12,"architecture":18,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Teks singkat Tidak ada data yang cocok agar query tidak terasa macet","scores":{"vibe":14,"debug":16,"speed":18,"architecture":12,"caffeine":10},"archetype":"console-detective"},
  {"id":"c","text":"Saran kata kunci lain atau tampilkan semua kartu populer secara otomatis","scores":{"vibe":18,"debug":12,"speed":14,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"},
  {"id":"d","text":"Pastikan state kosong tidak melempar error di console browser","scores":{"vibe":12,"debug":20,"speed":14,"architecture":16,"caffeine":12},"archetype":"midnight-architect"}
]$$::jsonb),
('ui-07', 'UI & Aesthetics', 'Seberapa penting navigasi keyboard (Tab, Enter, Esc) di aplikasi web buatmu?', $$[
  {"id":"a","text":"Wajib, fokus ring harus terlihat jelas dan Esc harus menutup modal","scores":{"vibe":16,"debug":16,"speed":10,"architecture":20,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Sangat membantu saat demo cepat tanpa harus bolak-balik pegang mouse","scores":{"vibe":16,"debug":12,"speed":18,"architecture":14,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"c","text":"Biasanya dicek di akhir setelah semua fitur utama jalan","scores":{"vibe":14,"debug":10,"speed":18,"architecture":10,"caffeine":14},"archetype":"production-daredevil"},
  {"id":"d","text":"Minta AI lengkapi atribut ARIA dan fokus ring sesuai standar WCAG","scores":{"vibe":18,"debug":14,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ui-08', 'UI & Aesthetics', 'Mode terang industrial vs dark mode cyberpunk, mana pilihanmu untuk proyek portofolio?', $$[
  {"id":"a","text":"Mode terang industrial hangat karena kontrasnya tajam dan beda dari yang lain","scores":{"vibe":20,"debug":10,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Dark mode klasik biar mata nyaman saat ngoding tengah malam","scores":{"vibe":16,"debug":12,"speed":14,"architecture":14,"caffeine":18},"archetype":"midnight-architect"},
  {"id":"c","text":"Mana saja yang token warnanya paling cepat konsisten diterapkan","scores":{"vibe":14,"debug":12,"speed":20,"architecture":12,"caffeine":12},"archetype":"production-daredevil"},
  {"id":"d","text":"Mode terang yang punya status telemetry ala perangkat keras PCB","scores":{"vibe":18,"debug":14,"speed":12,"architecture":16,"caffeine":12},"archetype":"docker-alchemist"}
]$$::jsonb),
('ui-09', 'UI & Aesthetics', 'Saat merender teks input user ke halaman web (misalnya nama atau tagline), perhatian utamamu?', $$[
  {"id":"a","text":"Sanitasi atau pakai textContent agar terhindar dari celah XSS","scores":{"vibe":12,"debug":20,"speed":12,"architecture":20,"caffeine":10},"archetype":"console-detective"},
  {"id":"b","text":"Batasi panjang teks dan atur word-break agar kartu tidak melebar berantakan","scores":{"vibe":18,"debug":14,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"c","text":"Validasi ulang panjang string dan formatnya di sisi backend","scores":{"vibe":12,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"d","text":"Coba masukkan karakter aneh atau emoji untuk tes ketahanan tampilan","scores":{"vibe":16,"debug":18,"speed":14,"architecture":12,"caffeine":14},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ui-10', 'UI & Aesthetics', 'Kenapa kamu lebih suka SVG untuk grafik seperti Radar Chart daripada gambar statis?', $$[
  {"id":"a","text":"Tajam di semua resolusi layar dan bisa diubah langsung dari data JSON","scores":{"vibe":20,"debug":12,"speed":14,"architecture":18,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Ringan tanpa perlu menambah library chart raksasa","scores":{"vibe":14,"debug":14,"speed":18,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Mudah di-export jadi PNG bareng kartu tanpa pecah","scores":{"vibe":18,"debug":14,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"},
  {"id":"d","text":"Bisa diinspeksi koordinatnya langsung di DOM kalau ada garis yang meleset","scores":{"vibe":14,"debug":20,"speed":12,"architecture":14,"caffeine":12},"archetype":"console-detective"}
]$$::jsonb),

-- 5. Workspace (ws-01 .. ws-10)
('ws-01', 'Workspace', 'Isi meja ngoding idealmu saat lagi fokus penuh menyelesaikan deadline?', $$[
  {"id":"a","text":"Laptop, monitor eksternal, kopi panas, dan catatan skema di kertas","scores":{"vibe":16,"debug":14,"speed":12,"architecture":18,"caffeine":20},"archetype":"midnight-architect"},
  {"id":"b","text":"Cukup satu laptop, terminal terbuka separuh layar, dan browser DevTools","scores":{"vibe":14,"debug":20,"speed":16,"architecture":14,"caffeine":16},"archetype":"console-detective"},
  {"id":"c","text":"Meja bersih minimalis dengan keyboard mekanik dan pencahayaan rapi","scores":{"vibe":20,"debug":10,"speed":14,"architecture":16,"caffeine":12},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Dua gelas minuman, banyak tab dokumentasi, dan chat AI siap sedia","scores":{"vibe":18,"debug":12,"speed":18,"architecture":10,"caffeine":18},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ws-02', 'Workspace', 'Jumlah tab browser yang biasanya terbuka saat kamu lagi debugging masalah rumit?', $$[
  {"id":"a","text":"Di bawah 10 tab, yang sudah selesai langsung ditutup biar fokus","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Sekitar 15-30 tab berisi docs, GitHub issues, dan localhost","scores":{"vibe":14,"debug":18,"speed":14,"architecture":12,"caffeine":16},"archetype":"console-detective"},
  {"id":"c","text":"Lebih dari 40 tab sampai ikonnya mengecil dan RAM laptop teriak","scores":{"vibe":16,"debug":10,"speed":18,"architecture":6,"caffeine":20},"archetype":"production-daredevil"},
  {"id":"d","text":"Sedikit tab karena hampir semua tanya-jawab lewat satu jendela AI","scores":{"vibe":18,"debug":12,"speed":18,"architecture":12,"caffeine":12},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ws-03', 'Workspace', 'Jam paling produktif buat kamu menghasilkan kode terbaik biasanya kapan?', $$[
  {"id":"a","text":"Tengah malam ke dini hari saat suasana sunyi dan notif berhenti","scores":{"vibe":18,"debug":14,"speed":14,"architecture":18,"caffeine":20},"archetype":"midnight-architect"},
  {"id":"b","text":"Pagi setelah sarapan dan kopi pertama saat otak masih segar","scores":{"vibe":14,"debug":16,"speed":14,"architecture":18,"caffeine":14},"archetype":"docker-alchemist"},
  {"id":"c","text":"Sore menjelang malam sambil mengejar target checklist harian","scores":{"vibe":16,"debug":14,"speed":18,"architecture":14,"caffeine":12},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Kapan saja mendadak ada ide atau deadline sudah di depan mata","scores":{"vibe":18,"debug":10,"speed":20,"architecture":8,"caffeine":18},"archetype":"production-daredevil"}
]$$::jsonb),
('ws-04', 'Workspace', 'Jenis minuman bahan bakar utamamu saat sesi ngoding panjang?', $$[
  {"id":"a","text":"Kopi hitam atau americano tanpa gula biar fokus tajam","scores":{"vibe":14,"debug":16,"speed":14,"architecture":16,"caffeine":20},"archetype":"midnight-architect"},
  {"id":"b","text":"Kopi susu kekinian sambil nyemil biar mood tetap ceria","scores":{"vibe":18,"debug":12,"speed":16,"architecture":12,"caffeine":18},"archetype":"prompt-sorcerer"},
  {"id":"c","text":"Air putih dingin saja, yang penting tetap terhidrasi","scores":{"vibe":14,"debug":16,"speed":14,"architecture":18,"caffeine":8},"archetype":"docker-alchemist"},
  {"id":"d","text":"Teh manis atau matcha hangat supaya tidak terlalu deg-degan","scores":{"vibe":18,"debug":12,"speed":12,"architecture":16,"caffeine":12},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('ws-05', 'Workspace', 'Musik atau suara latar apa yang paling cocok menemani ngoding?', $$[
  {"id":"a","text":"Lo-fi beats atau instrumental synth tanpa lirik","scores":{"vibe":20,"debug":12,"speed":14,"architecture":16,"caffeine":12},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Hening total supaya bisa mendengar suara pikiran sendiri saat debug","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Soundtrack game atau musik upbeat bertempo cepat biar semangat","scores":{"vibe":18,"debug":10,"speed":20,"architecture":10,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Apa saja yang diputar acak sambil ngobrol santai dengan AI","scores":{"vibe":18,"debug":12,"speed":16,"architecture":12,"caffeine":14},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ws-06', 'Workspace', 'Bagaimana caramu mengatur folder proyek di laptop?', $$[
  {"id":"a","text":"Terstruktur per mata kuliah/klien dengan nama repo yang konsisten","scores":{"vibe":12,"debug":14,"speed":12,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Semua di satu folder Projects tapi tertata dengan script dan Docker","scores":{"vibe":14,"debug":14,"speed":16,"architecture":18,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"c","text":"Ada folder test1, test2, dan final-revisi-fix di Desktop","scores":{"vibe":16,"debug":8,"speed":20,"architecture":4,"caffeine":18},"archetype":"production-daredevil"},
  {"id":"d","text":"Rapi di GitHub, di lokal cukup yang sedang aktif dikerjakan saja","scores":{"vibe":16,"debug":14,"speed":16,"architecture":16,"caffeine":10},"archetype":"console-detective"}
]$$::jsonb),
('ws-07', 'Workspace', 'Editor kode andalanmu punya kebiasaan kustomisasi seperti apa?', $$[
  {"id":"a","text":"Tema kontras tinggi, font monospace tajam, dan shortcut keyboard lengkap","scores":{"vibe":18,"debug":14,"speed":16,"architecture":16,"caffeine":12},"archetype":"pixel-perfectionist"},
  {"id":"b","text":"Minimalis tanpa banyak ekstensi biar ringan dan cepat dibuka","scores":{"vibe":12,"debug":16,"speed":20,"architecture":14,"caffeine":10},"archetype":"console-detective"},
  {"id":"c","text":"Lengkap dengan ekstensi Docker, SQL client, dan linter otomatis","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"d","text":"Terhubung penuh dengan asisten AI untuk edit dan review cepat","scores":{"vibe":20,"debug":12,"speed":18,"architecture":12,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ws-08', 'Workspace', 'Saat membaca kode lama buatanmu sendiri 6 bulan lalu, reaksi pertamamu?', $$[
  {"id":"a","text":"Bangga karena komentar dan strukturnya masih mudah dipahami","scores":{"vibe":14,"debug":14,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Langsung sadar bagian mana yang rawan bug dan ingin dirapikan","scores":{"vibe":12,"debug":20,"speed":12,"architecture":16,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Ketawa sendiri sambil mikir dulu kok bisa jalan ya kode begini","scores":{"vibe":18,"debug":10,"speed":18,"architecture":8,"caffeine":16},"archetype":"production-daredevil"},
  {"id":"d","text":"Minta AI ringkas alurnya dalam 30 detik biar cepat nyambung lagi","scores":{"vibe":18,"debug":12,"speed":18,"architecture":12,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ws-09', 'Workspace', 'Kalau sedang pair programming dengan teman, posisi yang paling kamu nikmati?', $$[
  {"id":"a","text":"Navigator yang menjaga alur besar, edge case, dan kualitas kode","scores":{"vibe":14,"debug":16,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Driver yang mengetik cepat dan langsung menguji hasilnya di browser","scores":{"vibe":18,"debug":12,"speed":20,"architecture":10,"caffeine":14},"archetype":"production-daredevil"},
  {"id":"c","text":"Detektif yang langsung sigap membaca log saat muncul error merah","scores":{"vibe":12,"debug":20,"speed":14,"architecture":14,"caffeine":14},"archetype":"console-detective"},
  {"id":"d","text":"Desainer spontan yang merapikan tampilan sambil fitur dibangun","scores":{"vibe":20,"debug":10,"speed":14,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('ws-10', 'Workspace', 'Apa ritual penutupmu setelah semua fitur di satu issue selesai dan lulus tes?', $$[
  {"id":"a","text":"Cek git diff, hapus log debug, lalu tulis laporan serah terima yang rapi","scores":{"vibe":14,"debug":18,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Commit, push, lalu langsung tutup laptop untuk istirahat","scores":{"vibe":16,"debug":10,"speed":20,"architecture":10,"caffeine":12},"archetype":"production-daredevil"},
  {"id":"c","text":"Test ulang sekali lagi di ukuran layar HP dan desktop baru lega","scores":{"vibe":18,"debug":14,"speed":12,"architecture":16,"caffeine":10},"archetype":"pixel-perfectionist"},
  {"id":"d","text":"Pastikan docker compose down && up dari bersih tetap sukses 100 persen","scores":{"vibe":14,"debug":16,"speed":12,"architecture":18,"caffeine":12},"archetype":"docker-alchemist"}
]$$::jsonb),

-- 6. Cloud & Infra (ci-01 .. ci-10)
('ci-01', 'Cloud & Infra', 'Kenapa menurutmu arsitektur Web Server (Nginx) + App Server + Database dipisah?', $$[
  {"id":"a","text":"Setiap komponen punya tugas jelas, mudah diskalakan, dan aman","scores":{"vibe":12,"debug":14,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Nginx cepat melayani aset statis dan melindungi port internal backend","scores":{"vibe":14,"debug":14,"speed":14,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"c","text":"Kalau frontend diubah, tidak perlu restart proses database","scores":{"vibe":14,"debug":16,"speed":16,"architecture":16,"caffeine":10},"archetype":"console-detective"},
  {"id":"d","text":"Memenuhi standar arsitektur cloud modern untuk proyek dan UAS","scores":{"vibe":16,"debug":12,"speed":14,"architecture":16,"caffeine":12},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ci-02', 'Cloud & Infra', 'Apa yang terjadi kalau database di Docker tidak diberi named volume?', $$[
  {"id":"a","text":"Semua data kartu hilang begitu container dihapus atau dibuat ulang","scores":{"vibe":12,"debug":18,"speed":12,"architecture":20,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"b","text":"Baru sadar datanya hilang pas container di-down-up saat demo","scores":{"vibe":16,"debug":10,"speed":18,"architecture":6,"caffeine":18},"archetype":"production-daredevil"},
  {"id":"c","text":"Makanya aku selalu pasang volume persisten plus seed awal di init.sql","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Cek pakai docker volume ls untuk memastikan datanya benar-benar tersimpan","scores":{"vibe":12,"debug":20,"speed":14,"architecture":16,"caffeine":12},"archetype":"console-detective"}
]$$::jsonb),
('ci-03', 'Cloud & Infra', 'Saat menulis query SQL di backend Node.js, aturan keamanan nomor satumu?', $$[
  {"id":"a","text":"Wajib pakai parameterized query ($1, $2) untuk mencegah SQL injection","scores":{"vibe":12,"debug":18,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Validasi tipe dan format input user dulu sebelum menyentuh database","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Gunakan constraint CHECK di tabel PostgreSQL sebagai lapis pengaman kedua","scores":{"vibe":14,"debug":16,"speed":12,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"d","text":"Minta AI periksa semua query untuk memastikan tidak ada string interpolation","scores":{"vibe":18,"debug":14,"speed":16,"architecture":14,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ci-04', 'Cloud & Infra', 'GitHub Public API membatasi 60 request per jam tanpa token. Strategimu?', $$[
  {"id":"a","text":"Simpan hasil profil ke tabel github_cache di PostgreSQL dengan TTL 1 jam","scores":{"vibe":14,"debug":16,"speed":14,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Tangani status 403/429 dengan pesan ramah supaya server tidak crash","scores":{"vibe":14,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Pasang timeout 4 detik agar user tidak menunggu lama saat API lambat","scores":{"vibe":16,"debug":14,"speed":18,"architecture":16,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"d","text":"Siapkan kartu contoh di database agar galeri tetap jalan meski rate-limit","scores":{"vibe":18,"debug":12,"speed":16,"architecture":14,"caffeine":12},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('ci-05', 'Cloud & Infra', 'Port 8080 di laptop ternyata sudah dipakai container proyek lain. Solusi cepatmu?', $$[
  {"id":"a","text":"Pakai variabel APP_PORT di docker-compose agar bisa diganti jadi 8081 tanpa ubah kode","scores":{"vibe":14,"debug":16,"speed":16,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"b","text":"Cek container yang memakai port 8080 lalu hentikan yang tidak dipakai","scores":{"vibe":12,"debug":20,"speed":16,"architecture":14,"caffeine":12},"archetype":"console-detective"},
  {"id":"c","text":"Dokumentasikan opsi APP_PORT di .env.example supaya penguji juga tahu","scores":{"vibe":14,"debug":14,"speed":12,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Langsung ganti angka port di compose dan restart cepat","scores":{"vibe":16,"debug":10,"speed":20,"architecture":8,"caffeine":16},"archetype":"production-daredevil"}
]$$::jsonb),
('ci-06', 'Cloud & Infra', 'Kenapa kamu menyimpan 60 soal kuis di tabel PostgreSQL bukan hardcoded di file JS?', $$[
  {"id":"a","text":"Bisa diubah, ditambah, atau dinonaktifkan lewat database tanpa ubah kode backend","scores":{"vibe":14,"debug":14,"speed":12,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Lebih mudah ambil 1 soal acak per kategori langsung lewat query SQL","scores":{"vibe":14,"debug":16,"speed":16,"architecture":18,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"c","text":"Memanfaatkan kekuatan database relasional dan JSONB di PostgreSQL","scores":{"vibe":16,"debug":14,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"d","text":"Biar semua data aplikasi terpusat dan teruji saat container DB menyala","scores":{"vibe":16,"debug":14,"speed":14,"architecture":16,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ci-07', 'Cloud & Infra', 'Saat backend melakukan request keluar ke API eksternal, apa risiko yang kamu cegah?', $$[
  {"id":"a","text":"Validasi format username ketat agar tidak ada path traversal atau SSRF","scores":{"vibe":12,"debug":20,"speed":10,"architecture":20,"caffeine":10},"archetype":"console-detective"},
  {"id":"b","text":"Pasang AbortController timeout 4 detik agar thread tidak menggantung","scores":{"vibe":12,"debug":18,"speed":14,"architecture":18,"caffeine":12},"archetype":"midnight-architect"},
  {"id":"c","text":"Jangan pernah teruskan error mentah dari API luar langsung ke client","scores":{"vibe":14,"debug":16,"speed":12,"architecture":18,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"d","text":"Tampilkan status loading yang jelas di UI selama menunggu respons","scores":{"vibe":18,"debug":12,"speed":14,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"}
]$$::jsonb),
('ci-08', 'Cloud & Infra', 'Jika jumlah container bertambah di masa depan, prinsip infra yang kamu pegang?', $$[
  {"id":"a","text":"Konfigurasi lewat environment variable, bukan hardcoded di dalam kode","scores":{"vibe":12,"debug":14,"speed":12,"architecture":20,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"b","text":"Setiap service punya healthcheck dan batas tanggung jawab yang jelas","scores":{"vibe":12,"debug":16,"speed":10,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"c","text":"Log terpusat dan mudah dibaca supaya cepat saat troubleshoot","scores":{"vibe":14,"debug":20,"speed":14,"architecture":16,"caffeine":12},"archetype":"console-detective"},
  {"id":"d","text":"Tetap usahakan bisa dijalankan lokal hanya dengan satu perintah compose","scores":{"vibe":16,"debug":14,"speed":18,"architecture":16,"caffeine":10},"archetype":"production-daredevil"}
]$$::jsonb),
('ci-09', 'Cloud & Infra', 'Kapan kamu memakai JSONB di PostgreSQL dibanding membuat banyak tabel relasi kecil?', $$[
  {"id":"a","text":"Untuk struktur semi-fleksibel seperti stats RPG atau opsi jawaban kuis","scores":{"vibe":14,"debug":14,"speed":14,"architecture":20,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"b","text":"Untuk menyimpan payload cache API eksternal apa adanya tanpa ribet migrasi","scores":{"vibe":14,"debug":14,"speed":18,"architecture":16,"caffeine":10},"archetype":"docker-alchemist"},
  {"id":"c","text":"Selalu pastikan format JSON-nya tervalidasi sebelum disimpan ke DB","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":12},"archetype":"console-detective"},
  {"id":"d","text":"Pakai dollar-quoting di init.sql supaya isi JSONB tidak rusak oleh tanda kutip","scores":{"vibe":14,"debug":18,"speed":14,"architecture":16,"caffeine":10},"archetype":"prompt-sorcerer"}
]$$::jsonb),
('ci-10', 'Cloud & Infra', 'Sebelum mengirim proyek Docker ke penguji, pengecekan terakhir yang paling wajib?', $$[
  {"id":"a","text":"Hapus volume lama lalu uji docker compose down -v && up -d --build dari nol","scores":{"vibe":12,"debug":18,"speed":12,"architecture":20,"caffeine":12},"archetype":"docker-alchemist"},
  {"id":"b","text":"Cek semua halaman utama, galeri, dan statistik bebas error di console","scores":{"vibe":16,"debug":18,"speed":12,"architecture":16,"caffeine":10},"archetype":"console-detective"},
  {"id":"c","text":"Pastikan tidak ada kredensial atau .env yang ikut ter-push ke GitHub","scores":{"vibe":12,"debug":20,"speed":12,"architecture":18,"caffeine":10},"archetype":"midnight-architect"},
  {"id":"d","text":"Cek ulang tampilan kartu di layar HP 360px dan desktop sekali lagi","scores":{"vibe":20,"debug":12,"speed":12,"architecture":14,"caffeine":10},"archetype":"pixel-perfectionist"}
]$$::jsonb)
ON CONFLICT (code) DO NOTHING;

-- Seed: 4 Initial DevChip Cards for Community Gallery
INSERT INTO chips (
  slug,
  display_name,
  github_username,
  github_avatar,
  github_repos,
  primary_stack,
  archetype_key,
  archetype_title,
  archetype_tagline,
  rarity,
  vibe_score,
  stats,
  traits,
  upvotes,
  views
) VALUES
(
  'torvalds-c0de',
  'Linus Kernel',
  'torvalds',
  'https://avatars.githubusercontent.com/u/1024025?v=4',
  8,
  'C / Linux',
  'midnight-architect',
  'Midnight Architect',
  'Merancang sistem tahan banting di saat semua orang sudah tidur.',
  'Mythic',
  94,
  $${"vibe":90,"debug":98,"speed":89,"architecture":99,"caffeine":94}$$::jsonb,
  $$["Zero Bloat","Kernel Mindset","Clean Diff"]$$::jsonb,
  42,
  188
),
(
  'aldo-4f2a',
  'Aldo Saman',
  'ald0saman',
  NULL,
  14,
  'Node.js / Docker',
  'docker-alchemist',
  'Docker Alchemist',
  'Menyatukan Nginx, Express, dan PostgreSQL hanya dengan satu perintah compose.',
  'Legendary',
  86,
  $${"vibe":85,"debug":84,"speed":82,"architecture":92,"caffeine":87}$$::jsonb,
  $$["Compose Wizard","Zero Drama","DB Ready"]$$::jsonb,
  27,
  95
),
(
  'nadia-p1x3',
  'Nadia Pixel',
  'octocat',
  'https://avatars.githubusercontent.com/u/583231?v=4',
  12,
  'Tailwind / Vanilla JS',
  'pixel-perfectionist',
  'Pixel Perfectionist',
  'Menolak gradient generik demi garis 2px yang tajam dan presisi.',
  'Epic',
  78,
  $${"vibe":88,"debug":72,"speed":75,"architecture":80,"caffeine":75}$$::jsonb,
  $$["Anti Slop","2px Border","360px Safe"]$$::jsonb,
  19,
  64
),
(
  'rizky-7b9c',
  'Rizky Vibe',
  'defunkt',
  'https://avatars.githubusercontent.com/u/2?v=4',
  22,
  'TypeScript / AI',
  'prompt-sorcerer',
  'Prompt Sorcerer',
  'Mengubah kopi dan prompt presisi menjadi fitur utuh sebelum subuh.',
  'Rare',
  69,
  $${"vibe":82,"debug":61,"speed":79,"architecture":58,"caffeine":65}$$::jsonb,
  $$["Fast Shipper","Prompt Craft","Night Owl"]$$::jsonb,
  11,
  41
)
ON CONFLICT (slug) DO NOTHING;
