// =====================================================================
// SETTINGS SCREEN — music, sound effects, song choice, home
// =====================================================================
//
// The panel behind the gear button (top right). It holds:
//
//   Music          — an on/off switch, plus the choice between
//                    Ronald's two songs.
//   Sound effects  — an on/off switch.
//   Home           — the round house button: quit to the start
//                    screen without recording the game.
//   Done           — close the panel.
//
// The switches and buttons here only report taps; the actual music
// machinery lives in game/musicPlayer.ts and the sound effects in
// game/soundEffects.ts. The choices are remembered between visits
// (see game/savedSettings.ts).

import type { ReactNode } from "react";
import { MUSIC_TRACKS, type MusicTrackId } from "../game/musicTracks";
import { HomeIcon, MusicNoteIcon, SpeakerIcon } from "./icons";

// One labelled on/off row: an icon and a name on the left, a big
// ON/OFF pill on the right.
function SettingToggle({
  label,
  icon,
  isOn,
  onToggle,
}: {
  label: string;
  icon: ReactNode;
  isOn: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span className="flex items-center gap-3 text-[var(--text)]">
        {icon}
        <span className="text-base font-black">{label}</span>
      </span>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isOn}
        aria-label={`${label} ${isOn ? "on" : "off"} — tap to turn ${isOn ? "off" : "on"}`}
        className={`h-11 w-24 shrink-0 rounded-full text-base font-black tracking-[0.2em] transition-colors ${
          isOn ? "space-primary" : "space-ghost text-[var(--dim)]"
        }`}
      >
        {isOn ? "ON" : "OFF"}
      </button>
    </div>
  );
}

export function SettingsScreen({
  musicOn,
  onToggleMusic,
  musicTrack,
  onChooseMusicTrack,
  soundEffectsOn,
  onToggleSoundEffects,
  onGoHome,
  onClose,
}: {
  musicOn: boolean;
  onToggleMusic: () => void;
  musicTrack: MusicTrackId;
  onChooseMusicTrack: (track: MusicTrackId) => void;
  soundEffectsOn: boolean;
  onToggleSoundEffects: () => void;
  onGoHome: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="space-panel w-full max-w-sm rounded-[28px] p-6 text-[var(--text)]"
      >
        <p className="font-display gold-text text-center text-[26px] [filter:drop-shadow(0_2px_10px_rgba(0,0,0,0.8))]">
          Settings
        </p>
        <div className="mx-auto mt-2 flex w-40 items-center gap-2" aria-hidden="true">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#7dd3fc]/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#e9c558] shadow-[0_0_8px_rgba(240,188,46,0.9)]" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#7dd3fc]/70" />
        </div>

        {/* Music on/off, and which of Ronald's songs plays */}
        <SettingToggle
          label="Music"
          icon={<MusicNoteIcon />}
          isOn={musicOn}
          onToggle={onToggleMusic}
        />
        <div className="-mt-1 pb-2">
          <p className="pb-1.5 text-center text-[13px] font-black tracking-[0.18em] text-[var(--dim)] uppercase">
            Music track — Ronald's songs
          </p>
          <div role="group" aria-label="Choose the music track" className="flex gap-2">
            {(Object.keys(MUSIC_TRACKS) as MusicTrackId[]).map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => onChooseMusicTrack(track)}
                aria-pressed={musicTrack === track}
                aria-label={`Play “${MUSIC_TRACKS[track].title}” as the music`}
                className={`min-h-11 flex-1 rounded-2xl px-2 text-[13px] leading-tight font-black transition-colors ${
                  musicTrack === track ? "space-primary" : "space-ghost text-[var(--dim)]"
                }`}
              >
                ♪ {MUSIC_TRACKS[track].title}
              </button>
            ))}
          </div>
        </div>

        {/* Sound effects on/off */}
        <SettingToggle
          label="Sound effects"
          icon={<SpeakerIcon />}
          isOn={soundEffectsOn}
          onToggle={onToggleSoundEffects}
        />

        {/* Home, then Done */}
        <div className="mt-2 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Home — quit to the start screen"
            className="space-dial flex h-16 w-16 items-center justify-center text-[#ffe9a8]"
          >
            <HomeIcon />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="space-primary font-display w-full rounded-full px-4 py-3.5 text-[19px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
