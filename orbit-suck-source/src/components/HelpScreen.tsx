// =====================================================================
// HELP SCREEN — how to play, what's coming, and the proof
// =====================================================================
//
// The panel behind the "? Help" button. Three parts:
//
//   How to play   — the rules in plain words: the orbit, the two
//                   ways to place a planet, the gate, clears and
//                   chains, the gold Saturn, levels, difficulty.
//   What's coming — the planned finale: progression topping out at
//                   level 420 with 6 alternate endings.
//   The proof     — every proof fact from game/proofFacts.ts,
//                   listed in full under its family heading. (The
//                   same facts arrive one at a time during play as
//                   Mission Control transmissions.)

import {
  NUMBER_OF_ROWS,
  TARGET_LEVEL,
  TARGET_SCORE,
} from "../game/gameRules";
import { PROOF_FACTS } from "../game/proofFacts";
import sgtAvatar from "../assets/brand/sgt-avatar.jpg";

// One family's worth of facts, under its heading.
function FactFamilyList({ familyTag }: { familyTag: string }) {
  return (
    <>
      <p className="mt-4 text-[12px] font-black tracking-[0.22em] text-[#ffe9a8] uppercase">
        {familyTag}
      </p>
      <ul className="mt-2 list-disc space-y-2 pl-5 text-[14px] font-semibold">
        {PROOF_FACTS.filter((fact) => fact.tag === familyTag).map((fact) => (
          <li key={fact.text}>{fact.text}</li>
        ))}
      </ul>
    </>
  );
}

export function HelpScreen({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4">
      <div className="space-panel max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-[28px] p-6 text-[var(--text)]">
        <p className="font-display gold-text text-[22px] [filter:drop-shadow(0_2px_10px_rgba(0,0,0,0.8))]">How to play</p>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] font-semibold">
          <li>
            Planets roll in <strong>one at a time</strong> along the orbit at the bottom,
            in a line from left to right toward the glowing gate. The pace starts brisk
            and quickens a little every level — and the orbit <strong>never stops</strong>,
            not even for a planet you've picked or are dragging.
          </li>
          <li>
            <strong>Any planet, any column, two ways:</strong> tap (or click) a planet to
            pick it, then tap the column you want — the classic way — or drag a planet off
            the orbit straight into a column with finger, mouse, or pen and let go. Both
            always work. Tap a column with nothing picked and the front planet launches
            there. Keys 1–5 place, arrow keys cycle your pick.
          </li>
          <li>
            If the front planet reaches the gate, it auto-places into your roomiest
            column — even if it's the one you picked or are dragging. Don't let the line
            push you around.
          </li>
          <li>
            Planets stack from the top of a column downward. Three or more matching
            planets touching each other — across or down, never diagonal — clear for
            10 points a planet, more for bigger groups, and clearing 6 or more at once
            scores double. Columns compact back up, and if that forms another group it
            clears too at double, triple… score.
          </li>
          <li>
            A column can stack all {NUMBER_OF_ROWS} rows deep, but one planet more crosses the
            dashed line and that board loses — unless the placement clears a group and
            saves it. Tall columns glow red as a warning.
          </li>
          <li>
            At level 5, icy <strong>Pluto</strong> joins — and so does the rare <strong>gold Saturn</strong>.
            Place it in a column and it clears the 8 planets around where it lands.
          </li>
          <li>
            Score raises your level, and new planets keep joining as it climbs — Pluto at
            level 5, then Jupiter, Uranus and Neptune. Your car wash mark is {TARGET_SCORE.toLocaleString()}{" "}
            points at level {TARGET_LEVEL}.
          </li>
          <li>
            <strong>Solo score-chase:</strong> it's just you against the orbit. Your best
            score and best level are saved. <strong>Difficulty</strong> is orbit speed
            only — Easy rolls slower, Normal is the standard pace, Hard rolls faster —
            and your choice is remembered.
          </li>
          <li>
            The gear (top right) opens settings: music and sound effects on or off, your
            pick of Ronald's songs — “Bombs Over Saturn” or the “Saturn Gold Tycoon”
            theme — and a home button back to the start screen. Where your device
            supports it, the button at top left toggles fullscreen. Watch the corner:
            the Tycoon pops in on your big clears and chains.
          </li>
          <li>Tip: build pairs side by side — one planet can finish two groups at once.</li>
        </ul>

        <p className="font-display gold-text mt-6 text-[18px] [filter:drop-shadow(0_2px_10px_rgba(0,0,0,0.8))]">
          What's coming
        </p>
        <p className="mt-1.5 text-[13px] font-semibold text-[var(--dim)]">
          The climb doesn't go on forever: progression will top out at
          level 420, and how your run ends there decides which of 6
          alternate endings you get. That finale is being built as its
          own update — until it lands, the orbit keeps rolling as high
          as you can climb.
        </p>

        <p className="font-display gold-text mt-6 text-[18px] [filter:drop-shadow(0_2px_10px_rgba(0,0,0,0.8))]">
          The proof
        </p>
        <p className="mt-1.5 text-[13px] font-semibold text-[var(--dim)]">
          The Moon landings happened and the Earth is round — here's the
          proof, one line at a time. The Mission Control pup also radios
          these in above the board as you play:
        </p>
        <FactFamilyList familyTag="Moon landing" />
        <FactFamilyList familyTag="Round Earth" />
        <FactFamilyList familyTag="Oblate Earth" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close how to play"
          className="space-primary font-display mt-5 w-full rounded-full px-4 py-3.5 text-[19px]"
        >
          Got it
        </button>
        <p className="mt-3 text-center text-xs font-black tracking-wide text-[#e8c766] uppercase">
          <img src={sgtAvatar} alt="" aria-hidden="true" className="mr-1.5 inline-block h-3.5 w-3.5 rounded-full object-cover align-[-2px] ring-1 ring-[#e8c766]/60" />
          Free game from SGT Ecosystems · saturngoldtycoon.com
        </p>
      </div>
    </div>
  );
}
