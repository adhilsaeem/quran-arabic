# Quran Arabic

Learn to understand the words of the Quran, most frequent first. React + Vite + TypeScript, fully static, works offline. Live at https://adhilsaeem.github.io/quran-arabic/

## What's in it
- **Course path:** 40 units, 1,200 words (91% of the words in the Quran), unlocked one lesson at a time. Each unit ends in a checkpoint, and you can test out of a unit you already know.
- **Letters course:** 9 optional lessons covering letters, letter shapes, short and long vowels, and reading real words.
- **Exercises:** meaning, reverse, picture, listening, match pairs, spell the word, complete a real verse, and type the transliteration. Every miss comes back at the end of the session.
- **Motivation:** XP, levels, a daily goal, streaks with streak freezes, combos, 16 achievements, and a "% of the Quran you know" meter.
- **Spaced review:** Leitner boxes, with a "words fading" prompt and a weak-words practice mode.
- **Reference:** search all 4,778 words and 1,651 roots, root pages, and an alphabet chart.
- **Data:** progress is stored on the device. Export and import it from Profile. All writes go through `commit()` in `src/lib/store.ts`, the hook for adding cloud sync later.

## Commands
- `npm run dev` starts the app, `npm run build` builds for production, and `npm test` runs the unit tests (game rules, exercises).
- `npm run curriculum` regenerates `public/data/curriculum.json` from `public/data/words.json`.
- `node scripts/fetch-quran.mjs` then `node scripts/build-data.mjs` regenerate `public/data/` from the sources. The morphology comes from the Quranic Arabic Corpus via mustafa0x/quran-morphology (GPL). Words and translations come from the quran.com API.

## Code map
- `src/lib/game.ts`: pure rules for state, XP, levels, streaks, spaced repetition, coverage and achievements.
- `src/lib/exercises.ts`: builds the cards and exercises for a lesson, review, test-out or letters lesson.
- `src/components/Session.tsx`: plays a session. The exercise types live in `src/components/ex/`.
- `src/pages/Home.tsx`: the course path. `Run.tsx` runs lessons, practice and tests.

Pushing to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
