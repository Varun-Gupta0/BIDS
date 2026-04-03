# BIDSapp Project Context

## Overview
- BIDSapp is a React Native app built with Expo + Expo Router.
- Uses Firebase for backend services (auth, Firestore, notifications, storage likely).
- Core user features: feed, likes, leaderboard, profile, moderation, notifications.
- Includes both mobile and web support via `react-native-web`.

## Tech Stack
- React Native 0.83 (Expo managed)
- Expo v55
- TypeScript
- Firebase (v12)
- NativeWind / Tailwind CSS for styling
- Zustand for state management
- ESLint + Prettier for lint/format

## Architecture
- App routes under `app/`:
  - `(auth)/login`, `(auth)/signup`
  - `(tabs)/feed`, `leaderboard`, `notifications`, `profile`
- Feature modules under `src/features/`:
  - `auth`, `feed`, `leaderboard`, `likes`, `moderation`, `notifications`, `profile`, `points`
- Shared library:
  - `src/features/shared/constants`, `state/sessionStore`, `theme`, `types/models`, `ui`
- Firebase client config in `src/features/shared/lib/firebase/client.ts`

## Key Components
- `useAuthViewModel`, `useFeedViewModel`, etc. are hooks encapsulating feature state + operations.
- Repos like `firebasePostRepository.ts` and `firebaseLikeRepository.ts` wrap Firestore operations.
- `calculatePointDelta` defines point changes for app gamification.

## Deployment / Running
- `expo start`
- `expo start --android`, `--ios`, `--web`
- Firebase rules in `firestore.rules` and indexes in `firestore.indexes.json`.

## Notes
- `scripts/seed.js` seeds data to Firestore (if used).
- `functions/` contains cloud function code (Node).