# CCTV Headless Backend

Backend Express + TypeScript modular untuk mengambil **screenshot** atau **cuplikan video 4 detik** dari stream CCTV publik secara headless (siap dipakai untuk fitur tanya jawab kondisi lalu lintas/cuaca berbasis AI vision seperti *"lagi macet tidak?"* atau *"lagi hujan tidak?"*).

## Prasyarat

- Node.js >= 20
- `ffmpeg` terpasang di system PATH (atau set `FFMPEG_PATH` di `.env`)

## Menjalankan Server

```bash
npm install
cp .env.example .env
npm run dev
```

Build & start produksi:

```bash
npm run build
npm run prod:start
```

## Konfigurasi (`settings.json`)

Pengaturan cache, timeout, dan default capture disimpan dalam bahasa Inggris di `settings.json` (otomatis terbaca ulang saat diubah tanpa perlu restart server):

- `cache.enabled`: aktifkan/nonaktifkan cache lokal
- `cache.directory`: lokasi folder cache JSON per daerah (default `./cache`)
- `cache.defaultTtlDays`: lama penyimpanan cache default dalam hari (default `7`)
- `cache.regionTtlDays`: override durasi cache per daerah dalam hari
- `capture.timeoutMs`, `capture.defaultScreenshotFormat`, `capture.defaultClipDurationSeconds`, `capture.maxClipDurationSeconds`
- `upstream.requestTimeoutMs`: timeout request HTTP ke sumber CCTV daerah

## Endpoint API (Unified untuk Semua Daerah)

Base URL: `/api/v1`

- `GET /api/v1/health` — Health check
- `GET /api/v1/cctv/regions` — Daftar daerah yang tersedia (`bandung`, `bandung-barat`, `bogor`, `jakarta`, `sumedang`, `tangerang-kab`, `tasikmalaya`, `tasikmalaya-kab`, dll.)
- `GET /api/v1/cctv/:region` — Daftar kamera CCTV daerah tertentu
  - Query: `search`, `agency`, `page` (default `1`), `limit` (default `20`), `refresh` (`true|false`)
- `GET /api/v1/cctv/:region/nearest` — Cari kamera terdekat dari koordinat
  - Query: `lat` (wajib), `lng` (wajib), `limit` (default `5`), `search`, `refresh`
- `GET /api/v1/cctv/:region/:cameraId` — Detail kamera CCTV
- `GET /api/v1/cctv/:region/:cameraId/screenshot` — Ambil screenshot live dari kamera
  - Query:
    - `format`: `jpeg` (default) | `png` | `webp`
    - `width`: lebar resize opsional (px, `160..3840`)
    - `output`: `binary` (default, langsung file gambar) | `base64` / `json` (JSON format `en-backend-erp` berisi `base64` & `dataUri`)
- `GET /api/v1/cctv/:region/:cameraId/clip` — Ambil cuplikan video live (default `4` detik)
  - Query:
    - `duration`: durasi detik (`1..15`, default `4`)
    - `width`: lebar resize opsional (px, `160..3840`)
    - `output`: `binary` (default, langsung file `video/mp4`) | `base64` / `json` (JSON format `en-backend-erp` berisi `base64` & `dataUri`)

## Cara Menambah Daerah Baru (Modular)

Setiap daerah memiliki folder terpisah di `src/services/regions/<nama-daerah>/`:

1. Buat folder `src/services/regions/<daerah>/` (contoh: `bandung/`).
2. Implementasikan `IRegionProvider` dari `src/services/regions/base/RegionProvider.interface.ts`.
3. Daftarkan provider di `src/services/regions/registry.ts`.
4. Endpoint `/api/v1/cctv/<daerah>/...` otomatis aktif tanpa mengubah controller atau route.
