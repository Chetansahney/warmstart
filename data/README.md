# Verification output

`node scripts/verify-emails.mjs` writes `email-verification.csv` here. It is git-ignored on purpose:
it lists guessed addresses for real people, and those shouldn't be published in a public repo.

Last run (MX only, 6 Dec 2026): 66 founders, 37 domains, all with valid MX records.
Providers: Google Workspace 29 domains (57 founders), Microsoft 365 2, Proofpoint 2, Mimecast 1, Zoho 1, other 2.
