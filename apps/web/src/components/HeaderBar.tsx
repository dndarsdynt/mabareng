import { SoundIcon } from "./Icons";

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
        <span className="brand-mark-wrap" aria-hidden="true">
          <img
            src="/brand/mabareng-mark.svg"
            alt=""
            width={40}
            height={35}
            className="brand-mark-img"
          />
        </span>
        <span className="brand-wordmark">
          <span className="brand-maba">Maba</span>
          <span className="brand-reng">reng</span>
        </span>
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
