// =====================================================================
// WORDS — who hires you, what they say, and what the crowd yells
// =====================================================================
// A scene has up to three choices, and the client wants one answer for each:
//   who   the star
//   how   the way they play it
//   what  the special effect
// The client hardly ever says it straight. plain clues are for the start of the
// game. sly clues come later. Every clue has to fit one answer and no other.
// good and bad are what somebody in the crowd yells about your choice.
export const ROWS = {
  how: { title: "How", from: 1 }, // from: the first level that asks for it
  who: { title: "Star", from: 3 },
  what: { title: "Effect", from: 5 },
};
export const CHOICES = {
  how: {
    loud: {
      name: "Loud",
      plain: [
        "I want them to hear it in the parking lot.",
        "Bigger! Wake up the neighbors.",
        "If nobody covers their ears, I'm not paying.",
      ],
      sly: [
        "My grandfather's coming. He lost his hearing aid.",
        "There's a train behind this building. Beat the train.",
        "The last one put my wife to sleep.",
      ],
      good: ["TURN IT UP!", "I felt that in my teeth!"],
      bad: ["Too loud!", "Can they shout somewhere else?"],
    },
    funny: {
      name: "Funny",
      plain: [
        "I want them laughing so hard it's a problem.",
        "Make it stupid. The good kind.",
        "Somebody should fall down. On purpose.",
      ],
      sly: [
        "My accountant's in row two. I've never seen his teeth.",
        "They just came from a funeral. Fix their faces.",
        "I wrote it as a tragedy. Nobody takes it seriously. Go with that.",
      ],
      good: ["HA! Do it again!", "I spit out my soda!"],
      bad: ["Is this a joke?", "Why is it being silly?"],
    },
    tender: {
      name: "Tender",
      plain: [
        "I want them to cry and call their moms.",
        "Soft. Like a hand on your shoulder.",
        "It's a love scene. Keep it sweet.",
      ],
      sly: [
        "I ordered four hundred boxes of tissues.",
        "It's my anniversary and I forgot. This has to say it for me.",
        "A guy in row one has a ring in his pocket. Help him out.",
      ],
      good: ["I'm not crying. You are.", "Awww."],
      bad: ["Too mushy!", "Zzzzz."],
    },
    scary: {
      name: "Scary",
      plain: [
        "I want them to sleep with the lights on.",
        "Make them check under the bed.",
        "I want one good scream from every seat.",
      ],
      sly: [
        "We sold popcorn in big buckets. I want it in the air.",
        "The last director won't go in the basement anymore. Use that.",
        "Tonight nobody walks home alone.",
      ],
      good: ["I can't look! Don't stop!", "AAAAH! Great!"],
      bad: ["I brought my kid to this!", "Why is it creepy?"],
    },
  },
  who: {
    harrison: {
      name: "Harrison",
      plain: ["Get me the big one in the tie.", "I want the one who looks like he'd fire me."],
      sly: [
        "The part's a judge. Somebody with a pension.",
        "He has to look like he read the contract.",
        "I need jowls.",
      ],
      good: ["He's so serious!", "I'd let him do my taxes!"],
      bad: ["Lose the suit!", "Who let the banker in?"],
    },
    dusty: {
      name: "Dusty",
      plain: ["Get me the fluffy one with the helmet.", "I want somebody who's been to space."],
      sly: [
        "The insurance only covers somebody in a helmet.",
        "The part's a pilot. A short one.",
        "Somebody who's good with a lot of buttons.",
      ],
      good: ["Go, space puppy!", "He's so brave!"],
      bad: ["Why's there an astronaut?", "Wrong planet, buddy!"],
    },
    cody: {
      name: "Cody",
      plain: ["Get me the tiny one with the ears.", "I want the one who brings his own popcorn."],
      sly: [
        "The part's an angel. Allegedly.",
        "I can't afford a big star. Get me the smallest one.",
        "Hide the snacks before he gets here.",
      ],
      good: ["Look at those ears!", "I love the little one!"],
      bad: ["I can't even see him!", "He's eating the props!"],
    },
    curia: {
      name: "Curia",
      plain: ["Get me the lady with the sunglasses.", "I want the sorceress."],
      sly: [
        "No paws this time. I'm allergic.",
        "The part's a nurse with a secret.",
        "Somebody who can make the lights flicker just by looking at them.",
      ],
      good: ["Who IS she?", "She just looked at me!"],
      bad: ["Where are the dogs?", "I came here for a dog!"],
    },
  },
  what: {
    fog: {
      name: "Fog",
      plain: ["I want to lose my shoes in the mist.", "More smoke. I paid for the machine."],
      sly: [
        "I don't want to see anybody's feet.",
        "The floor's ugly. Hide it.",
        "It's four in the morning, down by the docks.",
      ],
      good: ["Ooooh, misty!", "Where'd the floor go?"],
      bad: ["I can't see through this fog!", "*cough* *cough*"],
    },
    confetti: {
      name: "Confetti",
      plain: ["Throw paper at it. All the colors.", "I want to find bits of paper in my coat for a year."],
      sly: [
        "Make it look like midnight on New Year's.",
        "Somebody just won something. Something big.",
        "I already paid the cleaning crew. Give them a reason.",
      ],
      good: ["It's a party!", "I got some in my hair!"],
      bad: ["What are we celebrating?", "There's paper in my drink!"],
    },
    fire: {
      name: "Fire",
      plain: ["Set something on fire. A little.", "I want flames on both sides."],
      sly: [
        "I moved the fire marshal to the lobby.",
        "It's freezing in row one. Do something about it.",
        "I told the kids to bring marshmallows.",
      ],
      good: ["BURN IT!", "Toasty!"],
      bad: ["Is that safe?", "My eyebrows!"],
    },
    rain: {
      name: "Rain",
      plain: ["Make it pour. Real water.", "I want everybody up there soaked."],
      sly: [
        "I bought row one ponchos.",
        "He just got dumped. Think about the weather.",
        "The plants up there need it anyway.",
      ],
      good: ["I'm soaked! I love it!", "Look at it come down!"],
      bad: ["Who left the water on?", "My shoes are wet!"],
    },
  },
};
// What they say right before they change their mind.
export const CHANGES = [
  "Stop. I had a thought.",
  "Scrap that.",
  "Hang on. New idea.",
  "My mother just called. She has notes.",
  "I looked at the room. Forget what I said.",
  "I slept on it. Just now.",
];
// ...and what they say when everything's right.
export const HAPPY = [
  "That's it. THAT'S it!",
  "Nobody move. Keep going.",
  "I'm a genius for hiring you.",
  "Keep rolling!",
];
export const GRUMPY = [
  "That's not what I said.",
  "Did you hear me?",
  "I could've hired my cousin.",
  "Who told you to do that?",
];

// Every place has its own client. They're all Ronald. Nobody brings it up.
export const PLACES = [
  {
    name: "The Little Theater",
    client: "Gus",
    job: "Owns the building",
    face: "me-angry",
    hello: "It's my building. I get a say.",
  },
  {
    name: "The Sound Stage",
    client: "Marty",
    job: "Producer",
    face: "me-smug",
    hello: "We're six weeks late. No pressure.",
  },
  {
    name: "The Film Set",
    client: "Ned",
    job: "Writer",
    face: "me-sleep",
    hello: "I rewrote it last night. All of it.",
  },
  {
    name: "The Rap Video",
    client: "Lil Invoice",
    job: "Rapper",
    face: "me-gamer",
    hello: "I got the car for two hours.",
  },
  {
    name: "The Music Hall",
    client: "The Maestro",
    job: "Conductor",
    face: "me-dizzy",
    hello: "I hear it in my head. It won't stop.",
  },
  {
    name: "Premiere Night",
    client: "Big Saul",
    job: "Runs the festival",
    face: "me-hype",
    hello: "Everybody who's anybody is here. And my dentist.",
  },
];
// The name of tonight's show is one from each.
export const TITLES = [
  [
    "The Last",
    "Return of the",
    "Midnight",
    "A Very Small",
    "Who Stole the",
    "Beyond the",
    "Kiss Me,",
    "Seven Days of",
    "Nobody Likes the",
    "Forever",
  ],
  [
    "Sandwich",
    "Elevator",
    "Mustache",
    "Tuesday",
    "Landlord",
    "Submarine",
    "Divorce",
    "Pickle",
    "Ghost",
    "Parking Lot",
    "Dentist",
    "Accordion",
  ],
];
export const REVIEWS = {
  great: [
    "I stood up. I don't stand up.",
    "Five stars. I only had four. I borrowed one.",
    "I've forgotten my own kids' names.",
  ],
  fine: ["I've paid more for worse.", "It had a start, a middle and a parking problem.", "My date liked it."],
};
// Sometimes the client says nothing about How. Then look at who bought the tickets.
export const CROWDS = {
  loud: [
    "Night shift workers. Half of them are asleep.",
    "A whole bus of grandpas.",
    "Forty teenagers with their headphones in.",
  ],
  funny: ["Tax lawyers, in April.", "People who missed their flight.", "A team that just lost by fifty."],
  tender: [
    "Newlyweds. All of them.",
    "Parents who just dropped a kid off at college.",
    "People who had to leave their dog at home.",
  ],
  scary: ["Teenagers on a dare.", "The Haunted House Club.", "Four guys who said nothing scares them."],
};
export const ASK_THE_CROWD = [
  "How do you play it? Look who's out there.",
  "You can see who bought tickets. Play to them.",
];
// ...and sometimes they don't know. Then the crowd tells you.
export const NO_IDEA = {
  how: "How they play it? I'll know it when I see it.",
  who: "Who's in it? Surprise me.",
  what: "The effect? Something. Ask the crowd.",
};
