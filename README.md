# Budgetly — Personal Finance Workspace

A responsive personal finance dashboard for the January 2027–April 2029 budget plan.

## Finance features
- Editable monthly budget plan with paid/pending status.
- Income and expense transactions with category, date, note, edit, delete, search, and filters.
- Cash-flow overview for all time or a selected month.
- Six-month income-vs-expense chart.
- Rule-based spending insights, including highest expense category and monthly plan alerts.
- Savings goals with target dates, progress tracking, and manual contributions.
- Category spending breakdown and yearly budget overview.
- CSV transaction export with spreadsheet-formula injection mitigation.
- Versioned JSON backup/restore with schema validation, strict calendar dates, record limits, and legacy-backup compatibility.
- Failed browser-storage writes roll back in-memory changes instead of leaving the dashboard showing unsaved financial edits.
- Optional password-encrypted backups using PBKDF2-SHA-256 and AES-256-GCM; the backup passphrase is never stored by the app.
- Browser-local persistence and installable PWA shell.

## Data compatibility
The app continues to use the existing `budgetTrackerData` localStorage key and preserves the existing `plan` and `transactions` arrays. Existing browser data is upgraded in place by adding an empty `goals` array when one is not present. JSON backups include savings goals as well as the budget plan and transactions.

Savings-goal contributions are tracked separately from income/expense transactions. They do not change cash-flow totals and should not be treated as a bank balance.

## Security boundary — important
GitHub Pages hosts static frontend files. The previous hard-coded `budget` passcode has been removed. On first use, Budgetly asks the user to create a device passcode; it stores a salted PBKDF2-SHA-256 verifier in browser storage, applies a short pause after repeated failed attempts, and automatically locks after five minutes of inactivity or when the tab is hidden. This remains a casual device-level privacy gate only: it does not encrypt live budget data, and someone with access to the browser profile, developer tools, or local storage may still access or modify that data.

Transactions, budgets, and goals are stored in this browser's localStorage. There is no cloud database, server-side authentication, multi-device sync, or server-enforced access control yet. Do not store bank credentials, card numbers, identity documents, or other highly sensitive information here. Download a JSON backup regularly and keep it in a secure location. Restore rejects malformed records and oversized files; keep an independent copy because browser storage can still be cleared by the user or browser. Encrypted backups protect the exported file, not the app's live localStorage. A lost encrypted-backup passphrase cannot be recovered, so keep it separately and use a strong, unique passphrase.

A production finance app needs a separate backend (for example, Supabase Auth + Postgres), owner-scoped Row Level Security policies, secure session handling, and verified backup/restore. Do not put a Supabase service-role/secret key in this static frontend.

## Deploy
The repository deploys to GitHub Pages using `.github/workflows/pages.yml` on pushes to `main`. The workflow parses the inline app JavaScript and runs regression checks for the device passcode, PBKDF2 verifier, backup validation, date validation, CSV formula protection, and failed-save rollback. The site can be installed from a supported browser using **Install app** or **Add to Home Screen**. HTTPS is required for service-worker/offline support.

## Development notes
This project currently uses plain HTML, CSS, and JavaScript; it does not require a frontend build step. Validate the inline JavaScript before publishing and verify the latest GitHub Actions Pages deployment after each change.
