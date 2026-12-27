# Game Design Document: Cookmate! (Game 1 MVP)

## 1. Informasi Dokumen

| Item | Keterangan |
|---|---|
| Judul game | **Cookmate!** |
| Platform | **Mabareng** (layar utama laptop, controller analog smartphone) |
| Genre / Mode | Party cooking 3D (Three.js), **Cooperative** |
| Versi | 0.1 (spesifikasi MVP) |
| Tanggal | 27 Desember 2026 |
| Acuan | [PRD.md](./PRD.md) (v0.2), [design.md](./design.md), [architecture.md](./architecture.md) |

**Label status:**
- **[D] Ditentukan**: mengikuti keputusan di `PRD.md`.
- **[R] Rekomendasi**: usulan desain awal yang siap diimplementasikan di Tahap 4; boleh disetel setelah playtest.

---

## 2. Konsep & Pilar Desain

**Cookmate!** adalah game memasak cooperative berdurasi 3 menit di sebuah **kedai sarapan sore yang hangat**. Semua pemain bekerja sama menyiapkan roti lapis sederhana sebelum waktu habis.

**Prinsip utama:**
1. **Mudah dipahami dalam 10 detik**: hanya 3 bahan (`Roti`, `Selada`, `Telur`), 1 piring, dan 2 tombol (`A` & `B`).
2. **Ramah pemula & keluarga**: waktu gosong panjang, skor tidak pernah minus, dan tidak ada layar hukuman "Game Over" yang membuat frustrasi.
3. **Orisinal & tidak meniru merek lain**: layout, resep, visual, dan mekanisme dibuat simpel dengan gaya **Modern Cozy Pastel** khas Mabareng (`PRD.md` Risiko Bagian 22).

---

## 3. Pemain & Kontrol (`OQ-002`, `OQ-004`)

| Item | Ketentuan [R] |
|---|---|
| Jumlah pemain | **2 sampai 4 pemain** (mode cooperative) |
| Solo (1 pemain) | Belum di MVP; dapat ditambah nanti dengan mode latihan atau bot (`BR-008`) |
| Analog 360° | Menggerakkan karakter koki (kecepatan halus, meluncur lembut di sudut meja) |
| Tombol **`A`** (`Aksi`) | Tombol utama serbaguna: **ambil** bahan/piring, **taruh** di meja/piring, **potong** (tahan `A` di talenan), **antar** di loket, atau **buang** ke tempat sampah |
| Tombol **`B`** (`Taruh / Dash`) | Jika memegang barang: **taruh cepat** di depan. Jika tangan kosong: **dash pendek** (cooldown `1.2` detik) |

> Karena **Tahap 2** sudah memakai layout Analog + tombol `A` + tombol `B`, controller HP tidak perlu diubah secara struktural untuk memainkan game ini (`FR-030`).

---

## 4. Alur Permainan, Resep & Skor (`OQ-003`)

### Durasi & Struktur Ronde
- **Countdown**: `3 - 2 - 1 - Mulai!` (`FR-024`).
- **Durasi ronde**: **`180` detik (3 menit)**.
- **Level MVP**: **`Dapur Sore`** (1 dapur simetris ukuran `12 × 7` tile, lorong utama minimal `2` tile agar 4 pemain tidak mudah saling tersangkut).

### Bahan & Transformasi
| Bahan | Sumber | Proses | Hasil |
|---|---|---|---|
| **Roti** | Peti Roti | Tidak perlu diolah | `roti` (siap pakai) |
| **Selada** | Peti Selada | Potong di **Talenan** (tahan `A` selama `2.0` detik) | `selada_potong` |
| **Telur** | Peti Telur | Masak otomatis di **Kompor** (`4.0` detik matang; **`11.0` detik** gosong) | `telur_matang` / `telur_gosong` |

### 3 Resep Pesanan
| Resep | Komposisi di Piring | Waktu Pesanan | Skor Dasar |
|---|---|---|---|
| **Roti Selada** | `roti` + `selada_potong` | `45` detik | `100` poin |
| **Roti Telur** | `roti` + `telur_matang` | `50` detik | `140` poin |
| **Roti Komplit** | `roti` + `selada_potong` + `telur_matang` | `65` detik | `200` poin |

### Aturan Skor & Bintang (Cooperative)
- Maksimal **3 kartu pesanan aktif** di bagian atas layar secara bersamaan (muncul bertahap setiap `14–18` detik; minimal selalu ada 1 pesanan).
- **Bonus cepat**: `+30` poin jika pesanan diantar saat sisa waktu kartu masih `>= 50%`.
- **Pesanan kedaluwarsa**: `-20` poin (skor total dijaga minimum `0`, tidak pernah negatif).
- **Pesanan salah / gosong**: loket menolak lembut (getar kecil + bunyi pendek) dan tidak menghilangkan piring agar pemain bisa membuangnya ke tempat sampah.
- **Target Bintang Akhir Ronde** (menggantikan menang/kalah keras):
  - **1 Bintang**: skor `>= 200` (berhasil bekerja sama!)
  - **2 Bintang**: skor `>= 450` (kompak dan cepat!)
  - **3 Bintang**: skor `>= 750` (chef kompak kedai sore!)

---

## 5. Layout Level MVP: `Dapur Sore` (`12 × 7` Tile)

Setiap karakter di diagram mewakili 1 tile (`80 × 80 px` di resolusi internal `960 × 560` + HUD atas `120 px` di kanvas `1280 × 720` yang diskalakan otomatis):

```text
  0  1  2  3  4  5  6  7  8  9 10 11
0 [M][K][K][M][T][T][M][P][P][M][L][L]   K = Kompor (2)       T = Talenan (2)
1 [M] .  .  .  .  .  .  .  .  .  . [M]   P = Tumpukan Piring  L = Loket Antar
2 [R] .  .  .  .  .  .  .  .  .  . [M]   R = Peti Roti        S = Peti Selada
3 [S] .  .  .  [M][M]  .  .  .  .  [M]   E = Peti Telur       B = Tempat Sampah
4 [E] .  .  .  .  .  .  .  .  .  . [M]   M = Meja Kosong (rakit/taruh)
5 [M] .  .  .  .  .  .  .  .  .  . [B]   . = Lantai jalan
6 [M][M][M][M][M][M][M][M][M][M][M][M]
```

**Alasan layout:**
- **Meja pulau tengah `[M][M]`** menciptakan 2 jalur atas & bawah sehingga 4 pemain bisa bergerak melingkar tanpa tabrakan buntu.
- **Peti bahan** berjejer di sisi kiri, **stasiun olah** di atas, **piring & loket** di kanan atas, **tempat sampah** di kanan bawah: alur mata alami **kiri → atas → kanan**.
- **Spawn 4 koki**: di baris 2 dan 4 pada kolom 3 & 8 (jarak lapang dari meja).

---

## 6. Penanganan Pemain Terputus (`OQ-005`)

Sesuai `PRD.md` Bagian 16 dan `architecture.md` Bagian 7:
1. **Peserta terputus (`disconnect`) atau di-kick**:
   - Jika sedang **memegang bahan/piring**, barang tersebut **otomatis diletakkan** di meja kosong terdekat (radius 1 tile) atau dijatuhkan di lantai tepat di posisi karakter sehingga **rekan lain tidak pernah macet** akibat bahan hilang!
   - Karakter pemain tersebut diam dan agak transparan (`opacity: 0.45`) dengan label kecil `"Terputus"`.
   - Jika kembali dalam 60 detik, karakter langsung aktif lagi di posisinya dengan tangan kosong.
2. **Sisa peserta < minimum (`2` pemain)**: ronde berakhir rapi dan room kembali ke `catalog` (`AC-022`).
3. **Host terputus**: seluruh timer ronde, kompor, dan kartu pesanan **dijeda** selama grace period 60 detik; saat Host kembali, lanjut dengan countdown `3` detik.

---

## 7. Arahan Visual & Aset 2D (Tahap 4 MVP)

Selaras dengan [design.md](./design.md) (**Modern Cozy Pastel Unisex**):
- **Bingkai layar**: `#27323F` (Soft Slate) dengan kanvas dapur di tengah.
- **Lantai dapur**: pola papan catur halus krem-oat (`#EFECE3` dan `#E6E2D7`) agar grid mudah dibaca tanpa berisik.
- **Stasiun kontras tinggi** agar pemula langsung mengenali fungsinya:
  - Kompor: slate `#3D4854` + tungku merah lembut saat memasak + bar progres matang/gosong.
  - Talenan: sage pastel `#BBDCC8` + bar progres potong.
  - Loket Antar: periwinkle pastel `#C7D2FB` + panah indikator.
  - Tempat Sampah: oat gelap `#6C737B`.
- **Highlight interaksi**: objek yang berada dalam jangkauan `A` mendapat **garis tepi cerah `#3D52B8` / `#FFFFFF`** agar pemain selalu tahu stasiun mana yang aktif tanpa tebak-tebakan.
- **Aset MVP**: menggunakan **grafis vektor/prosedural rapi di Phaser 3** (karakter bulat pastel sesuai avatar pemain + topi koki kecil, bahan makanan bentuk geometris jelas berlabel ikon sederhana). Semua aset mudah diganti ke *spritesheet* ilustrasi final di versi berikutnya tanpa mengubah logika game (`PRD.md` Bagian 21).

---

## 8. Ringkasan Audio Ringan (`FR-034`, opsional)

Menggunakan Web Audio API *synthesizer* ringan (tanpa file audio besar, hanya aktif setelah tombol **Mulai** ditekan dan mematuhi `mutedMainAudio` dari `architecture.md`):
- Bunyi *pop* lembut saat ambil/taruh barang.
- Bunyi *chop* pendek berulang saat memotong selada.
- *Chime* naik saat pesanan berhasil diantar.
- Bunyi *buzz* pendek lembut saat pesanan ditolak atau kedaluwarsa.
- Fanfare singkat saat layar **`Ronde Selesai!`** muncul.

---

## 9. Penyelesaian Open Questions dari `PRD.md`

| ID | Pertanyaan | Keputusan `game-design.md` | Status |
|---|---|---|---|
| **OQ-002** | Min/maks pemain game memasak? Bisa solo? | **2 sampai 4 pemain** mode cooperative (belum solo di MVP; bot opsional di versi berikutnya). | **[R]** Siap diimplementasikan |
| **OQ-003** | Level, resep, pesanan, skor, durasi, menang/kalah? | 1 level (`Dapur Sore`), 3 resep (`Roti Selada`, `Roti Telur`, `Roti Komplit`), durasi `180` detik, skor min `0`, rating 1/2/3 bintang tanpa "Game Over" keras. | **[R]** Siap diimplementasikan |
| **OQ-004** | Tombol controller apa saja? | **Analog 360°** + **A** (`Aksi / Ambil / Olah`) + **B** (`Taruh / Dash ringan`). | **[R]** Siap diimplementasikan |
| **OQ-005** | Apa yang terjadi pada bahan yang dipegang pemain terputus? | **Otomatis diletakkan** di meja kosong terdekat atau lantai posisi pemain agar rekan tidak macet. | **[R]** Siap diimplementasikan |

---

## 10. Checklist Implementasi Tahap 4 (`GameModule`)

Agar selaras dengan kontrak `GameModule` di [architecture.md](./architecture.md) Bagian 8:
1. Tambah dependency `phaser` di `apps/web`.
2. Buat `apps/web/src/games/types.ts` (kontrak `GameModule`) dan `apps/web/src/games/registry.ts`.
3. Buat modul terpisah `apps/web/src/games/cooking/`:
   - `recipes.ts`: definisi 3 resep & pencocokan isi piring.
   - `level.ts`: peta grid `12 × 7` **`Dapur Sore`**.
   - `CookingScene.ts`: Phaser Scene (fisika/tabrakan koki, interaksi `A`/`B`, timer kompor/talenan, pesanan, drop item saat disconnect, pause/resume).
   - `sound.ts`: efek Web Audio opsional menghormati `mutedMainAudio`.
   - `index.ts`: ekspor `GameModule`.
4. Tambahkan event `round:start`, `game:finished`, `round:replay`, `round:end_early`, `round:return_catalog` di `packages/shared` & `apps/server`.
5. Bangun layar **`Countdown`**, **`Paused`**, dan **`L6 Layar Hasil`** (`Main Ulang` / `Kembali ke Katalog`).
