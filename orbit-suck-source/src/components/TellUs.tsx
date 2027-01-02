// The link to the feedback form on the website. The form already knows
// which game and which level. It opens beside the game, so nobody loses their place.

export function TellUs({ level }: { level?: number }) {
  const about = new URLSearchParams({ game: "Orbit Suck", ...(level ? { level: String(level) } : {}) });
  return (
    <a
      href={`../../help.html?${about}#tell-us`}
      target="_blank"
      rel="noopener"
      className="mt-3 inline-grid min-h-11 place-items-center px-3 text-[15px] font-bold text-[#f3d98b] underline underline-offset-4"
    >
      Found a bug? Got an idea? Tell us.
    </a>
  );
}
