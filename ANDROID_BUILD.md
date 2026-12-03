# Android APK

The Android app wraps the existing Vite site with Capacitor. Build a debug APK on Windows with Android Studio/SDK installed:

```powershell
npm ci
npm run android:sync
npm run android:apk
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. It is a debug-signed installable build, suitable for testing and direct installation; publishing to Google Play requires a separately signed release build.

GitHub Actions also builds the debug APK on pushes to `main`/`master` and on manual `workflow_dispatch`. Download `atlas-kr-debug-apk` from the completed workflow run's Artifacts section.
