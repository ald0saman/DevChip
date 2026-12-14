# DevChip — Pixel Industrial Developer Card

Aplikasi web bertema **Pixel Industrial** yang mengubah profil publik GitHub dan 6 skenario kuis *vibe coding* (diambil acak dari bank 60 soal di PostgreSQL) menjadi **kartu microchip kolektor** lengkap dengan *Archetype*, *Rarity Tier*, dan *SVG Radar Chart*.

## Arsitektur 3 Container Docker

| Service | Container | Image / Tech | Peran |
| :--- | :--- | :--- | :--- |
| `web` | `devchip-web` | `nginx:1.27-alpine` | Web Server statis (`frontend/`) & reverse proxy `/api/*` di port `8080` |
| `app` | `devchip-app` | `node:20-alpine` + Express | REST API, validasi GitHub + cache TTL 1 jam, Quiz Engine, & Statistik |
| `db` | `devchip-db` | `postgres:16-alpine` | Database `github_cache`, `chips`, `quiz_questions` (named volume `devchip_pgdata`) |

## Cara Menjalankan di Docker Desktop (Dari Source)

1. Clone repositori dan masuk ke folder proyek:
   ```bash
   git clone https://github.com/ald0saman/DevChip.git
   cd DevChip
   ```
2. (Opsional) Salin `.env.example` menjadi `.env` bila ingin mengubah port atau kredensial lokal:
   ```bash
   cp .env.example .env
   ```
3. Bangun dan jalankan seluruh stack Docker (fresh start):
   ```bash
   docker compose down -v && docker compose up -d --build
   ```
4. Buka aplikasi di browser:
   - Aplikasi Web: `http://localhost:8080`
   - Healthcheck API: `http://localhost:8080/api/health`
   - Jika port `8080` sudah terpakai aplikasi lain, jalankan dengan `APP_PORT=8081 docker compose up -d --build`.

## Docker Hub Pribadi (`aldosaman`)

- **Profil Docker Hub:** https://hub.docker.com/u/aldosaman
- **Image Web Server:** `aldosaman/devchip-web:1.0.0` (dan `:latest`)
- **Image App Server:** `aldosaman/devchip-app:1.0.0` (dan `:latest`)

### Build, Tag, & Push ke Docker Hub (Untuk Rilis / Rollback)

```bash
docker login
docker build -t aldosaman/devchip-app:1.0.0 -t aldosaman/devchip-app:latest ./backend
docker build -t aldosaman/devchip-web:1.0.0 -t aldosaman/devchip-web:latest -f nginx/Dockerfile .
docker push aldosaman/devchip-app:1.0.0
docker push aldosaman/devchip-app:latest
docker push aldosaman/devchip-web:1.0.0
docker push aldosaman/devchip-web:latest
```

### Pull Image dari Docker Hub

```bash
docker pull aldosaman/devchip-web:1.0.0
docker pull aldosaman/devchip-app:1.0.0
docker pull postgres:16-alpine
```

## Daftar Endpoint API Utama

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status kesehatan app & koneksi PostgreSQL |
| `GET` | `/api/github/:username` | Validasi username GitHub publik + cache `github_cache` (TTL 1 jam) |
| `GET` | `/api/quiz` | Mengambil 6 soal acak (1 per kategori dari bank 60 soal) |
| `POST` | `/api/chips` | Evaluasi jawaban kuis, hitung stats/rarity, & simpan kartu baru |
| `GET` | `/api/chips?rarity=ALL&q=` | Daftar kartu terbaru di Galeri Komunitas (1 kartu terbaru per username) |
| `GET` | `/api/chips/:slug` | Detail kartu per slug (menambah `views`) |
| `POST` | `/api/chips/:slug/upvote` | Menambah `upvotes` kartu secara atomik |
| `GET` | `/api/stats` | Agregasi KPI global, distribusi archetype, dan distribusi rarity |

## Pengujian Otomatis

```bash
cd backend && node --test
```

## Video Presentasi YouTube

- **URL Video Presentasi:** `[ISI_URL_VIDEO_YOUTUBE_DI_SINI]`
