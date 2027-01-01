# Instructions for Claude

- Read `PROJECT_LOG.md` first. It records what has been built, how to build, test and deploy, and what is left.
- After every change, update `PROJECT_LOG.md` in the same commit: the Status table, a History entry (date, short commit hash, what changed), Known issues, and the Ideas / next checklist.
- After every new feature or visible change, check alignment and UI/UX before committing:
  - Run `npx vite --port 5199` and `node scripts/ui-check.cjs <screenshot folder>` (small, normal and large phone; English and Malayalam; dark and light). Add the new screens to that script.
  - Look at the screenshots as well: alignment, even spacing, nothing overlapping or cut off, text that wraps well, tap targets of at least 40px, states after a tap (right, wrong, selected), empty and very short sets.
  - Fix what you find, and tell the owner what was checked and changed.
