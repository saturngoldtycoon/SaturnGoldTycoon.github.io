// =====================================================================
// LESSON BUBBLE — Dusty tells you how to play, right on the board
// =====================================================================
// It sits at the bottom of the lanes. Planets stack from the top, so
// there is room there. You can tap right through it.
// What he says is in game/lessons.ts.
import dusty from "../assets/brand/dusty.webp";

export function LessonBubble({ text }: { text: string }) {
  return (
    <div role="status" className="lesson-pop pointer-events-none absolute inset-x-1 bottom-9 z-10 flex items-center gap-1">
      <img src={dusty} alt="Dusty" className="h-24 w-24 shrink-0 object-contain" />
      <p className="rounded-2xl rounded-bl-none bg-white px-4 py-3 text-[17px] leading-snug font-bold text-[#2a1048] shadow-[0_5px_0_rgba(0,0,0,.45)]">{text}</p>
    </div>
  );
}
