export interface AvatarOption {
  id: string;
  label: string;
  shortLabel: string;
  bgHex: string;
  borderHex: string;
  inkHex: string;
}

// 12 avatar pastel unisex sementara (placeholder jujur sebelum ilustrasi 2D final dibuat).
export const AVATAR_OPTIONS: readonly AvatarOption[] = [
  { id: "avatar-01", label: "Periwinkle 01", shortLabel: "01", bgHex: "#E1E7FE", borderHex: "#3D52B8", inkHex: "#2F4199" },
  { id: "avatar-02", label: "Mint 02",       shortLabel: "02", bgHex: "#D9EEE5", borderHex: "#2B6A56", inkHex: "#1F5242" },
  { id: "avatar-03", label: "Butter 03",     shortLabel: "03", bgHex: "#FCEFC7", borderHex: "#735000", inkHex: "#735000" },
  { id: "avatar-04", label: "Sky 04",        shortLabel: "04", bgHex: "#DBEBF5", borderHex: "#426378", inkHex: "#1F3544" },
  { id: "avatar-05", label: "Oat 05",        shortLabel: "05", bgHex: "#ECECE6", borderHex: "#515B66", inkHex: "#1F2730" },
  { id: "avatar-06", label: "Rose Soft 06",  shortLabel: "06", bgHex: "#FDE4E4", borderHex: "#9C2525", inkHex: "#7A1D1D" },
  { id: "avatar-07", label: "Mint 07",       shortLabel: "07", bgHex: "#D9EEE5", borderHex: "#2B6A56", inkHex: "#1F5242" },
  { id: "avatar-08", label: "Periwinkle 08", shortLabel: "08", bgHex: "#E1E7FE", borderHex: "#3D52B8", inkHex: "#2F4199" },
  { id: "avatar-09", label: "Sky 09",        shortLabel: "09", bgHex: "#DBEBF5", borderHex: "#426378", inkHex: "#1F3544" },
  { id: "avatar-10", label: "Butter 10",     shortLabel: "10", bgHex: "#FCEFC7", borderHex: "#735000", inkHex: "#735000" },
  { id: "avatar-11", label: "Oat 11",        shortLabel: "11", bgHex: "#ECECE6", borderHex: "#515B66", inkHex: "#1F2730" },
  { id: "avatar-12", label: "Rose Soft 12",  shortLabel: "12", bgHex: "#FDE4E4", borderHex: "#9C2525", inkHex: "#7A1D1D" },
] as const;

export const AVATAR_MAP = new Map<string, AvatarOption>(
  AVATAR_OPTIONS.map((a) => [a.id, a])
);
