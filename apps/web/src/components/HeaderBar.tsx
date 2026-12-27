import { GamepadLogoIcon, SoundIcon } from "./Icons";

interface HeaderBarProps {
  onNavigateHome: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  onCloseRoom?: () => void;
}

export function HeaderBar({ onNavigateHome, muted = false, onToggleMute, onCloseRoom }: HeaderBarProps) {
  return (
    <header className="header-bar">
      <a
        href="/"
        className="brand-link"
        onClick={(e) => {
          e.preventDefault();
          onNavigateHome();
        }}
      >
        <span className="brand-mark">
          <GamepadLogoIcon />
        </span>
        <span>Mabareng</span>
      </a>

      <div className="header-actions">
        {onToggleMute && (
          <button
            type="button"
            className="header-icon-btn"
            onClick={onToggleMute}
            aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
            aria-pressed={muted}
          >
            <SoundIcon muted={muted} />
            <span>{muted ? "Mati" : "Suara"}</span>
          </button>
        )}
        {onCloseRoom && (
          <button type="button" className="header-icon-btn danger" onClick={onCloseRoom}>
            Tutup Room
          </button>
        )}
      </div>
    </header>
  );
}
