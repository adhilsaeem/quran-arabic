# Project log

A running record of what has been built, how to work on the project, and what is left. Update it with every change.

Live site: https://adhilsaeem.github.io/quran-arabic/ · Repo: https://github.com/adhilsaeem/quran-arabic (public)

## Status (2026-12-16)

| Area | State |
|---|---|
| Navigation | No tab bar. Header: logo (home), search icon (→ Words), light/dark switch (moon/sun), profile avatar (→ Profile); a back arrow on other pages. Mute lives in Profile → Settings |
| Course | No lesson path. Home = greeting + streak chip, level ring (level, tier, words to next), today-XP and Quran tiles, "Up next" words with meanings and reviews waiting, and a Play button fixed at the bottom (thumb zone). Play opens a swipe feed of sets (~14 cards) built by `src/lib/engine.ts` from one stream: 1,200 Quran words (91% of the Quran's text) and 31 prayer & dua steps, in `curriculum.json` order |
| Word order | First nouns (pictured first) → little words → more nouns → first verbs → the rest by frequency, word families together |
| Prayer & duas | A prayer/dua step after every 2nd word step, as its own set: everyday phrases, then the prayer step by step, dhikr, daily duas, the adhan (59 texts). The separate Duas tab/library is removed for now; to be redesigned |
| Review | Engine mixes due words (most overdue first), then weak words, into every set; > 30 due → catch-up mode (1 new step instead of 2). Practice weak/due words from Profile |
| Levels | By words learned: 10, 25, 45, 70, 100 … 1,100, then +200 per level. Tiers Beginner (1–3), Elementary (4–6), Intermediate (7–10), Advanced (11+). XP stays for the daily goal |
| Feed screens | Home, feed cards and the set-complete card fit iPhone 13 and iPhone SE (Playwright walk of 2 sets). New-word cards: swipe across the verse box for more verses; small dots show only while swiping |
| Look | "Ivory & emerald": warm ivory paper, deep emerald, antique gold, a faint eight-point-star pattern; soft shadows and gentle motion (no 3D button edges, no pulsing or bouncing). Light by default; dark (green-black, ivory text) from the header switch, saved in `settings.theme` and applied before first paint by a script in `index.html` (`src/lib/theme.ts`). Fraunces serif for headings and numbers, Amiri for Arabic, system sans for body. Text colours checked for WCAG AA contrast in both themes. Own logo in emerald and gold (eight-point star + open book), launch splash with the name, own line-icon set (`src/components/Icon.tsx`); no emoji in the interface |
| Letters | 9 steps that open the feed for people who can't read Arabic yet (Alphabet page button or onboarding) |
| Gamification | Word levels, XP, daily goal, streaks + freezes, combos (flash every 5), "+10" pops, level-up / perfect-set cards, 17 achievements (crown/checkpoint ones are now 10 and 100 sets) |
| Audio | Alafasy word clips and verse recitation from the quran.com CDN, cached offline. 🎧 in the feed turns recitation and listening cards off; effect sounds stay on. Mute in Profile → Settings. Nothing plays on its own: word, letter and listening audio only from a speaker button (clips are still downloaded in the background so a tap plays at once) |
| Illustrations | 98 flat SVGs on 155 nouns, from a hand-checked list (`scripts/svg-more.mjs`) |
| Notifications | Web Push reminders: daily practice (skipped once the day's goal is met) and morning/evening adhkar, times set in Profile → Reminders, plus a one-time "Remind me" offer after the first set. Sent by a Cloudflare Worker (`push/`) every 15 min. Tapping opens Play or the new adhkar page (`/adhkar/morning`, `/adhkar/evening`: Āyat al-Kursī, the three Quls ×3, Sayyid al-istighfār, subḥān Allāh wa biḥamdih ×100, with tap counters). **Server not deployed yet**: needs the Cloudflare secrets (see Working on it); until then the setting says "coming soon" |
| Storage | On-device only (localStorage, export/import in Profile). No login yet |
| Tests | 34 vitest tests (game rules, exercises, course order, engine sets/levels, progress migration) |

## History

### 2026-12-16 · `e366151` Calm redesign: Ivory & emerald, light by default, dark switch
- New palette and tokens in `src/index.css` for light and dark; the theme no longer follows the phone. Header moon/sun button switches it; no flash on load.
- Restyled every screen: softer cards and buttons with hairline borders and warm shadows, a hero card with a faint star pattern, a thinner level ring with a gold bead, calmer right/wrong bars, an emerald medallion on "Set complete", gold "New" tag and verse hairline, quieter confetti.
- Fraunces (OFL, self-hosted, precached) for headings; credited in Credits.
- Logo, favicon, PNG icons (maskable one inside the safe zone), splash and manifest colours moved to emerald and gold.
- Checked with Playwright on iPhone 13 and SE in both themes: Home fits without scrolling, feed walk of 2 sets with no overflow or errors, switch persists after reload.

### 2026-12-11 · `a2bb43c` Reminders server: fix clean install in CI
- `push/` pins `@types/node@22` so `npm ci` works on the CI's npm (wrangler and vitest wanted different versions).

### 2026-12-11 · `6f46ecc` Notifications: practice and adhkar reminders (Web Push)
- **Reminders server** `push/`: Cloudflare Worker + D1. `POST /subscribe`, `/unsubscribe`, `/done` (goal met today), `/test`; only the site's origin (and localhost) may call it. A cron every 15 minutes sends what is due in each device's own time zone, once per day per kind, skips practice when the goal was met, and drops dead subscriptions (404/410 or 5 failures). Web Push via `@block65/webcrypto-web-push` (VAPID + aes128gcm). Scheduling is pure and tested (`push/test/schedule.test.ts`, 8 tests).
- **App:** `src/lib/push.ts` (status, subscribe, update, unsubscribe, test, goal reporting), Profile → Reminders (`RemindersSettings.tsx`) with three times and "Send a test notification", the one-time offer on the set-complete card, push and tap handlers in `public/sw.js` (an open app is moved to the page by a message, `src/main.tsx`).
- **Adhkar page** for the adhkar reminders, using texts already in the app; repeat counts from Ḥiṣn al-Muslim.
- Checked: the Worker locally (`wrangler dev`): CORS, input checks, storing, cron picking a due row, unsubscribe. A real Chromium subscription to Google's push service, stored by the Worker; `/test` accepted by the push service. A push delivered to the service worker shows the notification with the right text, icon and link; the tap message opens the page. iPhone (not installed) shows the Home Screen note.
- Fixed: the "Sound is off" tip pointed at the removed header speaker button; it now says Profile → Settings.

### 2026-12-10 · `823d457` New home, no tab bar, search + profile in the header
- **Tab bar removed.** The header has the logo (home), a search icon that opens Words with the search box focused, and a profile avatar. Other pages show a back arrow. The header mute button is gone (mute stays in Profile → Settings).
- **Home redesigned:** greeting with a streak chip, a large level ring (level number, tier, words to the next level), two tiles (XP today with the goal ring, % of the Quran), an "Up next" card with the next words and their meanings (or the dua title) plus a "N to review" chip, and the Play button fixed at the bottom. Fits iPhone 13 and SE.

### 2026-12-10 · `a233a07` Play button at the bottom; no automatic audio
- **Play moved to the thumb zone.** Research on one-handed phone use (Hoober's grip studies, the "thumb zone") puts the easiest reach at the bottom centre, so Play is now a full-width button docked just above the tab bar, with "Next:" above it. Level card and stats sit at the top. The button pulses with a soft glow instead of growing and shrinking.
- **No sound in advance.** New-word cards, letter cards, listening questions, answers (choice, spell, type) and match tiles no longer play audio by themselves. Sound plays only when you tap a speaker button. Right/wrong chimes are unchanged.

### 2026-12-10 · `ff539eb` Play button + swipe feed instead of the lesson path
- **No more path.** Home is a level card, one big Play button ("Next:" shows the coming words) and a line of stats. Units, nodes, crowns-as-navigation, test-outs and unlock rules are gone (`/lesson/*`, `/test/*` redirect to `/play`).
- **Engine** (`src/lib/engine.ts`, simplified from Inkwell's `packages/engine` select): walks `curriculum.json` as one stream, skipping learned words and finished duas. Each set = 1–2 new steps (teach card, then a check, re-asked later) + due words + weak words, one match, a "verse you can read" card, never the same word twice in a row. A dua step gets a set of its own. More than 30 due → catch-up mode.
- **Feed** (`src/components/Feed.tsx`): vertical scroll-snap, one card per screen. You can't swipe past an unanswered question. Right answers auto-advance. Wrong ones show the answer and a Next button and come back (at most 4 retries a set). Each set is scored when its end card is reached (or when you leave). Then the next set is added below, so the feed never ends.
- **Levels by words learned** with named tiers. Profile shows the tier and words to the next level.
- Home fits iPhone SE (compact layout under 700px height). Old progress carries over (cards kept; lesson crowns no longer used).

### 2026-12-10 · `8820d8b` Simpler, no repeats; root sheet inside lessons; Duas tab removed
- **Duas tab removed** (pages `Duas.tsx`, `DuaPage.tsx` deleted; `/duas` and `/dua/:id` go to Learn). Prayer and dua lessons stay in the course. The library and tasbih counter are in git history if the section comes back in a new form.
- **Root in a lesson opens a sheet** with the word family (form, meaning, strength, audio) over the lesson. It no longer navigates to the old root page, so Back no longer drops you out of the lesson.
- **Verses don't run together:** 12px gap between slides in the verse carousel (scroll position math includes the gap).
- **Less repetition:** header shows streak, daily goal and sound only (level is on Profile); the Learn page has just the Continue button and the unit (stats box, "x/y done · unit n of 40" line and the bottom prev/next buttons removed; the arrows on the banner remain); footer removed (links live in Profile). Profile shows 3 stats (streak with freezes, words, % of the Quran) without explainer paragraphs. End screen shows XP, accuracy, time; shorter coverage/refresh lines. Dua cards in lessons: title, when, a play icon, the text, source. The per-question "can't listen" link was removed (the headphones button and first-screen offer remain). Shorter onboarding text.

### 2026-12-10 · `7fe9e31` Own logo, launch splash, icons instead of emoji, calmer word card
- **Learn page layout reverted** to the winding path (the fit-to-screen request was about lesson screens).
- **Logo and splash.** New logo (gold eight-point star around an open book on teal) for favicon, header and home-screen icons (PNGs re-rendered). Opening the app shows a teal launch screen with the logo and "Quran Arabic" until the course has loaded (at least ~1 s when opened from the home screen); manifest background is teal to match.
- **No more emoji.** A small set of custom line icons (`src/components/Icon.tsx`) replaces emoji in the header, lesson bar, path nodes, crowns, achievements (now gold medallions), toasts, end screen (a medal badge), dua sections, onboarding and Profile. Labels were shortened ("Review", "Once more", "Can't listen now?").
- **Word card.** Picture centered on top only when the word has a real picture; "New" is a corner tag; chips are icon + number ("475×", root). The verse carousel has no "swipe" text: dots sit inside the verse box, appear briefly at first and while swiping, then fade out.

### 2026-12-10 · `fca4995` Everything fits on one screen; swipe through verses
- **Learn page fits the screen.** The unit map is a compact snake grid (4 per row, node size set by screen height), the stats sit on one line, the Continue button is one line, and the footer is hidden on this page. The alphabet chart link moved to Profile.
- **New-word card fits the screen.** A picture (if the word has one) sits beside the word instead of above it; the calligraphy tile that only repeated the word is gone from this card. The tags are on one short line, and the verse text is smaller on short screens.
- **Swipe for verses.** "Show another verse" is replaced by a swipe carousel (CSS scroll-snap) with dots and arrow keys; verses load only when near.
- Checked with Playwright on iPhone 13 (390×664) and iPhone SE (375×568): home, word cards and 16 lesson screens have no page scroll; swiping moves the dot.

### 2026-12-10 · `78f9ecb` One course, review inside lessons, one unit at a time
- **One course.** Quran words and prayer/dua lessons are now one path (`scripts/build-curriculum.mjs` reads `duas.json`). A dua word that is also a Quran word is one word: its progress is kept on the Quran word (`d.canon()`), so it is reviewed once and counts everywhere.
- **Simple to hard.** Unit 1 is the most frequent plain nouns (pictured ones count 4× so they come first, one word per meaning), then little words, more nouns, first verbs, then the rest by frequency with root families.
- **Review is built in.** Each lesson mixes in up to 4 due words (3 in prayer lessons and checkpoints), most overdue first, after the first teaching cards, tagged "🍂 Review". The Review tab and the "words fading" card are gone; the word-strength chart moved to Profile. The end screen says how many fading words were refreshed.
- **Learn page** shows the current unit only, with ‹ › to browse and "Back to my lesson". Prayer lessons have gold nodes.
- **Audio off for this lesson:** 🎧 in the lesson bar and a "Can't listen right now?" prompt on the first screen. It stops recitation, hides speaker buttons and drops listening exercises for that lesson; the right/wrong sounds stay on. The old 1-hour pause and the "main course" setting are gone.
- **Layout fixes:** Match the pairs is one grid, so each row of tiles lines up (Arabic tiles were taller than the English ones). The blank in "Complete the verse" sits on the line instead of below it. The Quran's small meem mark (ۢ ۭ) is dropped from single words, where it drew as a stray letter.
- **Illustrations:** the automatic root→emoji pictures were often wrong ("others" = mosquito, "great" = bone, "go" = gold coin, "madness" = garden). They are replaced by a hand-checked lemma→SVG list and 47 new drawings (book, people, family, body, places, time, nature, food, objects). `npm run illustrate` applies it.
- **Old progress** is matched once (`syncCourse`): dua-word cards move onto their Quran word, and new word lessons whose words are all learned count as done. Prayer lesson ids (d1–d31) are unchanged, so their crowns carry over.
- Onboarding no longer asks which course to start with. A prayer lesson opened from the duas library is never locked.

### 2026-12-10 · `4a1a460` Duas track, mute, audio fix
- **Audio bug fixed:** about 40% of word clips were a different word, because the API counted pause marks (ۖ ۗ ۚ) as words. `scripts/fix-audio.mjs` re-points every word to a clip of exactly that word (0 mismatches left). The old re-encoded sprite files were removed, and clips now stream from the CDN.
- Mute switch and a "Can't listen now" button.
- New prayers & dhikr track. Its words are linked to the same Quran words, so learning a dua word also counts toward Quran progress (310 of 375 words).
- Duas library (`/duas`, `/dua/:id`) with recitation and highlighting, tap-a-word meanings, a transliteration toggle and a tasbih counter (+5 XP per dua per day).
- New exercises: put the phrase in order, and "when do you say this?".
- Onboarding asks which course to start with (`settings.focus`).

### 2026-12-10 · `0a7f454` MVP → full course
- Gamification core, full course path with checkpoints and test-outs, more exercise types, letters course, service worker with offline support and an update toast.

### 2026-12-10 · `61edb3f` Initial commit
- MVP pushed to GitHub, then made public and deployed to GitHub Pages.

## Working on it

- **The HDD is FAT32:** npm can't create symlinks or executables there. Build and test in a copy on a Linux filesystem:
  ```bash
  rsync -a --delete --exclude node_modules --exclude .git --exclude dist ./ /tmp/qa/ && cd /tmp/qa && npm ci && npm test && npm run build
  ```
- **Data scripts:**
  - `npm run duas` rebuilds `public/data/duas.json` from `scripts/duas-source.mjs`. Add new duas there (and add new lessons to `DUA_ORDER` in `build-curriculum.mjs`).
  - `npm run curriculum` rebuilds the one course from `words.json` + `duas.json`. Run it after `npm run duas`.
  - `npm run illustrate` sets word pictures from `PICTURES` in `scripts/svg-more.mjs` (keyed by lemma; add a gloss test for words with several meanings, like عَيْن eye/spring).
  - `node scripts/fix-audio.mjs` re-checks word ↔ clip matches.
- **Reminders server (`push/`):** its own package (`cd push && npm ci && npm test`). Run locally with `npx wrangler d1 execute quran-arabic-push --local --file schema.sql`, a `push/.dev.vars` file with `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` (throwaway keys; ignored by git), then `npx wrangler dev --test-scheduled` (trigger the cron at `/__scheduled`). Build the app against it with `VITE_PUSH_URL=http://127.0.0.1:8787 VITE_PUSH_PUBLIC_KEY=… npx vite build`.
  - Deploy: `.github/workflows/push.yml` runs on changes under `push/`. It finds or creates the D1 database, applies `schema.sql` and deploys. Needs repo **secrets** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VAPID_PRIVATE_KEY` and repo **variable** `VAPID_PUBLIC_KEY`; without the Cloudflare ones it only tests.
  - The site build reads repo variables `VITE_PUSH_URL` (the Worker's workers.dev URL, set after the first deploy) and `VAPID_PUBLIC_KEY`.
  - Never change the VAPID keys casually: every existing subscription is tied to the public key.
- **Deploy:** pushing to `main` runs the tests and the build, then deploys to Pages (`.github/workflows/deploy.yml`).
- **State:** all writes go through `commit()` in `src/lib/store.ts`. The localStorage key is `quran-arabic-state-v2`. New fields need a default in `fresh()` and handling in `migrate()` in `src/lib/game.ts`. `state.course` records the course layout progress was matched to; bump it and extend `syncCourse()` if lesson ids change again.
- **Screenshots:** Playwright scripts that walk a lesson on an iPhone-sized page were used to check every exercise screen (not committed).
- oxlint crashes on the dev machine ("Illegal instruction"), so lint isn't run locally.

## Known issues

- Reminders: on iPhone/iPad they only work once the app is added to the Home Screen (iOS 16.4+). They can arrive up to 15 minutes after the chosen time. If the time zone of the phone changes, it is picked up the next time reminders are saved.
- The adhkar page has only the adhkar the app already had; the morning-only/evening-only texts (aṣbaḥnā…, amsaynā…, ḥasbiya Allāh ×7 …) still need adding with sources.
- The engine uses simple Leitner boxes, not Inkwell's IRT/Elo model; difficulty is picked by box (stronger word → harder exercise).
- Leaving the feed mid-set keeps the answers given, but a dua set left halfway is not marked done and comes up again in full.
- About 65 dua words that never appear in the Quran (parts of the tashahhud, salawat, adhan, some daily duas) have no recording. They are skipped in word-by-word playback, and listening exercises aren't used for them.
- Word clips were checked by script, not all by ear.
- The "% of the Quran" figure counts only Quran words; dua-only words count as words learned but add no coverage.
- The "Little words" unit has several words with the same English gloss (three words for "when", three for "not"). They are different Arabic words, but the glosses don't help tell them apart.
- `scripts/build-data.mjs` still sets emoji pictures and an old curriculum; run `illustrate` and `curriculum` after it (noted at its top).
- GitHub Actions warns that `actions/deploy-pages@v4` targets Node 20 (deprecated, still works).

## Ideas / next

- [ ] Login and cloud sync (planned for later; `commit()` is the hook)
- [ ] Recordings for the non-Quranic dua words
- [x] One mixed course, review built into lessons, one unit at a time on Home
- [x] Play button + engine-built swipe feed instead of the lesson path
- [ ] Everyday conversational words as a later phase of the stream (needs a word list and a curriculum phase)
- [ ] Bring back a dua library (read/recite any dua) in a form that fits the feed
- [ ] Tune the engine with real use: set size, new-words pace, catch-up threshold
- [x] Achievement for finishing the prayer lessons ("Prayer by heart")
- [ ] Achievement for dhikr streaks
- [ ] Clearer glosses for same-meaning little words (e.g. "when (idhā)" vs "when (lammā)")
- [x] Reminders (daily practice, morning/evening adhkar) via Web Push
- [ ] Deploy the reminders server (Cloudflare secrets) and set `VITE_PUSH_URL`
- [ ] Complete morning/evening adhkar texts from Ḥiṣn al-Muslim
- [x] Calm "Ivory & emerald" look, light by default with a dark switch
- [ ] Optional "match my phone" theme setting (follow the system light/dark)
