# Quran Arabic

Learn to understand what you recite: the words of salah, daily duas and dhikr, and the Quran's most frequent words. React + Vite + TypeScript, fully static, works offline. Live at https://adhilsaeem.github.io/quran-arabic/

## What's in it
- **Salah & daily duas:** 59 texts (the prayer from takbīr to taslīm, adhkār after salah, everyday dhikr and phrases, morning/evening/sleep/food/travel duas, short surahs, the adhan) in a 7-unit, 31-lesson track. Includes a library with recitation, tap-a-word meanings, a transliteration toggle and a tasbih counter. Dua words that also occur in the Quran count toward Quran progress.
- **Quran course path:** 40 units, 1,200 words (91% of the words in the Quran), unlocked one lesson at a time. Each unit ends in a checkpoint, and you can test out of a unit you already know.
- **Letters course:** 9 optional lessons covering letters, letter shapes, short and long vowels, and reading real words.
- **Exercises:** meaning, reverse, picture, listening, match pairs, spell the word, complete a real verse, type the transliteration, put a phrase in order, and "when do you say this?". A mute switch and a "Can't listen now" button (pauses listening exercises for an hour) are available in every session. Every miss comes back at the end of the session.
- **Motivation:** XP, levels, a daily goal, streaks with streak freezes, combos, 16 achievements, and a "% of the Quran you know" meter.
- **Spaced review:** Leitner boxes, with a "words fading" prompt and a weak-words practice mode.
- **Reference:** search all 4,778 words and 1,651 roots, root pages, and an alphabet chart.
- **Audio:** word clips (Mishary Alafasy, word by word) and whole-verse recitation stream from the quran.com CDN and are cached for offline use. `scripts/fix-audio.mjs` re-points each word to a clip of exactly that word.
- **Data:** progress is stored on the device. Export and import it from Profile. All writes go through `commit()` in `src/lib/store.ts`, the hook for adding cloud sync later.

## Commands
- `npm run dev` starts the app, `npm run build` builds for production, and `npm test` runs the unit tests (game rules, exercises).
- `npm run duas` rebuilds `public/data/duas.json` from `scripts/duas-source.mjs` (the texts) and the Quran data.
- `npm run curriculum` regenerates `public/data/curriculum.json` from `public/data/words.json`.
- `node scripts/fetch-quran.mjs` then `node scripts/build-data.mjs` regenerate `public/data/` from the sources. The morphology comes from the Quranic Arabic Corpus via mustafa0x/quran-morphology (GPL). Words and translations come from the quran.com API.

## Code map
- `src/lib/game.ts`: pure rules for state, XP, levels, streaks, spaced repetition, coverage and achievements.
- `src/lib/exercises.ts`: builds the cards and exercises for a lesson, review, test-out or letters lesson.
- `src/components/Session.tsx`: plays a session. The exercise types live in `src/components/ex/`.
- `src/pages/Home.tsx`: the course path. `Run.tsx` runs lessons, practice and tests.

See `PROJECT_LOG.md` for history, known issues and next steps.

Pushing to `main` runs the tests and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
