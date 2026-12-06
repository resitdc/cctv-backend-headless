# CCTV Headless Backend

Modular Express + TypeScript headless backend for capturing **live screenshots** and **short video clips (default 4 seconds)** from public municipal CCTV HLS streams across multiple Indonesian regions. Built for downstream multimodal AI vision workflows (e.g., answering *"Is there traffic congestion?"* or *"Is it raining?"*) as well as direct media delivery.

---

## Prerequisites

- **Node.js** `>= 20`
- **FFmpeg** installed and available in system `PATH` (or configured via `capture.ffmpegPath` in `settings.json` / `FFMPEG_PATH` env var)

---

## Getting Started

Install dependencies and start the development server:

```bash
npm install
cp .env.example .env
npm run dev
```

Typecheck, build, and run in production mode:

```bash
npm run typecheck
npm run build
npm run prod:start
```

---

## Production Deployment (Podman + GHCR)

This repository ships with a multi-stage hardened [Containerfile](Containerfile), a GitHub Actions CI/CD workflow ([.github/workflows/container.yml](.github/workflows/container.yml)) that builds and publishes `linux/amd64` images to `ghcr.io/resitdc/cctv-backend-headless` with GHA layer caching and SLSA provenance attestation, and a [Podman Quadlet](deploy/quadlet/cctv-backend-headless.container.template) + [Makefile](Makefile) for zero-drift systemd deployments.

### 1. First-Time Server Setup

```bash
# 1) Clone repo & configure environment
git clone https://github.com/resitdc/cctv-backend-headless.git
cd cctv-backend-headless
cp .env.example .env

# 2) Login Podman to GHCR (only required if the GHCR package is private;
#    use a PAT with `read:packages` scope)
make ghcr-login GHCR_USER=resitdc GHCR_TOKEN=<PAT>           # staging (rootless)
make ghcr-login ENV=prod GHCR_USER=resitdc GHCR_TOKEN=<PAT>  # prod (rootful)

# 3) Enable rootless boot persistence once (only for ENV=staging / rootless)
sudo loginctl enable-linger "$USER"

# 4) Pull image from GHCR, install Quadlet unit, start & verify /api/v1/health
make deploy            # staging (rootless systemd --user)
make deploy ENV=prod   # prod (rootful sudo systemd)

# 5) Populate Jakarta & Bogor coordinate overrides into persistent ./cache
make enrich            # or: make enrich ENV=prod
```

### 2. Routine Updates & Rollbacks

```bash
# Deploy latest image from GHCR
make deploy ENV=prod

# Pin or roll back to a specific release tag or commit SHA
make deploy ENV=prod IMAGE_TAG=v1.0.0
make deploy ENV=prod IMAGE_TAG=sha-abc1234

# Optional: enable Podman automatic registry updates (podman-auto-update.timer)
make enable-auto-update ENV=prod

# Operational helpers
make status ENV=prod
make logs ENV=prod
make health
make deploy-local ENV=prod   # build directly on server without GHCR
```

### 3. Local Container Testing (Compose)

```bash
podman compose -f deploy/compose.yaml up --build
```

> [!NOTE]
> The container binds strictly to `127.0.0.1:5555` (loopback only), runs as non-root `node` (UID `1000`) with a read-only root filesystem, dropped Linux capabilities, `tini` as PID 1 (reaping `ffmpeg` child processes), and an in-memory `/tmp` (`tmpfs`, 256 MB) for fast FFmpeg temporary captures. `./cache` and `./settings.json` are bind-mounted from the host so cached camera lists, coordinate overrides, and runtime settings persist across image upgrades.

---

## Supported Regions & Accessible CCTVs

All regions share the exact same unified API endpoints (`/api/v1/cctv/:region/...`), while each region's upstream integration, headers, and stream resolution logic live in an isolated module under `src/services/regions/<region>/`.

| Region Code | URL Aliases | Region Name | Source | Cameras | Coordinates (`/nearest`) | Upstream Strategy |
| --- | --- | --- | --- | ---: | --- | --- |
| `aceh-tengah` | `kabupaten-aceh-tengah`, `kab-aceh-tengah`, `acehtengah`, `takengon`, `pematang`, `gayo`, `atg` | Kabupaten Aceh Tengah | [pematang.acehtengahkab.go.id](https://pematang.acehtengahkab.go.id/) | 28 | Yes (28) | Inertia.js `props.cctvs` + go2rtc H.264 fMP4 HLS (`/stream/api/stream.m3u8?src={slug}&video=h264`) |
| `asahan` | `kabupaten-asahan`, `kab-asahan`, `kisaran`, `ash` | Kabupaten Asahan | [cctv.asahankab.go.id](https://cctv.asahankab.go.id/) | 23 | Yes (23) | Server-rendered Leaflet markers + HLS MPEG-TS (`/video/{slug}.m3u8`) |
| `banda-aceh` | `kota-banda-aceh`, `bandaaceh`, `kota-bandaaceh`, `bna`, `btj` | Kota Banda Aceh | [cctv.bandaacehkota.go.id](https://cctv.bandaacehkota.go.id/) | 62 | Yes (60) | JSON API (`/api/cameras`) + Datarhei Restreamer HLS (`/memfs/{uuid}.m3u8` on `api.bandaacehkota.go.id` & `cctv-stream.bandaacehkota.info`) |
| `bandar-lampung` | `bandarlampung`, `kota-bandar-lampung`, `kota-bandarlampung`, `bdl`, `tanjung-karang`, `tanjungkarang` | Kota Bandar Lampung | [seribuwajah.bandarlampungkota.go.id](https://seribuwajah.bandarlampungkota.go.id/) | 258 | Yes (258) | Seribu Wajah JSON API (`/cctvs`) + proxied HLS MPEG-TS (`/cctv_{id}/index.m3u8`) |
| `bandung` | — | Kota Bandung | [pelindung.bandung.go.id](https://pelindung.bandung.go.id/) | 436 | Yes (435) | JSON API (`/api/cek`) + HLS `.m3u8` |
| `bandung-barat` | `kabupaten-bandung-barat`, `kbb` | Kabupaten Bandung Barat | [atcs.bandungbaratkab.go.id](https://atcs.bandungbaratkab.go.id/) | 58 | Yes (58) | JSON API (`/get-cctv`) + UrbanAccess `/memfs/*.m3u8` |
| `bandung-kab` | `kabupaten-bandung`, `kab-bandung` | Kabupaten Bandung | [dishub.bandungkab.go.id/cctv](https://dishub.bandungkab.go.id/cctv/) | 12 | Yes (12) | Server-rendered `cctvData` JS array + Shinobi HLS `.m3u8` |
| `bangka-belitung` | `babel`, `bws-babel`, `pangkalpinang`, `kota-pangkalpinang`, `pkp`, `bangka`, `kabupaten-bangka`, `bangka-barat`, `bangka-tengah`, `bangka-selatan` | Kepulauan Bangka Belitung (BWS) | [hkababel.higertech.com](https://hkababel.higertech.com/) | 9 | Yes (9) | BWS Bangka Belitung JSON API (`/Home/cctvs/all` + `/Home/Markers`) + live-updating Higertech/Flooducation hydrological snapshots |
| `bangkalan` | `kabupaten-bangkalan`, `kab-bangkalan`, `bkl` | Kabupaten Bangkalan | [cctv.bangkalankab.go.id](https://cctv.bangkalankab.go.id/) | 46 | Yes (46) | Static ES module (`/access.js`) + Datarhei Restreamer HLS (`/memfs/<uuid>.m3u8`) |
| `banten` | `provinsi-banten`, `bantenprov`, `serang`, `kota-serang`, `kabupaten-serang`, `lebak`, `kabupaten-lebak`, `rangkasbitung`, `kp3b` | Provinsi Banten | [cctv.bantenprov.go.id](https://cctv.bantenprov.go.id/) | 68 | Yes (68) | JSON API (`/service/cctv-lists`) + HLS MPEG-TS (`/service/stream-cctv/{id}/index.m3u8`) |
| `bantul` | `kabupaten-bantul`, `kab-bantul`, `btl` | Kabupaten Bantul | [bantulpedia.bantulkab.go.id/cctv](https://bantulpedia.bantulkab.go.id/cctv) | 43 | Yes (43) | Bantulpedia JSON API (`/api/bss/cctv/0/500`) + Restreamer HLS (`/memfs/<tag>.m3u8`) |
| `banyumas` | `kabupaten-banyumas`, `kab-banyumas`, `bms`, `purwokerto` | Kabupaten Banyumas | [atcs.banyumaskab.go.id](https://atcs.banyumaskab.go.id/) | 32 | Yes (32) | Server-rendered `lokasiCCTV` JS array + MediaMTX LL-HLS (`cctv.dev.banyumaskab.go.id`) |
| `banyuwangi` | `kabupaten-banyuwangi`, `kab-banyuwangi`, `bwi`, `ketapang`, `genteng`, `rogojampi`, `muncar` | Kabupaten Banyuwangi | [live.banyuwangikab.go.id](https://live.banyuwangikab.go.id/) | 336 | Yes (336) | Public JSON API (`/api/v1/cameras?public=true`) + on-demand `playback-session` cookie-gated HLS MPEG-TS |
| `batam` | `kota-batam`, `btm`, `bth` | Kota Batam | [matanya.batam.go.id](https://matanya.batam.go.id/) | 28 | Enriched + Reverse-Geocode Fallback | Server-rendered Matanya Batam cards + `/index.php/Streaming/live/{id}` HLS `.m3u8` |
| `bbws-c3` | `ciujung`, `cidanau`, `cidurian`, `pandeglang`, `kabupaten-pandeglang`, `pamarayan` | BBWS Ciujung Cidanau Cidurian (Banten) | [hkabbwsc3.higertech.com](https://hkabbwsc3.higertech.com/) | 5 | Yes (4) | Higertech Dashboard2 (`/Home/Markers` + `/Home/cctvs/{id}`, fresh-filtered) + live hydrological snapshots |
| `bbws-citarum` | `citarum`, `ffws-citarum`, `cipunagara`, `subang`, `kabupaten-subang`, `kab-subang` | FFWS BBWS Citarum (Bandung & Subang) | [ffws-bbwscitarum.id/page/cctv/cctv](https://ffws-bbwscitarum.id/page/cctv/cctv) | 3 | Yes (3) | FFWS REST API (`POST api.ffws-bbwscitarum.id/admin/CctvInfo`) + JSMpeg MPEG-TS over WebSocket (`wss://`) |
| `bbws-sumatera-8` | `bbws-sum8`, `sumatera-selatan`, `sumsel`, `kepahiang`, `empat-lawang`, `oku-selatan`, `musi-rawas-utara` | BBWS Sumatera VIII (Sumsel & Kepahiang) | [bbwssumateraviii.co.id/cctv](https://bbwssumateraviii.co.id/cctv) | 9 | Yes (9) | BlitzTechnology hydrology JSON API (`weatherapi.blitztechnology.tech/test/1`) + Restreamer HLS MPEG-TS |
| `bekasi` | `kota-bekasi` | Kota Bekasi | [bekasikota.go.id/cctv](https://bekasikota.go.id/cctv) | 24 | Enriched + Reverse-Geocode Fallback | JSON API (`/api/cctv`) + HLS `.m3u8` |
| `bengkulu` | `kota-bengkulu`, `bgl`, `bku` | Kota Bengkulu | [cctv.bengkulukota.go.id](https://cctv.bengkulukota.go.id/) | 28 | Yes (28) | JSON API (`/api/cctv`) + proxied go2rtc HLS MPEG-TS (`?mp4=0`) & LL-HLS fMP4 |
| `binamarga-nontol` | `binamarga`, `nontol`, `jalan-nasional`, `kemenhub`, `mitradarat` | Bina Marga Jalan Non-Tol Nasional | [binamarga.pu.go.id/cctv-non-tol](https://binamarga.pu.go.id/cctv-non-tol/) | 77 | Yes (62) | Server-rendered `cctvLocations` (Kemenhub MitraDarat LL-HLS fMP4 & Jembatan CH HLS across Sumatra, Java, Bali) |
| `bogor` | `kota-bogor` | Kota Bogor | [bsw.kotabogor.go.id/cctv](https://bsw.kotabogor.go.id/cctv) | 128 | Enriched + Reverse-Geocode Fallback | Server-rendered HTML list + lazy detail `/cctv/{id}/detail` resolution |
| `bondowoso` | `kabupaten-bondowoso`, `kab-bondowoso`, `bws` | Kabupaten Bondowoso | [berkah.bondowosokab.go.id/cctvpage](https://berkah.bondowosokab.go.id/cctvpage) | 19 | Yes (19) | Berkah API (`:5500/api/android/init/layanan-publik-new`) + ZoneMinder single JPEG & live MJPEG |
| `boyolali` | `kabupaten-boyolali`, `kab-boyolali`, `byl` | Kabupaten Boyolali | [pantau.boyolali.go.id](https://pantau.boyolali.go.id/) | 78 | Yes (78) | JSON API (`/page/device_list`) + Shinobi HLS `.m3u8` / fMP4 |
| `bpjt-tol` | `tol`, `jalan-tol`, `bpjt`, `trans-sumatera`, `trans-jawa` | BPJT Jalan Tol Nasional | [bpjt.pu.go.id/cctv](https://bpjt.pu.go.id/cctv/) | 1,288 | Yes (1,159) | Server-rendered `allStreams` JSON (82 toll corridors across Sumatra, Java, Kalimantan, Sulawesi) + BUJT HLS `.m3u8` |
| `bukittinggi` | `kota-bukittinggi`, `bkt` | Kota Bukittinggi | [cctv.bukittinggikota.go.id](https://cctv.bukittinggikota.go.id/) | 47 | Yes (47) | JSON API (`hls.bukittinggikota.go.id/api/get-list-camera`) + Shinobi HLS `.m3u8` |
| `bws-sumatera-5` | `bws-sum5`, `padang-pariaman`, `kabupaten-padang-pariaman`, `kab-padang-pariaman`, `batang-anai` | BWS Sumatera V (Sumatera Barat) | [hkasumatera5.higertech.com](https://hkasumatera5.higertech.com/) | 4 | Yes (4) | BWS Sumatera V JSON API (`/Home/cctvs/all`, HTTP 200 filtered) + live-updating Flooducation hydrological snapshots |
| `ciamis` | `kabupaten-ciamis`, `kab-ciamis` | Kabupaten Ciamis | [atcs.ciamiskab.go.id](https://atcs.ciamiskab.go.id/) | 20 | Enriched + Reverse-Geocode Fallback | Server-rendered HTML cards + Ant Media HLS `.m3u8` |
| `cianjur` | `kabupaten-cianjur` | Kabupaten Cianjur | [atcs.cianjurkab.go.id](https://atcs.cianjurkab.go.id/) | 72 | Yes (70) | JSON API (`/get-maps`) + Ant Media HLS `.m3u8` |
| `cimahi` | `kota-cimahi` | Kota Cimahi | [smartcity.cimahikota.go.id/cctv](https://smartcity.cimahikota.go.id/cctv) | 17 | Enriched + Reverse-Geocode Fallback | JSON API (`/api/v1/channels`) + go2rtc live `stream.mp4` |
| `cirebon` | `kota-cirebon` | Kota Cirebon | [cctv.cirebonkota.go.id](https://cctv.cirebonkota.go.id/) | 23 | Yes (23) | JSON API (`/api/status`) + HLS `/hls/{slug}/index.m3u8` |
| `demak` | `kabupaten-demak`, `kab-demak`, `dmk` | Kabupaten Demak | [demak.livecctv.id](https://demak.livecctv.id/) | 146 | Yes (146) | Server-rendered `window.pantauDemakMapConfig` JSON + HLS (MPEG-TS `dmk01` & MediaMTX LL-HLS fMP4 `dmk02`) |
| `denpasar` | `kota-denpasar`, `dps`, `bali` | Kota Denpasar | [atcs.denpasarkota.go.id](https://atcs.denpasarkota.go.id/) | 161 | Yes (161) | Paginated ATCS REST API (`/api/v3/pv/ldevice`) + MediaMTX HLS (`/stream/{cam}/index.m3u8`) |
| `garut` | `kabupaten-garut`, `kab-garut` | Kabupaten Garut | [garutkab.go.id/cctv-secondary](https://www.garutkab.go.id/cctv-secondary) | 19 | Yes (19) | JSON API (`/api/cctv`) + Shinobi live fMP4 (`s.mp4`) |
| `gresik` | `kabupaten-gresik`, `kab-gresik` | Kabupaten Gresik | [cctvkanjeng.gresikkab.go.id](https://cctvkanjeng.gresikkab.go.id/) | 95 | Yes (95) | JSON API (`/api/v1/public/markers?mode=per_device`) + on-demand HLS (`start`/`stop`) |
| `grobogan` | `kabupaten-grobogan`, `kab-grobogan`, `grb`, `purwodadi` | Kabupaten Grobogan | [cctv.dishub.grobogan.go.id](https://cctv.dishub.grobogan.go.id/) | 45 | Yes (45) | Authenticated JSON API (`/apiv2.php?request=cameras`) + signed Restreamer HLS (`.m3u8`) |
| `indramayu` | `kabupaten-indramayu`, `kab-indramayu`, `imy` | Kabupaten Indramayu | [cctv.indramayukab.go.id](https://cctv.indramayukab.go.id/) | 55 | Yes (55) | Server-rendered `allStreams` JSON + MediaMTX LL-HLS (fMP4, per-stream `hlsSession` cookie) |
| `jakarta` | — | DKI Jakarta | [jakcctv.jakarta.go.id](https://jakcctv.jakarta.go.id/) | 52 | Enriched + Reverse-Geocode Fallback | Paginated HTML cards (`/publik/data`) + fMP4 HLS (`/index.fmp4.m3u8`) |
| `jambi` | `kota-jambi`, `jmb`, `djb` | Kota Jambi | [cctv.jambikota.go.id](https://cctv.jambikota.go.id/) | 15 | Yes (15) | Catalog script (`/js/streams.data.obs.js`) + HLS MPEG-TS (`/stream/{id}/stream.m3u8`) |
| `jepara` | `kabupaten-jepara`, `kab-jepara`, `jpr` | Kabupaten Jepara | [samudra.jepara.go.id/cctv](https://samudra.jepara.go.id/cctv) | 33 | Enriched + Reverse-Geocode Fallback | Server-rendered `<select id="pilih-cctv">` + HLS `.m3u8` (LifeMedia & Diskominfo `:8084`) |
| `jombang` | `kabupaten-jombang`, `kab-jombang`, `jbg` | Kabupaten Jombang | [cctv.jombangkab.go.id/v2](https://cctv.jombangkab.go.id/v2/) | 65 | Yes (65) | Server-rendered `cctvData` JSON + ZoneMinder single JPEG & live MJPEG |
| `karanganyar` | `kabupaten-karanganyar`, `kab-karanganyar`, `kra` | Kabupaten Karanganyar | [cctv.karanganyarkab.go.id](https://cctv.karanganyarkab.go.id/) | 38 | Yes (38) | Cookie-bootstrapped JSON API (`/api/cctv`) + MediaMTX LL-HLS (fMP4) |
| `kebumen` | `kabupaten-kebumen`, `kab-kebumen`, `kbm` | Kabupaten Kebumen | [cctv.kebumenkab.go.id](https://cctv.kebumenkab.go.id/) | 30 | Yes (30) | JSON API (`/index.php/web/get_cctv`) + MediaMTX WebRTC WHEP (`werift` H.264 RTP) |
| `kediri` | `kota-kediri`, `kdr` | Kota Kediri | [dishub.kedirikota.go.id/live-streaming-atcs](https://dishub.kedirikota.go.id/live-streaming-atcs/) | 17 | Enriched + Reverse-Geocode Fallback | Server-rendered ATCS iframe embeds + MediaMTX HLS (`:8888/{slug}/index.m3u8`) |
| `kendal` | `kabupaten-kendal`, `kab-kendal`, `kdl` | Kabupaten Kendal | [cctv.kendalkab.go.id](https://cctv.kendalkab.go.id/) | 6 | Enriched + Reverse-Geocode Fallback | JSON API (`/api/health`) + MJPEG (`/api/stream/{id}`) & polled JPEG snapshot |
| `klaten` | `kabupaten-klaten`, `kab-klaten`, `klt` | Kabupaten Klaten | [cctv.klaten.go.id](https://cctv.klaten.go.id/) | 43 | Enriched + Reverse-Geocode Fallback | REST API (`/api/cameras/home?domainId=5`) + HLS (`stream.klaten.go.id:8080`) |
| `kuningan` | `kabupaten-kuningan`, `kab-kuningan` | Kabupaten Kuningan | [cctv.kuningankab.go.id](https://cctv.kuningankab.go.id/) | 28 | Yes (28) | Server-rendered `camerasData` JSON + HLS `/stream/{slug}/playlist.m3u8` |
| `madiun` | `kota-madiun`, `mdn` | Kota Madiun | [103.149.120.205/cctv](http://103.149.120.205/cctv/) | 103 | Enriched + Reverse-Geocode Fallback | JSON API (`/api/app/location/{id}`) + JSMpeg MPEG-TS over WebSocket (`wss://cctv.villabs.id`) |
| `magelang` | `kota-magelang`, `mgl` | Kota Magelang | [cctv.magelangkota.go.id/map](https://cctv.magelangkota.go.id/map) | 80 | Yes (80) | Server-rendered `#map[data-locations]` JSON + Datarhei Restreamer HLS (`.m3u8`) |
| `magetan` | `kabupaten-magetan`, `kab-magetan`, `mgt`, `sarangan` | Kabupaten Magetan | [cctv.saranganvision.com](https://cctv.saranganvision.com/) | 22 | Yes (22) | Server-rendered `loadCCTVLocations` JSON + HLS MPEG-TS (`saranganvision.my.id:{port}/stream{N}/file.m3u8`) |
| `malang` | `kota-malang`, `mlg` | Kota Malang | [cctv.malangkota.go.id](https://cctv.malangkota.go.id/sebaran-cctv) | 250 | Yes (250) | Cookie-bootstrapped JSON API (`POST /api/v2/get-cameras`) + cookie/referer-gated Ant Media HLS `.m3u8` |
| `metro` | `kota-metro`, `mtr` | Kota Metro | [metromaps.metrokota.go.id/map](https://metromaps.metrokota.go.id/map) | 42 | Yes (42) | Session-bootstrapped map markers + on-demand `/cctv/stream/{id}` -> MediaMTX LL-HLS fMP4 (HEVC) |
| `mojokerto-kab` | `kabupaten-mojokerto`, `kab-mojokerto`, `mojokerto` | Kabupaten Mojokerto | [dishubcctv.mojokertokab.go.id](https://dishubcctv.mojokertokab.go.id/) | 38 | Yes (38) | JSON API (`/api/master/perangkat/all-cctv`) + live FLV over WebSocket (`wss://`) |
| `nganjuk` | `kabupaten-nganjuk`, `kab-nganjuk`, `ngk` | Kabupaten Nganjuk | [cctv.nganjukkab.go.id](https://cctv.nganjukkab.go.id/) | 313 | Yes (313) | JSON API (`/api/get-list`) + Ant Media HLS (`wxyz.nganjukkab.go.id/<app>/streams/<id>.m3u8`) |
| `padang` | `kota-padang`, `pdg` | Kota Padang | [streamcctv.padang.go.id](https://streamcctv.padang.go.id/) | 28 | Yes (28) | Server-rendered Leaflet marker script + RTSPtoWeb LL-HLS (`:3000/stream/{id}/channel/0/hlsll/live/index.m3u8`) |
| `padang-panjang` | `padangpanjang`, `kota-padang-panjang`, `kota-padangpanjang`, `ppj` | Kota Padang Panjang | [cctv.padangpanjang.go.id](https://cctv.padangpanjang.go.id/) | 15 | Yes (15) | JSON API (`/getCctv`) + MediaMTX LL-HLS fMP4 (`mtx.padangpanjang.go.id:3443`) |
| `palembang` | `kota-palembang`, `plg`, `plm` | Kota Palembang | [cctv.palembang.go.id](https://cctv.palembang.go.id/) | 30 | Yes (30) | JSON API (`/api/cctv?title=`) + proxied HLS MPEG-TS (`/api/cctv/{id}/playback/index.m3u8`) |
| `pekalongan` | `kota-pekalongan`, `pkl` | Kota Pekalongan | [cctv.pekalongankota.go.id](https://cctv.pekalongankota.go.id/) | 55 | Yes (55) | RTSPtoWeb public config (`/api/config`) + on-demand HLS (`.m3u8`/`.ts`) |
| `pekalongan-kab` | `kabupaten-pekalongan`, `kab-pekalongan`, `kajen` | Kabupaten Pekalongan | [cctv.pekalongankab.go.id/cctv](https://cctv.pekalongankab.go.id/cctv) | 16 | Yes (16) | JSON API (`/cctv-json`) + MediaMTX LL-HLS (fMP4) |
| `pekanbaru` | `kota-pekanbaru`, `pku` | Kota Pekanbaru | [cctv-map.pekanbaru.go.id/cctv](https://cctv-map.pekanbaru.go.id/cctv) | 69 | Yes (69) | Server-rendered `initialCctvs` JSON + HLS MPEG-TS (`cctv.pekanbaru.go.id/hls/cam{N}/index.m3u8`) |
| `pemalang` | `kabupaten-pemalang`, `kab-pemalang`, `pml` | Kabupaten Pemalang | [cctv.pemalangkab.go.id](https://cctv.pemalangkab.go.id/) | 15 | Enriched + Reverse-Geocode Fallback | Vite frontend bundle camera registry + HLS (`stream.pemalangkab.go.id`) |
| `pematangsiantar` | `kota-pematangsiantar`, `siantar`, `kota-siantar`, `pms` | Kota Pematangsiantar | [cctv.pematangsiantar.go.id](https://cctv.pematangsiantar.go.id/) | 50 | Yes (50) | Server-rendered `mediamtxData` JS array + MediaMTX LL-HLS fMP4 (`stream.rekasadigital.id`) |
| `pesisir-selatan` | `kabupaten-pesisir-selatan`, `kab-pesisir-selatan`, `pessel`, `painan` | Kabupaten Pesisir Selatan | [cctv.pesisirselatankab.go.id](https://cctv.pesisirselatankab.go.id/) | 9 | Yes (9) | JSON API (`/api.php?action=get_cameras`) + Shinobi HLS `.m3u8` (`live.pesisirselatankab.go.id`) |
| `ponorogo` | `kabupaten-ponorogo`, `kab-ponorogo`, `prg` | Kabupaten Ponorogo | [gasta.ponorogo.go.id](https://gasta.ponorogo.go.id/) | 12 | Yes (12) | REST API (`/api/v1/cctv/cameras`) + signed go2rtc WebSocket-MSE (`fMP4`) |
| `pringsewu` | `kabupaten-pringsewu`, `kab-pringsewu`, `psw` | Kabupaten Pringsewu | [cctv.pringsewukab.go.id/cctvfullscreen](https://cctv.pringsewukab.go.id/cctvfullscreen) | 14 | Enriched + Reverse-Geocode Fallback | Server-rendered `cctvs` JS array + Datarhei Restreamer HLS (`stream.pringsewukab.go.id/memfs/{uuid}.m3u8`) |
| `purworejo` | `kabupaten-purworejo`, `kab-purworejo`, `pwr` | Kabupaten Purworejo | [lekjo.purworejokab.go.id](https://lekjo.purworejokab.go.id/) | 29 | Yes (28) | REST APIs (`/api/public/videos` + `/locations`) + Restreamer HLS (`:8181/memfs/*.m3u8`) |
| `rembang` | `kabupaten-rembang`, `kab-rembang`, `rbg`, `lasem`, `sarang` | Kabupaten Rembang | [cctv.rembangkab.go.id](https://cctv.rembangkab.go.id/) | 11 | Yes (11) | SmartCity JSON API (`smartcity.rembangkab.go.id/api/v1/cctv`, online-filtered) + HLS MPEG-TS (`/{slug}/hls/live.stream.m3u8`) |
| `salatiga` | `kota-salatiga`, `slg` | Kota Salatiga | [cctv.salatiga.go.id](https://cctv.salatiga.go.id/) | 36 | Yes (36) | Server-rendered `window.__CCTV__.cams` JSON + MediaMTX LL-HLS (fMP4) |
| `sampang` | `kabupaten-sampang`, `kab-sampang`, `spg` | Kabupaten Sampang | [sampangkab.go.id/cctv](https://sampangkab.go.id/cctv) | 36 | Enriched + Reverse-Geocode Fallback | Server-rendered category/group HTML `.video-card` + Ant Media HLS (`pantau.sampangkab.go.id`) |
| `semarang` | `kota-semarang`, `smg` | Kota Semarang | [pantausemar.semarangkota.go.id](https://pantausemar.semarangkota.go.id/) | 1,924 | Yes (1,924) | Multi-category server-rendered `var cctvs` JSON + MediaMTX LL-HLS (fMP4) |
| `situbondo` | `kabupaten-situbondo`, `kab-situbondo`, `stb` | Kabupaten Situbondo | [cctv.situbondokab.go.id](https://cctv.situbondokab.go.id/) | 31 | Yes (31) | Server-rendered `kameraList` JSON + tokenized MediaMTX LL-HLS (fMP4) |
| `solok` | `kota-solok`, `slk` | Kota Solok | [kominfo.solokkota.go.id/showcctv](https://kominfo.solokkota.go.id/showcctv) | 19 | Yes (19) | Server-rendered `rawData` JSON + Shinobi HLS `.m3u8` (`cctv.solokkota.go.id`) |
| `sukabumi-kab` | `kabupaten-sukabumi`, `sukabumi` | Kabupaten Sukabumi | [cctv-dishub.sukabumikab.go.id](https://cctv-dishub.sukabumikab.go.id/) | 19 | Yes (19) | Server-rendered `cams` + `data` JS arrays + HLS `/hls/*/stream.m3u8` |
| `sukoharjo` | `kabupaten-sukoharjo`, `kab-sukoharjo`, `skh` | Kabupaten Sukoharjo | [cctv-dishub.sukoharjokab.go.id](https://cctv-dishub.sukoharjokab.go.id/) | 46 | Yes (46) | Server-rendered `<script id="data-cctv">` JSON + JWT-tokenized ZoneMinder JPEG/MJPEG |
| `sumedang` | `kabupaten-sumedang` | Kabupaten Sumedang | [atcs.sumedangkab.go.id/cctv](https://atcs.sumedangkab.go.id/cctv) | 39 | Yes (39) | REST API (`/api/v1/public/cameras`) + standby playlist or on-demand `stream-sessions` with `atcs_public` cookie |
| `surakarta` | `kota-surakarta`, `solo`, `kota-solo`, `ska` | Kota Surakarta | [ccroom-dishub.surakarta.go.id/cctv](https://ccroom-dishub.surakarta.go.id/cctv) | 96 | Enriched + Reverse-Geocode Fallback | Server-rendered `.cctv-thumb` HTML + direct HTTP-FLV (`surakarta.atcsindonesia.info:8086`) |
| `tangerang` | `kota-tangerang` | Kota Tangerang | [sipantau.dpuprkotang.info](https://sipantau.dpuprkotang.info/) | 25 | Yes (25) | DPUPR SIPANTAU JSON API (`/nuxt/posduga`) + go2rtc live `frame.jpeg` / `stream.mp4` |
| `tangerang-kab` | `kabupaten-tangerang` | Kabupaten Tangerang | [cctv-dishub.tangerangkab.go.id/cctv-map](https://cctv-dishub.tangerangkab.go.id/cctv-map) | 30 | Yes (30) | Server-rendered `leafletMap()` / Livewire JSON + HLS `.m3u8` |
| `tasikmalaya` | `kota-tasikmalaya`, `tasik` | Kota Tasikmalaya | [atcs.tasikmalayakota.go.id](https://atcs.tasikmalayakota.go.id/) | 20 | Yes (20) | Server-rendered `var cctv` JSON (Kota + Nasional combined) + HLS `.m3u8` |
| `tasikmalaya-kab` | `kabupaten-tasikmalaya`, `tasik-kab` | Kabupaten Tasikmalaya | [cctv.tasikmalayakab.go.id](https://cctv.tasikmalayakab.go.id/) | 11 | Yes (7) | Server-rendered Inertia.js `props.cameras` + `/hls/{mediamtx_path}/index.m3u8` |
| `temanggung` | `kabupaten-temanggung`, `kab-temanggung`, `tmg`, `citywatch-temanggung`, `parakan`, `ngadirejo` | Kabupaten Temanggung | [cctv.temanggungkab.go.id](https://cctv.temanggungkab.go.id/) | 27 | Yes (27) | CityWatch JSON API (`/api/public/map`) + MediaMTX LL-HLS fMP4 (`/stream/hls/{id}/index.m3u8`) |
| `trenggalek` | `kabupaten-trenggalek`, `kab-trenggalek`, `tgx` | Kabupaten Trenggalek | [tgxportal.trenggalekkab.go.id/cctv](https://tgxportal.trenggalekkab.go.id/cctv) | 19 | Enriched + Reverse-Geocode Fallback | Verified Wowza SMIL HLS catalog (`stream.trenggalekkab.go.id/live/smil:*.smil/playlist.m3u8`) |
| `tuban` | `kabupaten-tuban`, `kab-tuban`, `tbn` | Kabupaten Tuban | [cctv.tubankab.go.id](https://cctv.tubankab.go.id/) | 25 | Yes (25) | GeoJSON API (`/api/geometries`) + tokenized HLS proxy (`/api/stream-token/{id}`) |
| `tulungagung` | `kabupaten-tulungagung`, `kab-tulungagung`, `tlg` | Kabupaten Tulungagung | [cctvdishub.tulungagung.go.id](https://cctvdishub.tulungagung.go.id/) | 75 | Enriched + Reverse-Geocode Fallback | Public sitemap (`/sitemap.xml`) + go2rtc fMP4 HLS (`/api/stream.m3u8?src={id}`) |
| `wonogiri` | `kabupaten-wonogiri`, `kab-wonogiri`, `wng` | Kabupaten Wonogiri | [smartcity.wonogirikab.go.id/smart-governance/cctv/22](https://smartcity.wonogirikab.go.id/smart-governance/cctv/22) | 16 | Yes (16) | Server-rendered `get_map_list` JSON + Restreamer HLS (`smartcctv.wonogirikab.go.id`) |
| `wonosobo` | `kabupaten-wonosobo`, `kab-wonosobo`, `wsb` | Kabupaten Wonosobo | [cctv.wonosobokab.go.id](https://cctv.wonosobokab.go.id/) | 43 | Yes (43) | Paginated REST API (`/api/cctvs`) + tokenized Restreamer HLS (`.m3u8`/`.ts`) |
| `yogyakarta` | `kota-yogyakarta`, `jogja`, `kota-jogja`, `yogya`, `jogjakota`, `yk` | Kota Yogyakarta | [cctv.jogjakota.go.id](https://cctv.jogjakota.go.id/) | 152 | Yes (152) | XHR JSON API (`/home/getdata`) + Wowza HLS (`.m3u8`) |

Total across all 86 regions: **8,019 cameras** (7,138 with native coordinates; availability of individual streams depends on each municipality's upstream camera status).

> [!NOTE]
> Every region provider forwards browser-like `Referer` and `Origin` headers matching its official source website for both metadata discovery and `ffmpeg` HLS segment requests.

---

## Configuration (`settings.json` & `.env`)

Application-level tuning lives in [settings.json](settings.json) and is automatically reloaded whenever the file modification time changes (no server restart required):

```json
{
  "cache": {
    "enabled": true,
    "directory": "./cache",
    "defaultTtlDays": 7,
    "maxMemoryEntries": 100,
    "regionTtlDays": {
      "bandung": 7,
      "bandung-barat": 7,
      "bogor": 7,
      "jakarta": 7,
      "sumedang": 7,
      "tangerang-kab": 7,
      "tasikmalaya": 7,
      "tasikmalaya-kab": 7
    }
  },
  "capture": {
    "ffmpegPath": "ffmpeg",
    "timeoutMs": 25000,
    "defaultScreenshotFormat": "jpeg",
    "defaultClipDurationSeconds": 4,
    "maxClipDurationSeconds": 15,
    "hlsLiveStartIndexScreenshot": -1,
    "hlsLiveStartIndexClip": -2
  },
  "upstream": {
    "requestTimeoutMs": 15000
  }
}
```

### Settings Reference

- **`cache.enabled`**: Enable or disable local camera list caching.
- **`cache.directory`**: Directory where per-region `<region>.json` cache files are persisted (default `./cache`).
- **`cache.defaultTtlDays`**: Default retention period in days for cached region camera lists (default `7`).
- **`cache.regionTtlDays`**: Per-region TTL overrides in days.
- **`capture.ffmpegPath`**: Path or binary name for `ffmpeg`.
- **`capture.timeoutMs`**: Hard timeout in milliseconds for `ffmpeg` capture execution.
- **`capture.defaultScreenshotFormat`**: Default image format (`jpeg`, `png`, or `webp`).
- **`capture.defaultClipDurationSeconds`**: Default video clip length in seconds (`4`).
- **`capture.maxClipDurationSeconds`**: Maximum allowed `duration` query value (`15`).
- **`capture.hlsLiveStartIndexScreenshot` / `hlsLiveStartIndexClip`**: HLS segment offset from the live edge (`-1` for newest frame, `-2` for buffered clip continuity).
- **`upstream.requestTimeoutMs`**: HTTP timeout in milliseconds when fetching upstream camera directories.

Infrastructure environment variables in `.env`:

- `PORT`: HTTP server port (default `3000`)
- `CORS_ORIGINS`: Comma-separated allowed origins (leave empty to allow all origins)
- `SETTINGS_PATH`: Path to `settings.json` (default `./settings.json`)

---

## API Endpoints

Base URL: `/api/v1`

### 1. Health Check
- **`GET /api/v1/health`**
  Returns server status and current ISO timestamp.

### 2. List Supported Regions
- **`GET /api/v1/cctv/regions`**
  Returns all registered region codes, display names, and source URLs.

### 2b. Unified Cross-Region Endpoints (All Regions)
Search, find nearest, or capture a live screenshot across **all supported regions** in a single call — including automatic region hint detection, forward-geocoding fallback for landmarks, coordinate enrichment (`cache/coords-override.json`), reverse-geocode fallback for Bogor & Jakarta, and automatic multi-camera failover if an HLS stream is offline:

- **`GET /api/v1/cctv/search`** *(alias: `GET /api/v1/cctv/all`)*
  - Query params: `q` (or `search`), `regions` (comma-separated, optional), `lat` & `lng` (optional), `maxDistanceKm`, `page`, `limit`, `geocodeFallback` (default `true`), `refresh`.
- **`GET /api/v1/cctv/nearest`**
  - Query params: `lat` (required), `lng` (required), `limit` (default `5`), `maxDistanceKm`, `regions` (optional), `search` (optional), `refresh`.
- **`GET /api/v1/cctv/snapshot`**
  - Query params: `q` (or `search`) and/or `lat` + `lng`, `regions` (optional), `maxCandidates` (default `4`), `maxDistanceKm` (default `25`), `format` (`jpeg|png|webp`), `width`, `output` (`binary|base64|json`), `refresh`.
- **`GET /api/v1/cctv/clip`**
  - Captures a short live MP4 clip across all regions with automatic multi-camera failover (ideal for observing traffic movement / congestion).
  - Query params: `q` (or `search`) and/or `lat` + `lng`, `regions` (optional), `maxCandidates` (default `3`), `maxDistanceKm` (default `25`), `duration` (default `4`), `width`, `output` (`binary|base64|json`), `refresh`.

### Enriching Coordinates for Jakarta & Bogor
```bash
npm run enrich:coords -- jakarta bogor
```
Geocodes cleaned camera names via OpenStreetMap Nominatim and persists overrides into `cache/coords-override.json` (used automatically by both unified and single-region endpoints, paired with runtime reverse-geocode fallback).

### 3. List Cameras in a Region
- **`GET /api/v1/cctv/:region`**
  - Query parameters:
    - `search` *(string, optional)*: Filter by camera name, ID, or agency (case-insensitive)
    - `agency` *(string, optional)*: Exact agency filter (case-insensitive)
    - `page` *(number, default `1`)*: Page number
    - `limit` *(number, `1..500`, default `20`)*: Items per page
    - `refresh` *(boolean, default `false`)*: Bypass local 7-day cache and re-fetch upstream

### 4. Find Nearest Cameras by Coordinates
- **`GET /api/v1/cctv/:region/nearest`**
  - Query parameters:
    - `lat` *(number, required)*: Latitude (`-90..90`)
    - `lng` *(number, required)*: Longitude (`-180..180`)
    - `limit` *(number, `1..50`, default `5`)*: Maximum results sorted by Haversine distance (`distanceKm`)
    - `search` *(string, optional)*: Filter by camera name
    - `refresh` *(boolean, default `false`)*: Force refresh camera cache

### 5. Get Camera Detail
- **`GET /api/v1/cctv/:region/:cameraId`**
  Returns normalized camera metadata (`id`, `region`, `name`, `lat`, `lng`, `streamUrl`, `sourcePageUrl`, `agency`, `raw`).
  For regions using lazy detail resolution (`bogor`), this also resolves and caches the camera's `.m3u8` URL.

### 6. Capture Live Screenshot
- **`GET /api/v1/cctv/:region/:cameraId/screenshot`**
  - Query parameters:
    - `format` *(`jpeg` | `png` | `webp`, default `jpeg`)*
    - `width` *(number, `160..3840`, optional)*: Resize width while preserving aspect ratio
    - `output` *(`binary` | `base64` | `json`, default `binary`)*:
      - `binary`: Returns raw image bytes (`image/jpeg`, `image/png`, or `image/webp`) with metadata headers (`X-Camera-Id`, `X-Camera-Region`, `X-Captured-At`).
      - `base64` / `json`: Returns standard JSON envelope (`{ success, message, results }`) containing camera metadata, `mimeType`, `extension`, `sizeBytes`, `capturedAt`, `base64`, and `dataUri`.

### 7. Capture Live Video Clip
- **`GET /api/v1/cctv/:region/:cameraId/clip`**
  - Query parameters:
    - `duration` *(number, `1..maxClipDurationSeconds`, default `4`)*: Clip duration in seconds
    - `width` *(number, `160..3840`, optional)*: Resize width while preserving aspect ratio
    - `output` *(`binary` | `base64` | `json`, default `binary`)*:
      - `binary`: Returns raw `video/mp4` bytes (`H.264`, `yuv420p`, `+faststart`) with `X-Clip-Duration` header.
      - `base64` / `json`: Returns standard JSON envelope containing `base64`, `dataUri`, `durationSeconds`, and camera metadata.

---

## Example Requests

```bash
# List available regions
curl http://localhost:3000/api/v1/cctv/regions

# Search cameras in Bandung
curl "http://localhost:3000/api/v1/cctv/bandung?search=braga&limit=5"

# Find nearest cameras in Sumedang
curl "http://localhost:3000/api/v1/cctv/sumedang/nearest?lat=-6.848&lng=107.927&limit=3"

# Save a live JPEG screenshot directly
curl -o frame.jpg "http://localhost:3000/api/v1/cctv/jakarta/502045_JKP_POLDA_JPO-JL.-GATOT-SUBROTO-7_CCTV-01/screenshot"

# Get a live screenshot as JSON + base64 (ready for AI vision APIs)
curl "http://localhost:3000/api/v1/cctv/tasikmalaya/4/screenshot?output=base64"

# Capture a 4-second MP4 clip
curl -o clip.mp4 "http://localhost:3000/api/v1/cctv/bandung-barat/9512d5e6-2424-44f0-869a-4026ea91b2ed/clip?duration=4"
```

---

## Architecture & Adding a New Region

This codebase follows a 3-layer Express + TypeScript architecture paired with modular region providers:

1. **Routes** (`src/routes/v1/cctv/index.ts`) — Mounts endpoints and attaches Joi validation middleware (`validateParams`, `validateQuery`).
2. **Validation & Controllers** (`src/controllers/cctv/`) — Validates inputs and delegates to `CctvService`, returning standardized `successResponse` / `successListResponse` JSON or raw media buffers.
3. **Service Layer** (`src/services/cctv/Cctv.service.ts`) — Routes requests to the appropriate region provider and handles filtering, pagination, and Haversine distance sorting.
4. **Modular Region Providers** (`src/services/regions/<region>/`) — Encapsulates each municipality's directory fetching, URL normalization, headers/cookies, and capture calls.

To add a new region:

1. Create a folder `src/services/regions/<region-code>/` (e.g., `surabaya/`).
2. Implement `IRegionProvider` from `src/services/regions/base/RegionProvider.interface.ts`.
3. Register the provider (and any URL aliases) in `src/services/regions/registry.ts`.
4. Optionally add a `regionTtlDays` entry in `settings.json`.
5. All `/api/v1/cctv/<region-code>/...` endpoints become available immediately without modifying routes or controllers.
