# Legacy Express API

This API is being replaced by Supabase directly (see `docs/ARCHITECTURE.md`). The frontend no
longer calls it. It stays here only so production can keep running on it until the cutover in
`docs/CUTOVER.md` is complete and the rollback is no longer needed.

It only works against the schema **before** the pilot migrations (`20261128000000` onwards):
those rename columns and switch amounts to fils. Don't run it against a migrated database.

Run it with `npm run dev:legacy-api`. Delete this folder, its workspace entry in the root
`package.json` and the `dev:legacy-api` script at step 5.10 of the cutover.
