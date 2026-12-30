// =====================================================================
// ICONS — the small drawings inside the game's buttons
// =====================================================================
//
// Each icon is a tiny "component": a function that returns a drawing
// (an SVG — a picture described with shapes instead of pixels).
// They are used by the header buttons and the Settings screen.
// They carry no words of their own; the buttons around them provide
// the labels for screen readers.

// The gear on the Settings button (top right of the screen).
export function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <g fill="currentColor">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((degrees) => (
          <rect
            key={degrees}
            x="10.6"
            y="1.6"
            width="2.8"
            height="5"
            rx="1.2"
            transform={`rotate(${degrees} 12 12)`}
          />
        ))}
        <circle cx="12" cy="12" r="6.4" />
      </g>
      <circle cx="12" cy="12" r="2.9" fill="#0a1026" />
    </svg>
  );
}

// The corners on the fullscreen button (top left). It draws itself
// one way when the game is windowed and the other way when the game
// is already fullscreen.
export function FullscreenIcon({ isFullscreen }: { isFullscreen: boolean }) {
  const cornerPaths = isFullscreen
    ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
    : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5";
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={cornerPaths} />
    </svg>
  );
}

// The music note beside the Music toggle in Settings.
export function MusicNoteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9" aria-hidden="true" fill="currentColor">
      <path d="M9 18.5a3 3 0 1 1-2-2.83V5.2c0-.4.26-.76.64-.9l10-3.4A1 1 0 0 1 19 1.85V16a3 3 0 1 1-2-2.83V6.1l-8 2.72v9.68z" />
    </svg>
  );
}

// The speaker beside the Sound effects toggle in Settings.
export function SpeakerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-9 w-9"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9.5v5h3.5L13 19V5L7.5 9.5H4z" fill="currentColor" stroke="none" />
      <path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.6 7.6 0 0 1 0 10.8" />
    </svg>
  );
}

// The house on the Home button in Settings (quit to the start screen).
export function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden="true" fill="currentColor">
      <path d="M12 3l9 8h-2.6v9a1 1 0 0 1-1 1h-4.2v-6.4H10.8V21H6.6a1 1 0 0 1-1-1v-9H3z" />
    </svg>
  );
}
