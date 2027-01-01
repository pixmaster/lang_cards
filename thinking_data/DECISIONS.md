# Decisions

What has been decided and why. How the code works is in [CLAUDE.md](../CLAUDE.md), open questions are in [TASKS.md](TASKS.md).

This file describes the present: when a decision changes, correct it here instead of adding a new entry below. The history is in git.

## Platforms and releases

- **One codebase for the web, desktop and Android.**
- **The web version is on GitHub Pages:** https://pixmaster.github.io/lang_cards/. `.github/workflows/static.yml` publishes the folder `site/` when a push to `master` changes it, and does not build anything.
- **The site is updated only with a release,** because commits in between can be unstable. `site/` is in git and is written only by `npm run release`, when everything else has been built: a failed build does not change it. The site is published when the release commit gets into `master`. It is copied from the web version in `release/`, not from `dist/`, where the Android build is the last one. `dist/` is not in git, because every build changes it.
- **Links in the build are relative** (`base` in `vite.config.js`), because Pages serves the app from a subfolder. Android and Electron work with them too.
- **The app is going to be published on Google Play.** What is left for that is in [TASKS.md](TASKS.md#for-google-play).
- **The application id is `io.github.pixmaster.langcards`,** the same for Android and Windows: it is built from the author's GitHub account, so nobody else has a claim to it. After the first upload to Google Play it cannot be changed. Until 2026-12-28 it was `com.lang_cards.app`, which Android treats as another app.
- **`npm run release` makes both an APK and an AAB:** the APK for GitHub, the AAB because Google Play takes new apps only in this format.
- **The APK updates itself from the releases on GitHub,** and always with the user: the app offers the new version in the settings, downloads the APK, and the installer of Android asks whether to install it. Nothing happens by itself, and it need not. The whole APK is replaced, not only the web part: that would be a smaller download, but the author does not want it.
- **The author makes the release on GitHub and adds the files by hand.** The app takes the latest release, its version from the tag and the first file `.apk`. A release without an APK is not offered, and neither are drafts and pre-releases, because GitHub does not count them as the latest.
- **The build for Google Play has no update of its own,** neither the code nor the permission to install: Google Play does not allow it. That is why Android has two flavors, `github` for the APK and `play` for the AAB.
- **The update is checked without GitHub:** downloading 38 MB takes minutes. `check-android.mjs` builds the app as version 0.0.1 (the build type `outdated`, with the same key), answers it instead of GitHub and gives it the APK from `release/`.
- **A new version is shown by a dot on the button of the settings,** not by a window over the cards. The app looks for it at the start and then once a day; if there is no network, it says nothing.
- **Android 7 is the oldest supported version** (`minSdk` 24): Capacitor 8 needs it, and Google Play needs `targetSdk` 36, which comes with Capacitor 8.
- **The icons of the system bars follow the theme,** not the system: light on the dark themes, dark on the light one (`src/hooks/useTheme.js`). Until the page has loaded they are light (`SystemBars` in `capacitor.config.json`), as the first theme needs. On the newest Android the system chooses the color of the bar at the bottom itself, and it is seen on both.
- **A release is a commit with a tag, and its files have the same version,** as in `voice_dictation`: this way it is known from which code a file was built. So the version is raised before the build, and the commit hook does not raise it again: it counts from the last commit (`scripts/bump-version.js`). The release stops if something in the folder changes during the build. Unlike in `voice_dictation`, a release always makes a commit, because it changes `site/`.
- **A release is made in the branch where it is started,** `master` too, unlike in `voice_dictation`: the author does not want a new branch for it. It does not push, the author does. A release from another branch is merged with a merge commit: after a squash the tag would stay outside `master`.
- **Every commit raises the patch version**, the same for all platforms. The Android `versionCode` is made from it, as in `voice_dictation`: Google Play needs it to grow. The cost: Android does not install an older version over a newer one.
- **The Android key is in the project folder and in `.gitignore`**, not outside the project: the author sees no point in moving it. Keep a copy elsewhere: `git clean -fdx` deletes ignored files too, and without the key users have to uninstall the app to get an update.
- **The key was replaced on 2026-12-28**, because the old one was in the public repository. Do not sign anything with the old one. An app signed with it has to be uninstalled once before the new version can be installed.
- **An empty `release.key.password` means the same password as `release.store.password`**, as in the author's project `voice_dictation`: a PKCS12 file has one password for both. The passwords are only in `android/local.properties`, which is not in git.

## Licenses

- **The app is under PolyForm Noncommercial 1.0.0** (`LICENSE`): the author wants it to be free for personal use and not for business. It is written for programs, unlike the Creative Commons "NC" licenses. It allows schools and charities too. It does not limit the author, who can sell the app or give another license. Until 2026-12-28 `package.json` said MIT, so somebody who took a version from that time may refer to it.
- **The words are under CC0** (`LICENSE-WORDS`): anybody can take them for anything, and that cannot be taken back. The author made the sets, partly with AI, so they may be given away. Only add words that may be given away: not copied from a textbook or another app.
- **The app shows the licenses of its libraries** (`src/components/Licenses`), because MIT and Apache 2.0 ask to keep them in every copy. A new library in `dependencies` has to be added there; `check-app.mjs` checks it. The speech recognition is not in `dependencies`: tinyasr and Silero VAD are named there by hand. The Windows version also has the files that electron-builder adds.

## Words

- **The word itself is its id,** there is no separate field. Take it together with the translation: one word is not enough, because «východ» is both «выход» and «восток», and «курица» is both «sliepka» and «kurča». The same pair in several sets is the same word. The cost: a corrected typo makes a new word, and its progress starts again.
- **Words and phrases are in separate sets.** In a mixed set the quiz gives the answer away: one sentence among three words. A set of phrases says so itself, with `"phrases": true`, and the app does not guess it from the group: groups are for the list and may change. `check-words.mjs` finds a group in which some sets have the mark and some do not.
- **A word has one card in the whole pair.** Another meaning is another card: «izba» is «комната» in `home` and «номер» in `hotel`. `check-words.mjs` finds repeats.
- **One text is not twice in a set.** Either synonyms share a card («sedačka / gauč»), or the translation says which one is meant («жить (в доме, в городе)» is «bývať»).
- **Other forms of a word are left out:** «ponožka» next to «ponožky», «učiteľka» next to «učiteľ». Exceptions are words of their own, such as «priateľka».
- **A set has 15 to 45 cards.**
- **«ё» is written everywhere** in Russian words: a learner needs to see it.
- **The sentences of level B1 are a group of their own,** last in the list. The author misses live phrases when learning, and they show grammar too.
- **The levels are an estimate** by how common a word is, not taken from an official list.
- **CSV is for a person who checks the translation:** they get a table, correct it and send it back, without the editor or JSON.
- **A set has one format, a word per line,** whoever writes it: the editor and `csv2json` use the same `scripts/lib/sets.js`. This way git shows which words have changed.
- **CSV has no genders.** `csv2json` and pasting in the editor take a gender from the existing set by the word, not by its position: otherwise inserting one word gives wrong genders to all the words after it. A new word gets `null`. A corrected word keeps the gender, and both programs name it, because another word may have another gender.
- **A set has a group,** one of `groups` in `settings.json`. A set without a known group is shown in the first one, so that it is not lost, and `check-words.mjs` reports it.
- **All pairs have the same cards, and `ru-sk` is the original:** the same files, the same cards in the same order. `ru-en` takes its Russian side from there, with the genders, `en-sk` its Slovak side, and the English text of a card is the same in both. When `ru-sk` changes, change the other two as well.
- **English is American, as in the interface.** Where the British word is another one, it stands after a slash: «apartment / flat». Verbs have "to", so that «to work» is not «work». Two cards never have the same English text: what is meant is in brackets, such as «to buy (once)» for «kúpiť» and «to buy (regularly)» for «kupovať», or «(formal)» and «(informal)».
- **English words have no gender,** because English has none. A language without an entry in `genders` of `settings.json` has no genders: the editor does not offer them and `check-words.mjs` does not accept them.

## Progress

- **It suggests and never stops the learner.** After a round there are always more words, also when all of them are done for today, and nothing says "enough for today". Words to review are shown as a number at the topic, not as a duty. The author: some people can do more, and some have a good day today.
- **After a round one can go on with the next topic** or with more words of the same one. It is a button and never happens by itself: whether to finish a topic is up to the learner. The next topic is the next one in the list, as the list shows it, and after the last topic of a group comes the next group. Topics with nothing new and nothing to review today are skipped, unless all of them are like that. After a review the topic that was open before it is offered first.
- **Rounds of 15 words,** because a round is easier to finish than a topic of 44. If fewer than 5 words would be left, they join the round. First the words that are due, then the new ones, then any others.
- **A word is learned after five right answers in a row,** which bring it back in 1, 3, 7 and 18 days; after that it comes once a month. An unknown word starts again and returns in the same round after three others.
- **A right answer ahead of time changes nothing:** remembering a word five minutes later does not show that it is learned. A wrong one always counts.
- **There are two scopes, by topics and all words,** with a switch at the top of the list of topics. "All words" is for those who do not want to choose: every topic of the pair, A2 and phrases too, in random order. There is no topic to choose in it, and no "Review today" either, because every round starts with the words that are due anyway.
- **In "all words" a round has either words or phrases, chosen at random.** They never meet in a round, and there is no order of rounds: the author does not want one. The chance is the same for both, not by their number: otherwise a few phrases to review would hardly ever come while there are many new words. When there is nothing for today in one of the two, the other goes on.
- **The scopes share nothing but the words:** each has its own progress, pair, direction and mode, and a reset clears only the one that is open. A word learned in a topic is new in "all words". Only the colors and the language of the interface are common, because they belong to the app. The first time "all words" opens with the pair, direction and mode of the topics, so that somebody who learns English does not get Slovak.
- **"Review today" takes the words that are due from all topics.** It is an offer in the list of topics, quieter than a chosen topic, and it is not there when nothing is due. The main screen does not remind of it. After the words that are due, "More words" goes on with other words already started; new words come only from a topic.
- **In a review and in "all words" the card names the topic of the word,** because the same word may have another translation in another topic: «izba» is «комната» and «номер». The variants of the quiz are from the topic of the word, so that a phrase does not stand among single words.
- **A review is not kept after a restart:** the app opens with the last topic.
- **Both modes share the progress.** Guessing one of four variants right five times in a row is rare enough.
- **The directions have separate progress:** to recognize a Slovak word is easier than to recall it.
- **"Next" without turning the card over saves nothing:** this way a topic can simply be looked through.
- **Going back and answering again replaces the answer,** because a wrong tap would cost a word its 29 days. In the quiz the first choice stays: trying the other variants is not an answer.
- **The progress is only on the device,** without an account and a server. A phone and a computer have their own.

## Speech

What is left is in [TASKS.md](TASKS.md#checking-speech).

- **Everybody has it: the site, Windows and Android, by topics and in "all words".** The author decided so after trying it on a phone. It is still called experimental in the README.

- **Instead of turning a card over or choosing a variant one can hold a button and say the translation.** It is a button in both modes, in the same place, not a mode of its own. A right word turns the card over, or chooses the right variant, and counts as known.
- **A wrong word is never counted by itself:** the app shows what it heard, and one can say it again or turn the card over. A wrong answer starts a word again, and it may be the recognizer that is wrong. In the quiz it is the same, even if what was heard is another variant.
- **It checks that the word is remembered, not how it is pronounced.**
- **The recognizer is tinyasr, as in the author's project `voice_dictation`,** but its WebAssembly build: one code for the web, Electron and Android, without Rust. The sound does not leave the device. Native code is about five times faster (0.07 s for a word on a Ryzen 7 8745HS, one thread; WebAssembly needs 0.36 s with the plain build and a thorough search, 0.2 s with "relaxed SIMD" and a fast one), but it would need Rust, the NDK and a plugin of our own. Go over to it only if a phone is too slow; then only `src/lib/recognizer.js` and the recording change. The author's phone is not: a word takes 0.3–0.7 s, and a wrong one, with the second try, up to 1–1.5 s.
- **The site downloads the recognition, 35 MB, only when the button is pressed for the first time,** and shows the percent. Then the browser keeps it (Cache API): without that it would be downloaded again after every release, because GitHub Pages marks all files as new. The files are in `site/`, so in git too: 35 MB once, until the model changes.
- **The first try uses a fast search, the one with a hint a thorough one.** With both tries the result is the same: 55 of 60 Russian words and 15 of 18 English ones, as with two thorough searches.
- **The button turns off what a touch does by default** (`onTouchStart`): Android takes half a second of holding for the wish to select the text next to it and takes the touch away, so the recording ended in the middle of a word. A mouse does not show this, only a touch.
- **The text next to the button has the same width whatever it says, and the button stands at the bottom of the row:** the row is centered, and when the text changed to a shorter one, the button moved away from under the finger. A text of several lines grows upwards.
- **The word that was heard stands out when it is wrong,** larger and in the color of a mistake: otherwise it is lost in the sentence around it.
- **The microphone is closed after a minute without use, after a round and when the app is not seen.** Until then it stays open, because opening it takes the beginning of the next word.
- **A word is recognized first without a hint, and only if it is not right, with the text of the card as a hint.** Short words are often not heard at all: of 60 Russian words read by a synthesizer 47 were right without a hint and 55 with it. The hint accepted a similar wrong word once in 78 times. If another word of the topic is heard, there is no second try.
- **Silence is added around the recording:** without 0.4 s of it 33 of those 60 words were right, not 47.
- **Words of one letter, «v», «z» and «s», cannot be said:** the button is off and says why. The author said «z» nine times, and it was heard only when the letter was named, "zet", which is not the word.
- **Diacritics count in single words,** because «koza» and «koža» are different words. In phrases of four words and more, one wrong letter in ten is forgiven.

## Behavior

- **On the main screen is only what is changed all the time:** topic, mode, direction. The pair, the language of the interface and the colors are in the settings. Until 2026-12-28 all of them were equal buttons in one row.
- **The window on Windows has no menu bar:** "File" and "View" came with the template of Electron and have nothing of the app. The menu is hidden and not removed, because its keys are useful: F11 fills the screen, for a projector, and Ctrl + and Ctrl - change the size.
- **Topics are in groups,** by level and by words or phrases, and one group is shown at a time: a list of all of them does not fit on a phone. The group is written in the set.
- **The language of the interface is separate from the direction of translation:** the direction is changed often, and the whole app must not change its language with it. The first time it is the language of the device, if the pair has it, otherwise the first language of the pair.
- **The second mode is called «Варианты», not «Тест»:** it is a way to memorize, not an exam.
- **The light theme is for a projector:** black on a wall is only as dark as the wall itself, so the dark themes are hardly seen there. That is why the light one has more contrast than a screen needs, and strong colors instead of pale ones. Keep it so when changing the colors; `check-app.mjs` measures the contrast of all themes and can save pictures with the light of a room added. It is chosen by hand and does not follow the system: the author wants it for the wall, not for the day.
- **A gender has its color,** the same in all words, darker in the light theme: it helps to remember the gender together with the word. Its name is in the language of the interface, like all other texts, also next to a word in another language.
- **"Back" on Android closes an open panel; otherwise it works as the system wants.** The app takes the button over only while a panel is open (`src/hooks/useBackButton.js`): this way the system keeps its own behavior and animation.
- **"Back" leaves the app in the background and never closes it** (`MainActivity.java`). Android 12 and later does so by itself, but only if the app was opened by its icon, not from Google Play. A closed app gets a new WebView at the next start, and WebView 145 crashed on every second such start.
- **The app works upright and sideways.** Sideways, the quiz has the question on the left and the variants on the right. The sentences of level B1, up to 62 characters, have to fit too.
- **No new CSS without a fallback:** an old phone may have an old WebView. For example, `stretch` is known only since version 138, and before `100dvh` stands `100vh`.
- **Learning logic is apart from the components,** in `src/lib/learning.js`: it is the same for all modes and is tested without a browser. Timers and animation stay in the components.
- **The quiz has exactly one right answer.** Words with the same question or the same answer are not offered together: «Сколько времени?» and «Который час?» are both «Koľko je hodín?».
- **The topic is saved by the file name of its set,** so new sets do not move the choice. If the other pair has no such set, its first topic opens; back in the first pair, the choice is as it was.
- **If the chosen language is not in the new pair, the first language of the pair is used.** A saved state that does not fit is corrected at startup: it used to leave an empty card even after a restart.
