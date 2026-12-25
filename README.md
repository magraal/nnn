# Sandbox Game

Offline sandbox game wrapped as an Android app using Capacitor.

## Build APK

1. Go to the Actions tab.
2. Run "Build APK".
3. Download the artifact "sandbox-apk".

## Local

npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
