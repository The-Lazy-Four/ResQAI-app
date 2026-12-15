# ResQAI — Android app

React Native (Expo SDK 58, expo-router) port of the ResQAI web app. It talks to the same Express backend.

## Modules
| Route | Web equivalent |
|---|---|
| `/crisis` (Home, Map, Assistant, Detect, Ops) | Guest Crisis Portal: SOS, live hazards, safe zones, AI chat, fire/smoke camera, deployment, signals, archive |
| `/hotel/*` | Echo-plus hotel module: guest, staff and admin roles, scenarios, AI call, chat, PDF incident report |
| `/builder/*` | Rescue Builder: auth, 6-step wizard, admin panel, public portal (`/builder/portal/<code>`), live Socket.IO alerts |
| `/console` | SQL module: read-only queries, AI query assistant, AI insights, schema, stats |

## Run
The app uses native modules (camera, speech recognition, WebView), so it needs a development build. Expo Go won't work.

```powershell
cd mobile
npm install
npx expo run:android
```

The default server is `https://resqai-mdo4.onrender.com`. To use a local backend, change the server URL in **Settings** inside the app, for example `http://192.168.x.x:3000`. Cleartext HTTP is allowed.

## Build an APK
```powershell
npx expo prebuild -p android
cd android; ./gradlew assembleRelease
```
You can also use EAS: `npx eas build -p android --profile preview`.

## Notes
- Fire and smoke detection needs the Python YOLO service that the backend proxies to.
- Google sign-in isn't available in the app. The server's OAuth callback redirects to a web page, and Google blocks embedded WebViews. Use email and password instead.
- The hotel siren is replaced by vibration and spoken guidance.
