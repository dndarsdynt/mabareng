# PRD: Mabareng

## 1. Document Information

| Item | Keterangan |
|---|---|
| Produk | Mabareng, platform multiplayer party games berbasis browser |
| Versi | 0.2 (draft hasil review dan perapian) |
| Tanggal | 27 Desember 2026 |
| Pemilik produk | Pemilik proyek |
| Alat pengembangan | Google Antigravity (AI coding assistant) |
| Dokumen lanjutan | `design.md`, `architecture.md`, `game-design.md` |

**Label status**

- **[D] Ditentukan**: sudah diputuskan pemilik proyek.
- **[R] Rekomendasi**: usulan, boleh diubah atau dikonfirmasi di dokumen lanjutan.
- **[B] Belum diputuskan**: perlu dibahas sebelum dikerjakan.

> **Catatan revisi v0.2**: Semua keputusan **[D]** dari v0.1 dipertahankan utuh. Penambahan atau penajaman edge case hasil review ditandai **[R]** atau **[B]** agar mudah ditinjau. Ringkasan perubahan ada di Bagian 26.

## 2. Executive Summary

Mabareng adalah website kumpulan party games. Laptop menjadi layar utama, smartphone tiap pemain menjadi controller. Pemain bergabung lewat QR code atau kode room tanpa mengunduh aplikasi dan tanpa akun.

MVP terdiri dari sistem room, controller, katalog, hasil permainan, dan **satu game memasak 2D mode cooperative**. Proyek ini untuk pemakaian pribadi, non-komersial, dikerjakan dengan bantuan AI, dan tidak terikat deadline.

## 3. Product Overview

| Komponen | Peran |
|---|---|
| Layar utama (laptop) | Membuat room, menampilkan QR, lobby, katalog, game, dan hasil |
| Controller (smartphone) | Bergabung, memilih avatar, navigasi, dan bermain |
| Server realtime | Mengelola room, validasi peran, dan meneruskan input serta status |

Prinsip produk [D]: santai, mudah dipahami pemula, ramah berbagai usia, bervariasi, bernuansa nostalgia konsol PS2 dengan visual 2D. Tiap game boleh punya gaya visual sendiri.

## 4. Background and Problem Statement

Saat berkumpul dengan teman, keluarga, atau pasangan, aktivitas sering terasa monoton. Dibutuhkan hiburan bersama yang cepat dimulai, mudah dipelajari, dan punya banyak variasi agar tidak cepat bosan. Inspirasinya platform Ayo Main, dengan kebebasan lebih dalam memilih game, mekanisme, dan pengalaman bermain.

## 5. Product Vision

Menjadi "konsol pesta" di browser: buka website, pindai QR, pilih game, lalu main bersama.

## 6. Product Goals

| ID | Tujuan |
|---|---|
| G-1 | Pemain bisa mulai bermain tanpa instalasi dan akun |
| G-2 | Smartphone menjadi controller yang nyaman |
| G-3 | Room tetap stabil saat berganti game |
| G-4 | Game baru bisa ditambahkan sebagai modul terpisah |
| G-5 | Permainan menyenangkan dan mudah dipahami pemula |

## 7. Non-Goals

Tidak termasuk MVP [D]: login wajib, upload avatar, dashboard developer atau admin, upload game oleh pihak lain, marketplace, leaderboard dan pencapaian permanen, level akun, chat, pembelian, pembayaran, iklan, dan pencarian katalog yang kompleks.

Tidak didukung khusus [D]: bermain dari lokasi berbeda. MVP mengasumsikan semua pemain melihat layar laptop yang sama. Screen share pihak ketiga boleh dipakai, dengan risiko delay.

Filter kata kasar otomatis untuk nickname juga tidak diwajibkan pada MVP karena pemakaian bersifat privat [R].

## 8. Target Users and User Personas

Target [D]: anak-anak, remaja, orang dewasa, teman, keluarga, dan pasangan. Pengalaman bermain game tidak diwajibkan.

Persona berikut adalah ilustrasi [R], bukan hasil riset.

| Persona | Situasi | Kebutuhan |
|---|---|---|
| Penggagas | Membawa laptop saat kumpul | Room cepat dibuat, game mudah diganti |
| Pemain pemula | Jarang bermain game | Kontrol sedikit, aturan singkat |
| Keluarga dengan anak | Bermain di rumah | Teks jelas, konten ramah, tanpa chat |
| Pasangan | Hanya berdua | Game yang tetap seru untuk 2 pemain |

## 9. User Roles

| Peran | Definisi | Hak |
|---|---|---|
| Layar utama [D] | Laptop pembuat room. Bukan pemain | Menampilkan konten; dapat menutup room miliknya secara eksplisit [R] |
| Host [D] | HP pertama yang bergabung | Pilih game, pilih peserta, mulai, main ulang, kembali ke katalog, keluarkan pemain |
| Pemain [D] | HP lain di room | Isi nickname, pilih avatar, bermain, keluar |
| Penunggu [D] | Pemain yang tidak ikut ronde berjalan | Menunggu giliran |

Host juga dihitung sebagai pemain. Jika jumlah pemain melebihi batas maksimum game dan host memilih untuk tidak ikut bermain pada ronde tersebut, host tetap memegang hak kontrol host (menu mengambang, akhiri ronde, keluarkan pemain) sambil berstatus penunggu [R].

## 10. User Journey

| Tahap | Laptop | Host | Pemain lain |
|---|---|---|---|
| Buka | Halaman pembuka, tekan Mulai | - | - |
| Kumpul | QR, kode, daftar pemain | Pindai dan bergabung pertama | Pindai atau ketik kode |
| Pilih | Katalog dan detail | Navigasi dengan joystick | Melihat layar |
| Main | Game | Mengontrol karakter | Mengontrol karakter |
| Selesai | Skor dan hasil | Main ulang atau ke katalog | Melihat hasil |

## 11. Information Architecture

- **Layar utama**
  - Pembuka
  - Pilihan Buat Room / Gabung (lihat catatan FR-002)
  - Lobby (QR, kode, pemain)
  - Katalog (All Games, rekomendasi)
  - Detail game
  - Pemilihan peserta
  - Countdown, permainan, jeda, hasil
- **Smartphone**
  - Gabung (kode) — orientasi bebas/portrait [R]
  - Nickname dan avatar — orientasi bebas/portrait [R]
  - Controller lobby dan katalog — orientasi landscape [R]
  - Controller game — orientasi landscape [D]
  - Menunggu
  - Menu mengambang

## 12. Functional Requirements

Prioritas: **M** wajib MVP, **S** sebaiknya ada jika memungkinkan.

### 12.1 Room dan lobby

| ID | Requirement | Aktor | Prioritas | Status |
|---|---|---|---|---|
| FR-001 | Halaman pembuka menampilkan identitas, penjelasan singkat, dan tombol Mulai | Layar | M | D |
| FR-002 | Menekan Mulai membawa ke pilihan membuat room atau bergabung. Pada layar HP, alur gabung tetap menjadi jalur utama [R] | Semua | M | D |
| FR-003 | Room baru memiliki kode unik di antara room aktif | Sistem | M | D |
| FR-004 | Lobby menampilkan QR code dan kode room | Layar | M | D |
| FR-005 | Memindai QR dengan kamera bawaan langsung membuka halaman gabung room tersebut (URL memakai domain publik HTTPS saat rilis [R]) | Pemain | M | D |
| FR-006 | Pemain bisa bergabung dengan mengetik kode room (tidak peka huruf besar/kecil dan mengabaikan spasi tepi [R]) | Pemain | M | D |
| FR-007 | Kode yang salah, room penuh, atau room tertutup menampilkan pesan yang jelas | Sistem | M | R |
| FR-008 | Lobby memperbarui daftar pemain (nickname, avatar, penanda host) secara realtime | Layar | M | D |
| FR-039 | Layar utama menyediakan aksi eksplisit untuk menutup room (dengan konfirmasi) yang mengembalikan semua HP ke halaman awal | Layar | S | R |

### 12.2 Pemain dan host

| ID | Requirement | Aktor | Prioritas | Status |
|---|---|---|---|---|
| FR-009 | Pemain mengisi nickname sebelum masuk lobby | Pemain | M | D |
| FR-010 | Pemain memilih avatar bawaan (aturan avatar kembar dibahas di OQ-006 [B]) | Pemain | M | D |
| FR-011 | HP pertama yang bergabung menjadi host (penetapan dilakukan atomik oleh server agar tidak terjadi dua host jika dua HP masuk bersamaan [R]) | Sistem | M | D |
| FR-012 | Host dapat mengeluarkan pemain; HP tersebut kembali ke halaman awal. Jika dikeluarkan saat ronde berjalan, karakter mengikuti aturan pemain terputus [R] | Host | M | D |
| FR-013 | Host dapat mengganti game tanpa membuat room baru | Host | M | D |
| FR-014 | Hanya host yang dapat memilih, memulai, mengganti game, mengeluarkan pemain, dan kembali ke katalog | Host | M | R |
| FR-015 | Host yang sengaja keluar menutup room dan mengembalikan semua pemain ke halaman awal | Host | M | D |
| FR-040 | Nickname divalidasi: spasi tepi dihapus, tidak boleh kosong, panjang dibatasi (saran awal 2 sampai 16 karakter), dan perbandingan unik tidak peka huruf besar/kecil | Sistem | M | R |

### 12.3 Katalog dan detail

| ID | Requirement | Aktor | Prioritas | Status |
|---|---|---|---|---|
| FR-016 | Katalog menampilkan kartu game dalam carousel horizontal (tetap berfungsi baik meski di MVP baru berisi 1 game [R]) | Layar | M | D |
| FR-017 | Host berpindah pilihan ke kiri dan kanan dengan joystick | Host | M | D |
| FR-018 | Katalog memiliki kategori All Games | Layar | M | D |
| FR-019 | Kartu menampilkan preview, info singkat, serta minimum dan maksimum pemain | Layar | M | D |
| FR-020 | Katalog menandai atau mengelompokkan game yang cocok dengan jumlah pemain | Sistem | S | D |
| FR-021 | Detail menampilkan preview, deskripsi, jumlah pemain, mode, aturan dasar, dan tombol mulai | Layar, Host | M | D |

### 12.4 Permainan dan hasil

| ID | Requirement | Aktor | Prioritas | Status |
|---|---|---|---|---|
| FR-022 | Game hanya bisa dimulai jika jumlah peserta sesuai batas game | Host | M | D |
| FR-023 | Jika pemain melebihi maksimum game, host memilih peserta; sisanya menunggu | Host | M | D |
| FR-024 | Countdown tampil sebelum permainan dimulai | Layar | M | R |
| FR-025 | Pemain yang bergabung saat pemilihan peserta, countdown, atau game berjalan menunggu sampai ronde selesai [R] | Pemain | M | R |
| FR-026 | Layar hasil menampilkan hasil dan skor, serta pemenang jika game memilikinya | Layar | M | D |
| FR-027 | Host dapat memilih main ulang atau kembali ke katalog | Host | M | D |
| FR-028 | Papan skor sesi berlaku selama room aktif dan tidak disimpan permanen | Sistem | S | D |

### 12.5 Controller dan audio

| ID | Requirement | Aktor | Prioritas | Status |
|---|---|---|---|---|
| FR-029 | Controller memakai orientasi landscape dengan joystick virtual bergaya stik konsol | Pemain | M | D |
| FR-030 | Tombol controller menyesuaikan kebutuhan game aktif | Sistem | M | D |
| FR-031 | Tersedia tombol menu mengambang dengan opsi sesuai peran | Semua | M | D |
| FR-032 | Jika HP dalam posisi portrait saat memakai controller (katalog atau bermain [R]), tampil ajakan memutar HP | Pemain | M | R |
| FR-033 | Tersedia tombol mute (cakupan audio laptop vs perangkat sendiri dibahas di OQ-011 [B]) | Semua | M | R |
| FR-034 | Musik, sound effect, transisi, dan efek menang atau kalah | Layar | S | D |

### 12.6 Game pertama: memasak 2D

| ID | Requirement | Aktor | Prioritas | Status |
|---|---|---|---|---|
| FR-035 | Pemain menggerakkan karakter di area permainan | Peserta | M | D |
| FR-036 | Pemain berinteraksi dengan objek dan mengambil bahan makanan | Peserta | M | D |
| FR-037 | Pemain melakukan aktivitas memasak | Peserta | M | D |
| FR-038 | Pemain menyelesaikan pesanan atau tantangan secara cooperative | Peserta | M | D |

Detail level, resep, karakter, skor, durasi, dan jumlah pemain berstatus **[B]** dan dibahas di `game-design.md`.

## 13. Non-Functional Requirements

| ID | Kategori | Requirement | Status |
|---|---|---|---|
| NFR-001 | Akses | Berjalan di browser modern tanpa instalasi | D |
| NFR-002 | Perangkat | Diuji di Chrome/Edge pada laptop, Chrome Android, dan Safari iOS | R |
| NFR-003 | Jaringan | Laptop dan HP boleh memakai jaringan internet berbeda di lokasi yang sama (deployment memakai HTTPS/WSS [R]) | D |
| NFR-004 | Responsivitas | Input terasa langsung; batas latensi ditetapkan setelah uji prototipe | R |
| NFR-005 | Stabilitas | Terputusnya satu pemain tidak membuat layar atau pemain lain macet | R |
| NFR-006 | Kemudahan | Pemain baru bisa bergabung dari pindai QR tanpa bantuan | R |
| NFR-007 | Keterbacaan | Teks di layar utama terbaca dari posisi duduk pemain; tombol HP mudah ditekan | R |
| NFR-008 | Privasi | Hanya nickname dan avatar yang diminta; data sesi dihapus saat room berakhir | R |
| NFR-009 | Keamanan | Server memvalidasi peran, sehingga perintah host tidak bisa dikirim pemain biasa; input teks seperti nickname disanitasi untuk mencegah injeksi/XSS [R] | R |
| NFR-010 | Modularitas | Menambah game tidak mengharuskan mengubah logika room | D |
| NFR-011 | Biaya | Mengutamakan teknologi dan layanan gratis | D |
| NFR-012 | Repositori | Kode boleh publik di GitHub tanpa memuat kunci rahasia | R |
| NFR-013 | Bahasa | Antarmuka berbahasa Indonesia | R |

PWA (website bisa ditambahkan ke layar utama HP) boleh dipertimbangkan dan tidak wajib untuk MVP.

## 14. Core User Flows

**F-1 Membuat room.** Kondisi awal: laptop online.
1. Buka website, tekan Mulai, pilih Buat Room.
2. Lobby menampilkan QR dan kode.

Hasil: room aktif, menunggu host.

**F-2 Bergabung.** Kondisi awal: room aktif.
1. Pindai QR, atau buka website lalu ketik kode.
2. Isi nickname (divalidasi sesuai FR-040 dan BR-009), pilih avatar.

Hasil: muncul di lobby. HP pertama menjadi host.

**F-3 Memilih dan bermain.** Kondisi awal: host ada di lobby.
1. Host membuka katalog, memilih game, melihat detail.
2. Jika peserta berlebih, host memilih siapa yang bermain.
3. Countdown, lalu permainan.

Hasil: ronde berjalan.

**F-4 Selesai.** Layar menampilkan hasil. Host memilih main ulang atau katalog.

**F-5 Koneksi terputus.**
1. Sistem membedakan keluar sengaja (event eksplisit `leave`) dengan koneksi terputus (`disconnect`) [R].
2. Saat `disconnect`, sistem menandai pemain terputus dan menyediakan 60 detik untuk kembali [R].
3. Jika kembali dalam batas waktu, identitas, avatar, dan perannya dipulihkan (session token disimpan sementara di browser HP [R]).
4. Jika tidak kembali, game menyesuaikan sesuai aturannya; jika sisa peserta di bawah minimum, ronde berakhir dan kembali ke katalog.
5. Jika host tidak kembali dalam 60 detik, room ditutup.

## 15. Business Rules

| ID | Aturan | Status |
|---|---|---|
| BR-001 | Maksimal 10 smartphone per room, laptop tidak dihitung | D |
| BR-002 | Batas peserta ronde mengikuti minimum dan maksimum game | D |
| BR-003 | Satu room memiliki satu host | D |
| BR-004 | Host adalah HP pertama yang bergabung (validasi atomik oleh server [R]) | D |
| BR-005 | Host keluar berarti room ditutup, tidak ada pemindahan host | D |
| BR-006 | Data guest hanya berlaku selama sesi room | D |
| BR-007 | Avatar hanya dari pilihan bawaan | D |
| BR-008 | Bot bersifat opsional per game | D |
| BR-009 | Nickname yang sama dalam satu room ditolak (tidak peka huruf besar/kecil dan spasi tepi diabaikan [R]) | R |

## 16. Room and Multiplayer Requirements

| Status room | Arti | Lanjut ke |
|---|---|---|
| Menunggu host | Belum ada HP bergabung | Lobby, atau Ditutup (timeout kosong) |
| Lobby/katalog | Host membuka lobby, katalog, atau detail game | Pemilihan peserta, Countdown, atau Ditutup |
| Pemilihan peserta | Jumlah pemain melebihi batas maksimum game; host memilih peserta | Countdown, atau Lobby/katalog (batal) |
| Countdown | Hitung mundur singkat sebelum ronde aktif | Bermain, atau Dijeda / Lobby/katalog |
| Bermain | Ronde berjalan | Dijeda, Hasil, atau Lobby/katalog (diakhiri host / peserta kurang) |
| Dijeda | Ronde sementara berhenti (misal host terputus) | Bermain (setelah kembali), atau Ditutup / Lobby/katalog |
| Hasil | Skor ditampilkan | Pemilihan peserta, Countdown (main ulang), Lobby/katalog, atau Ditutup |
| Ditutup | Sesi berakhir dan data dihapus | - |

Penanganan kasus khusus [R]:

- **Laptop refresh atau terputus:** diberi 60 detik untuk memulihkan room, setelah itu room ditutup. Data room/pemain disimpan di memori server sehingga tetap aman. Jika logika game berjalan di browser laptop, state ronde aktif tidak dijamin pulih di tengah detik; opsi paling aman untuk MVP adalah mengakhiri ronde dan mengembalikan sesi ke lobby/katalog (dikonfirmasi di OQ-012 [B]).
- **Host terputus tanpa sengaja:** ronde (termasuk timer permainan) dijeda selama masa tunggu 60 detik. Saat host kembali, tampil hitung mundur singkat sebelum ronde dilanjutkan.
- **Host sengaja keluar:** room langsung ditutup tanpa menunggu 60 detik (`FR-015`).
- **Pemain peserta terputus atau dikeluarkan:** karakter diam (nasib item yang dipegang dibahas di OQ-005 [B]). Jika sisa peserta di bawah minimum, ronde berakhir dan kembali ke katalog.
- **Pemain penunggu terputus:** tidak memengaruhi ronde berjalan dan tidak dihitung ke batas minimum peserta.
- **HP terkunci atau pindah aplikasi:** diperlakukan sebagai terputus, lalu reconnect otomatis saat kembali.
- **Room kosong (tidak ada HP sama sekali):** ditutup otomatis; lama waktunya ditentukan di `architecture.md`.

## 17. Controller Requirements

| Konteks | Host | Pemain lain |
|---|---|---|
| Lobby | Buka katalog, kelola pemain | Status menunggu |
| Katalog/detail | Joystick, pilih, kembali | Status menunggu |
| Pemilihan peserta | Pilih/hapus centang peserta, mulai, kembali | Status menunggu |
| Bermain (sebagai peserta) | Kontrol game | Kontrol game |
| Bermain (sebagai penunggu) | Status menunggu + tetap punya menu mengambang host | Status menunggu |
| Hasil | Main ulang, katalog | Status menunggu |

**Menu mengambang [R]**

| Opsi | Host | Pemain lain |
|---|---|---|
| Keluar dari game (akhiri ronde) | Ya (saat ronde berjalan) | Tidak |
| Kembali ke menu / pilih game lain | Ya | Tidak |
| Keluarkan pemain | Ya | Tidak |
| Keluar dari room | Ya | Ya |
| Mute | Ya | Ya (lihat OQ-011) |

Aturan desain [R]: menu tidak menutupi joystick atau tombol aksi, posisinya bisa digeser, dan aksi yang mengakhiri game atau room meminta konfirmasi. Controller harus mendukung sentuhan ganda (bergerak sambil menekan tombol). Jumlah dan fungsi tombol game memasak berstatus [B].

## 18. Game Platform Requirements

Setiap modul game menyediakan [R]:

1. Metadata: judul, preview, deskripsi, kategori, min/maks pemain, mode, aturan.
2. Definisi layout controller.
3. Siklus: mulai, jeda, lanjut, selesai, bersihkan.
4. Penanganan pemain terputus.
5. Data hasil dengan format seragam (skor, pemenang opsional).

Kategori yang direncanakan [D]: cooperative, competitive, mini game, quiz, racing, casual, dan educational casual. Platform mendukung single-player maupun multiplayer. Mode tiap game tidak harus sama.

Game edukasi memakai pendekatan *learning through playing*: belajar lewat aktivitas, tanpa materi panjang atau soal teori. Ide awal: memilah sampah, menghitung kembalian, dan mengambil barang sesuai pesanan di supermarket.

**Konsep modul** (belum keputusan implementasi): Platform (Room, Lobby, Player, Controller, Realtime, Catalog) dan Game Modules (Cooking, Racing, Quiz, Educational).

### Rekomendasi teknis [R]

| Bagian | Usulan | Alasan singkat |
|---|---|---|
| Bahasa | TypeScript | Kesalahan lebih cepat terdeteksi, membantu kode buatan AI |
| Antarmuka | React + Vite | Umum dipakai dan mudah dirawat |
| Game 2D | Phaser | Framework game 2D untuk browser; game kuis cukup memakai React |
| Realtime | Node.js + Socket.IO | Mendukung room dan reconnect tanpa membuat semuanya dari nol |
| Data | Memori server, tanpa database | Data hanya berlaku selama sesi |
| Logika game | Berjalan di browser laptop; server meneruskan input | Paling sederhana untuk MVP |

Hosting harus mendukung koneksi realtime yang persisten (WebSocket) dan HTTPS/WSS. Penyedia, kuota, dan region dibandingkan saat menyusun `architecture.md`.

## 19. MVP Scope

Karena tidak ada deadline [D], tahap dilanjutkan setelah syaratnya terpenuhi.

| Tahap | Isi | Syarat lanjut |
|---|---|---|
| 1 | Room, QR, kode, nickname, avatar, host, sinkronisasi lobby dasar | 2 HP nyata bisa bergabung dan muncul realtime |
| 2 | Reconnect 60 detik, penanganan disconnect, controller landscape | Joystick menggerakkan objek uji di laptop, reconnect pulih |
| 3 | Katalog, detail, pemilihan peserta | Host bisa navigasi penuh dari HP |
| 4 | Game memasak cooperative | Satu ronde bisa diselesaikan |
| 5 | Hasil, main ulang, menu mengambang, perbaikan | Acceptance criteria lulus |

Prinsip [D]: satu game harus benar-benar playable sebelum game kedua. MVP memakai satu game. Target versi sesudahnya sekitar tiga game.

## 20. Future Development

- Mode versus untuk game memasak.
- Bot, sesuai kebutuhan tiap game.
- Game kedua, ketiga, dan seterusnya.
- PWA.
- Akun permanen.
- Dukungan khusus pemain jarak jauh.

## 21. Constraints and Assumptions

**Batasan**
- [D] Gratis diutamakan, tanpa iklan dan pembelian, non-komersial pada tahap awal.
- [D] Butuh koneksi internet.
- [D] Pengembangan mengandalkan AI; tidak ada deadline yang mengikat.
- [D] Gaya ilustrasi game pertama sudah punya referensi, asetnya belum dibuat.

**Asumsi**
- [D] Semua pemain berada di satu lokasi.
- [R] Tiap pemain punya smartphone dengan browser modern dan kamera atau bisa mengetik kode.
- [R] Laptop mampu menjalankan game 2D.

## 22. Risks and Mitigation

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Latensi internet | Kontrol terasa lambat | Uji di tahap 2, pilih region server terdekat, kirim data input seperlunya |
| Batas layanan gratis (koneksi, bandwidth, server tidur, database) | Room lambat dibuat atau terputus | Periksa kuota sebelum memilih, hindari ketergantungan pada satu penyedia |
| Server restart | Semua room hilang | Diterima untuk MVP, tampilkan pesan yang jelas |
| Perbedaan browser HP, terutama iOS | Fullscreen, kunci orientasi, atau getar tidak tersedia | Jangan bergantung pada fitur itu, uji di perangkat nyata |
| Audio otomatis diblokir browser | Tidak ada suara | Aktifkan audio setelah tombol Mulai |
| Layar HP mati | Pemain terputus | Reconnect otomatis, coba Screen Wake Lock API bila tersedia (butuh HTTPS) |
| Laptop refresh saat ronde aktif | State game di browser laptop hilang | Room tetap tersimpan di server; kembali ke lobby/katalog secara bersih (lihat OQ-012) |
| QR mengarah ke alamat lokal | HP di jaringan berbeda gagal membuka room | Gunakan URL publik HTTPS untuk QR di luar pengembangan lokal |
| Kode buatan AI sulit dirawat | Bug menumpuk | Kerjakan per tahap, commit rutin, uji sebelum lanjut, simpan dokumen sebagai acuan |
| Game memasak terlalu rumit | MVP tidak selesai | Mulai dari satu level dan alur masak sederhana setelah dibahas |
| Aset atau desain meniru merek lain | Masalah hak cipta | Buat aset orisinal atau berlisensi jelas; jangan menyalin Overcooked atau tampilan konsol |

## 23. Acceptance Criteria

| ID | Kriteria | Terkait |
|---|---|---|
| AC-001 | Halaman pembuka menuju Buat Room menampilkan QR dan kode unik | FR-001 sampai FR-004 |
| AC-002 | Memindai QR membuka halaman gabung room yang benar (berfungsi saat laptop dan HP beda jaringan di versi rilis) | FR-005, NFR-003 |
| AC-003 | Kode valid (termasuk beda huruf besar/kecil) berhasil bergabung; kode salah/penuh/tertutup menampilkan pesan | FR-006, FR-007 |
| AC-004 | Setelah nickname valid dan avatar diisi, pemain muncul di lobby tanpa refresh | FR-008 sampai FR-010 |
| AC-005 | HP pertama mendapat penanda host (bahkan jika dua HP masuk hampir bersamaan); HP lain tidak bisa memulai game | FR-011, FR-014, BR-004 |
| AC-006 | HP ke-11 ditolak dengan pesan room penuh | BR-001 |
| AC-007 | Pemain yang dikeluarkan kembali ke halaman awal dan hilang dari lobby | FR-012 |
| AC-008 | Host keluar sengaja membuat semua HP kembali ke halaman awal | FR-015 |
| AC-009 | Joystick host menggeser pilihan katalog ke arah yang sesuai | FR-016, FR-017 |
| AC-010 | Kartu dan detail menampilkan informasi sesuai FR-019 dan FR-021 | FR-019, FR-021 |
| AC-011 | Game tidak bisa dimulai di luar batas peserta; jika berlebih, host diminta memilih | FR-022, FR-023 |
| AC-012 | Peserta dapat bergerak sambil menekan tombol, dan karakternya merespons | FR-029, FR-030, FR-035 |
| AC-013 | Satu ronde memasak bisa dimainkan dari mulai sampai layar hasil | FR-035 sampai FR-038, FR-026 |
| AC-014 | Main ulang dan kembali ke katalog berjalan tanpa bergabung ulang | FR-013, FR-027 |
| AC-015 | Pemain yang terputus lalu kembali dalam 60 detik mendapat identitas yang sama | F-5 |
| AC-016 | Pemain yang masuk saat pemilihan peserta, countdown, atau ronde berjalan melihat layar menunggu | FR-025 |
| AC-017 | Nickname kosong, terlalu panjang, atau duplikat (beda huruf besar/kecil atau spasi tepi) ditolak dengan pesan jelas | FR-040, BR-009 |
| AC-018 | Perintah khusus host yang dikirim paksa oleh pemain biasa ditolak server | FR-014, NFR-009 |
| AC-019 | Countdown tampil sebelum ronde aktif dan berhenti/dijeda jika host terputus | FR-024, Bagian 16 |
| AC-020 | Menu mengambang tidak menutupi joystick/tombol aksi, menampilkan opsi sesuai peran, dan meminta konfirmasi sebelum mengakhiri ronde/room | FR-031, Bagian 17 |
| AC-021 | HP dalam posisi portrait saat memakai controller menampilkan ajakan memutar ke landscape | FR-032 |
| AC-022 | Jika peserta terputus/dikeluarkan sehingga jumlah peserta aktif di bawah minimum, ronde berakhir rapi dan kembali ke katalog | Bagian 16 |
| AC-023 | Jika laptop refresh dalam 60 detik, room tidak hilang dan semua HP tetap terhubung mengikuti kebijakan OQ-012 | Bagian 16, OQ-012 |

## 24. Success Metrics

Semua angka berikut [R] dan diukur manual dari sesi bersama teman.

| Metrik | Target awal |
|---|---|
| Pemain bergabung tanpa bantuan | Sebagian besar pemain |
| Waktu dari pindai QR sampai muncul di lobby | Di bawah 1 menit |
| Ronde selesai tanpa gangguan teknis | 4 dari 5 ronde |
| Keinginan main ulang | Ada permintaan main ulang di sebagian besar sesi |
| Keluhan kontrol lambat atau sulit | Makin berkurang tiap sesi uji |

## 25. Open Questions

| ID | Pertanyaan | Dibahas di |
|---|---|---|
| OQ-001 | Apa nama platform? | Diputuskan: **Mabareng** (`[D]`) |
| OQ-002 | Berapa minimum dan maksimum pemain game memasak? Bisa dimainkan sendiri? | `game-design.md` |
| OQ-003 | Bagaimana level, resep, pesanan, skor, durasi, dan kondisi menang atau kalah? | `game-design.md` |
| OQ-004 | Tombol apa saja yang dibutuhkan game memasak? | `game-design.md` |
| OQ-005 | Apa yang terjadi pada bahan yang dipegang pemain terputus? | `game-design.md` |
| OQ-006 | Berapa banyak pilihan avatar, seperti apa gayanya, dan bolehkah dua pemain memakai avatar sama? | `design.md` |
| OQ-007 | Apakah status "Siap" diperlukan di lobby? Saran: belum perlu | `design.md` |
| OQ-008 | Apakah pemain yang dikeluarkan boleh bergabung lagi? | `architecture.md` |
| OQ-009 | Hosting mana yang dipakai? | `architecture.md` |
| OQ-010 | Berapa batas panjang nickname (saran: 2 sampai 16 karakter) dan apakah emoji diperbolehkan? | `design.md` / `architecture.md` |
| OQ-011 | Tombol mute di HP pemain mengontrol audio laptop secara global atau hanya audio di HP masing-masing? | `design.md` |
| OQ-012 | Jika laptop refresh saat ronde aktif, apakah ronde langsung kembali ke lobby/katalog atau dicoba dipulihkan dari snapshot server? | `architecture.md` |

## 26. Ringkasan Revisi (v0.1 ke v0.2)

- **Konsistensi peran & alur**: memperjelas posisi host saat menjadi penunggu, perilaku `FR-032` (ajakan landscape) di katalog/controller, alur `FR-025` saat pemilihan peserta/countdown, serta pemisahan `leave` sengaja vs `disconnect`.
- **State machine lengkap (Bagian 16)**: menambahkan status `Pemilihan peserta`, `Countdown`, dan `Dijeda`, termasuk transisi pembatalan, timeout room kosong, dan pemisahan peserta vs penunggu saat terputus.
- **Keamanan & validasi**: menambahkan `FR-040` (validasi nickname), penetapan host atomik (`FR-011`), sanitasi teks (`NFR-009`), dan `FR-039` (penutupan room dari laptop).
- **Keterlacakan & risiko teknis**: menambahkan `AC-017` sampai `AC-023`, risiko laptop refresh saat game berjalan di browser laptop, risiko QR URL lokal, serta syarat HTTPS untuk Wake Lock.
- **Kejelasan MVP & open questions**: merapikan batas Tahap 1 vs Tahap 2, serta menambahkan `OQ-010` sampai `OQ-012`.
