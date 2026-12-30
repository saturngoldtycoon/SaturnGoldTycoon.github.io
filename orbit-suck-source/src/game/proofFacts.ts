// =====================================================================
// PROOF FACTS — the Mission Control transmissions
// =====================================================================
//
// Short verified one-liners that prove the Apollo landings happened
// AND that the Earth is round — beyond a reasonable doubt (Ronald,
// 2026-12-29). During play, the Mission Control pup radios one of
// these in at random, triggered by game moments (a planet entering
// the portal, a clear or chain, a level-up, a gold Saturn), in the
// reserved Mission Control strip at the bottom of the screen. The
// full list is also printed in the Help screen.
//
// Each fact has a "tag" — which family it belongs to — so the strip
// and the Help screen can label it: "Moon landing", "Round Earth",
// or "Oblate Earth" (the Earth is round but bulging slightly at the
// equator, which is its own kind of proof).

export const PROOF_FACTS = [
  { tag: "Moon landing", text: "Lasers still bounce off mirror panels Apollo crews left on the Moon — observatories measure the Earth-Moon distance with them today." },
  { tag: "Moon landing", text: "Apollo brought back 842 pounds of moon rocks, studied by scientists worldwide; their ages and impact glass match no Earth rock." },
  { tag: "Moon landing", text: "NASA's Lunar Reconnaissance Orbiter has photographed the landing sites: lander bases, rover tracks and astronaut footpaths are still visible." },
  { tag: "Moon landing", text: "The Soviet Union tracked Apollo all the way and congratulated NASA — America's rival confirmed it." },
  { tag: "Moon landing", text: "Australia's Parkes and Honeysuckle Creek dishes received Apollo 11's TV signal from the Moon and relayed it to the world." },
  { tag: "Moon landing", text: "Japan's Kaguya and India's Chandrayaan orbiters also imaged Apollo landing sites and hardware." },
  { tag: "Moon landing", text: "Faking it was beyond 1969 film tech — the footage would have needed technology that did not exist yet." },
  { tag: "Moon landing", text: "Twelve astronauts walked on the Moon across six landings, 1969–1972, in front of hundreds of thousands of witnesses who built and watched the program." },
  { tag: "Moon landing", text: "Apollo 15's Dave Scott dropped a hammer and a feather on live TV — they hit the dust together, just as Galileo predicted in a vacuum." },
  { tag: "Moon landing", text: "The dust at the landing sites has no weathering: footprints from 1969 sit there unchanged today." },
  { tag: "Moon landing", text: "Ham radio operators and independent observatories listened in on Apollo transmissions coming from the Moon's direction." },
  { tag: "Moon landing", text: "Britain's Jodrell Bank observatory tracked Apollo 11 independently — nobody had to take NASA's word for it." },
  { tag: "Moon landing", text: "Apollo 12 landed within walking distance of the Surveyor 3 probe sent two years earlier, and the crew brought pieces of it home." },
  { tag: "Moon landing", text: "Around 400,000 people worked on Apollo. A secret that size could not have stayed secret." },
  { tag: "Moon landing", text: "Every Apollo mission left experiments behind that radioed real data back to Earth for years." },
  { tag: "Round Earth", text: "Ships vanish hull-first over the horizon, mast last — impossible on a flat surface." },
  { tag: "Round Earth", text: "Earth's shadow on the Moon during every lunar eclipse is always round, from every angle." },
  { tag: "Round Earth", text: "The Moon and Sun look upside down from Australia compared with America — the sky flips because the planet is a ball." },
  { tag: "Round Earth", text: "Different stars are visible from the northern and southern hemispheres; the Southern Cross never shows from Ohio." },
  { tag: "Round Earth", text: "Time zones: when it is noon in Ohio it is already past midnight in Tokyo, because the turning Earth faces the Sun in turns." },
  { tag: "Round Earth", text: "Apollo 8's Earthrise photo and Apollo 17's Blue Marble show the whole Earth as a round ball, seen with human eyes." },
  { tag: "Round Earth", text: "Airliners fly great-circle routes that only make sense on a globe — and their flight times match it." },
  { tag: "Round Earth", text: "Eratosthenes measured Earth's curve around 240 BC with two sticks and their shadows, and got its size nearly right." },
  { tag: "Round Earth", text: "Foucault's pendulum knocks over pegs in a circle as the day passes — you can watch the Earth turn under it." },
  { tag: "Round Earth", text: "Circumnavigators have sailed and flown all the way around the Earth and come home from the other side, in every direction." },
  { tag: "Round Earth", text: "When a lunar eclipse happens, every country watching sees the same round shadow at the same time." },
  { tag: "Round Earth", text: "You can watch the International Space Station cross the sky on the schedule NASA publishes — it is exactly where the globe model says it will be." },
  { tag: "Round Earth", text: "Pilots and sailors navigate by the globe: their charts, times and fuel all match it, every single day." },
  { tag: "Oblate Earth", text: "Earth is an oblate spheroid: about 7,926 miles wide at the equator but only about 7,900 miles pole to pole — it bulges in the middle." },
  { tag: "Oblate Earth", text: "You weigh slightly less at the equator than at the poles, because the bulge puts you farther from Earth's centre." },
  { tag: "Oblate Earth", text: "Satellites' orbits slowly twist because of the equatorial bulge — engineers have to plan for it, and it works exactly as the math says." },
  { tag: "Oblate Earth", text: "Because of the bulge, Ecuador's Chimborazo is farther from Earth's centre than the top of Everest." },
  { tag: "Oblate Earth", text: "Precision scales are calibrated for the local gravity where they'll be used — gravity really does change from pole to equator." },
  { tag: "Oblate Earth", text: "Newton predicted the bulge in 1687 from physics alone, and expeditions measured it decades later." },
] as const;
