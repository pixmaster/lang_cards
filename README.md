# Lang Cards

Flashcards for learning the words of a foreign language: in the browser, on Windows and on Android. The app remembers which words you know and brings them back when it is time to review them.

There are three pairs: Russian–Slovak, Russian–English and English–Slovak. Each has the same 60 topics with about 1,900 words and phrases, from A1 to B1. The interface is in English, Russian and Slovak.

**[Try it in the browser](https://pixmaster.github.io/lang_cards/)** · **[Download for Android and Windows](https://github.com/pixmaster/lang_cards/releases/latest)**

| Cards | The answer | Quiz, light theme | Topics |
| --- | --- | --- | --- |
| ![A card with a Russian word and a microphone button under it](docs/screenshots/card.png) | ![The same card turned over: the Slovak word and the buttons "I don't know" and "I know it"](docs/screenshots/answer.png) | ![A word with four translations to choose from and a microphone button under them, in the light theme](docs/screenshots/quiz.png) | ![The list of topics with the progress of each and the words to review today](docs/screenshots/topics.png) |

## Features

- **Cards and a quiz:** Turn a card over and say whether you knew the word, or choose one of four translations. Both share the progress.
- **Progress:** A word you know comes back after 1, 3, 7 and 18 days, then once a month. The app suggests and does not limit: there are always more words, in the same topic or in the next one. The progress stays on the device.
- **By topics or all words:** Learn one topic at a time, or all words of the pair in random order. Each way has its own progress.
- **Say it aloud (experimental):** In the cards and in the quiz, hold the microphone button and say the Slovak translation. The recognition runs on your device, and your voice does not leave it. In the browser it is downloaded when you press the button for the first time (35 MB, once).
- **Genders in color:** Each gender has its own color, to remember it together with the word.
- **Updates on Android:** The app shows when there is a new version on GitHub, downloads it and opens the installer. The progress stays.
- **Four color themes:** Three dark ones and a light one, with enough contrast for a projector.
- **Word editor:** A separate local program for making and changing sets of words, see [src_editor/README.md](src_editor/README.md).

## Development

The web, Windows and Android versions are made from one codebase: [Preact](https://preactjs.com) and [Vite](https://vite.dev), with [Electron](https://www.electronjs.org) for the desktop and [Capacitor](https://capacitorjs.com) for Android.

You need [Node.js](https://nodejs.org) (the LTS version), and [Android Studio](https://developer.android.com/studio) for the Android app.

```bash
npm install
npm run speech:get # the recognition of Slovak speech, 35 MB, once: every build needs it
npm start          # the app on http://localhost:3005
npm run editor     # the word editor on http://localhost:4317
npm test
npm run build      # the web version, into dist/
```

### Desktop (Electron)

Install the dependencies of the desktop version once: `npm install` in the `electron` folder.

```bash
npm run electron:start     # build and run
npm run electron:build     # a portable exe, into release/
```

### Android (Capacitor)

```bash
npm run android:start      # build and run on a device or an emulator
npm run android:build      # a signed APK and AAB, into release/
```

`android:build` needs the key `android/app/langcard-android-release-key.p12` and its password in `android/local.properties`; they are not in the repository.

### Building everything

```bash
npm run release
```

Empties the `release` folder and builds all versions into it, with the version number in the name: the web version (a folder for a web server), the portable Windows program and two signed Android packages: an APK for GitHub and an AAB for Google Play. Then it updates the `site` folder, commits it together with **all other changes in the project folder** and adds the tag `v<version>`. The commit goes into the current branch. If a build fails, there is no commit and no tag: fix the cause and run it again.

Nothing is pushed: the command for that is shown at the end. The release on GitHub is made by hand, from the tag and with the APK: the installed Android apps take the update from there. GitHub Pages publishes the new version when the commit gets into `master` on GitHub. If the release was made in another branch, merge it with a merge commit, not a squash, otherwise the tag stays outside `master`.

The commands for a single platform above put their result into `release` too and leave earlier versions in place.

It needs everything that the desktop and Android versions need, see above.

## License

- **The app:** [PolyForm Noncommercial 1.0.0](LICENSE). Use it, change it and share it for any noncommercial purpose, with the notice at the top of the license.
- **The words and translations** in `src/assets/words`: [CC0 1.0](LICENSE-WORDS). Do anything you like with them, also for money.
- **The libraries** have their own licenses. The app shows them in the settings.
