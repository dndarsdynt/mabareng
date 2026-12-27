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
  status: "ready" | "planned";
}

export const GAME_CATALOG: readonly GameCatalogMeta[] = [
  {
    id: "dapur-santai",
    title: "Dapur Santai",
    shortDesc: "Masak dan antarkan pesanan bareng sebelum waktu habis.",
    category: "cooperative",
    modeLabel: "Cooperative",
    minPlayers: 2,
    maxPlayers: 4,
    rulesSummary: [
      "Ambil bahan sesuai kartu pesanan yang tampil di layar laptop.",
      "Olah bahan di meja masak lalu serahkan ke loket pesanan.",
      "Detail resep, durasi, dan tombol final dibahas di game-design.md (Tahap 4).",
    ],
    accentTintHex: "#E1E7FE",
    accentInkHex: "#2F4199",
    status: "planned",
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
