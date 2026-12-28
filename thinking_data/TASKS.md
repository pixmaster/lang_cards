# Tasks

Only what is open: remove a task when it is done. Decisions and their reasons are in [DECISIONS.md](DECISIONS.md).

Tidying up, the new interface and the new sets are done. New features come next.

## For Google Play

Requirements as of December 2026; check them again before publishing.

- **A closed test,** if the developer account is personal and was created after November 13, 2023: [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Later

- **Check the translation of the new cards.** About 1000 of the 1896 cards came from sets that were made in advance; a Slovak speaker has to look through them, the phrases first. The tables for that are in `src/assets/words/ru-sk/csv/`. Doubtful:
  - `ph_shop`: «Na odnos, prosím» (or «So sebou»?), «Ostatné nechajte» as «Сдачи не нужно».
  - `hobbies`: «turistika» as «туризм» (or «походы»?).
  - `b1_conditions`: «Radšej by si mi to povedal skôr» as «Лучше бы ты сказал мне раньше» (or «Radšej si mi to mal povedať skôr»?).
  - `b1_descriptions`: «Počasie je také, že je od obeda akoby noc».
- **"Review today" for all topics at once,** agreed with the author as the second step of progress: words that are due, from every topic of the pair. An offer, not a duty: it must not stand in the way of choosing a topic.
- **New features,** proposed and not decided: saving progress to a file to move it to another device, control from the keyboard on the desktop, pronunciation of Slovak words.

## Decided not to do

- Building the site in GitHub Actions on every push: commits can be unstable, see [DECISIONS.md](DECISIONS.md#platforms-and-releases).
- Moving the Android key out of the project folder.
- A separate `id` field for words: see "Words" in [DECISIONS.md](DECISIONS.md#words).
