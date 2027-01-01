# Tasks

Only what is open: remove a task when it is done. Decisions and their reasons are in [DECISIONS.md](DECISIONS.md).

Tidying up, the new interface and the new sets are done. New features come next.

## Checking speech

A prototype for Slovak, with `npm start` and on Android. Whether it goes on depends on how well it hears the author.

- **Try what has not been tried:** phrases, and wrong words said on purpose. The attempts are in the browser: `copy(localStorage['app-speech-log'])` in the console copies them. `hinted` is there when the first try was not right.
- **How well it hears the author:** of 28 words, without those of one letter, 25 were right at the first attempt, two of them with the hint, and the other three when said again. Short words such as «tu», «bez», «keď» are heard. What is misheard is mostly «e» after a consonant that a Russian speaker makes soft: «mesto» as «miesto», «veľmi» as «vilmi». «Miesto» is another word, so this is not to be forgiven.
- **Why a word took 0.35 s in one session and 0.77 s in another** on the same computer is not known. It does not grow with the number of attempts.
- **How fast it is on a phone** is not known: an emulator has the processor of the computer. Nor is it known how a phone with little memory bears it: in the emulator the recognition takes about 190 MB. If a word takes much more than a second, native code instead of WebAssembly, see [DECISIONS.md](DECISIONS.md#speech).
- **If it is good enough:**
  - Take the time off the screen: it is shown next to the result to see how fast a phone is.
  - Electron: the content security policy in `electron/src/setup.js` does not let WebAssembly run.
  - The site: where the model is, and downloading it only when the button is pressed for the first time.
  - The licenses of tinyasr (Apache 2.0) and Silero VAD (MIT) in `src/components/Licenses`.
  - A check with recordings in `thinking_data/scripts/`.
  - English, with the model `en-ru-uk`, another 32 MB.

## For Google Play

Requirements as of December 2026; check them again before publishing.

- **A privacy policy,** because the app asks for the microphone.
- **A closed test,** if the developer account is personal and was created after November 13, 2023: [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Later

- **Check the translation of the new cards.** About 1000 of the 1896 cards came from sets that were made in advance; a Slovak speaker has to look through them, the phrases first. The tables for that are in `src/assets/words/ru-sk/csv/`. Doubtful:
  - `ph_shop`: «Na odnos, prosím» (or «So sebou»?), «Ostatné nechajte» as «Сдачи не нужно».
  - `hobbies`: «turistika» as «туризм» (or «походы»?).
  - `b1_conditions`: «Radšej by si mi to povedal skôr» as «Лучше бы ты сказал мне раньше» (or «Radšej si mi to mal povedať skôr»?).
  - `b1_descriptions`: «Počasie je také, že je od obeda akoby noc».
- **New features,** proposed and not decided: saving progress to a file to move it to another device, control from the keyboard on the desktop, pronunciation of Slovak words.

## Decided not to do

- Building the site in GitHub Actions on every push: commits can be unstable, see [DECISIONS.md](DECISIONS.md#platforms-and-releases).
- Moving the Android key out of the project folder.
- A separate `id` field for words: see "Words" in [DECISIONS.md](DECISIONS.md#words).
