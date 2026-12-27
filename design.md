# Design Direction: Mabareng

> **Dial: ENERGY 2 / RHYTHM 2 / MOTION 1**
>
> **Design Read:** Membaca proyek ini sebagai platform party games berbasis browser (layar utama laptop + controller HP) untuk teman, keluarga, pasangan, dan pemula segala usia, dengan gaya visual **modern cozy, pastel yang kontras, dan unisex**, dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

**Referensi terkait:** [PRD.md](./PRD.md) (v0.2)

**Label status:**
- **[D] Ditentukan**: sesuai keputusan di `PRD.md` atau arahan pemilik proyek (modern cozy, pastel kontras, unisex).
- **[R] Rekomendasi**: usulan konkret siap pakai, boleh diubah pemilik proyek.
- **[B] Belum diputuskan**: perlu konfirmasi akhir sebelum implementasi.

---

## 1. Karakter Visual & Prinsip Desain

Nuansa yang dituju adalah **ruang santai modern yang hangat dan segar**: bersih, lembut, ramah semua gender dan usia, namun tetap tegas dan mudah dibaca dari jarak duduk. Menggunakan aksen pastel berpasangan (*pastel tint* + *deep ink*) di atas latar porcelain hangat, dengan sudut membulat lembut dan bayangan elevasi halus.

| Dial | Nilai | Alasan satu baris (`R-31`) |
|---|---|---|
| **ENERGY** | `2` (Balanced) | Segar dan mengundang untuk main bareng tanpa terasa bising, neon, atau terlalu kekanak-kanakan. |
| **RHYTHM** | `2` (Consistent with breaks) | Konsisten dan mudah dikenali pemula, dengan variasi komposisi yang jelas (lobby split, carousel katalog, detail, hasil, controller landscape). |
| **MOTION** | `1` (Calm & soft) | Transisi halus singkat dan umpan balik tekan tombol yang lembut, tanpa animasi melayang terus-menerus. |

**5 Tuas Identitas:**
1. **Satu fokus utama per layar**: QR + kode di lobby, satu kartu game terpilih di katalog, dan analog + tombol aksi di controller.
2. **Kontras hierarki jelas**: judul tebal hangat, teks isi jernih, avatar/PP pemain berukuran besar (`60px` di laptop) agar mudah dikenali dari sofa (`NFR-007`).
3. **Ruang kosong sebagai struktur**: memisahkan grup informasi lewat *whitespace* lapang, bukan menumpuk kotak di dalam kotak (`R-14`).
4. **Satu aksen utama**: **Periwinkle** (`#3D52B8` + tint pastel `#E1E7FE`) dipakai pada momen kunci (tombol utama, bingkai game terpilih, fokus keyboard).
5. **Identity motif**: **Kartu modern lembut dengan pasangan pastel** (`border: 1.5px solid #D3D6D0`, sudut `20px`, bayangan halus bernuansa slate, dan avatar lingkaran besar ber-ring putih `3px`).

---

## 2. Sistem Warna: Modern Cozy Pastel Unisex (Terverifikasi WCAG AA)

Semua pasangan teks/latar telah diuji dengan `contrast-check.py` (WCAG 2.x). Palet utama tetap terukur: **2 warna inti + 1 aksen** di atas basis netral hangat (`R-29`).

### Basis & Netral Hangat
| Token | Hex | Peran | Alasan (`R-31`) |
|---|---|---|---|
| `--color-bg` | `#F7F6F2` | Latar utama (warm cloud off-white) | Bersih, lembut, tidak menyilaukan mata saat ditatap ramai-ramai di laptop (`R-21`). |
| `--color-surface` | `#FFFFFF` | Kartu utama, panel, input, latar QR | Memberi kontras halus dan lapang di atas latar porcelain. |
| `--color-surface-muted` | `#ECECE6` | Area sekunder / slot non-aktif | Menandai area menunggu/kosong tanpa garis berat. |
| `--color-ink` | `#1F2730` | Teks utama (charcoal slate) | Modern, netral unisex, jauh lebih lembut dari hitam pekat `#000000`. |
| `--color-ink-muted` | `#515B66` | Teks pendukung, label, deskripsi | Tetap lembut namun memiliki kontras > 6:1. |
| `--color-border-soft` | `#757F8A` | Batas kontrol/input (non-teks >= 3:1) | Jelas bagi pengguna low-vision namun tetap halus secara visual. |

### Warna Inti & Aksen (Pastel Berkontras Tinggi)
| Token | Hex | Peran | Alasan (`R-31`) |
|---|---|---|---|
| `--color-accent` | `#3D52B8` | Aksen utama: **Soft Cobalt / Periwinkle Deep** (CTA utama, border aktif) | Unisex, segar, modern cozy, tidak condong ke neon ungu AI (`R-01`). |
| `--color-accent-hover` | `#314399` | Hover CTA utama | Menjaga respons interaksi yang tegas dan kontras. |
| `--color-accent-tint` | `#E1E7FE` | Latar pastel aksen (tag aktif, avatar) | Sentuhan pastel lembut yang berpasangan dengan `#2F4199`. |
| `--color-core-sage` | `#2B6A56` | Inti 1: **Deep Sage Mint** (aksi sekunder, status terhubung) | Segar, tenang, unisex, serasi dengan periwinkle. |
| `--color-sage-tint` | `#D9EEE5` | Latar pastel mint (badge, kartu pendukung, avatar) | Memberi nuansa cozy ala ruang santai modern. |
| `--color-core-navy` | `#27323F` | Inti 2: **Soft Slate Controller** (bodi controller HP landscape & bingkai arena) | Nyaman di genggaman dan membuat arena game 2D menonjol. |
| `--color-navy-muted` | `#CBD4DE` | Teks sekunder di atas bodi controller | Menjaga keterbacaan label controller tetap tinggi. |

### Warna Semantik (Khusus Status Nyata)
| Token | Hex | Peran |
|---|---|---|
| `--color-host-bg` / `--color-host-ink` | `#FCEFC7` / `#735000` | Pastel butter untuk badge **Host** dan peringatan non-fatal |
| `--color-error-bg` / `--color-error-ink` | `#FDE4E4` / `#9C2525` | Pastel rose lembut untuk pesan error |
| `--color-error-solid` | `#A32929` | Teks error ringkas langsung di atas `#F7F6F2` |

### Tabel Verifikasi Kontras (WCAG 2.x, hasil `contrast-check.py`)
| Pasangan | Rasio | Teks Normal (4.5:1) | Teks Besar / UI (3:1) |
|---|---|---|---|
| `#1F2730` di `#F7F6F2` (Ink di Bg) | `13.96:1` | PASS | PASS |
| `#1F2730` di `#FFFFFF` (Ink di Surface) | `15.10:1` | PASS | PASS |
| `#515B66` di `#F7F6F2` (Muted di Bg) | `6.39:1` | PASS | PASS |
| `#515B66` di `#FFFFFF` (Muted di Surface) | `6.91:1` | PASS | PASS |
| `#FFFFFF` di `#3D52B8` (White di Accent) | `6.78:1` | PASS | PASS |
| `#FFFFFF` di `#314399` (White di Accent Hover) | `8.77:1` | PASS | PASS |
| `#3D52B8` di `#F7F6F2` (Accent di Bg) | `6.27:1` | PASS | PASS |
| `#2F4199` di `#E1E7FE` (Teks di Periwinkle Pastel) | `7.30:1` | PASS | PASS |
| `#FFFFFF` di `#2B6A56` (White di Mint Deep) | `6.37:1` | PASS | PASS |
| `#1F5242` di `#D9EEE5` (Teks di Mint Pastel) | `7.39:1` | PASS | PASS |
| `#2B6A56` di `#F7F6F2` (Mint Deep di Bg) | `5.89:1` | PASS | PASS |
| `#FFFFFF` di `#27323F` (White di Controller) | `13.01:1` | PASS | PASS |
| `#CBD4DE` di `#27323F` (Muted di Controller) | `8.68:1` | PASS | PASS |
| `#735000` di `#FCEFC7` (Host Butter Pastel) | `6.37:1` | PASS | PASS |
| `#9C2525` di `#FDE4E4` (Error Rose Pastel) | `6.43:1` | PASS | PASS |
| `#A32929` di `#F7F6F2` (Error Teks di Bg) | `6.68:1` | PASS | PASS |
| `#757F8A` di `#F7F6F2` (Border UI non-teks) | `3.76:1` | FAIL (khusus batas UI) | PASS |
| `#757F8A` di `#FFFFFF` (Border UI non-teks) | `4.07:1` | FAIL (khusus batas UI) | PASS |

---

## 3. Tipografi

| Peran | Font | Alasan (`R-06`, `R-31`) |
|---|---|---|
| **Display & Judul** | `Bricolage Grotesque` (Bold, ExtraBold) | Hangat, modern, sedikit berkarakter sehingga tidak terasa template AI (`Inter`/`Geist`/`Space Grotesk`). |
| **UI, Body & Form** | `Rubik` (Regular, Medium, SemiBold, Bold) | Terminal sedikit membulat yang serasi dengan gaya modern cozy dan sangat mudah dibaca dari jarak duduk. |
| **Angka, Timer, Skor & Kode Room** | `Rubik` + `font-variant-numeric: tabular-nums` | Angka tidak bergoyang saat berubah dan tetap ramah, bukan estetika terminal (`R-06`). |

---

## 4. Bentuk, Elevasi, Spasi & Avatar

- **Hierarki Radius (`R-11`)**:
  - Kartu utama / panel / QR card / modal: `20px`
  - Player Row / preview frame / slot avatar: `16px`
  - Tombol & input form: `14px`
  - Badge status fungsional (`HOST`, `2-4 PEMAIN`): `8px`
  - Avatar PP pemain, joystick, tombol aksi bulat: `9999px`
- **Border & Elevasi Modern Cozy (`R-12`)**:
  - Border default kartu: `1.5px solid #D3D6D0` (halus, bukan garis hitam tebal).
  - Border kartu aktif/terpilih: `2.5px solid #3D52B8`.
  - Bayangan kartu utama: `0 10px 28px rgba(31, 39, 48, 0.08)` (lembut, menempel alami).
  - Bayangan tombol / row ringan: `0 3px 10px rgba(31, 39, 48, 0.07)`.
  - Fokus keyboard (`:focus-visible`): `outline: 3px solid #3D52B8; outline-offset: 3px` (dan `#FCEFC7` di atas bodi `#27323F`).
- **Ukuran Avatar PP (Penting untuk Keterbacaan Sofa)**:
  - **Lobby `Player Row` (Laptop)**: **`60px × 60px`** di dalam baris `84px`, memakai latar pastel unik (mint, periwinkle, butter, sky, stone) dan border `2px` kontras tinggi.
  - **Grid Pilih Avatar `M2` (Smartphone)**: **`48px × 48px`** di dalam kartu tile `86px`, lebar penuh 3×4.
- **Gerak (`R-19`, `MOTION 1`)**: transisi halus `140ms–200ms`, tanpa loop berkedip/melayang, wajib patuh `prefers-reduced-motion: reduce`.

---

## 5. Token CSS `:root` (Siap Pakai)

```css
:root {
  /* Neutrals */
  --color-bg: #F7F6F2;
  --color-surface: #FFFFFF;
  --color-surface-muted: #ECECE6;
  --color-ink: #1F2730;
  --color-ink-muted: #515B66;
  --color-border-soft: #757F8A;

  /* Core & Accent (R-29: 2 cores + 1 accent) */
  --color-accent: #3D52B8;
  --color-accent-hover: #314399;
  --color-accent-tint: #E1E7FE;
  --color-core-sage: #2B6A56;
  --color-sage-tint: #D9EEE5;
  --color-core-navy: #27323F;
  --color-navy-muted: #CBD4DE;

  /* Semantic Status */
  --color-host-bg: #FCEFC7;
  --color-host-ink: #735000;
  --color-error-bg: #FDE4E4;
  --color-error-ink: #9C2525;
  --color-error-solid: #A32929;

  /* Typography */
  --font-display: "Bricolage Grotesque", system-ui, sans-serif;
  --font-body: "Rubik", system-ui, sans-serif;

  /* Radii (R-11) */
  --radius-panel: 20px;
  --radius-input: 14px;
  --radius-btn: 14px;
  --radius-badge: 8px;
  --radius-round: 9999px;

  /* Elevation (Modern Cozy Soft Shadows, R-12) */
  --shadow-card: 0 10px 28px rgba(31, 39, 48, 0.08);
  --shadow-soft: 0 3px 10px rgba(31, 39, 48, 0.07);

  /* Avatar & Touch Sizes */
  --avatar-lobby: 60px;
  --avatar-picker: 48px;
  --tap-min: 44px;
  --tap-controller: 56px;

  /* Motion (MOTION 1) */
  --ease-ui: cubic-bezier(0.2, 0.8, 0.2, 1);
  --dur-press: 120ms;
  --dur-view: 200ms;
}
```

---

## 6. Arsitektur Layar & Open Questions

Struktur layar laptop (`L1`–`L6`) dan smartphone/controller (`M1`–`M5`) mengikuti `PRD.md` Bagian 11 (sudah divisualisasikan di Figma). Open questions desain (`OQ-001`, `OQ-006`, `OQ-007`, `OQ-010`, `OQ-011`) tetap berlaku:
- **`OQ-001`** (`[D]`): Nama platform ditetapkan **Mabareng**.
- **`OQ-006`** (`[R]`): 12 avatar ilustrasi 2D pastel-unisex bergaris halus konsisten, **unik per room**.
- **`OQ-007`** (`[R]`): tanpa status "Siap" di lobby pada MVP.
- **`OQ-010`** (`[R]`): nickname 2 sampai 16 karakter, tanpa emoji di MVP.
- **`OQ-011`** (`[R]`): mute di HP pemain biasa lokal saja; mute utama dikontrol Host/laptop.
