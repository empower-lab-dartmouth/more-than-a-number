# More Than a Number

**Pick a number. Wear it. Ask about it.**

A mobile-web experience for CHI 2027 (Pittsburgh) that helps attendees see the people behind the badges and actually talk. Inspired by the book *3,000 Questions About Me*.

## The idea

- There are **3,000 questions**. Each number always maps to the **same question for everyone**, all week. #42 is always "What's a smell that takes you home?"
- Most questions are light and personal (smells, songs, first jobs); some are about CHI ("Worst interface you used today?").
- You answer in **80 characters or less**, then wear your number as a big sticker. Strangers ask "What's your 42?" Same number? Compare answers.
- **Hallway screens** show answers live, so you see yourself appear and the people standing nearby have something to talk about.

No app to install and no login: scan the QR code on a screen and you're in.

## How it works

### On your phone (`/s/:screenId`)

1. **Join**: optional first name and a tag (first-timer, student, industry, academia, veteran). You're given one of five colors (coral, blue, yellow, green, purple). Your color links your phone, your answers on screen, and your sticker.
2. **Pick a number**: a 1–3000 keypad, "Surprise me", or "Popular here" chips.
3. **Answer**: the question for that number. Send it to the screen, or skip to another number.
4. **Look up**: your answer is on the screen now, with a live list of what others said for the same number.
5. **Wear it**: your sticker design.

The QR code on each screen includes that screen's id, so your answers show up on the screen in front of you.

### On the hallway screen (`/screen/:screenId`)

A 16:9 display, readable from across a hall:

- **Question of the hour (left):** the **same question on every screen**, rotating hourly through a curated set. Four answers sit in a 2×2 grid, and one slot swaps every ~6 seconds, round-robin. No answer is featured over the others.
- **Live at this screen (right):** the 4 newest answers from people at **this** screen, newest on top. A brand-new answer slides in at the top in the person's color, labeled **JUST NOW**.
- **Quiet screens never look empty:** if a screen has fewer than 4 local answers from the last 20 minutes, the rest are filled with recent answers from other locations, labeled "at Hall B".
- **Banner:** QR code to join, and the tagline.

The shared question gives the whole conference one thing to talk about. The local feed keeps the "that's me up there" moment, and conversations, with the people physically nearby.

### Moderation

Answers have a `hidden` flag. `/admin?key=…` lists recent answers with hide/unhide buttons; hidden answers disappear from every screen immediately. The same page can override the current hour's question.

## Tech

- **React Router v8** in framework mode, with file-based routes (`app/routes/`)
- **Neon Postgres** for questions, participants, answers and screens
- **Neon Realtime** for live screens: loaders seal live SQL queries and the browser subscribes to them, so new answers appear in about a second. If Realtime is unavailable, screens fall back to polling every 2.5 seconds.

### Data model

| Table | Fields |
| --- | --- |
| `questions` | `number` (1–3000), `text`, `kind`, `spotlight` (in the hourly rotation) |
| `participants` | `id`, `first_name` (optional), `tag`, `color` |
| `answers` | `id`, `participant_id`, `number`, `text` (≤ 80), `screen_id`, `hidden`, `created_at` |
| `screens` | `id`, `name` |
| `spotlight_overrides` | `hour_start`, `number` (admin override for one hour) |

### Run locally

```sh
npm install
npm run seed     # questions, screens, sample answers
npm run dev      # http://localhost:5173
```

Create a `.env` with `DATABASE_URL`, `NEON_REALTIME_URL`, `NEON_REALTIME_SECRET`, `SESSION_SECRET` and `ADMIN_KEY` (and optionally `PUBLIC_URL`, used for the QR code). Then try `/s/hall-b` on your phone and `/screen/hall-b` on a big screen.
