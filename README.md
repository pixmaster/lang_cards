# Lang Cards

A cross-platform flashcard application designed for learning foreign languages and memorizing vocabulary. Built on a modern JavaScript stack, it supports Web, Desktop (Electron), and Mobile (Android via Capacitor) environments from a single codebase.

Try it in the browser: https://pixmaster.github.io/lang_cards/

## Features

- **Cross-Platform:** Single codebase running seamlessly on Web, Desktop, and Mobile.
- **Built-in Editor:** Dedicated `src_editor` module to easily create, modify, and manage your custom card decks.
- **Native-Like Mobile Experience:** Deep integration with Android system APIs via Capacitor.
- **Progress:** The app remembers the answers and brings a word back when it is time to review it. It suggests and does not limit: there are always more words, in the same topic or in the next one. The progress stays on the device.
- **By Topics or All Words:** Learn one topic at a time, or all words of the pair in random order. Each way has its own progress.

## Tech Stack

- **Core & UI:** Preact, JavaScript, CSS3
- **Bundler:** Vite
- **Desktop Framework:** Electron
- **Mobile Runtime:** Android SDK & Capacitor

## Getting Started

### Prerequisites
Before running the project, ensure you have the following installed:
- [Node.js](https://nodejs.org) (LTS version recommended)
- [Android Studio](https://android.com) (required for building the Android mobile app)

### Development (Web)
Start local dev
```bash
npm start
```

To try checking Slovak words said aloud, a prototype, download the speech recognition first (35 MB, once). The Android app needs it too:
```bash
npm run speech:get
```
Then hold the microphone button under a card and say the translation.

Build
```bash
npm run build
```

### Building everything
```bash
npm run release
```
Empties the `release` folder and builds all versions into it, with the version number in the name: the web version (a folder for a web server), the portable Windows program and two signed Android packages: an APK to install by hand and an AAB for Google Play. Then it updates the `site` folder, commits it together with **all other changes in the project folder** and adds the tag `v<version>`. The commit goes into the current branch. If a build fails, there is no commit and no tag: fix the cause and run it again.

Nothing is pushed: the command for that is shown at the end. GitHub Pages publishes the new version when the commit gets into `master` on GitHub. If the release was made in another branch, merge it with a merge commit, not a squash, otherwise the tag stays outside `master`.

The commands for a single platform below put their result into `release` too and leave earlier versions in place.

Before the first build, install the dependencies of the desktop version: `npm install` in the `electron` folder. The Android packages need the key `android/app/langcard-android-release-key.p12` and its password in `android/local.properties`; they are not in the repository. They also need the speech recognition: `npm run speech:get`.

### Running the Desktop App (Electron)
To build the application in the desktop Electron wrapper:
```bash
npm run electron:build
```

### Running the Mobile App (Android)
To build the application to an Android device or emulator:
```bash
npm run android:build
```

## License

- **The app:** [PolyForm Noncommercial 1.0.0](LICENSE). Use it, change it and share it for any noncommercial purpose, with the notice at the top of the license.
- **The words and translations** in `src/assets/words`: [CC0 1.0](LICENSE-WORDS). Do anything you like with them, also for money.
- **The libraries** have their own licenses. The app shows them in the settings.
