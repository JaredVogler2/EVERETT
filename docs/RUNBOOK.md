# Playing and checking a build

Use Node 22.18 or newer with npm. The December run used Node 24.22.3 on Linux. Work from the project root.

```sh
npm ci
npm run typecheck
npm run build
npm run preview
```

Open [the local preview](http://127.0.0.1:4181/) in a WebGL2 browser. Choose to play, look toward the clock or the cord and make the first decision. If drawing is too much for the machine, open [the same story in words](http://127.0.0.1:4181/?read). This starts without asking for WebGL. Settings let you switch while keeping the current question. Use headphones for the bell or enable sound captions. Press Escape or tap the pause mark for help and settings.

For a phone test on a trusted LAN, use `npx vite preview --host --port 4181` and open the Network address it prints. Use HTTPS for service-worker and offline tests on real devices. Plain HTTP loopback is permitted for local desktop testing. On mobile, try a narrow portrait window, landscape with cutouts, a two-minute lock, a call, a tab switch, full reload and an export with the Files picker. See [the release standard](../directors-book/review.md) before recording device results.

## One file

```sh
npm run portable
```

Open `dist/EVERETT.html` in a desktop browser. Keep the file intact. The app includes its workers, data, art and notices. It does not need a service worker. This is a convenience edition. Browser rules for local files and persistence differ, and moving or renaming the file can change access to storage. Use the static tree over HTTPS for the iPhone review. `node tools/portable.mjs` builds the separate original study.

## Keep your town

Before a host, path, browser profile, build or device change, open **Pause → Your town → Take it with you**. Keep the downloaded `.everett` file somewhere you control. **Keep a copy** stores a named copy only in this browser. The old game and the URL of the saved town matter, even when the new address is on the same site.

In the destination game, go to **Your town → Bring one in**, choose the file and check the person and moment in the preview. Select **Go there** only when they look right. Keep the old file and visit the next question before discarding any copies. A newer simulation may have a migration for an earlier world. An older build may be unable to read a newer world. Opening a bare command history under revised rules may also produce different details.

## Reproducible checks

```sh
npx playwright install chromium webkit
npm test
node tools/program.mjs --check
node tools/portable-check.mjs
node tools/pause-check.mjs --site dist/game --only 'site paths' --jobs 1
node tools/pause-check.mjs --site dist/game --only 'reading needs no' --jobs 1
node tools/smoke.mjs --site dist/game --browser webkit --only 'all eight' --slowly
node tools/lives.mjs --site dist/game --jobs 1 --eyes
node tools/program.mjs --release
```

Headless browsers need their OS libraries. On a managed Linux image install these at provisioning time. On machines with limited memory, use `node --test --test-concurrency=1 "test/**/*.test.{mjs,ts}"` to run the same files serially. Run performance tests alone on a quiet machine. The behavioral suite includes multi-decade runs. The program index checks evidence structure. Its strict release mode is expected to return nonzero while gates are open.

Capture the visual run separately using [LOOK](LOOK.md). Software GL can take minutes to draw a still. For system EGL on Linux, try `EVERETT_GL=mesa EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=2 EVERETT_TEST_TIMEOUT=1200000` before a supported browser command. The timeout is in milliseconds. Fixed-step runs are for inspecting movement and staging. Measure interactive performance with time advancing normally.

## Staging the static tree

1. Retain a copy of the last working `dist/game/` and its exact version, printed by the build and stored in the HTML meta tag named `everett`. Export a test town from that version.
2. Copy **the contents** of the new `dist/game/` unchanged to a separate staging directory. No backend, environment variables, CDN, account, player identifiers or remote fonts are required. Keep the license file with it. Never publish source, tests, saves or the cache directory as part of that tree.
3. Serve either at the root of a dedicated origin or in its own directory. Redirect a request for `/everett` permanently to `/everett/`, preserving the query. Map the slash to `index.html`. Keep relative asset paths intact, JS workers served as JavaScript and all missing files as real errors. Do not rewrite missing assets to HTML. Serve WebP as images, binary files as bytes and do not transform, minify or recompress images at the edge. Reversible HTTP transport compression is fine.
4. Use revalidation for the HTML, `everett-sw.js` and all stable names. Only immutable content-hashed paths can safely have a long cache lifetime. Keep the worker in the game directory. If another service worker already owns the site, confirm it lets the game fetch its own version. Check CSP with the actual scripts, local workers and images before proposing a policy.
5. In a fresh profile and an upgraded profile, open the canonical URL, refresh and use Back from settings. Check one decision, import the old save and download a new one. After **Your town** reports offline play, close all game tabs, disable the network, reopen and check the same question. Reconnect and check updates. The worker checks the manifest bytes before accepting a new version. Old clients can keep their current version until their last tab closes.
6. Keep staging private until a physical-device pass, independent playtest, the remaining [ledger](../PROGRESS.md) checks and owner approval. This repository makes no change to the destination site.

## Rollback

Ask affected players to keep exports before a downgrade. Switch the static tree back as one unit at the same scope, including the prior HTML, versioned worker and assets. Revalidate the entry and worker, go online, then close all game tabs and reopen. Check the active build version and an old test export. Do not clear site data or overwrite players’ newer files. If the old build cannot read a new town, use a compatible build and the exported file. When retiring an origin, keep the old path available for export and arrange for a retiring worker at its existing address to unregister once users have moved.
