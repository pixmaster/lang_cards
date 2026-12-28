# Decisions

What has been decided and why. How the code works is in [CLAUDE.md](../CLAUDE.md), open questions are in [TASKS.md](TASKS.md).

This file describes the present: when a decision changes, correct it here instead of adding a new entry below. The history is in git.

## Platforms and releases

- **One codebase for the web, desktop and Android.**
- **The web version is on GitHub Pages:** https://pixmaster.github.io/lang_cards/. `.github/workflows/static.yml` publishes the folder `site/` when a push to `master` changes it, and does not build anything.
- **The site is updated only with a release,** because commits in between can be unstable. `site/` is in git and is written only by the last step of `npm run release`, when everything else has been built: a failed release does not change it. `dist/` is not in git, because every build changes it.
- **Links in the build are relative** (`base` in `vite.config.js`), because Pages serves the app from a subfolder. Android and Electron work with them too.
- **The app is going to be published on Google Play.** What is left for that is in [TASKS.md](TASKS.md#for-google-play).
- **The application id is `io.github.pixmaster.langcards`,** the same for Android and Windows: it is built from the author's GitHub account, so nobody else has a claim to it. After the first upload to Google Play it cannot be changed. Until 2026-12-28 it was `com.lang_cards.app`, which Android treats as another app.
- **`npm run release` makes both an APK and an AAB:** the APK to install by hand, the AAB because Google Play takes new apps only in this format.
- **Android 7 is the oldest supported version** (`minSdk` 24): Capacitor 8 needs it, and Google Play needs `targetSdk` 36, which comes with Capacitor 8.
- **The icons of the system bars are always light** (`SystemBars` in `capacitor.config.json`), because all themes are dark. A light theme would need `SystemBars.setStyle`.
- **Every commit raises the patch version**, the same for all platforms. The Android `versionCode` is made from it, as in `voice_dictation`: Google Play needs it to grow. The cost: Android does not install an older version over a newer one.
- **The Android key is in the project folder and in `.gitignore`**, not outside the project: the author sees no point in moving it. Keep a copy elsewhere: `git clean -fdx` deletes ignored files too, and without the key users have to uninstall the app to get an update.
- **The key was replaced on 2026-12-28**, because the old one was in the public repository. Do not sign anything with the old one. An app signed with it has to be uninstalled once before the new version can be installed.
- **An empty `release.key.password` means the same password as `release.store.password`**, as in the author's project `voice_dictation`: a PKCS12 file has one password for both. The passwords are only in `android/local.properties`, which is not in git.

## Words

- **The word itself is its id,** there is no separate field. Take it together with the translation: one word is not enough, because «východ» is both «выход» and «восток», and «курица» is both «sliepka» and «kurča». The same pair in several sets is the same word. The cost: a corrected typo makes a new word.
- **CSV is for a person who checks the translation:** they get a table, correct it and send it back, without the editor or JSON.
- **A set has one format, a word per line,** whoever writes it: the editor and `csv2json` use the same `scripts/lib/sets.js`. This way git shows which words have changed.
- **CSV has no genders.** `csv2json` and pasting in the editor take a gender from the existing set by the word, not by its position: otherwise inserting one word gives wrong genders to all the words after it. A new word gets `null`. A corrected word keeps the gender, and both programs name it, because another word may have another gender.
- **English words have no gender,** because English has none. A language without an entry in `genders` of `settings.json` has no genders: the editor does not offer them and `check-words.mjs` does not accept them.

## Behavior

- **"Back" on Android closes an open menu; otherwise it works as the system wants.** The app takes the button over only while a menu is open (`src/backButton.js`): this way the system keeps its own behavior and animation.
- **The app works upright and sideways.** On a low screen the card gets lower, and the variants of the quiz stand in one row.
- **No `stretch` in the styles:** WebView knows it only since version 138, and an old phone may have an older one.
- **Learning logic is apart from the components,** in `src/learning.js`: it is the same for all modes and is tested without a browser. Timers and animation stay in the components.
- **The quiz has exactly one right answer.** Words with the same question or the same answer are not offered together: «Сколько времени?» and «Который час?» are both «Koľko je hodín?».
- **The topic is saved by the file name of its set,** so new sets do not move the choice. If the other pair has no such set, its first topic opens; back in the first pair, the choice is as it was.
- **If the chosen language is not in the new pair, the first language of the pair is used.** A saved state that does not fit is corrected at startup: it used to leave an empty card even after a restart.
