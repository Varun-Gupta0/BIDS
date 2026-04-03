# BIDS Android Deployment Runbook

This runbook prepares BIDS for:
- local testing via APK
- soft launch via internal/manual distribution
- Play Store-ready AAB

## 1) Environment setup

1. Copy env template:
   - `Copy-Item .env.example .env`
2. Fill `.env` with Firebase values:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`
3. Validate env loading:
   - `npm run start`
   - open app and verify auth/feed connect to Firebase (no config errors in logs)

## 2) EAS setup

1. Install/update EAS CLI:
   - `npm install -g eas-cli`
2. Authenticate:
   - `npx expo login`
3. Initialize project for EAS:
   - `npx eas init`
4. Confirm build profiles in `eas.json`:
   - `development` (APK)
   - `preview` (APK)
   - `production` (AAB)

## 3) Backend deployment check

1. Login Firebase CLI:
   - `firebase login`
2. Deploy backend:
   - `firebase deploy --only functions,firestore`
3. Verify:
   - functions deployed and active
   - rules deployed
   - indexes deployed

## 4) Build APK (testing)

1. Build:
   - `eas build -p android --profile preview`
2. Download resulting APK from EAS dashboard.
3. Install on physical Android device.
4. Validate critical runtime:
   - auth login/signup
   - feed loading
   - create post
   - like post
   - leaderboard refresh
   - notifications render

## 5) Soft launch distribution

1. Share APK with 5-10 target testers from one college.
2. Run a focused checklist:
   - crash-free sessions
   - Firebase calls stable on mobile networks
   - latency on feed/likes/leaderboard acceptable

## 6) Build production AAB

1. Build:
   - `eas build -p android --profile production`
2. Confirm:
   - output is AAB
   - auto versionCode increment applied
   - no debug/dev profile flags

## 7) Play Store readiness checklist (no upload yet)

- App name: `BIDS`
- Package: `com.bids.app`
- Short description and full description drafted
- Screenshots captured:
  - login
  - feed
  - leaderboard
- App icon finalized (512x512)
- Privacy policy URL ready

## 8) Recommended pre-release commands

- `npm run typecheck`
- `cd functions && npm run build`
- `firebase deploy --only functions,firestore`
- `eas build -p android --profile preview`
- `eas build -p android --profile production`
