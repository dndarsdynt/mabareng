import { AVATAR_MAP } from "@party/shared";

interface AvatarCircleProps {
  avatarId: string;
  initial?: string;
  size?: number;
  disabled?: boolean;
}

export function AvatarCircle({ avatarId, initial, size = 60, disabled = false }: AvatarCircleProps) {
  const option = AVATAR_MAP.get(avatarId);
  const bg = disabled ? "#ECECE6" : option?.bgHex ?? "#E1E7FE";
  const border = disabled ? "#D3D6D0" : option?.borderHex ?? "#3D52B8";
  const color = disabled ? "#515B66" : option?.inkHex ?? "#2F4199";
  const text = initial ? initial.slice(0, 1).toUpperCase() : option?.shortLabel ?? "??";

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: "9999px",
        backgroundColor: bg,
        border: `2px solid ${border}`,
        color,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        fontFamily: "var(--font-display)",
        fontWeight: 800,
        fontSize: Math.round(size * 0.4),
        lineHeight: 1,
      }}
    >
      {text}
    </span>
  );
}
