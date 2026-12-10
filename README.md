# Quran Arabic

Learn to understand what you recite: the words of salah, daily duas and dhikr, and the Quran's most frequent words. React + Vite + TypeScript, fully static, works offline. Live at https://adhilsaeem.github.io/quran-arabic/

## What's in it
- **One course:** 40 units, 1,200 Quran words (91% of the words in the Quran) and 31 prayer & dua lessons mixed into the same path, unlocked one lesson at a time. Words go from simple to hard: first nouns (pictured ones first), then the little words, more nouns, the first verbs, then everything else by frequency, with word families together. After every second word lesson comes a prayer or dua lesson (everyday phrases first, then the prayer step by step, dhikr and daily duas). Each unit ends in a checkpoint, and you can jump ahead to a unit you already know. The Learn page shows one unit at a time.
- **Salah & daily duas inside the course:** 59 texts (the prayer from takbīr to taslīm, adhkār after salah, everyday dhikr and phrases, daily duas, short surahs, the adhan) are taught as lessons in the same path as the Quran words, with recitation and tap-a-word meanings. A dua word that is also a Quran word is one word: learning it once counts everywhere. (The separate duas library page was removed for now.)
- **Letters course:** 9 optional lessons covering letters, letter shapes, short and long vowels, and reading real words.
- **Exercises:** meaning, reverse, picture, listening, match pairs, spell the word, complete a real verse, type the transliteration, put a phrase in order, and "when do you say this?". A 🎧 switch in every lesson turns recitation and listening exercises off for that lesson only; the right/wrong sounds stay on. Every miss comes back at the end of the session.
- **Motivation:** XP, levels, a daily goal, streaks with streak freezes, combos, 16 achievements, and a "% of the Quran you know" meter.
- **Spaced review, built in:** Leitner boxes. There is no separate review section: words that are due come back inside your next lessons (marked "Review"), most overdue first.
- **Illustrations:** 98 flat SVG pictures on 155 nouns (hand-checked: a picture only when it shows what the word means).
- **Reference:** search all 4,778 words and 1,651 roots, root pages, and an alphabet chart.
- **Audio:** word clips (Mishary Alafasy, word by word) and whole-verse recitation stream from the quran.com CDN and are cached for offline use. `scripts/fix-audio.mjs` re-points each word to a clip of exactly that word.
- **Data:** progress is stored on the device. Export and import it from Profile. All writes go through `commit()` in `src/lib/store.ts`, the hook for adding cloud sync later.

## Commands
- `npm run dev` starts the app, `npm run build` builds for production, and `npm test` runs the unit tests (game rules, exercises).
- `npm run duas` rebuilds `public/data/duas.json` from `scripts/duas-source.mjs` (the texts) and the Quran data.
- `npm run curriculum` regenerates the course, `public/data/curriculum.json`, from `words.json` and `duas.json` (run `npm run duas` first).
- `npm run illustrate` sets each word's picture from the list in `scripts/svg-more.mjs` and writes `public/img/words/`.
- `node scripts/fetch-quran.mjs` then `node scripts/build-data.mjs` regenerate `public/data/` from the sources. The morphology comes from the Quranic Arabic Corpus via mustafa0x/quran-morphology (GPL). Words and translations come from the quran.com API.

## Code map
- `src/lib/game.ts`: pure rules for state, XP, levels, streaks, spaced repetition, coverage and achievements.
- `src/lib/exercises.ts`: builds the cards and exercises for a lesson, review, test-out or letters lesson.
- `src/components/Session.tsx`: plays a session. The exercise types live in `src/components/ex/`.
- `src/lib/DataContext.tsx`: loads the course, unlock rules, and `syncCourse()`, which matches progress from the older two-course layout once.
- `src/pages/Home.tsx`: the Learn page (one unit at a time). `Run.tsx` runs lessons, practice and tests.

See `PROJECT_LOG.md` for history, known issues and next steps.

Pushing to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
