# Saʿy · سَعْي

*Quran Arabic: understand what you recite, word by word.* The name means “striving”, from 53:39: “and that a person has only what they strive for”.

Learn to understand what you recite: the words of salah, daily duas and dhikr, and the Quran's most frequent words. React + Vite + TypeScript, fully static, works offline. Live at https://quran-arabic.pages.dev/ (Cloudflare Pages). Learners can report a problem with any lesson card; reports are reviewed at https://quran-arabic-reports.quran-arabic-reports.workers.dev/admin/.

**Share it:** send that link (or use Profile → Share Saʿy with friends). It opens in any phone browser, with no sign-up; “Add to Home Screen” (Safari: Share button; Chrome: menu → Install app) makes it an app that works offline. Each person's progress stays on their own phone. Chat apps show a preview card (`public/og.jpg`, Open Graph tags in `index.html`).

## What's in it
- **Just press Play:** no lesson path. Home shows how much of the Quran's words you understand, a verse of the day with the words you know underlined, your streak, XP and level, with one Continue button that says what comes next fixed at the bottom of the screen, where the thumb reaches easily. No tab bar: search (all words) and Profile sit in the header. Each play is a vertical swipe feed (like short videos): every card is a new word, a quick question, a dua line or a verse you can now read. After about 14 cards a "Set complete" card shows XP, accuracy and new words, then you swipe on into the next set. An engine (`src/lib/engine.ts`, after the exam-prep app Inkwell's recommender) builds each set: 1–2 new steps in course order (1,200 Quran words, 91% of the words in the Quran, and 31 prayer & dua steps), the words due for review, and weak words. When many reviews pile up it switches to catch-up and teaches less. Words go from simple to hard: first nouns (pictured ones first), little words, more nouns, the first verbs, then the rest by frequency.
- **Words with their families:** every word is taught in its basic form (a singular noun, a verb as "he did"), then straight away its main forms, each shown in labelled pieces (وَ "and" + ٱلْ "the" + يَوْم "day"). Words written with the same letters (مَا "what" / مَا "not") are taught side by side, and words with several meanings (ءَايَة a sign / a verse) show one verse per meaning, each checked with "what does it mean in this verse?". Eleven grammar rules (the, with/for/like, and, my/your/his, plurals, past, present, feminine, two, commands, passive) are explained right before the first word or form that needs them. Three more steps explain without holding anything back: “X of Y” (the iḍāfa), saying no (lā, mā, lam, lan, laysa) and verb patterns (عَلِمَ knew → عَلَّمَ taught). Once you know most of their words, lines from the 40 Hadith of an-Nawawī show up too, as a card or a “Complete the hadith” question. Little words that share an English meaning (لَا / لَمْ / لَنْ “not”) each get their own gloss and a note on when they are used.
- **Levels:** you level up by words learned (10, 25, 45, 70 … words), from Beginner to Elementary, Intermediate and Advanced.
- **Salah & daily duas inside the course:** 59 texts (the prayer from takbīr to taslīm, adhkār after salah, everyday dhikr and phrases, daily duas, short surahs, the adhan) come up in the same feed as the Quran words, with recitation and tap-a-word meanings. A dua word that is also a Quran word is one word: learning it once counts everywhere. (The separate duas library page was removed for now.)
- **Letters:** for people who can't read Arabic yet, the feed starts with 9 short steps on letters, letter shapes, short and long vowels, and reading real words.
- **Exercises:** meaning, reverse, picture, listening, match pairs, spell the word, complete a real verse, type the transliteration, put a phrase in order, and "when do you say this?". Audio plays only when you tap a speaker button. A 🎧 switch in the feed turns recitation and listening cards off; the right/wrong sounds stay on. A missed card comes back later in the set.
- **Malayalam lessons:** tap EN / മല at the top of a lesson to read it in Malayalam or English: questions, word meanings, grammar cards, notes and verse translations (Abdul Hameed & Kunhi Mohammed's translation, with the English one tap away). It changes on the card you are on, so you can read a card in both. The rest of the app is in English.
- **Look:** two themes, Night (deep indigo and gold, the default) and Parchment (light), and a سَعْي wordmark logo drawn from Scheherazade New.
- **Motivation:** word levels, XP, a daily goal, streaks with streak freezes, combos, achievements, and a "% of the Quran you know" meter.
- **Spaced review, built in:** Leitner boxes. There is no separate review section: words that are due come back in your next sets, most overdue first.
- **Illustrations:** 98 flat SVG pictures on 156 nouns (hand-checked: a picture only when it shows what the word means).
- **Dictionary:** short Wiktionary meanings (CC BY-SA 4.0, via kaikki.org) on word cards; also used to make verb meanings consistent ("he did") and to pair feminine words.
- **Reference:** search all 4,778 words and 1,651 roots, root pages, and an alphabet chart.
- **Audio:** word clips (Mishary Alafasy, word by word) and whole-verse recitation stream from the quran.com CDN and are cached for offline use. `scripts/build-forms.mjs` points each word and form at a clip of exactly that spelling.
- **Reminders:** optional notifications for daily practice (skipped once you've met your goal) and the morning and evening adhkar, sent by a small Cloudflare Worker in `push/`. Tapping one opens Play or the adhkar page. On iPhone, add the app to the Home Screen first.
- **Add to Home Screen:** phones that don't have the app installed get a short guide once (iPhone Share menu, Android browser menu, or a one-tap Install where the browser offers it); it stays in Profile until the app is installed.
- **Report a problem:** a flag at the top of every lesson sends a report about the card on screen (wrong meaning, Arabic text, audio, translation, a wrongly marked answer, or anything else), with an optional note. Reports sent offline go out later. They are reviewed in an admin page where each one can be marked in progress, fixed or dismissed, with a note; a switch there can hide the flag for everyone. The same page shows account numbers: total, new and active accounts and a 14-day sign-up chart (never usernames or names). The admin page can also send you a notification for every new report (Alerts button, per device).
- **Data and accounts:** progress is stored on the device, with export and import in Profile. An optional account (Profile → Account) saves it to a server so it follows you to another phone: pick a unique username and type your name; there is no password, so the same username and name sign you in elsewhere (anyone who knows both can open that progress). New users are offered this once, right after “Get started” (with Skip); people who started before accounts existed see a one-time offer on Home. While signed in, changes are saved within seconds, and if two devices changed things in between, both copies are joined. All writes go through `commit()` in `src/lib/store.ts`; `src/lib/sync.ts` does the saving.

## Commands
- `npm run dev` starts the app, `npm run build` builds for production, and `npm test` runs the unit tests (game rules, exercises).
- `npm run duas` rebuilds `public/data/duas.json` from `scripts/duas-source.mjs` (the texts) and the Quran data.
- `npm run forms` sets each word's base form and writes `public/data/forms.json` (other forms, tagged with the grammar they need) from the corpus morphology in `scripts/raw/morphology.txt`.
- `npm run hadith` writes `public/data/hadith.json` (a key line of each of the 40 Hadith of an-Nawawī, words linked to course words) from the table in `scripts/build-hadith.mjs`.
- `npm run dict` rebuilds `scripts/dict.json` (dictionary meanings) from the filtered Wiktionary file in `scripts/raw/` (see PROJECT_LOG.md); run it before `npm run forms`.
- `npm run curriculum` regenerates the course, `public/data/curriculum.json`, from `words.json` and `duas.json` (run `npm run duas` first).
- `npm run illustrate` sets each word's picture from the list in `scripts/svg-more.mjs` and writes `public/img/words/`.
- `node scripts/fetch-quran.mjs` then `node scripts/build-data.mjs` regenerate `public/data/` from the sources. The morphology comes from the Quranic Arabic Corpus via mustafa0x/quran-morphology (GPL). Words and translations come from the quran.com API.

## Code map
- `sync/`: the accounts server (Cloudflare Worker + D1: sign up / sign in with username + name, saved progress); `src/lib/sync.ts`, `src/lib/merge.ts` and `src/components/AccountSettings.tsx` are the app side.
- `reports/`: the problem-reports server and admin page (Cloudflare Worker + D1; admin at `/admin/` of the Worker, password = secret `ADMIN_TOKEN`); `src/lib/report.ts` and `src/components/ReportButton.tsx` are the app side (the flag at the top of every lesson).
- `push/`: the reminders server (Cloudflare Worker + D1, cron every 15 minutes); `src/lib/push.ts` is the app side.
- `src/lib/game.ts`: pure rules for state, XP, levels, streaks, spaced repetition, coverage and achievements.
- `src/lib/engine.ts`: the learning stream, `buildSet()` (new + due + weak words for one set) and word levels.
- `src/lib/grammar.ts`: the grammar steps (rule cards and checks).
- `src/lib/exercises.ts`: builds the cards and exercises for words, duas, letters and practice.
- `src/components/Feed.tsx`: the swipe feed (sets, scoring, set-complete card). `Session.tsx` plays the practice sessions in Profile. The exercise types live in `src/components/ex/`.
- `src/lib/DataContext.tsx`: loads the course and `syncCourse()`, which matches progress from the older two-course layout once.
- `src/pages/Home.tsx`: the Summary (rings, streak, up next, this week) and the Continue button. `src/components/Ornament.tsx`: the girih, arch, khatam and divider. The header (search, profile, back) is in `src/App.tsx`. `Play.tsx` hosts the feed; `Run.tsx` runs practice (weak/due words).

## Hosting and deploy
- **Site:** Cloudflare Pages project `quran-arabic` → https://quran-arabic.pages.dev/. Every push to `main` runs the tests and the build and deploys it (`.github/workflows/deploy.yml`, with the repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`). By hand: `scripts/deploy.sh` (after `npx wrangler@4 login` once).
- **Reports server:** `reports/` → https://quran-arabic-reports.quran-arabic-reports.workers.dev (admin at `/admin/`). Deployed by `.github/workflows/reports.yml` with the same secret, or by hand: `cd reports && npx wrangler deploy`. Admin password: `cd reports && npx wrangler secret put ADMIN_TOKEN`.
- **Accounts server:** `sync/` → https://quran-arabic-sync.quran-arabic-reports.workers.dev. Deployed by `.github/workflows/sync.yml` (creates the D1 database `quran-arabic-sync` the first time), or by hand: `cd sync && npx wrangler deploy` (put the database id in `wrangler.toml` first).
- **Reminders server:** `push/` → https://quran-arabic-push.quran-arabic-reports.workers.dev (cron every 15 minutes), deployed by `.github/workflows/push.yml` with repo secret `VAPID_PRIVATE_KEY` and variables `VAPID_PUBLIC_KEY`, `VITE_PUSH_URL`.
- GitHub Pages and Vercel are no longer used.

See `PROJECT_LOG.md` for history, known issues and next steps.
