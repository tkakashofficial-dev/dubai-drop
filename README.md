# Dubai Drop - Sky to Street

**Don't scroll Dubai. Explore it.** [Play Dubai Drop](https://dubai-drop.vercel.app) in your browser.

Built for Gather the Feeds, Open Track. Dubai Drop turns creator Reels discovered through Oriane into destination clues and travel plans. Try **Mystery Drop** to guess the island from a real Reel and race to Atlantis, or **Plan my Dubai** to build a timed itinerary without playing.

The hosted demo works with 27 reviewed posts, no account or API key needed. On-demand Oriane search is optional and requires a server-side key.

Seventeen stylized Dubai venues share an assisted Three.js flight corridor and timed ground course. They are not geographic replicas. The aircraft, skyline, landmarks, vehicles and explorer are procedural. CC0 Poly Haven assets include [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky), [Sand 01](https://polyhaven.com/a/sand_01), pavement, marble, concrete and wood surfaces, the painted wooden bench and wooden lantern. Fonts (Barlow Condensed and Manrope) and Lucide icons are bundled locally. Sound uses Web Audio.

## Local setup

Use Node 22.23+ and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. No credentials are necessary to play. Start flight opens above Palm Jumeirah. Each flyover lasts eight seconds. Press Space or tap Drop now to choose the current destination and start its arrival timer, or stay aboard to see the next one. All 17 venues repeat. Left/right and All venues are optional shortcuts. After touchdown, select Car (1), Truck (2) or On foot (3). Air time counts against each option's deadline; the clock freezes during selection.

Every venue uses Palm's challenge: hit four of five moving gates (three airborne, two on the ground), dodge five moving rails and finish the 489.84-unit ground course. The limits including glide time are 46s by car, 56s by truck and 82s on foot. Use WASD, arrow keys or touch joystick to steer. Down slows gliding or reverses on the ground. Shift or full joystick travel boosts speed. Jump with Space on foot. Esc pauses; R retries from results or pause. Earlier short-course wins still unlock Reels, but times for the longer courses are tracked separately in this browser.

The top-right minimap shows gliding and straight courses from left to right. White marks your position, cyan marks gates, red marks moving rails. Palm switches to its geographic route at touchdown; other venues are schematic, not driving directions. The finish fills the viewport. Watch Reel loads the official Instagram embed in a full-screen viewer; Results returns to the same win. External links use the current tab. Instagram may require a login or limit playback.

## Hackathon demo

**Plan my Dubai** works without playing. Try “I have AED 200 and three hours this evening with friends. We want views and food.” The planner reads English keywords, AED, a start time or daypart, and a duration. It shows its interpretation before search (defaults: AED 200 per adult, 5 pm Dubai time, 180 minutes). It's a rules-based planner, not an LLM. Pick a different start, follow directions, share the schedule as text, save a complete snapshot, or bookmark individual places. Saved plans and places are separate browser-local lists. Explore in 3D drops you onto the matching timed course; Pause → Back to plan keeps the itinerary.

Eight activities have curated adult entry costs, source links, suggested visit windows and durations in `src/activities.json`. The planner compares sequences of up to three stops under both limits. Free means the described public activity only, not nearby attractions. Confirm ticket availability, prices and seasonal opening dates with the operator. Meals aren't priced: a food preference reserves up to AED 60 from the remaining budget at a food stop. The schedule excludes travel to the first stop and home.

Driving estimates use a static [OSRM matrix](https://router.project-osrm.org/table/v1/driving/55.1385,25.0765;55.1198,25.0801;55.116678,25.130857;55.2110,25.1667;55.3452,25.2063;55.2819,25.2192;55.2475,25.0598;55.1988,25.1177?annotations=distance,duration) in catalog order (© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)). Keep both matrices in `src/planner.ts` aligned with the activity list. Planning allowances: round up to 5 minutes after adding 40% and 10 minutes; allow AED 15 plus 3/km rounded up to AED 5. Marina–Bluewaters uses a 45-minute walk via JBR instead. These are estimates, not live traffic, taxi tariffs or bookings.

### On-demand creator search

Set `ORIANE_API_KEY` in a private `.env` and **restart** `npm run dev`. Vite dev and preview mount `api/discover.mjs` at `/api/discover`. The browser sends only up to four shortlisted place names. The server permits only the eight catalog queries, caches identical searches for 15 minutes per process, and verifies Instagram canonical metadata before offering caption matches. Fresh caption matches aren't manually reviewed and don't supply prices or hours. If credentials, metadata or the API are unavailable, the UI labels existing Oriane posts as reviewed collection. Saved plans are snapshots, not refreshed search results.

For live deployment use a Node-capable host supporting the `api/discover.mjs` function (e.g. a Vite project on Vercel with Node 22+), configure the secret in server environment variables and set provider usage limits before public traffic. A static-only upload of `dist` uses the collection only. Do not use a `VITE_` prefix for secrets.

### Mystery Drop

Choose **Mystery drop** for a reviewed Oriane clue. The aerial frame is from @bywellcarvalho. Watch Reel opens the official Instagram embed on demand; the frame and written clue also work without playing the embed. Select **Board the plane**. The first flight loops through Marina, Palm Jumeirah and Creek Harbour. Jump over Palm (second stop). A wrong guess returns you to the clue, without starting a race or recording a win. Different clue cycles through four missions; only matched manifest posts generate flights.

Finish the Palm race to see @minq_park's Crescent Road Reel alongside the visit guide. Choose **Add to My Trip**, then **Saved · View my trip**. Reorder stops, open maps or remove a stop without losing its win. My trip on the home screen restores the itinerary and lists other won destinations. No account, GPS permission or sync is required. The order is manual, not a route optimizer. The itinerary is stored under `dubai-drop:trip:v1` in this browser.

All 17 wins include a visit idea, suggested time, cost category and Maps link. Most open a place search; Palm opens the mapped drive. These are planning suggestions, not live data. Confirm [park hours](https://www.aquaventureworld.com/about/contact-us), [aquarium hours](https://www.aquaventureworld.com/lost-world-aquarium) and [ticket prices](https://www.aquaventureworld.com/tickets) before visiting.

## Palm Jumeirah

The Palm course uses a 4,898.4 m [OSRM driving route](https://router.project-osrm.org/route/v1/driving/55.14599,25.110296;55.116678,25.130857?overview=simplified&geometries=geojson) from the trunk (25.110296, 55.145990) to the Atlantis Hotel approach (25.130857, 55.116678). Route data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The minimap uses the simplified geographic route. The game compresses it to 489.84 units with smoothed turns and assisted steering. The tunnel, road widths and scenery are stylized. The map shows real route distance; obstacle and gate cues are in game metres. On-foot play is an arcade mode, not pedestrian directions. Google Maps may calculate a different driving route between the same coordinates.

## Oriane review workflow

Location hints use reviewed post IDs and specific in-game areas, not device GPS or automatic city-wide hashtag matches. Palm has an airborne skydive hint and a Crescent Road hint between route metres 4185.2 and 4733.9, not in the tunnel or hotel driveway. Other supported venues use their named landmark approach. Unmatched areas show nothing. X or H dismisses a hint for the run; pause to disable all hints for this session. Opening an alternate Reel pauses the race and loads the official Instagram embed on request. A venue's primary reward stays locked until the win screen.

`src/clips.json` holds 27 reviewed Instagram posts, including one primary reward per venue and additional Reels on selected courses. The links match the original Instagram pages' canonical metadata. Counts are snapshots from Oriane. The browser uses remote thumbnails, opens original Reels on demand and never calls Oriane directly. Missing rewards show as pending; the course gates remain playable.

1. Copy `.env.example` to `.env` and set `ORIANE_API_KEY` locally. Never use a `VITE_` prefix. Do not upload the env file, candidate file or whole workspace to a host.
2. Run `npm run clips` for one Ain Dubai video result. The importer uses the [official API](https://connect.oriane.xyz/rest/docs), `POST /rest/contents/search`, default projection, Bearer auth, video format and caption phrase filters. A missing key aborts before any request.
3. For more candidates run `npm run clips -- "Dubai Marina Walk"` or `npm run clips -- "Dubai Marina"` (up to six results per query). Results accumulate by ID in ignored `candidates.json`.
4. Inspect each original post. Match its platform ID, creator and thumbnail, supply the original HTTPS URL in `source`, write a visual `hint`, then set `approved` to `true`. The importer accepts up to 27 approved records in candidate order. Preserve the slot order in the current manifest or update `clip` and `extras` in `src/venues.ts` together. Verify thumbnail permissions before publishing. No thumbnail copies are downloaded by the importer.
5. Run `npm run clips -- --publish`. Review `src/clips.json`, test all links and thumbnails, then rebuild. Publish only content you have permission to display. The runtime links out to originals rather than redistributing video files.

## Checks and hosting

`node scripts/planner.mjs` checks seven example briefs, search filtering and caching with simulated responses, browser fallback, saved itineraries, sharing and game entry. Set `PLANNER_URL` if your Vite server is not on port 5173.

`node scripts/responsive.mjs` checks the menu, planner, HUD, transport and results at nine viewport sizes, plus the full-screen viewer and same-tab navigation. It also accepts `PLANNER_URL`.

With the dev server on port 5173 and Google Chrome installed, `node scripts/routes.mjs` simulates all 51 venue/finish combinations and checks failure and recovery. `npm test` runs desktop and emulated phone browser controls on Dubai Marina. `node scripts/discovery.mjs` runs the Palm mystery from wrong guess through a real-time race and itinerary persistence. `node scripts/views.mjs` regenerates the chooser images from the 3D flyovers. Simulated touch FPS is not a hardware phone benchmark.

```sh
npm run build
npm run preview
```

For a static release, run `npm run build:static`, open https://app.netlify.com/drop while signed in and drop **only the generated `dist` directory** onto the deployment zone. This version uses the reviewed Reel collection without requesting a server endpoint. Serve at the site root. No runtime secrets or server functions are needed. Check WebGL, fullscreen, touch, audio, and any approved external links on the resulting HTTPS origin. Use the regular `npm run build` for a deployment with the server-side Oriane function.

## Scope

Flight follows an assisted corridor, not a full free-flight simulator. Walkable bounds keep buildings outside the route; promenade fixtures use simple collision boxes. Recovery happens at the water boundary rather than simulating drowning. Lighting, reflections and contact shadows are approximations. Original videos may require an Instagram login; external availability and permissions can change.
