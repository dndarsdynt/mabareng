# Mabareng

Platform multiplayer party games berbasis browser. Laptop menjadi layar utama, smartphone tiap pemain menjadi controller analog. Pemain bergabung lewat QR code atau kode room 4 karakter tanpa instalasi dan tanpa akun.

## Status Pengembangan (MVP)

Proyek dikerjakan bertahap sesuai [PRD.md](./PRD.md):

- [x] **Tahap 1**: Room, QR code, kode unik 4 karakter, nickname & 12 avatar pastel unisex, penetapan Host atomik, dan sinkronisasi lobby realtime (maksimal 10 smartphone).
- [x] **Tahap 2**: Reconnect 60 detik, controller landscape dengan **joystick analog 360°**, multi-touch tombol A/B, menu mengambang yang bisa digeser, ajakan putar landscape, dan arena uji 2D di laptop.
- [x] **Tahap 3**: Katalog carousel (`All Games`), detail game, validasi min/max peserta, pemilihan peserta saat pemain melebihi batas, dan navigasi penuh dari analog HP Host.
- [x] **Tahap 4**: Game pertama cooperative 3D **Dapur Santai** (Three.js, diorama kafe prosedural, label aksi kontekstual, HUD rel tiket & timer analog).
- [x] **Tahap 5**: Layar hasil (bintang 1/2/3), main ulang, kembali ke katalog, dan penanganan putus koneksi saat ronde berjalan.

## Struktur Repositori

```text
mabareng/
├── PRD.md                  # Kebutuhan produk, aturan bisnis, acceptance criteria
├── design.md               # Arah visual Modern Cozy Pastel Unisex & token CSS
├── architecture.md         # Struktur monorepo, kontrak event Socket.IO, hosting
├── packages/
│   └── shared/             # Tipe TypeScript, event, avatar, katalog, validasi
└── apps/
    ├── server/             # Node.js + Socket.IO (in-memory store, validasi peran)
    └── web/                # React + Vite + TypeScript (laptop UI & controller HP)
```

## Menjalankan di Lokal

Prasyarat: **Node.js 20.12+**

```bash
npm install
npm run dev
```

- Server realtime: `http://localhost:3001` (endpoint cek: `/health`)
- Aplikasi web: `http://localhost:5173` (proxy `/socket.io` sudah aktif di Vite)
- Preview solo Dapur Santai 3D (khusus mode dev): `http://localhost:5173/preview/dapur-santai` (kontrol keyboard untuk Dina: WASD/Panah, Spasi/E = A, Shift/Q = B)

### Uji Pakai Smartphone Asli (1 Wi-Fi)

1. Cek IP LAN laptop (misal `192.168.1.6`).
2. Buka di browser **laptop**: `http://<IP-LAN-laptop>:5173` (bukan `localhost`, agar QR code mengarah ke IP LAN).
3. Buat room, lalu pindai QR code dari kamera smartphone.
4. Pastikan port `5173` tidak diblokir firewall laptop.

Untuk build & cek tipe seluruh workspace:

```bash
npm run build
npm run typecheck
```

## Konfigurasi Environment

Lihat [.env.example](./.env.example). Jangan pernah meng-commit file `.env` atau kunci rahasia ke repositori.

## Dokumentasi Terkait

- [PRD.md](./PRD.md) (v0.2)
- [design.md](./design.md) (Modern Cozy Pastel Unisex, kontras WCAG AA)
- [architecture.md](./architecture.md) (v0.1)
