export function GamepadLogoIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="4.5" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M8 10v4M6 12h4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="15.5" cy="11" r="1.2" fill="#E1E7FE" />
      <circle cx="17.5" cy="13.5" r="1.2" fill="#D9EEE5" />
    </svg>
  );
}

export function HeroControllerIllustration() {
  return (
    <svg width="260" height="156" viewBox="0 0 260 156" fill="none" aria-hidden="true">
      <rect x="18" y="28" width="224" height="104" rx="48" fill="#354354" stroke="#E1E7FE" strokeWidth="3" />
      <circle cx="76" cy="80" r="24" fill="#27323F" stroke="#CBD4DE" strokeWidth="3" />
      <circle cx="76" cy="80" r="11" fill="#E1E7FE" />
      <circle cx="174" cy="64" r="12" fill="#E1E7FE" stroke="#FFFFFF" strokeWidth="2.5" />
      <circle cx="202" cy="90" r="12" fill="#D9EEE5" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="114" y="75" width="32" height="10" rx="5" fill="#CBD4DE" />
    </svg>
  );
}

export function SoundIcon({ muted = false }: { muted?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4V5z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      {muted ? (
        <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path d="M15.5 8.5a5 5 0 010 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function LaptopRoleIcon() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2.5" stroke="#3D52B8" strokeWidth="2.2" />
      <path d="M2 19h20" stroke="#1F2730" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function PhoneRoleIcon() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="7" y="2" width="10" height="20" rx="2.5" stroke="#2B6A56" strokeWidth="2.2" />
      <circle cx="12" cy="18" r="1.2" fill="#1F2730" />
    </svg>
  );
}
