// =====================================================================
// MUSIC TRACKS — Ronald's two songs the game can play
// =====================================================================
//
// Two of Ronald's own songs to play to; "Bombs Over Saturn" is the
// default. The player itself lives in game/musicPlayer.ts; this file
// is just the list of songs, so the Settings screen and the player
// read from the same list.

import bombsOverSaturnSong from "../assets/bombs-over-saturn.mp3";
import saturnGoldTycoonThemeSong from "../assets/brand/saturn-gold-tycoon-theme.mp3";

// The two songs are referred to by these short ids everywhere else.
export type MusicTrackId = "bombs" | "theme";

export const MUSIC_TRACKS: Record<MusicTrackId, { title: string; source: string }> = {
  bombs: { title: "Bombs Over Saturn", source: bombsOverSaturnSong },
  theme: { title: "Saturn Gold Tycoon", source: saturnGoldTycoonThemeSong },
};
