# Verification output

`node scripts/verify-emails.mjs` writes `email-verification.csv` here. It is git-ignored on purpose:
it lists guessed addresses for real people, and those shouldn't be published in a public repo.

Last run (MX only, 6 Dec 2026): 69 founders, 39 domains, all with valid MX records.
Providers: Google Workspace 30 domains (58 founders), Microsoft 365 3, Proofpoint 2, Mimecast 1, Zoho 1, other 2.
