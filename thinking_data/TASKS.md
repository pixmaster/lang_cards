# Tasks

Only what is open: remove a task when it is done. Decisions and their reasons are in [DECISIONS.md](DECISIONS.md).

Tidying up, the new interface and the new sets are done. New features come next.

## Checking speech

Only for Slovak. Everybody has it now, as an experiment.

- **Try what has not been tried:** phrases, and wrong words said on purpose. With `npm start` the attempts are in the browser: `copy(localStorage['app-speech-log'])` in the console copies them. `hinted` is there when the first try was not right.
- **How well it hears the author:** of 28 words, without those of one letter, 25 were right at the first attempt, two of them with the hint, and the other three when said again. Short words such as «tu», «bez», «keď» are heard. What is misheard is mostly «e» after a consonant that a Russian speaker makes soft: «mesto» as «miesto», «veľmi» as «vilmi». «Miesto» is another word, so this is not to be forgiven.
- **Why a word took 0.35 s in one session and 0.77 s in another** on the same computer is not known. It does not grow with the number of attempts.
- **How a phone with little memory bears it** is not known: in the emulator the recognition takes about 190 MB.
- **After the first release with it, try the microphone on the site:** only there is it seen how GitHub Pages gives the files of the model.
- **Safari and Firefox** have not been tried, only Edge, Electron and Android.
- **A check with recordings** in `thinking_data/scripts/`.
- **English and Russian answers,** with the model `en-ru-uk`, another 32 MB.

## Android

- **WebView 159 sometimes crashes in the background** when Android asks it to free memory (`onTrimMemory`), seen in the emulator. The app is not on the screen then, but it starts anew the next time. How often differs from one start of the emulator to another, from never to almost always, in 0.0.41 too; nothing of ours is in the stack. Look whether a newer WebView still does it.
- **Registration of the developer with Google:** in 2027 Android [starts to ask for it](https://developer.android.com/developer-verification) everywhere, also for an APK that is not from Google Play. Find out what that means for the updates from GitHub.

## For Google Play

Requirements as of December 2026; check them again before publishing.

- **A privacy policy,** because the app asks for the microphone.
- **A closed test,** if the developer account is personal and was created after November 13, 2023: [12 testers for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465).

## Later

- **Check the translation of the new cards.** About 1000 of the 1898 cards came from sets that were made in advance; a Slovak speaker has to look through them, the phrases first. The tables for that are in `src/assets/words/ru-sk/csv/`. Doubtful:
  - `ph_shop`: «Na odnos, prosím» (or «So sebou»?), «Ostatné nechajte» as «Сдачи не нужно».
  - `hobbies`: «turistika» as «туризм» (or «походы»?).
  - `b1_conditions`: «Radšej by si mi to povedal skôr» as «Лучше бы ты сказал мне раньше» (or «Radšej si mi to mal povedať skôr»?).
  - `b1_descriptions`: «Počasie je také, že je od obeda akoby noc».
- **Check the English.** All of it, in `ru-en` and `en-sk`, was translated by AI and not checked by a person. A correction goes into both pairs. Doubtful:
  - `ph_meeting`, `ph_help`, `b1_past_and_plans`, `b1_passive`, `b1_reported_speech`: the phrases about Slovak («Я учу словацкий») are the same in `ru-en`, where English is learned.
  - `feelings`: «злость» as «rage». `hobbies`: «turistika» as «hiking / tourism».
- **New features,** proposed and not decided: saving progress to a file to move it to another device, control from the keyboard on the desktop, pronunciation of Slovak words.

## Decided not to do

- Building the site in GitHub Actions on every push: commits can be unstable, see [DECISIONS.md](DECISIONS.md#platforms-and-releases).
- Moving the Android key out of the project folder.
- A separate `id` field for words: see "Words" in [DECISIONS.md](DECISIONS.md#words).
