// Builds the numbered questions (1–TOTAL). Each number always maps to the same question.
// Hand-written questions come first; templated ones fill the rest. A seeded
// shuffle spreads them out, then a few anchor numbers are pinned.

export const TOTAL = 500; // keep in sync with MAX_NUMBER in app/lib/people.ts

export type Question = { number: number; text: string; kind: "personal" | "chi"; spotlight: boolean };

const HANDWRITTEN: string[] = [
  "What's a smell that takes you home?",
  "What was your very first job?",
  "What song do you know every word to?",
  "What's the last thing that made you laugh out loud?",
  "What did you want to be when you were seven?",
  "What's a food you could eat every single day?",
  "What's a small thing that makes your day better?",
  "Where's a place you felt completely at peace?",
  "What's a skill you're quietly proud of?",
  "What's the best advice you ever ignored?",
  "What's your go-to karaoke song?",
  "What's a word you love the sound of?",
  "What's the most useless talent you have?",
  "What's a book you keep coming back to?",
  "What's a tradition from your family you still keep?",
  "What's something you believed as a kid that wasn't true?",
  "What's your comfort movie?",
  "What's a city you'd move to tomorrow?",
  "What's the best meal you've had on a trip?",
  "What's a hobby you dropped and miss?",
  "What's the kindest thing a stranger did for you?",
  "What do you always pack, no matter where you go?",
  "What's your favorite sound in the morning?",
  "What's a game you were unbeatable at?",
  "What's on your desk right now that shouldn't be?",
  "What's a color that feels like you?",
  "What's the first concert you went to?",
  "What would your perfect Sunday look like?",
  "What's a snack that's always in your bag?",
  "What's the weirdest thing you've eaten?",
  "Who taught you something you use every day?",
  "What's a phrase your grandparents used to say?",
  "What's a small rebellion you're proud of?",
  "What's a sound that instantly relaxes you?",
  "What's a plant you've kept alive the longest?",
  "What's your favorite season and why?",
  "What's a movie line you quote too often?",
  "What's something you can't throw away?",
  "What's the best gift you ever got?",
  "What's your favorite way to waste an afternoon?",
  "What's the last thing you learned just for fun?",
  "What's an app you'd delete if you could?",
  "What's your favorite street in the world?",
  "What's a question you wish people asked you more?",
  "What do you do when you can't sleep?",
  "What's a recipe you know by heart?",
  "What's the bravest thing you've done this year?",
  "What's a TV show you'd recommend to anyone?",
  "What's a place from your childhood you'd revisit?",
  "What's an object you'd save in a fire?",
  "What's your favorite thing about where you live?",
  "What's a habit you picked up from a friend?",
  "What's a language you wish you spoke?",
  "What's the best view you've ever seen?",
  "What's a song that reminds you of summer?",
  "What's a dish you make to impress people?",
  "What's a rule you always break?",
  "What's your earliest memory?",
  "What's a fictional place you'd live in?",
  "What's the best compliment you've received?",
  "What's your favorite thing to cook for others?",
  "What's an animal you'd like to be for a day?",
  "What's the strangest job you've heard of?",
  "What's a word you always misspell?",
  "What makes you lose track of time?",
  "What's a thing you're weirdly good at remembering?",
  "What's a sport you'd love to be great at?",
  "What's your favorite late-night food?",
  "What's a piece of clothing you've had forever?",
  "What's a trip that changed you?",
  "What's a podcast you'd recommend?",
  "What's a tiny joy from this week?",
  "What's something you're looking forward to?",
  "What's the best teacher you ever had like?",
  "What's your favorite smell in a kitchen?",
  "What was your nickname growing up?",
  "What's a place you always get lost in?",
  "What do you collect, or used to?",
  "What's a fear you got over?",
  "What's the best part of your morning?",
  "What's a sound from your childhood home?",
  "What's your favorite thing to do on a train?",
  "What's a dessert worth traveling for?",
  "What's the first website you remember visiting?",
  "What's a band you'd bring back together?",
  "What's your favorite rainy-day activity?",
  "What's a decision you're glad you made?",
];

const CHI: string[] = [
  "Your first CHI memory?",
  "What's a paper that changed how you think?",
  "Which talk are you most excited about this week?",
  "What's a tool you can't do research without?",
  "What's the best piece of design you've touched today?",
  "What's an HCI idea you think is overrated?",
  "What's an HCI idea you think is underrated?",
  "What did you learn from your first user study?",
  "What would you build with unlimited funding?",
  "What's your favorite button in the world?",
  "What's the best error message you've seen?",
  "Who should everyone here meet?",
  "What's a door you always push instead of pull?",
  "What's the most human thing a computer did for you?",
  "What would you tell yourself at your first CHI?",
  "What's your favorite thing about Pittsburgh so far?",
  "What's a research question that keeps you up at night?",
  "What's one interface you'd delete from the world?",
  "What's the best coffee spot near the venue?",
  "What made you fall in love with HCI?",
  "What's a demo you'll remember from this week?",
  "What's an accessibility fix everyone should make?",
  "What's your favorite prototype material?",
  "What's a method you wish more people used?",
  "Which keyboard shortcut would you defend to the end?",
  "What's an app you've used for over ten years?",
  "What's the strangest participant quote you've heard?",
  "What's a sticky note you still remember?",
  "What's one thing CHI should try next year?",
];

const SUBJECTS = [
  "smell", "song", "snack", "breakfast", "book", "movie", "app", "word", "sound", "color",
  "place", "city", "board game", "toy", "kitchen tool", "habit", "hobby", "morning ritual", "podcast", "houseplant",
  "animal", "dessert", "drink", "holiday tradition", "piece of advice", "website", "gadget", "font", "keyboard shortcut", "TV show",
  "album", "poem", "painting", "building", "street", "coffee order", "souvenir", "piece of clothing", "sport", "dance move",
  "joke", "saying", "recipe", "fruit", "vegetable", "spice", "weekend plan", "cartoon", "video game", "photo",
  "museum", "park", "road trip", "sandwich", "soup", "notebook", "pen", "bookstore", "market", "bakery item",
  "playlist", "musical instrument", "lullaby", "card game", "street food", "family dish", "candy", "tea", "festival", "superpower",
  "smartphone feature", "emoji", "ringtone", "café", "library", "train ride", "beach", "mountain", "garden", "neighborhood",
  "midnight snack", "school subject", "childhood show", "theme song", "magazine", "comic", "toolbox item", "chair", "lamp", "mug",
  "scarf", "pair of shoes", "bag", "game show", "documentary", "art supply", "puzzle", "fairy tale", "constellation", "bird",
];

const FRAMES = [
  "What's {a} {x} that takes you home?",
  "What's {a} {x} you'd recommend to a stranger?",
  "What's {a} {x} you loved as a kid?",
  "What's {a} {x} you secretly enjoy?",
  "What's the best {x} you discovered this year?",
  "What's {a} {x} that always cheers you up?",
  "What's {a} {x} you'd bring to a desert island?",
  "What's {a} {x} that reminds you of someone you love?",
  "What's {a} {x} you changed your mind about?",
  "What's {a} {x} you'd put in a time capsule?",
  "What's {a} {x} you associate with your hometown?",
  "What's an underrated {x}?",
  "What's {a} {x} you'd never give up?",
  "What's {a} {x} that describes your week so far?",
  "What's {a} {x} you found by accident?",
  "What's {a} {x} that makes you nostalgic?",
  "What's {a} {x} you could talk about for an hour?",
  "What's {a} {x} you wish more people knew about?",
  "What's {a} {x} that changed how you think?",
  "What's the most memorable {x} from your travels?",
  "What's {a} {x} you'd share with this whole hallway?",
  "What's your all-time favorite {x}?",
  "What's {a} {x} your best friend would pick for you?",
  "What's {a} {x} you'd love to try this year?",
  "What's {a} {x} that feels like a hug?",
  "What's {a} {x} that sums up your field?",
  "What's {a} {x} from your grandparents' house?",
  "What's {a} {x} you'd teach a robot to love?",
  "What's {a} {x} that makes you think of rain?",
  "What's {a} {x} you'd pick for a first date?",
  "What's {a} {x} that gets you through deadlines?",
  "What's {a} {x} you'd name a pet after?",
];

const article = (x: string) => (/^[aeiou]/i.test(x) ? "an" : "a");

// Small deterministic PRNG so every rebuild gives identical numbering.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Numbers pinned to specific questions. These also form the shared
// "question of the hour" rotation (one per hour, cycling), shown on every screen.
export const PINNED: Record<number, { text: string; kind: Question["kind"] }> = {
  7: { text: "Your first CHI memory?", kind: "chi" },
  15: { text: "What did you want to be when you were seven?", kind: "personal" },
  42: { text: "What's a smell that takes you home?", kind: "personal" },
  64: { text: "What made you fall in love with HCI?", kind: "chi" },
  88: { text: "What's a small thing that makes your day better?", kind: "personal" },
  128: { text: "What's the best conversation you've had this week?", kind: "chi" },
  300: { text: "What song do you know every word to?", kind: "personal" },
  256: { text: "What's your go-to karaoke song?", kind: "personal" },
  77: { text: "What's the kindest thing a stranger did for you?", kind: "personal" },
  100: { text: "What was your very first job?", kind: "personal" },
  150: { text: "What's a food you could eat every single day?", kind: "personal" },
  27: { text: "What would you tell yourself at your first CHI?", kind: "chi" },
};

export function buildQuestions(): Question[] {
  const rand = mulberry32(2027);
  const pinnedTexts = new Set(Object.values(PINNED).map((p) => p.text));
  const seen = new Set<string>(pinnedTexts);
  const pool: { text: string; kind: Question["kind"] }[] = [];
  const push = (text: string, kind: Question["kind"]) => {
    if (seen.has(text)) return;
    seen.add(text);
    pool.push({ text, kind });
  };

  HANDWRITTEN.forEach((t) => push(t, "personal"));
  CHI.forEach((t) => push(t, "chi"));

  const templated: string[] = [];
  for (const f of FRAMES)
    for (const x of SUBJECTS) templated.push(f.replace("{a}", article(x)).replace("{x}", x));
  // Shuffle templated so the fill isn't grouped by frame.
  for (let i = templated.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [templated[i], templated[j]] = [templated[j], templated[i]];
  }
  const pinnedCount = Object.keys(PINNED).length;
  for (const t of templated) {
    if (pool.length >= TOTAL - pinnedCount) break;
    push(t, "personal");
  }
  if (pool.length < TOTAL - pinnedCount) throw new Error(`Only ${pool.length} questions`);

  // Shuffle whole pool so hand-written questions are spread across 1–TOTAL.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const out: Question[] = [];
  let k = 0;
  for (let n = 1; n <= TOTAL; n++) {
    const pinned = PINNED[n];
    const p = pinned ?? pool[k++];
    out.push({ number: n, text: p.text, kind: p.kind, spotlight: Boolean(pinned) });
  }
  return out;
}
