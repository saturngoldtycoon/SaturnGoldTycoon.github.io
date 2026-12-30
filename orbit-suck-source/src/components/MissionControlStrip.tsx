// =====================================================================
// MISSION CONTROL STRIP — where the proof-fact transmissions land
// =====================================================================
//
// A reserved band at the bottom of the screen that belongs to the
// fact transmissions alone. (The pop-ups used to float over the
// header and scoreboard; Ronald moved them here, into their own
// space, never covering the scoreboard, the board or any control.)
// The band keeps this exact height whether or not a transmission is
// showing, so the board never resizes when one comes in. Between
// transmissions the bay sits empty — just a faint panel outline.
//
// When a transmission is showing, the Mission Control pup (the
// headset emote) delivers one of the proof facts from
// game/proofFacts.ts. It rises in, lingers about thirteen seconds,
// and fades on its own (the timing is run by App.tsx; the fade
// animation is the .fact-pop style in theme.css).

import emoteGamer from "../assets/brand/emote-gamer.png";

// The transmission currently on air, if any.
export type MissionControlFact = {
  tag: string;
  text: string;
  id: number;
};

export function MissionControlStrip({
  currentFact,
  isPlaying,
}: {
  currentFact: MissionControlFact | null;
  isPlaying: boolean;
}) {
  return (
    <section aria-label="Mission Control messages" className="relative h-[148px] shrink-0 pt-2 sm:h-[140px]">
      {currentFact && isPlaying ? (
        <div key={currentFact.id} role="status" className="fact-pop flex h-full justify-center">
          <div className="space-panel flex w-full max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-left">
            <img
              src={emoteGamer}
              alt=""
              aria-hidden="true"
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-[#e9c558]/70"
            />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black tracking-[0.22em] text-[#7dd3fc] uppercase">
                  Mission Control
                </span>
                <span className="rounded-full border border-[#e9c558]/60 bg-[#e9c558]/15 px-2.5 py-0.5 text-[11px] font-black tracking-[0.18em] text-[#ffe9a8] uppercase">
                  {currentFact.tag}
                </span>
              </p>
              <p className="pt-1.5 text-[14px] leading-snug font-bold text-[#f4f7ff]">
                {currentFact.text}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-full justify-center" aria-hidden="true">
          <div className="space-panel h-full w-full max-w-md rounded-2xl opacity-25" />
        </div>
      )}
    </section>
  );
}
