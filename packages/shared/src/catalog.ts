export interface GameCatalogMeta {
  id: string;
  title: string;
  shortDesc: string;
  category: "cooperative" | "competitive" | "mini_game" | "quiz" | "racing" | "casual" | "educational";
  modeLabel: string;
  minPlayers: number;
  maxPlayers: number;
  rulesSummary: string[];
  accentTintHex: string;
  accentInkHex: string;
  thumbnailUrl?: string;
  status: "ready" | "planned";
}

export const GAME_CATALOG: readonly GameCatalogMeta[] = [
  {
    id: "dapur-santai",
    title: "Cookmate!",
    shortDesc: "Masak dan antarkan pesanan bareng sebelum waktu habis.",
    category: "cooperative",
    modeLabel: "Cooperative",
    minPlayers: 2,
    maxPlayers: 4,
    rulesSummary: [
      "Ambil bahan (Roti, Selada, Telur) sesuai kartu pesanan di atas layar.",
      "Potong Selada di Talenan (tahan A), goreng Telur di Kompor (4 detik).",
      "Rakit di Piring, lalu antar ke Loket sebelum waktu kartu habis!",
    ],
    accentTintHex: "#E1E7FE",
    accentInkHex: "#2F4199",
    thumbnailUrl: "/assets/cooking/keyart.jpg",
    status: "ready",
  },
  {
    id: "rebut-panen",
    title: "Rebut Panen!",
    shortDesc: "Kumpulkan buah dari pohon, lempar ke keranjangmu, dan senggol lawan!",
    category: "competitive",
    modeLabel: "Competitive",
    minPlayers: 2,
    maxPlayers: 6,
    rulesSummary: [
      "Pungut Apel (+10), Jeruk (+20), Semangka (+35), dan Bintang Emas (+60) dengan tombol A.",
      "Tumpuk hingga 3 buah di atas kepala lalu tekan A untuk lempar masuk keranjang warnamu!",
      "Tekan B untuk Dash & Senggol lawan supaya menjatuhkan 1 buah teratasnya.",
    ],
    accentTintHex: "#D9EEE5",
    accentInkHex: "#1F5242",
    thumbnailUrl: "/assets/harvest/keyart.jpg",
    status: "ready",
  },
  {
    id: "kuis-cepat",
    title: "Kuis Cepat (Rencana)",
    shortDesc: "Tebak jawaban seru bareng seluruh ruangan tanpa beban.",
    category: "quiz",
    modeLabel: "Competitive",
    minPlayers: 2,
    maxPlayers: 10,
    rulesSummary: [
      "Pertanyaan singkat muncul di layar laptop, jawaban dipilih dari HP.",
      "Cocok untuk rombongan besar hingga 10 smartphone.",
      "Modul game ini disiapkan setelah game memasak selesai (sesi berikutnya).",
    ],
    accentTintHex: "#D9EEE5",
    accentInkHex: "#1F5242",
    status: "planned",
  },
  {
    id: "pilah-sampah",
    title: "Pilah Ceria (Rencana)",
    shortDesc: "Belajar sambil main: pisahkan barang sesuai jenisnya dengan cepat.",
    category: "educational",
    modeLabel: "Educational Casual",
    minPlayers: 1,
    maxPlayers: 4,
    rulesSummary: [
      "Tangkap dan arahkan item ke keranjang yang tepat.",
      "Pendekatan learning through playing tanpa soal teori panjang.",
      "Modul game edukasi disiapkan untuk versi setelah MVP.",
    ],
    accentTintHex: "#FCEFC7",
    accentInkHex: "#735000",
    status: "planned",
  },
] as const;

export function getCatalogGame(gameId: string | null): GameCatalogMeta | undefined {
  if (!gameId) return undefined;
  return GAME_CATALOG.find((g) => g.id === gameId);
}
