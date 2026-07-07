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
