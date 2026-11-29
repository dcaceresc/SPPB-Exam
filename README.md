# SPPB Exam

SPPB Exam is a mobile application built with Ionic, Angular, and Capacitor to support physical performance assessment using the Short Physical Performance Battery (SPPB).

## What the app does

The app guides users through three functional tests:

- Balance test
- Gait speed test
- Chair stand test

During the assessment, the app records test values, calculates section scores, and shows a final SPPB summary.

## Main features

- Step-by-step SPPB flow
- Balance, speed, and chair stand scoring
- Final results summary
- Language selection (Spanish and English)
- Light and dark theme support

## Support the project

SPPB Exam is an open-source, general-purpose tool for anyone who needs to administer the SPPB assessment. Using it is free, and supporting it is optional: it changes nothing in the app.

If the app is useful to you, you can help maintain it through:

- [Ko-fi](https://ko-fi.com/dcacerescdev) — the main option.
- [PayPal](https://www.paypal.com/paypalme/dcacerescdev) — the alternative.

Both live in a single constant in `src/app/support-links.ts`, so the change is one line per link.

## License

Released under the [MIT License](LICENSE). You may use, modify and redistribute it, including commercially, as long as the copyright notice and this permission notice are kept.

## Privacy notes

Based on the current implementation:

- The app stores only local preferences for language and theme.
- Test results are handled during app usage and shown in the final summary flow.
- No account, authentication, or automatic external data sync was identified in this version.
- No access to camera, microphone, contacts, or location was identified in this version.

See `privacy.html` for the privacy policy page.

## Tech stack

- Ionic
- Angular
- Capacitor
- Android native project

## Development

Install dependencies:

```bash
pnpm install
```

Run the app in development:

```bash
pnpm start
```

Build the web app:

```bash
pnpm build
```

Run tests:

```bash
pnpm test
```

## Project notes

- Android app name: `SPPB Exam`
- Android package ID: `com.dccstudio.sppbexam`

## Building for Android

Capacitor copies `www/` into the native project instead of reading the source. Compiling in Android Studio without syncing first packages the previous build, and the app then shows an older commit in its build stamp.

Use one command for both steps:

```bash
pnpm android:sync
```

When the change touches native configuration — plugins, permissions, the manifest — Gradle can reuse intermediates from the previous build and package files that no longer exist. Clean first:

```bash
pnpm android:rebuild   # sync, then gradlew clean
```

Then, in Android Studio: **Build → Clean Project**, and generate or run the APK. The clean matters: stale Gradle intermediates can package files from the previous build, such as a plugin list that still names plugins already removed.

To confirm what you installed, look at the build stamp on the balance screen: version, commit and date. If the commit is not the one you just built, the bundle is stale.

## Android supported devices

The project builds with `minSdkVersion = 28` (`android/variables.gradle`). Angular requires `Chrome >= 111` (see `.browserslistrc`), and the app runs inside the system WebView, so the minimum SDK was raised from 24 to 28 to match the platforms where that browser version is reachable: Android 9 (API 28) and newer ship WebView versions that can meet the requirement, while older releases are stuck with WebViews that cannot.

The limit of this decision is honest and worth stating: `minSdkVersion` is not a guarantee. A device that satisfies API 28 or newer but keeps its WebView pinned below Chrome 111 — because the user disabled updates or the vendor stopped shipping them — can still fail to run the app, because the WebView, not the SDK level, is what executes the code. The store listing and the release notes should keep both conditions in mind.

Note: the Android Gradle build cannot be verified on this machine because there is no JDK installed, so `android/variables.gradle` is checked by reading it.

## Version and release

### Single version source

The app version has a single source of truth: the `version` field of `package.json`, in semver format (`major.minor.patch`). The project advances through its minor series towards `1.0.0`, the first production version.

Everything else is derived from that value:

- Android `versionName` is the same semver value.
- Android `versionCode` is `major*10000 + minor*100 + patch`, so `1.0.0` produces `10000`.
- The build stamp shown in the app uses the same version, together with the short commit and the build date.

No other file and no documentation repeats the version number: read it from `package.json`.

### How to bump the version

1. Edit only the `version` field of `package.json`, following semver: increment the patch for a fix, the minor for a feature and the major for a breaking release.
2. Run `pnpm build-info` to regenerate `android/version.properties` and `src/assets/build-info.json`.
3. Continue with the release pipeline below.

`pnpm start`, `pnpm build`, `pnpm watch`, `pnpm test` and `pnpm lint` run the generator automatically.

### Full build pipeline

```bash
pnpm build
npx cap sync android
cd android && ./gradlew bundleRelease
```

`pnpm build` generates the version files and builds the web app into `www/`, `npx cap sync android` copies the web assets and native config into the Android project, and `./gradlew bundleRelease` produces the signed release bundle at `android/app/build/outputs/bundle/release/`.

### Release signing

`android/app/build.gradle` reads the release keystore from `android/keystore.properties`, which contains four keys:

```properties
storeFile=/absolute/path/outside/the/repo/sppb-release.keystore
storePassword=********
keyAlias=sppb-release
keyPassword=********
```

`storeFile` may be absolute or relative. A relative value is resolved against the `android/` directory, the same directory that holds `keystore.properties`, not against the `android/app/` module.

The keystore file itself must stay **outside the repository**: it is the only real secret. `keystore.properties` lives in `android/` and is excluded by `.gitignore`, so it is never committed either. Never commit a keystore or its passwords. If `android/keystore.properties` is absent, the Gradle build still works: the release variant is simply built without a release signing config, so a clean clone can always compile in debug mode.

### Generated files

These files are generated by `scripts/build-info.mjs` and must not be edited by hand. They are ignored by git:

- `src/assets/build-info.json` — the build stamp (version, version code, short commit, build date). It is published as an asset and read at runtime, so no source file is generated and a clean clone builds without running the generator first; if the asset is missing, the app simply shows the default `dev` stamp.
- `android/version.properties` — `sppbVersionName` and `sppbVersionCode`, read by `android/app/build.gradle`. If the file is missing, the Gradle configuration stops with a message telling you to run `pnpm build` first, so no build is ever labelled with an invented version.

The version helpers live in `scripts/version.mjs` and their tests in `scripts/version.test.mjs` and `scripts/build-info.test.mjs` (`pnpm test:scripts`).
