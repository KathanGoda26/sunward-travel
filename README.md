# Sunward Travel

Sunward is a travel discovery, demo reservation, and itinerary-planning app. The React website and Expo app use the same Express API and MongoDB database.

The catalog contains four fictional destinations, six original travel packages, and five generated landscape photographs. All prices are sample amounts in Indian rupees. Demo reservations save a reference and status without charging the traveler or contacting a supplier.

## Run locally

Use Node.js 22.13 or newer, npm, and a local MongoDB instance. Docker Desktop with Compose can start the database included in this project.

~~~powershell
npm ci
npm run db:up
npm run dev
~~~

Open [the React app](http://localhost:5173). The API is available at [localhost:4000/api](http://127.0.0.1:4000/api/health). Its first startup seeds the original catalog. MongoDB data persists in the Compose volume between runs. If MongoDB is already running, skip db:up and set MONGODB_URI in apps/api/.env when needed.

### Expo on Android or iOS

With the API running, open a second terminal and start Metro.

~~~powershell
npm run dev:mobile
~~~

Use Expo Go with SDK 58 support or launch an emulator from the Expo terminal. The Android emulator uses 10.0.2.2 to reach the Windows host. The iOS Simulator uses 127.0.0.1 on the Mac that runs the API.

For Expo Go on a physical device, put the phone and computer on the same network. Set API_HOST=0.0.0.0 in apps/api/.env and restart the API. Set EXPO_PUBLIC_API_URL in apps/mobile/.env to http://<computer-lan-ip>:4000/api, then restart Metro and scan the QR code. Use the computer’s actual address. The example files show the available settings.

### Sync a trip across devices

1. Create a trip on one device, or import a package itinerary and add your own activities.
2. Open **My trips** and **Sync your devices** on the web, or tap the link icon in the Expo header. Show and copy the workspace key.
3. On the second device, open the sync screen, paste the key, and choose **Link workspace**.

Use the same API server on both devices. The key grants access to the saved trips and bookings in its workspace. Keep a private copy so you can reconnect if you clear browser storage or uninstall the app.

## Project layout

| Path | Purpose |
| --- | --- |
| apps/web | React, Vite, and responsive browser routes |
| apps/mobile | Expo and React Native for Android and iOS |
| apps/api | Express routes, MongoDB storage, and seed initialization |
| packages/shared | API client, schemas, workspace synchronization, palette, catalog, and original images |

The web app proxies /api to the local API in development and preview. VITE_API_URL can point a separate web deployment to an HTTPS API. Set WEB_ORIGINS on the API to the deployed web origin. Both apps bundle a read-only copy of the catalog for offline discovery. Itinerary and booking changes require the API.

## API

All paths are relative to /api. Workspace routes accept Authorization with the Bearer scheme and the workspace key.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /health | Check the API and MongoDB connection |
| GET | /catalog | List destinations, package prices, and package itineraries |
| POST | /workspaces | Create a private workspace key |
| GET | /workspace | Read your itineraries and bookings |
| POST | /trips | Create a blank trip or import a package |
| PUT | /trips/:id | Save dates, notes, traveler count, and daily activities |
| DELETE | /trips/:id | Remove an itinerary |
| POST | /bookings | Create an idempotent demo reservation |
| POST | /bookings/:id/cancel | Cancel a demo reservation |

Trip updates check a revision number to avoid overwriting changes from another device. Booking totals use the package price in MongoDB. MongoDB stores a hash of each workspace key.

## Verify

~~~powershell
npm run check
$env:SUNWARD_TEST_MONGODB_URI='mongodb://127.0.0.1:27017'
npm test
npm run build
npm run build:mobile
npx playwright install chromium
npm run test:web
~~~

The MongoDB integration test uses a dedicated, temporary database. Browser tests cover package search, booking, trip editing, linking a second workspace session, cancellation, and responsive layout from 320 px to desktop.

The web build is in apps/web/dist. The API build is in apps/api/dist and runs with npm run start -w @sunward/api. Expo exports Android and iOS bundles into apps/mobile/dist-android and apps/mobile/dist-ios.
