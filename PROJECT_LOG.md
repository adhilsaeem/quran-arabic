# Project log

A running record of what has been built, how to work on the project, and what is left. Update it with every change.

Live site: https://adhilsaeem.github.io/quran-arabic/ · Repo: https://github.com/adhilsaeem/quran-arabic (public)

## Status (2026-12-10)

| Area | State |
|---|---|
| Quran vocabulary course | 40 units, 240 lessons, 1,200 words (91% of the Quran's text) |
| Letters course | 9 optional lessons for people who can't read Arabic yet |
| Salah & daily duas | 59 texts, 7 units, 31 lessons, plus a library and a tasbih counter |
| Gamification | XP, levels, daily goal, streaks + freezes, combos, 16 achievements |
| Review | Leitner spaced repetition, "words fading" prompt, weak-words practice |
| Audio | Alafasy word clips and verse recitation from the quran.com CDN, cached offline |
| Sound controls | Mute switch (header, lessons, Profile); "Can't listen now" pauses listening exercises for 1 hour |
| Storage | On-device only (localStorage, export/import in Profile). No login yet |
| Tests | 24 vitest tests (game rules, exercises, duas data, listening switch) |

## History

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
  - `npm run duas` rebuilds `public/data/duas.json` from `scripts/duas-source.mjs`. Add new duas there.
  - `npm run curriculum` rebuilds the Quran course.
  - `node scripts/fix-audio.mjs` re-checks word ↔ clip matches.
- **Deploy:** pushing to `main` runs the tests and the build, then deploys to Pages (`.github/workflows/deploy.yml`).
- **State:** all writes go through `commit()` in `src/lib/store.ts`. The localStorage key is `quran-arabic-state-v2`. New fields need a default in `fresh()` and handling in `migrate()` in `src/lib/game.ts`.
- oxlint crashes on the dev machine ("Illegal instruction"), so lint isn't run locally.

## Known issues

- About 65 dua words that never appear in the Quran (parts of the tashahhud, salawat, adhan, some daily duas) have no recording. They are skipped in word-by-word playback, and listening exercises aren't used for them.
- Word clips were checked by script, not all by ear.
- The coverage meter on Home measures only Quran words, even when the duas track is the main course.
- GitHub Actions warns that `actions/deploy-pages@v4` targets Node 20 (deprecated, still works).

## Ideas / next

- [ ] Login and cloud sync (planned for later; `commit()` is the hook)
- [ ] Recordings for the non-Quranic dua words
- [ ] A duas progress meter on Home, shown when duas is the main course
- [ ] Achievements for finishing the salah unit and for dhikr streaks
- [ ] Reminders (morning/evening adhkar) via notifications
