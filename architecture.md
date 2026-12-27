# Architecture: Mabareng

## 1. Document Information

| Item | Keterangan |
|---|---|
| Produk | Mabareng, platform multiplayer party games berbasis browser |
| Versi | 0.1 (draft awal) |
| Tanggal | 27 Desember 2026 |
| Acuan | [PRD.md](./PRD.md) (v0.2), [design.md](./design.md) |
| Dokumen lanjutan | [game-design.md](./game-design.md) |

**Label status:**
- **[D] Ditentukan**: mengikuti keputusan di `PRD.md`.
- **[R] Rekomendasi**: keputusan teknis MVP yang diusulkan; boleh diubah sebelum implementasi.
- **[B] Belum diputuskan**: perlu konfirmasi pemilik proyek (terutama pemilihan hosting saat deploy).

---

## 2. Prinsip Arsitektur MVP

1. **Sederhana & minim lapisan**: satu repositori (*monorepo* dengan `npm workspaces`), tanpa database, tanpa microservices, tanpa login.
2. **Server sebagai sumber kebenaran sesi**: status room, daftar pemain, peran host, validasi input, dan timer reconnect disimpan di memori server (`NFR-009`).
3. **Browser laptop sebagai mesin game**: logika dan fisika game 2D (Phaser) berjalan di laptop; server meneruskan input dari HP langsung ke laptop agar latensi rendah dan beban server ringan (`PRD.md` Bagian 18).
4. **Satu kontrak bersama**: semua tipe data, nama event Socket.IO, daftar avatar, dan fungsi validasi berada di `packages/shared` agar client dan server tidak pernah beda definisi.
5. **Modular per game (`NFR-010`)**: menambah game baru tidak boleh mengubah `roomStore.ts` atau handler room inti.

---

## 3. Gambaran Sistem

```mermaid
flowchart LR
  subgraph Laptop["Layar Utama (Laptop Browser)"]
    UI["React + Vite UI"]
    Game["Phaser Game Module"]
  end

  subgraph Phones["Controller (1-10 Smartphone)"]
    Host["HP Host"]
    Players["HP Pemain / Penunggu"]
  end

  subgraph Server["Realtime Server (Node.js + Socket.IO)"]
    Handlers["Room & Game Handlers"]
    Store["In-Memory RoomStore + Timers"]
  end

  UI <-->|"WSS (Socket.IO)"| Handlers
  Game <-->|"Input Stream"| Handlers
  Host <-->|"WSS (Socket.IO)"| Handlers
  Players <-->|"WSS (Socket.IO)"| Handlers
  Handlers <--> Store
```

**Alur paket input saat bermain:**
1. HP mengirim `input:joystick` (throttled, *volatile*) atau `input:button` (*reliable*).
2. Server memvalidasi bahwa socket milik **peserta aktif** di room yang berstatus `playing`.
3. Server meneruskan input **hanya ke `screenSocketId` (laptop)**, bukan *broadcast* ke seluruh HP pemain.

---

## 4. Tech Stack & Struktur Repositori

| Bagian | Teknologi | Alasan [R] |
|---|---|---|
| Bahasa | TypeScript (strict mode) | Mencegah salah kontrak event antara HP, laptop, dan server. |
| Frontend | React + Vite | Ringan, cepat di-build, mudah dirawat dengan bantuan AI. |
| Styling | CSS biasa + Custom Properties dari `design.md` | Tidak menambah kerumitan framework CSS; token 1:1 dengan Figma. |
| Game Engine 2D | Phaser 3 | Matang untuk game 2D browser; game kuis/tebak nanti cukup pakai React. |
| Realtime | Node.js + Socket.IO | Dukungan room, acknowledgement, fallback transport, dan reconnect. |
| QR Code | Library `qrcode` / `qrcode.react` | Render QR langsung di browser tanpa API pihak ketiga. |
| Penyimpanan | In-memory (`Map<roomCode, Room>`) | Data hanya berlaku selama sesi (`BR-006`). |
| Monorepo | `npm workspaces` | Cukup bawaan Node.js/npm, tanpa butuh Turborepo/Nx di MVP. |

### Struktur Folder [R]

```text
web-game-remote/
├── PRD.md
├── design.md
├── architecture.md
├── game-design.md                  (menyusul)
├── package.json                    (npm workspaces + script dev/build/typecheck)
├── .env.example
├── packages/
│   └── shared/                     (tipe, event, konstanta, validasi bersama)
│       ├── package.json
│       └── src/
│           ├── index.ts
│           ├── events.ts           (nama & payload Socket.IO client<->server)
│           ├── models.ts           (Room, Player, RoomStatus, GameResult, dll.)
│           ├── avatars.ts          (12 ID avatar bawaan & metadata pastel)
│           ├── catalog.ts          (registry metadata game aktif)
│           └── validation.ts       (normalisasi kode room, validasi nickname)
├── apps/
│   ├── server/                     (Node.js + HTTP + Socket.IO)
│   │   ├── package.json
│   │   └── src/
│   │       ├── index.ts            (bootstrap HTTP + CORS + Socket.IO + healthcheck)
│   │       ├── config.ts           (PORT, CORS_ORIGIN, timeout constants)
│   │       ├── roomStore.ts        (CRUD room, kode unik, host atomik)
│   │       ├── timers.ts           (reconnect 60s, empty room timeout, countdown)
│   │       ├── roomHandlers.ts     (event room, join, resume, kick, leave)
│   │       ├── gameHandlers.ts     (catalog, peserta, start/end, relay input)
│   │       └── sanitize.ts         (validasi input defensif & rate limit ringan)
│   └── web/                        (React + Vite + TypeScript + Phaser)
│       ├── package.json
│       └── src/
│           ├── main.tsx
│           ├── styles/
│           │   ├── tokens.css      (salinan persis :root dari design.md)
│           │   └── base.css        (reset, focus-visible, prefers-reduced-motion)
│           ├── realtime/
│           │   ├── socketClient.ts (singleton Socket.IO client)
│           │   ├── session.ts      (simpan token reconnect di sessionStorage)
│           │   └── useRoom.ts      (hook state room + aksi bertipe)
│           ├── screens/
│           │   ├── landing/        (L1 Pembuka, L2 Pilih Peran)
│           │   ├── laptop/         (L3 Lobby & QR, L4 Katalog, L5 Detail, Peserta, L6 Hasil)
│           │   └── mobile/         (M1 Gabung, M2 Profil/Avatar, M3 Rotate, M4/M5 Controller)
│           ├── components/         (Button, Badge, PlayerRow, GameCard, FloatingMenu)
│           ├── controller/         (VirtualJoystick, ActionButtons, useOrientation, useWakeLock)
│           └── games/
│               ├── types.ts        (kontrak GameModule)
│               ├── registry.ts     (peta gameId -> lazy import modul game)
│               └── cooking/        (game pertama, dibangun di Tahap 4)
```

---

## 5. Model Data & Keamanan Token

### Entity Utama (`packages/shared/src/models.ts`)

```ts
export type RoomStatus =
  | "waiting_host"
  | "lobby"
  | "catalog"
  | "selecting_players"
  | "countdown"
  | "playing"
  | "paused"
  | "results"
  | "closed";

export type PlayerRole = "host" | "player";

export interface PublicPlayer {
  id: string;
  nickname: string;
  avatarId: string;
  role: PlayerRole;
  connected: boolean;
  joinedAt: number;
}

export interface RoomSnapshot {
  code: string;
  status: RoomStatus;
  hostPlayerId: string | null;
  screenConnected: boolean;
  players: PublicPlayer[];
  catalogIndex: number;
  selectedGameId: string | null;
  participantIds: string[];
  countdownSeconds: number | null;
  pauseReason: "host_disconnected" | "screen_disconnected" | null;
  reconnectDeadlineAt: number | null;
  lastResult: GameResult | null;
  sessionScores: Record<string, number>; // FR-028: hanya hidup selama room aktif
  mutedMainAudio: boolean;
}

export interface GameResult {
  gameId: string;
  mode: "cooperative" | "competitive";
  score: number;
  winnerPlayerIds?: string[];
  summaryText: string;
  completedAt: number;
}
```

### Data Rahasia Khusus Server (tidak pernah dikirim ke klien lain)
- `screenToken`: token acak (`crypto.randomUUID()`) milik laptop pembuat room. Hanya dipakai untuk `room:resume_screen` saat laptop refresh/terputus dan validasi perintah khusus layar (`game:finished`).
- `player.sessionToken`: token acak milik masing-masing HP. Hanya dikirim ke HP tersebut lewat *ack* `player:join` dan dipakai untuk `player:resume` dalam 60 detik.
- `player.socketId` / `room.screenSocketId`: dipetakan ulang setiap kali reconnect.

### Aturan Kode Room & Nickname
- **Kode Room (`FR-003`, `FR-006`)**: 4 karakter dari alfabet aman baca tanpa karakter mirip (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, total 1.048.576 kombinasi). Dicek unik terhadap `Map` room aktif. Saat validasi, input di-`trim()` dan `.toUpperCase()`.
- **Nickname (`FR-040`, `BR-009`, `OQ-010`)**:
  - `trim()`, rapikan spasi ganda menjadi satu spasi.
  - Panjang **2 sampai 16 karakter**.
  - Hanya huruf, angka, spasi, `-`, `_` (tanpa karakter kontrol, tag HTML, atau emoji di MVP).
  - Unik dalam satu room secara *case-insensitive* (`nickname.toLowerCase()`).
- **Avatar (`FR-010`, `OQ-006`)**: 12 ID valid (`avatar-01` s.d. `avatar-12`), **unik per room**; slot yang sudah dipakai pemain aktif atau pemain yang sedang dalam grace period 60 detik ditolak.
- **Penetapan Host Atomik (`FR-011`, `BR-004`)**: karena Node.js single-threaded, pemeriksaan `room.hostPlayerId === null` dan penetapan `role = "host"` dilakukan secara sinkron dalam satu fungsi di `roomStore.ts` tanpa `await` di antaranya. Dua HP yang bergabung bersamaan tetap menghasilkan tepat satu host.

---

## 6. Kontrak Event Socket.IO

Semua request penting memakai **Socket.IO acknowledgement** dengan format seragam:
```ts
type Ack<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };
```
Pesan `message` berbahasa Indonesia (`NFR-013`) dan siap langsung ditampilkan di UI.

### A. Room, Lobby & Lifecycle

| Event (Client -> Server) | Pengirim | Validasi Server | Efek |
|---|---|---|---|
| `room:create` | Laptop | Rate limit ringan | Buat room baru, return `{ code, screenToken, snapshot }` |
| `room:resume_screen` | Laptop | `code` ada & `screenToken` cocok | Pulihkan `screenSocketId`, batalkan timer 60s; jika sedang ronde aktif ikuti `OQ-012` |
| `room:close` | Laptop (`FR-039`) | `screenSocketId` cocok | Tutup room, kirim `room:closed`, hapus data memori |
| `room:check` | HP | Normalisasi kode | Cek apakah room ada, penuh, atau sudah tutup (sebelum layar profil) |
| `player:join` | HP | Room aktif, < 10 HP (`BR-001`), nickname & avatar valid & unik | Tambah pemain, assign host jika pertama, return `{ playerId, sessionToken, snapshot }`, broadcast `room:snapshot` |
| `player:resume` | HP | `sessionToken` cocok & masih < 60 detik | Pulihkan identitas/peran, batalkan timer disconnect, resume ronde jika host |
| `player:leave` | HP | Pemain valid di room | Keluar sengaja: jika **host**, langsung tutup room (`FR-015`). Jika pemain biasa, hapus dari room; bila peserta < min saat bermain, akhiri ronde ke `catalog` |
| `player:kick` | Host | Pengirim = `hostPlayerId` (`NFR-009`) | Hapus target, kirim `player:kicked` ke target; bila saat bermain dan peserta < min, akhiri ronde ke `catalog` |

### B. Katalog, Pemilihan Peserta & Ronde

| Event (Client -> Server) | Pengirim | Validasi Server | Efek |
|---|---|---|---|
| `catalog:open` | Host | `status` di `lobby` / `results` | `status = "catalog"`, broadcast `room:snapshot` |
| `catalog:move` | Host | `status === "catalog"`, dir `-1 \| 1` | Geser `catalogIndex` (dibatasi bounds katalog) |
| `catalog:select` | Host | `status === "catalog"`, `gameId` valid | Simpan `selectedGameId` (client menampilkan Detail Game) |
| `catalog:back` | Host | `status` di `catalog` / `selecting_players` | Kembali ke status sebelumnya (`lobby` / `catalog`) |
| `round:prepare` | Host | `gameId` valid & pemain >= `minPlayers` | Jika pemain > `maxPlayers` -> `selecting_players`; else -> langsung `round:start` |
| `round:start` | Host | `minPlayers <= participants <= maxPlayers` | `status = "countdown"` (3 detik) -> `status = "playing"` |
| `round:end_early` | Host | `status` di `countdown`/`playing`/`paused` | Akhiri ronde tanpa skor, kembali ke `catalog` |
| `round:replay` | Host | `status === "results"` | Cek ulang jumlah pemain vs `min/max`, mulai countdown atau ke `selecting_players` |
| `audio:set_mute` | Host / Laptop | Pengirim = host atau screen | Update `mutedMainAudio` di snapshot (`OQ-011`) |

### C. Input Realtime & Hasil Game

| Event | Arah | Transport | Validasi & Catatan |
|---|---|---|---|
| `input:joystick` | HP -> Server -> Laptop | `volatile` (max 20-30 Hz) | Saat `catalog`: dipakai Host untuk geser pilihan (debounce di client). Saat `playing`: hanya peserta aktif, diteruskan ke `screenSocketId` |
| `input:button` | HP -> Server -> Laptop | *reliable* (`down` / `up`) | Hanya peserta aktif saat `playing`, diteruskan ke `screenSocketId` |
| `game:finished` | Laptop -> Server | *reliable* | Pengirim wajib `screenSocketId`, `status === "playing"`. Simpan `lastResult`, tambah `sessionScores`, ubah `status = "results"` |

### D. Event Server -> Client
- `room:snapshot` (`RoomSnapshot`): satu sumber kebenaran UI agar sinkronisasi sederhana & bebas drift.
- `input:forward`: `{ playerId, type: "joystick" | "button", payload }` (hanya ke laptop).
- `room:closed`: `{ reason: "host_left" | "host_timeout" | "screen_closed" | "screen_timeout" | "empty_timeout" }`.
- `player:kicked`: `{ reason: "kicked_by_host" }`.

---

## 7. Timer, Disconnect & Edge Cases

| Konstanta | Nilai [R] | Perilaku |
|---|---|---|
| `RECONNECT_GRACE_MS` | `60_000` (60 detik) | Untuk `disconnect` socket pemain, host, atau laptop |
| `EMPTY_ROOM_TIMEOUT_MS` | `600_000` (10 menit) | Menutup room di `waiting_host` jika tidak ada HP sama sekali |
| `COUNTDOWN_SECONDS` | `3` detik | Sebelum ronde mulai dan saat melanjutkan setelah host reconnect |
| `MAX_PLAYERS_PER_ROOM` | `10` | Sesuai `BR-001` (laptop tidak dihitung) |

**Perilaku kunci:**
1. **`disconnect` vs `player:leave`**: tutup tab / kunci layar / pindah aplikasi di HP memicu `disconnect` (masuk grace period 60s). Menekan tombol **Keluar dari Room** mengirim `player:leave` (langsung keluar; jika host, room langsung ditutup).
2. **Host `disconnect`**: `status` berubah ke `paused`, `pauseReason = "host_disconnected"`, timer game di laptop ikut berhenti. Saat host reconnect dalam 60s, tampil countdown 3 detik lalu `playing`. Jika lewat 60s, room ditutup.
3. **Peserta `disconnect` atau di-kick saat bermain**: karakter diam di game (nasib item dibahas di `game-design.md`, `OQ-005`). Jika `connected` peserta aktif turun di bawah `minPlayers` game, server mengakhiri ronde dan mengembalikan room ke `catalog` (`AC-022`).
4. **Penunggu `disconnect`**: tidak memengaruhi ronde berjalan.
5. **Laptop refresh / `disconnect` (`OQ-012`)**: server menahan room selama 60 detik. Jika laptop reconnect dengan `screenToken` dalam 60s saat status sedang `countdown`/`playing`/`paused`, server mereset ronde aktif secara bersih dan mengembalikan room ke `lobby` (atau `catalog`) dengan notifikasi singkat ke semua HP. **Alasan**: jauh lebih stabil daripada mencoba memulihkan state fisika Phaser tiap detik di MVP.

---

## 8. Kontrak Modul Game (`NFR-010`)

Setiap game di `apps/web/src/games/<slug>/` mengimplementasikan interface seragam:

```ts
export interface GameControllerButton {
  id: string;
  label: string;
  kind: "primary" | "secondary";
}

export interface GameModuleMeta {
  id: string;
  title: string;
  shortDesc: string;
  category: "cooperative" | "competitive" | "mini_game" | "quiz" | "racing" | "casual" | "educational";
  minPlayers: number;
  maxPlayers: number;
  rulesSummary: string[];
  buttons: GameControllerButton[]; // menentukan layout controller HP otomatis (FR-030)
}

export interface GameHostCallbacks {
  onFinish: (result: GameResult) => void;
}

export interface GameModule {
  meta: GameModuleMeta;
  mount(container: HTMLElement, participants: PublicPlayer[], cb: GameHostCallbacks): GameInstance;
}

export interface GameInstance {
  handleInput(playerId: string, event: ForwardedInput): void;
  handlePlayerDisconnected(playerId: string): void;
  pause(): void;
  resume(): void;
  destroy(): void;
}
```

Menambah game kedua/ketiga cukup:
1. Tambah metadata di `packages/shared/src/catalog.ts`.
2. Tambah folder `apps/web/src/games/<slug>/` yang mengimplementasikan `GameModule`.
3. Daftarkan dynamic import-nya di `apps/web/src/games/registry.ts`.

Tidak ada satu baris pun di `apps/server/src/roomStore.ts` yang perlu diubah.

---

## 9. Routing Frontend, QR URL & Pengembangan Lokal

| Route | Perangkat | Fungsi |
|---|---|---|
| `/` | Laptop / HP | L1 Pembuka |
| `/start` | Laptop / HP | L2 Pilih Peran (Buat Room / Gabung Room) |
| `/room/:code` | Laptop | L3 Lobby, L4 Katalog, L5 Detail, Peserta, Countdown, Game, L6 Hasil |
| `/join` | HP | M1 Gabung (ketik kode) |
| `/join/:code` | HP | Tujuan langsung dari scan QR (`FR-005`), cek room -> M2 Profil/Avatar |
| `/play/:code` | HP | Layar tunggu / M3 ajakan landscape / M4-M5 controller |

- **Environment variables (`.env.example`, tanpa kunci rahasia sesuai `NFR-012`)**:
  - `apps/web`: `VITE_SERVER_URL` (URL server Socket.IO) dan `VITE_PUBLIC_APP_URL` (basis URL untuk QR code).
  - `apps/server`: `PORT` (default `3001`) dan `CORS_ORIGIN` (origin frontend yang diizinkan).
- **Uji 2 HP nyata saat dev lokal**:
  - Jalankan Vite dengan `--host` agar HP di Wi-Fi yang sama bisa membuka `http://<IP-LAN-laptop>:5173`.
  - Jika perlu menguji kamera HTTPS atau Screen Wake Lock API (`PRD.md` Bagian 22) atau jaringan berbeda (`NFR-003`), gunakan tunnel HTTPS sementara (mis. Cloudflare Tunnel) selama sesi uji.
- **Konfirmasi audio**: Web Audio / Phaser sound baru diinisialisasi setelah tombol **Mulai** ditekan agar tidak diblokir kebijakan autoplay browser.

---

## 10. Strategi Deployment Gratis [R] (`OQ-009`, `NFR-011`)

Karena server Socket.IO butuh koneksi WebSocket persisten, frontend dan backend di-deploy terpisah agar keduanya bisa memakai layanan gratis:

| Komponen | Opsi Utama [R] | Alternatif | Catatan Penting |
|---|---|---|---|
| **Frontend (`apps/web`)** | **Cloudflare Pages** atau **Vercel** | Netlify | Static build Vite, HTTPS otomatis, rewrite SPA `/* -> /index.html`. |
| **Backend (`apps/server`)** | **Render Free Web Service** (region Singapore) | Railway / Fly.io | Wajib verifikasi batas kuota gratis terbaru saat deploy. Render Free dapat *sleep* setelah idle (memicu *cold start* beberapa detik saat room pertama dibuat); tampilkan loading state jujur (`"Menghubungkan ke server..."`). |

Pastikan `CORS_ORIGIN` di backend hanya mengizinkan origin frontend produksi dan `VITE_SERVER_URL` memakai `https://` (Socket.IO otomatis naik ke `wss://`).

---

## 11. Penyelesaian Open Questions dari `PRD.md`

| ID | Pertanyaan | Keputusan Arsitektur | Status |
|---|---|---|---|
| **OQ-008** | Apakah pemain yang dikeluarkan boleh bergabung lagi? | **Boleh di MVP** (mengisi nickname/avatar ulang seperti pemain baru), karena pemakaian bersifat privat bersama teman/keluarga. Mekanisme blokir sementara bisa ditambah nanti jika benar-benar dibutuhkan. | **[R]** Konfirmasi |
| **OQ-009** | Hosting mana yang dipakai? | Frontend: **Cloudflare Pages** atau **Vercel**. Backend: **Render Free Web Service (Singapore)** untuk tahap uji MVP, dengan opsi pindah lewat env `VITE_SERVER_URL` bila *cold start* mengganggu. | **[B]** Konfirmasi saat siap deploy |
| **OQ-012** | Jika laptop refresh saat ronde aktif? | **Room tetap aman di server, ronde aktif diakhiri bersih dan kembali ke `lobby`** dengan pesan singkat saat laptop kembali dalam 60 detik. | **[R]** Konfirmasi |

---

## 12. Kesiapan Mulai Tahap 1 (`PRD.md` Bagian 19)

Target **Tahap 1** (tanpa menyentuh Phaser dulu):
1. Setup `npm workspaces` (`packages/shared`, `apps/server`, `apps/web`).
2. Implementasi `roomStore.ts` + event `room:create`, `room:check`, `player:join`, `room:close`, `player:leave`, `player:kick` + validasi nickname/avatar/host atomik.
3. Implementasi layar `L1`, `L2`, `L3` (QR + kode room + `Player Row` 60px pastel dari `design.md`) dan `M1`, `M2` + status lobby HP.
4. **Syarat lanjut Tahap 2**: 2 smartphone nyata dapat bergabung via QR/kode, memilih nickname & avatar unik, HP pertama mendapat badge `HOST`, dan daftar pemain di laptop terbarui realtime tanpa refresh.
