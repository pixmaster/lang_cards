# Tasks

Only what is open: remove a task when it is done. Decisions and their reasons are in [DECISIONS.md](DECISIONS.md).

Tidying up is done. Next is rearranging the sets, new features come after it.

## For Google Play

Requirements as of December 2026; check them again before publishing.

- **A closed test,** if the developer account is personal and was created after November 13, 2023: [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Later

- **Rearrange the sets,** old and new together, and remove what is not needed. The new ones were made in advance and are not in git: `animals2.json` and five archives with 41 sets in `src/assets/words/ru-sk/`. About 1000 of the 1490 entries in the archives are not in the app; the A1–A2 archive overlaps the most (399 of 743). To settle along the way:
  - 55 pairs of words are repeated in several of the present sets.
  - `vocabulary.csv` is another translation of the set `work`: 45 words, 16 of them differ, some only by a space. It has no JSON, so `csv2json` makes a set without a title from it.
  - Topics have to be grouped by level: with 41 more sets, one list is too long.
- **New features,** proposed and not decided: progress ("know" and "don't know", difficult words come back more often), control from the keyboard on the desktop, pronunciation of Slovak words.

## Decided not to do

- Building the site in GitHub Actions on every push: commits can be unstable, see [DECISIONS.md](DECISIONS.md#platforms-and-releases).
- Moving the Android key out of the project folder.
- A separate `id` field for words: see "Words" in [DECISIONS.md](DECISIONS.md#words).
