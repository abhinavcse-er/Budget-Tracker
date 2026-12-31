# Budget Tracker

A responsive personal budget planner and transaction tracker for January 2027 through April 2029.

## Features
- Monthly planned budget with editable amounts and paid/pending status.
- Income and expense entries, edit/delete, and category tracking.
- CSV export and JSON backup/restore.
- Browser-local persistence and basic offline caching.
- Installable PWA shell on supported browsers.

## Access and security
The requested password is `budget`. It is checked in client-side JavaScript and is only a casual screen lock; anyone who can inspect the source can discover it. It is not real authentication and does not protect the stored data from someone with access to the browser profile. Do not enter sensitive financial or identity information.

## Data storage
Transactions and plan changes are saved in this browser's localStorage. There is no cloud database or automatic multi-device sync. Use **Backup** regularly and store the JSON file somewhere safe. Browser data clearing may erase the local copy.

## Deploy
Enable GitHub Pages for the repository (Settings → Pages → Deploy from a branch → main → /root). The app can then be opened on mobile and installed using the browser's **Add to Home Screen** or **Install app** option. HTTPS is required for service-worker/offline support.
