# Connect Gmail to the office

This is a one-time account connection for the local office process. The Gmail connection shown inside ChatGPT is separate and cannot be reused by a background process.

## One-time Google setup

1. In Google Cloud Console, create or select a project and enable the Gmail API.
2. Configure the OAuth consent screen for your account, then add `your Gmail address` as a test user while setting it up.
3. Create an OAuth client with type **Desktop app** and download its JSON file.
4. Save that downloaded file as `data/google-oauth-client.json` inside this office folder. Keep that file local; it is ignored by Git.
5. Start the office with `OFFICE_GMAIL_ADDRESS=you@example.com npm start` using your actual address. Open the office on the Mac and click **Connect Gmail**. Sign in as `your Gmail address` and grant the requested Gmail permissions once.

The office stores the refresh token in the macOS Keychain. It does not write that token to the office state file. Google treats sending mail and reading messages as sensitive or restricted access; it may show an unverified-app warning or require verification. Google also expires test-user authorization after seven days while an OAuth app remains in Testing mode, so unattended use past that period requires resolving the app's production/verification status in Google Cloud.

## What the office does after connection

- The queue can prepare packages before Gmail is connected. Only record consent you already have.
- The office creates the site, walkthrough, and email package. Mira reviews the package, then the Gmail sender sends the email and attaches the MP4.
- The sender blocks duplicate addresses and caps first-contact messages at 20 per Cairo day.
- The contact form requires the date, source, and evidence of explicit consent. A public business address alone is not eligible, and the office will not cold-email doctors from a directory.
- The email includes an opt-out instruction. The office checks sent threads each minute, suppresses opt-outs, and routes other replies to Omar. Mira reviews the response, then the office sends it automatically in the same Gmail thread.

The Mac and office must remain awake for local agents to build and send. The display may turn off. The local queue does not run while the Mac is fully asleep or powered off.
