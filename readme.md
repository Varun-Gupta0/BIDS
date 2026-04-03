# BIDSapp

A React Native social app built with Expo and Firebase providing feed, leaderboard, notifications, profile, moderation and points features.

## Quick Start
1. Install dependencies:
   - `npm install`
2. Start Expo:
   - `npm run start`
   - `npm run android` / `npm run ios` / `npm run web`
3. Setup Firebase:
   - Add your Firebase config in `src/features/shared/lib/firebase/client.ts`.
   - Use `firebase init` or configure manually as needed.
4. Type check:
   - `npm run typecheck`

## Project Structure
- `app/` - Expo Router pages and layout.
- `src/features/` - feature modules (auth, feed, leaderboard, likes, moderation, notifications, profile, points).
- `src/features/shared/lib/firebase` - Firebase initialization and client.
- `src/features/shared/ui` - shared UI components (Card, PrimaryButton).
- `functions/` - Cloud functions backend code.

## Key Functionality
- `auth`: login/signup state and Firebase Auth.
- `feed`: post feed and interactions.
- `likes`: like/unlike data layer.
- `leaderboard`: points-based ranking.
- `notifications`: notifications repository and UI.
- `moderation`: report content workflow.
- `profile`: user profile management.
- `points`: point delta calculations and rules.

## Notes
- Linting is intentionally stubbed as `echo lint_skipped_use_typecheck`.
- `scripts/seed.js` can seed local test data.
- Firestore rules and indexes are defined in `firestore.rules` and `firestore.indexes.json`.

## Contributing
1. Create a new branch.
2. Run and pass `npm run typecheck`.
3. Follow existing folder conventions for new features.
