# Game Design Document: Rebut Panen! (Game 2 MVP)

## 1. Informasi Dokumen

| Item | Keterangan |
|---|---|
| Judul game | **Rebut Panen!** |
| ID modul | `rebut-panen` |
| Platform | **Mabareng** (layar utama laptop, controller analog smartphone) |
| Genre / Mode | Party harvest **3D Three.js**, **Competitive (Free-for-All)** |
| Jumlah pemain | **2 sampai 6 pemain** |
| Durasi ronde | **90 detik** (15 detik terakhir: fase **Panen Raya!**) |
| Versi | 0.1 (spesifikasi MVP) |
| Acuan | [PRD.md](./PRD.md) (v0.2), [design.md](./design.md), [architecture.md](./architecture.md) |

---

## 2. Konsep & Pilar Desain

**Rebut Panen!** adalah game rebutan buah 3D kompetitif berdurasi 90 detik di sebuah **kebun pasar sore yang hangat dan ramai**. Setiap pemain memiliki keranjang warna sendiri di tepi arena, memungut buah yang jatuh dari pohon, menumpuk hingga 3 buah di atas kepala, lalu melempar atau menyetorkannya ke keranjang sebelum disenggol lawan!

**Prinsip utama:**
1. **Satu dunia hangat dengan Cookmate!**: palet sore yang cerah, kontras tinggi, kayu hangat, rumput segar, dan karakter chibi bertopi jerami.
2. **Risk-reward tumpuk buah**: bawa 1 buah aman, bawa 3 buah jauh lebih cepat cetak poin namun menggiurkan untuk disenggol lawan!
3. **Senggol seru tanpa frustrasi**: dash bump menjatuhkan hanya 1 buah teratas dan memberi jeda kebal 1,0 detik agar tidak ada *stunlock*.

---

## 3. Jenis Buah & Poin

| Buah | Poin | Bobot / Sifat | Frekuensi |
|---|---|---|---|
| **Apel Merah** | `+10` | Ringan | Sering |
| **Jeruk Cerah** | `+20` | Sedang | Sedang |
| **Semangka Mini** | `+35` | Agak berat (kecepatan `-12%`) | Cukup jarang |
| **Bintang Emas** | `+60` | Langka, sorot cahaya vertikal + lonceng | Muncul berkala (2x lebih sering saat **Panen Raya!**) |

---

## 4. Kontrol (Analog 360° + A/B)

| Input | Aksi |
|---|---|
| **Analog 360°** | Lari bebas di arena kebun bundar |
| **Tombol A** | **Pungut** buah di dekat pemain (maks. 3 tumpuk di kepala) · **Lempar / Setor** ke keranjang sendiri (auto-aim lembut bila dekat keranjang) |
| **Tombol B** | **Dash / Senggol!** (cooldown `1,3 detik`) · Menabrak lawan saat dash menjatuhkan 1 buah teratas lawan |

---

## 5. Aturan Arena & Kemenangan

- **Arena**: halaman rumput bundar (radius `6,2` unit) berpagar kayu, dikelilingi pohon buah bergoyang, kincir angin mini, dan gerobak pasar.
- **Keranjang Pemain**: 2 sampai 6 keranjang kayu tersebar merata melingkari tepi dalam arena, dilengkapi bendera warna dan papan skor 3D langsung di atas keranjang.
- **Penanganan Putus Koneksi**: karakter berhenti di tempat dan menjatuhkan tumpukan buahnya ke rumput; saat tersambung kembali dalam 60 detik, pemain langsung melanjutkan skor keranjangnya.
- **Kemenangan**: pemain dengan skor tertinggi di akhir ronde menang (mendukung seri bila skor teratas sama).
