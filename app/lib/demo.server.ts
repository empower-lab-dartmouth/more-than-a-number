// Demo mode: simulated attendees answering, so the screens feel alive in a demo.
// Turn it on with DEMO=1. Open screens ping /api/demo every few seconds; the server
// adds at most one fake answer per DEMO_EVERY_SECONDS no matter how many screens are open.
// Fake rows (and the seed data) are flagged `demo` and cleared after DEMO_KEEP_MINUTES. Real answers still show up live.
import { currentSpotlight, sql } from "./db.server";
import { COLORS, TAGS } from "./people";

export const DEMO = process.env.DEMO === "1" || process.env.DEMO === "true";
const EVERY = Math.max(2, Number(process.env.DEMO_EVERY_SECONDS) || 8);
/** Fake (demo + seed) answers older than this are deleted... */
const KEEP_MINUTES = Math.max(1, Number(process.env.DEMO_KEEP_MINUTES) || 30);
/** ...except the newest few per number, so no question ever looks empty. */
const KEEP_PER_NUMBER = 4;

const NAMES = [
  "Ana", "Ben", "Chloé", "Dev", "Emeka", "Freya", "Gabriel", "Hana", "Ivan", "Jade",
  "Kofi", "Lucía", "Mateo", "Noor", "Oskar", "Pia", "Quinn", "Ravi", "Sofia", "Tariq",
  "Uma", "Victor", "Wen", "Ximena", "Yusuf", "Zara", "Amara", "Bruno", "Celine", "Dmitri",
  "Elif", "Hiro", "Isla", "Joon", "Leila", "Marco", "Nia", "Paulo", "Sana", "Tomás",
];

// Answers for the pinned numbers (the question-of-the-hour rotation).
const BANK: Record<number, string[]> = {
  7: [
    "Presenting to six people and my advisor", "The coffee line at CHI 2019", "Crying at a keynote, happily",
    "Got lost in the convention center for an hour", "Met my co-author at a poster", "Free t-shirt, still wear it",
    "A demo that only worked on the last try", "Dancing at the reception",
  ],
  15: [
    "An astronaut, obviously", "A marine biologist", "A train driver", "A chef with my own show",
    "A detective", "A professional skateboarder", "A vet for horses", "The person who names paint colors",
  ],
  27: [
    "Talk to people, not just slides", "Skip a session and walk the demos", "Bring a phone charger",
    "Everyone is nervous, not just you", "Ask the question, it's not dumb", "Wear comfy shoes",
    "Say hi to the authors you cite", "Sleep is part of the program",
  ],
  42: [
    "Rain on hot pavement", "My mom's jollof rice", "Lavender in the hallway", "Cut grass on Saturday",
    "Diesel at the ferry dock", "Cinnamon and oranges", "Fresh tortillas", "Sea salt and sunscreen",
    "Garlic in olive oil", "The bus station in winter",
  ],
  64: [
    "A terrible ATM interface", "My first usability test", "A class with an amazing teacher",
    "Watching my grandma use a phone", "Designing a game mod", "Accessibility work at my first job",
    "Reading The Design of Everyday Things", "Fixing my school's website",
  ],
  77: [
    "Paid for my bus when my card failed", "Returned my lost wallet with a note", "Walked me to my gate",
    "Shared an umbrella for six blocks", "Fixed my bike tire on the road", "Gave me their seat on a train",
    "Translated for me at a pharmacy", "Lent me a laptop charger for a talk",
  ],
  88: [
    "The first sip of coffee", "A dog that says hi", "Clean sheets", "A good playlist on shuffle",
    "Someone saying my name right", "Morning light in the kitchen", "A text from my sister", "Green lights all the way",
  ],
  100: [
    "Lifeguard at a city pool", "Scooping ice cream", "Bagging groceries", "Paper route at 5am",
    "Tutoring math", "Camp counselor", "Dishwasher at a diner", "Fixing computers for neighbors",
  ],
  128: [
    "Two hours with a stranger on a train", "Lunch with a first-timer", "My kid explaining Minecraft",
    "A long call with my best friend", "Debating ethics at the poster session", "Hallway chat that became a project",
    "My grandpa's stories about the farm", "Coffee with a student from Ghana",
  ],
  150: [
    "Rice and beans", "Pho", "Avocado toast, no shame", "Mangoes", "Dumplings", "Thieboudienne",
    "Ramen", "Fresh bread and butter", "Tacos al pastor",
  ],
  256: [
    "Bohemian Rhapsody, all parts", "Dancing Queen", "I Will Survive", "Don't Stop Believin'",
    "Total Eclipse of the Heart", "Wonderwall, sorry", "Purple Rain", "Africa by Toto",
  ],
  300: [
    "Hey Ya!", "Mr. Brightside", "Bohemian Rhapsody", "Single Ladies", "Lose Yourself",
    "Everything from Hamilton", "Juicy", "Torn by Natalie Imbruglia",
  ],
};
const BANK_NUMBERS = Object.keys(BANK).map(Number);

const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

let lastPrune = 0;

/** Maybe add one simulated answer. Returns the new answer id, or null if it wasn't time yet. */
export async function demoTick(screenId: string) {
  if (!DEMO) return null;

  const spotlight = await currentSpotlight();
  // Half go to the question of the hour so its grid keeps changing.
  const number = Math.random() < 0.5 && BANK[spotlight.number] ? spotlight.number : pick(BANK_NUMBERS);

  // Mostly the screen that asked (so its live feed moves), sometimes another location.
  let target = screenId;
  if (Math.random() < 0.3) {
    const others = (await sql.query(`SELECT id FROM screens WHERE id <> $1`, [screenId])) as { id: string }[];
    if (others.length) target = pick(others).id;
  }

  // Avoid repeating what's already showing for this number.
  const recent = (await sql.query(
    `SELECT text FROM answers WHERE number = $1 ORDER BY created_at DESC LIMIT 6`,
    [number],
  )) as { text: string }[];
  const used = new Set(recent.map((r) => r.text));
  const fresh = BANK[number].filter((t) => !used.has(t));
  const text = pick(fresh.length ? fresh : BANK[number]);

  const rows = await sql.query(
    `WITH gate AS (
       SELECT 1 WHERE NOT EXISTS (
         SELECT 1 FROM answers WHERE demo AND created_at > now() - make_interval(secs => $7)
       )
     ),
     p AS (
       INSERT INTO participants (first_name, tag, color, demo)
       SELECT $1, $2, $3, true FROM gate RETURNING id
     )
     INSERT INTO answers (participant_id, number, text, screen_id, demo)
     SELECT p.id, $4, $5, $6, true FROM p RETURNING id`,
    [Math.random() < 0.1 ? null : pick(NAMES), pick(TAGS).id, pick(COLORS), number, text, target, EVERY],
  );

  if (Date.now() - lastPrune > 60_000) {
    lastPrune = Date.now();
    await pruneDemo();
  }

  return (rows[0]?.id as string | undefined) ?? null;
}

/** Clear old fake answers (never real ones), keeping the newest few per number. */
export async function pruneDemo() {
  await sql.query(
    `DELETE FROM answers WHERE demo
       AND created_at < now() - make_interval(mins => $1)
       AND id NOT IN (
         SELECT id FROM (
           SELECT id, row_number() OVER (PARTITION BY number ORDER BY created_at DESC) AS rn
           FROM answers WHERE NOT hidden
         ) ranked WHERE rn <= $2
       )`,
    [KEEP_MINUTES, KEEP_PER_NUMBER],
  );
  await sql.query(
    `DELETE FROM participants p WHERE demo
       AND NOT EXISTS (SELECT 1 FROM answers a WHERE a.participant_id = p.id)`,
  );
}
