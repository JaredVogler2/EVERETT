# EVERETT for Side Quests

**Proposed entry, for owner review**

| Field | Copy |
| --- | --- |
| Label | EVERETT |
| Topic | Games · Decisions and consequences |
| Description | There’s one seat left on the ferry. Ring the bell, run for the boat, then drive the last bus. Come back years later to see who still lives with your choice. |
| Action | Play EVERETT |
| State | Local development build. Keep the public link off until release review and owner approval. |

Start with [Four minutes](four-minutes.md) for the longer story. The times in it come from the [simulated crossings](../evidence/01-evenings.txt). The [release check](../evidence/20.md) explains what has been tested.

## For the site maintainer

The supplied site notes name `lib/catalog.ts` and `app/side-quests/page.tsx`. Verify both in the site checkout before adding an entry. This package does not contain or modify the personal site. If the existing God Mode essay still has a paragraph on living someone else’s decision, an optional related link could read “Try the ferry crossing in EVERETT.” Use the approved canonical path only after a deployment check. A full page gives the game room for both thumbs, browser Back and its own save/export controls.

The site needs only the static tree built in `dist/game/`. Serve the whole directory together. The [runbook](../docs/RUNBOOK.md) covers isolated staging, save transfer, updates and rollback. Keep the separate file edition and the original First Crossing study out of that tree.

## Rights

The stills are captures of the game’s own rendered scenes. The art, scanned surfaces, derived data and attribution notes are in [ASSETS](../docs/ASSETS.md). The distribution includes [NOTICE](../public/NOTICE.txt), including three.js attribution and permission terms. This package includes no third-party reference photographs, external font, music track or player data. Obtain the owner’s approval for publication and reuse of the project’s own work.
