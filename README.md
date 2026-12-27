# Scanner APP

Scans paper documents with the phone camera and saves them as PDF or JPEG. Works on Android and iPhone. Scans stay on the phone.

- Finds page edges, crops and straightens, with manual adjustment. Uses Google ML Kit on Android and VisionKit on iPhone, both on the phone itself.
- Scan a single page or a batch into one document.
- Several pages per document: add, reorder, rotate, delete.
- Color, grayscale or black and white, per page or for all pages. The original scan is always kept.
- Import existing photos, search and rename documents.

## Run it

Needs Node 22 or later. This app has native code, so it does not run in Expo Go.

```sh
npm install
npm run android     # needs Android Studio and a phone or emulator
npm run ios         # needs a Mac with Xcode
```

To build an Android APK:

```sh
npx expo prebuild --platform android
cd android
./gradlew assembleRelease      # gradlew.bat on Windows
```

The APK lands in `android/app/build/outputs/apk/release/`. It is signed with a debug key: fine for your own phone, not for Google Play.

## Check it

```sh
npm run typecheck
npm test
```

## Where things are

| Path | What it does |
| --- | --- |
| `src/app` | The two screens: document list and document |
| `src/lib/capture.ts` | Document scanner, plain camera and photo import |
| `src/lib/library.ts` | Stores documents and page images on the phone |
| `src/lib/looks.ts` | Grayscale and black and white |
| `src/lib/pdf.ts`, `src/lib/export.ts` | Creates, saves and shares PDFs and images |
