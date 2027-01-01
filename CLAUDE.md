# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Flashcards for learning words: the web version, a desktop program (Electron) and an Android app (Capacitor) from one codebase. Setup and requirements are in [README.md](README.md), the word editor is described in [src_editor/README.md](src_editor/README.md).

`thinking_data/` holds what the code does not show. Read it before changing behavior, and keep it up to date without being reminded: correct entries in place, do not add history.

- [thinking_data/DECISIONS.md](thinking_data/DECISIONS.md): decisions with their reasons.
- [thinking_data/TASKS.md](thinking_data/TASKS.md): open tasks, questions for the author, proposals, and what was decided against.
- `thinking_data/scripts/`: checks and other working scripts. The purpose and the command are at the top of each one.

Write documentation and comments in English. What the user sees is translated: `src/assets/intl_<lang>.json`.

## Commands

```bash
npm start                  # the app on http://localhost:3005
npm run build              # into dist/, which Electron and Android copy
npm run speech:get         # the files for checking Slovak speech, 35 MB, into speech/; once, every build needs them
npm run editor             # the word editor on http://localhost:4317
npm run topics:generate    # topics.json of ru-sk; for another pair, add: -- src/assets/words/ru-en
npm run json2csv           # words of ru-sk to csv/, for editing in a spreadsheet
npm run csv2json           # and back
npm run release            # raises the version, builds everything into release/, updates site/, commits ALL changes to the current branch and adds the tag; does not push
npm run electron:build     # portable exe
npm run android:build      # signed APK and AAB; needs the key and android/local.properties, see DECISIONS.md
npx eslint src scripts src_editor thinking_data
npm test                   # the learning logic, and what the scripts do with words
node thinking_data/scripts/check-words.mjs    # after changing words
node thinking_data/scripts/check-app.mjs      # after changing the app
node thinking_data/scripts/check-android.mjs  # after npm run android:build, in its own emulator
```

- The version is in `package.json`. `.husky/pre-commit` raises the patch number on every commit (`scripts/bump-version.js`) and runs `npx cap sync android`. Gradle and electron-builder read `package.json` themselves, so do not raise the version by hand, except for minor and major: `npm version minor --no-git-tag-version`, and stage `package.json`.
- The builds put their results in `release/`, with the version in the name (`scripts/to-release.js`); the build of the web version alone, `npm run build`, does not. Capacitor versions of `cli`, `core` and `android` go up together. `site/` is what GitHub Pages publishes: only `scripts/release.js` changes and commits it, do not do it by hand. `dist/`, `electron/dist/` and `android/app/build/` are working folders.
- ESLint also formats the code: tabs in JS, two spaces in JSON.

## Architecture

- `src/components/App` owns the state: theme, language of the interface, scope, topic, and for each scope the pair, language of the questions and mode. It loads the list of topics and the words, and shuffles the words. `useSaved` keeps the state in `localStorage` (`app-theme`, `app-ui-lang`, `app-scope`, `app-topic`).
- A scope is `topics` (one topic at a time) or `all` (all words of the pair). They must not share anything: `src/hooks/useChoices.js` is called once for each and keeps its pair, language, mode and progress under its own prefix, `app-` for the topics and `app-all-` for all words (`app-lang-pair` and `app-all-lang-pair`, `…lang`, `…learn-type`, `…progress-<pair>`). In `all` a round has either words or phrases, at random (`pickWords` in `src/lib/progress.js`).
- `TopBar` has what is changed all the time: topic, mode, direction. `TopicPicker` and `Settings` open over the cards in a `Panel`, which is a `<dialog>`.
- `Round` goes through the words of a topic, or of all topics in a review and in the scope `all`, in rounds, saves the answers and shows `RoundEnd` after each round, with the way to the next topic (`nextTopic` in `src/lib/progress.js`). The learning modes, `FlipCards` and `TranslationQuiz`, show one card of it. A mode gets `word`, all the `words` of its topic, `note` (the name of the topic, only when the words are of several topics), the languages `from` and `to`, `turn` (a new number for every card shown), `onAnswer` or `onAnswerAndNext`, and the navigation as `children`. A new mode is added to the list in `App`, to `learnTypes` and, with its name, to `intl_<lang>.json`.
- In the root of `src` are only `main.jsx` and `index.css`. Hooks are in `src/hooks/`, a file for each, called by its name; code without Preact is in `src/lib/`.
- `src/hooks/useBackButton.js`: the Android "Back". It needs the plugin `@capacitor/app`, so Android is built after `cap sync`, not `cap copy`: only `sync` adds plugins.
- The update of the APK: `src/lib/updates.js` asks GitHub for the latest release, `src/hooks/useUpdate.js` keeps the state for the button in `Settings` and the dot in `TopBar`, and the plugin `Updater.java` downloads the file and opens the installer. Only the Android flavor `github` has the plugin, in `android/app/src/github/`; everywhere else, in the flavor `play` too, `useUpdate` gives `null`. What a flavor has of its own is in its `StorePlugins.java` and manifest.
- `src/lib/learning.js` and `src/lib/progress.js` (when a word comes back, what is in a round, which topic is next): the learning logic without Preact, with tests next to it. Put rules here, and only timers and animation in the components.
- `src/hooks/useProgress.js`: what is known about the words, in `localStorage` under `app-progress-<pair>` or `app-all-progress-<pair>`: `{ "кот|kocúr": { "ru": { "level": 1, "due": 20816 } } }`, by the language of the question; `due` is the number of a day since 1970.
- `src/hooks/useAllSets.js`: the words of all topics, loaded only when there is progress or in the scope `all`: for the counts in `TopicPicker`, the review and the rounds of all words.
- A word can be said aloud in both modes, in every build, only when the answer is Slovak. `SpeakButton` and `src/hooks/useSpeech.js` lead from holding the button to the answer, `src/lib/recorder.js` is the microphone, `src/lib/recognizer.js` with its worker runs tinyasr (WebAssembly), and `src/lib/speech.js`, with tests, decides whether the text of the card was said. `vite.config.js` copies `speech/` into every build. Nothing of it is loaded before the button is pressed for the first time; on the site the worker keeps the files in the Cache API.
- `SmartFitText` picks a font size with which the text fits the card.
- `src/assets/settings.json`: languages, pairs, themes, modes, scopes, groups of topics, and the codes of genders for the languages that have them. No texts: the names are in `intl_<lang>.json`.
- The UI is Preact, without a library of components. Colors are variables of a theme in `src/index.css`, those of the genders too; `src/hooks/useTheme.js` puts the theme on the page and sets the icons of the Android system bars. A new theme goes to `index.css`, to `themes` in `settings.json` and, with its name, to `intl_<lang>.json`.
- `scripts/lib/`: what the scripts share with the word editor: the format of a set, the list of topics, genders for pasted words. Tests are next to it.
- `src_editor/` is a separate local program: a Vite page and a Node server that writes the word files.

### Words

- A set is `src/assets/words/<pair>/<name>.json`, the format is in [src_editor/README.md](src_editor/README.md#file-format). `gender` is `M`, `F`, `N`, `P` or `null`, `group` is one of `groups` in `settings.json`, and a set of phrases has `"phrases": true`.
- The app shows only the sets listed in `topics.json`. The editor regenerates that file on every save; after adding a file by hand, run `topics:generate`. A set without `title` is called by the name of its file.
- To add a pair: a folder in `words/`, the pair in `pairLangs`, and for a new language also `langs`, `intl_<lang>.json` and, if it has genders, `genders`.
