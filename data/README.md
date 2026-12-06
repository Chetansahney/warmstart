# Verification output

`node scripts/verify-emails.mjs` writes `email-verification.csv` here. It is git-ignored on purpose:
it lists guessed addresses for real people, and those shouldn't be published in a public repo.

Last run (MX only, 7 Dec 2026): 78 founders, 43 domains, all with valid MX records.
Providers: Google Workspace 33 domains (64 founders), Microsoft 365 4, Proofpoint 2, Mimecast 1, Zoho 1, other 2.
