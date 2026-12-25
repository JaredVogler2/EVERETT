# 15 · Save a town, keep a promise

Make progress dependable before polishing the surface. Use the persistence guidance in the simulation book. The game belongs to the player on their device. No account or remote storage.

## Build

1. Implement versioned, transactional local autosaves and named slots, a previous-good checkpoint, immutable branch references, export/import and an explicit recovery flow. Save a committed boundary on important choices and life changes. Keep a verified copy before pruning. Let a player return without rereading the introduction.
2. Support migration from at least one real prior production fixture. Validate size, schema, enum ranges, IDs, event order, compatibility and provenance. Parse imports as inert data. Reject unsupported or damaged saves with a human message. Preserve unknown future saves. Never overwrite valid data during import.
3. Handle storage quotas, private or blocked storage, concurrent tabs, interrupted writes and context loss. Provide an honest session-only mode with manual export. Do not assume persistence across domains or browsers. Use an explicit reset with a recovery opportunity and no destructive default.
4. Bundle all gameplay for offline use, scoped to its actual application path. Provide an offline-ready indicator only after required assets are verified. Keep game, save, rules and worker versions compatible during updates. No global cache deletion or root takeover on a shared host.

## Prove it

Kill the app during a save, restore the prior branch and compare with uninterrupted play. Load a saved early life through an upgrade, fork it, export and import into a clean profile. Simulate two tabs, unavailable storage and an offline reload. Verify unrelated caches and apps survive every action.

Record the evidence and limitations in PROGRESS.md. Continue with the next open brief without waiting for a review.
