// Seeds questions, screens and sample answers so screens never look empty.
// Run: node --env-file=.env scripts/seed.ts   (add --reset to wipe answers first)
import { neon } from "@neondatabase/serverless";
import { buildQuestions } from "./questions.ts";

const sql = neon(process.env.DATABASE_URL!);
const reset = process.argv.includes("--reset");

const questions = buildQuestions();
await sql.query(
  `INSERT INTO questions (number, text, kind, spotlight)
   SELECT * FROM unnest($1::int[], $2::text[], $3::text[], $4::bool[])
   ON CONFLICT (number) DO UPDATE SET text = EXCLUDED.text, kind = EXCLUDED.kind, spotlight = EXCLUDED.spotlight`,
  [
    questions.map((q) => q.number),
    questions.map((q) => q.text),
    questions.map((q) => q.kind),
    questions.map((q) => q.spotlight),
  ],
);
console.log(`questions: ${questions.length}`);

await sql.query(
  `INSERT INTO screens (id, name, spotlight_number) VALUES
   ('hall-b', 'Hall B', 42), ('foyer', 'Main Foyer', 7)
   ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, spotlight_number = EXCLUDED.spotlight_number`,
);

if (reset) {
  await sql.query(`DELETE FROM answers`);
  await sql.query(`DELETE FROM participants`);
}

const existing = await sql.query(`SELECT count(*)::int AS n FROM answers`);
if (existing[0].n > 0) {
  console.log(`answers already present (${existing[0].n}); pass --reset to reseed`);
  process.exit(0);
}

type P = [name: string | null, tag: string, color: string];
const people: P[] = [
  ["Maya", "first-timer", "coral"],
  ["Diego", "student", "blue"],
  ["Aiko", "academia", "yellow"],
  ["Sam", "industry", "green"],
  ["Priya", "veteran", "purple"],
  ["Jonas", "academia", "coral"],
  ["Lena", "student", "green"],
  ["Kwame", "industry", "blue"],
  [null, "first-timer", "yellow"],
  ["Rosa", "veteran", "purple"],
  ["Theo", "student", "coral"],
  ["Nadia", "industry", "yellow"],
  ["Omar", "academia", "blue"],
  ["Ines", "first-timer", "green"],
  ["Wei", "veteran", "purple"],
  ["Fatou", "student", "coral"],
];
const ids = await sql.query(
  `INSERT INTO participants (first_name, tag, color, demo)
   SELECT *, true FROM unnest($1::text[], $2::text[], $3::text[]) RETURNING id`,
  [people.map((p) => p[0]), people.map((p) => p[1]), people.map((p) => p[2])],
);
const pid = (i: number) => ids[i % ids.length].id as string;

// [personIndex, number, text, screen, minutesAgo]
const answers: [number, number, string, string, number][] = [
  // Spotlight #42 at Hall B
  [0, 42, "Cardamom in my grandmother's chai", "hall-b", 95],
  [1, 42, "Wet asphalt after a summer storm", "hall-b", 80],
  [2, 42, "Tatami mats and green tea", "hall-b", 71],
  [3, 42, "Sunscreen and chlorine", "hall-b", 64],
  [4, 42, "Woodsmoke in October", "hall-b", 52],
  [5, 42, "Fresh bread from the corner bakery", "hall-b", 47],
  [6, 42, "Pine needles and cold air", "hall-b", 39],
  [7, 42, "Jollof rice on a Sunday", "hall-b", 33],
  [9, 42, "Old books in my dad's study", "hall-b", 21],
  // Spotlight #7 at Foyer
  [4, 7, "Getting lost looking for room 401 in 2009", "foyer", 90],
  [9, 7, "A stranger fixed my poster with chewing gum", "foyer", 70],
  [14, 7, "Crying (happily) at my first accepted paper", "foyer", 50],
  [12, 7, "Dancing at the reception with my advisor", "foyer", 30],
  [2, 7, "Presenting to six people and a janitor", "foyer", 18],
  // A few answers for every question in the hourly rotation, so any hour looks alive
  [8, 15, "An astronaut, then a librarian", "hall-b", 140],
  [11, 15, "A garbage truck driver (the big claw!)", "foyer", 120],
  [13, 15, "Whoever drew the maps in atlases", "hall-b", 100],
  [6, 15, "A vet for dinosaurs", "foyer", 85],
  [1, 64, "A usability test where my mom cried at a form", "hall-b", 130],
  [4, 64, "Reading The Design of Everyday Things on a bus", "foyer", 110],
  [12, 64, "Watching my grandpa fight a TV remote", "hall-b", 75],
  [14, 64, "A class project that actually helped someone", "foyer", 44],
  [0, 88, "The first sip of coffee, still too hot", "hall-b", 125],
  [3, 88, "A green light streak on my bike ride", "foyer", 105],
  [10, 88, "When the dog sighs and lies on my feet", "hall-b", 66],
  [15, 88, "Clean socks", "foyer", 28],
  [2, 128, "My advisor's career advice on the bus", "hall-b", 115],
  [7, 128, "Someone else who also answered #42!", "foyer", 58],
  [9, 300, "Every single word of Hamilton. Sorry.", "foyer", 135],
  [14, 300, "Waterfalls by TLC", "hall-b", 92],
  [6, 300, "The Fresh Prince theme", "foyer", 41],
  [5, 256, "Total Eclipse of the Heart", "hall-b", 128],
  [9, 256, "Dancing Queen, every time", "foyer", 96],
  [13, 256, "Africa by Toto, full commitment", "hall-b", 62],
  [1, 256, "I only sing backup", "foyer", 22],
  [3, 77, "Paid for my train ticket when my card failed", "hall-b", 132],
  [8, 77, "Walked me 20 minutes to my hotel in Seoul", "foyer", 101],
  [11, 77, "Returned my laptop. With a sticky note.", "hall-b", 69],
  [15, 77, "Gave me their umbrella and ran", "foyer", 36],
  [0, 100, "Scooping ice cream at a beach stand", "foyer", 127],
  [4, 100, "Data entry for a dentist", "hall-b", 99],
  [10, 100, "Paper route at 5 a.m.", "foyer", 55],
  [2, 150, "Rice. Any rice.", "hall-b", 122],
  [7, 150, "Plantains, fried, always", "foyer", 91],
  [12, 150, "Dumplings for breakfast, lunch and dinner", "hall-b", 60],
  [5, 150, "Toast with too much butter", "foyer", 31],
  [4, 27, "Skip a session and talk to people", "foyer", 118],
  [12, 27, "Bring snacks. Bring two chargers.", "hall-b", 77],
  // Live feed, any number
  [10, 300, "Bohemian Rhapsody, including the guitar solo", "hall-b", 26],
  [11, 128, "A hallway chat about birdwatching", "hall-b", 17],
  [12, 100, "Folding sweaters at a mall", "hall-b", 12],
  [13, 7, "This one! Hi everyone 👋", "hall-b", 8],
  [15, 27, "Talk to more people in the hallway", "hall-b", 5],
  [8, 128, "Two strangers and a broken coffee machine", "hall-b", 3],
  [5, 300, "Dancing Queen, sadly", "foyer", 10],
  [3, 128, "Arguing about fonts over lunch", "foyer", 6],
];
await sql.query(
  `INSERT INTO answers (participant_id, number, text, screen_id, created_at, demo)
   SELECT p, n, t, s, now() - make_interval(mins => m), true
   FROM unnest($1::uuid[], $2::int[], $3::text[], $4::text[], $5::int[]) AS x(p, n, t, s, m)`,
  [
    answers.map((a) => pid(a[0])),
    answers.map((a) => a[1]),
    answers.map((a) => a[2]),
    answers.map((a) => a[3]),
    answers.map((a) => a[4]),
  ],
);
console.log(`participants: ${ids.length}, answers: ${answers.length}`);
