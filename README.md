# Mission Control 🚀

A self-contained space launch tracker — live countdowns, a 3D globe with real satellite tracking, launch analytics, and mission dossiers, all in **one HTML file** with zero build step and zero dependencies to install.

**Live:** https://joeyphatsjr.github.io/Mission_control/

![console build MC-2](https://img.shields.io/badge/console-MC--2-4cc9f0) ![no build step](https://img.shields.io/badge/build-none-2ec27e) ![PWA](https://img.shields.io/badge/PWA-installable-9b5de5)

## Quick start

```sh
# just open it
open index.html

# or serve it (unlocks inline YouTube webcasts + PWA install)
python3 -m http.server 8000
# → http://localhost:8000
```

No npm, bundler or API key is required. Open the app online to load the launch schedule and photos. Click the status under Mission Control to refresh. The footer gives the source and update time.

## What's inside

**Six tabs:**

| Tab | What it does |
|---|---|
| **Missions** | NEXT LAUNCH hero with live countdown, launch-window progress, IMMINENT/LIFTOFF states; watchlist ★, filters, upcoming/recent card grids |
| **Timeline** | Month-grouped launch history with provider color legend and inline-expandable rows |
| **Globe** | `globe.gl` wireframe globe: pads sized by launch count, animated launch arcs, day/night terminator, and **ISS / Tiangong / Hubble tracked with real TLEs** (SGP4-lite propagation, ground tracks, pass predictions) |
| **Analytics** | Live NOAA space-weather panel (Kp index), provider/pad/outcome charts, monthly cadence, orbit distribution, records & milestones — pure HTML/CSS, no chart library |
| **Companies** | Provider profiles, tracked launches, reported flight totals and recent results |
| **Fleet** | Booster photos, serial numbers, flight counts, landing records and fastest turnarounds |

**Plus:**

- **Mission dossier** — a modal briefing per launch: Go Call (official LL2 probability or a labeled estimate), crew/payload manifest, orbit neighborhood, historical context, an hour-by-hour launch-window weather strip, an **interactive offline vector pad map** (pan/zoom, no tiles), and a Launch Feed webcast/replay player with floating PIP
- **Mission Clock** — full-screen focus mode: giant countdown → synthetic ascent telemetry with staging callouts → outcome
- **LIVE mode** — the hero flips to ● LIVE from T-20m to T+2h with a Watch Live button (real LL2 webcast)
- **Watchlist & alerts** — star launches, get T-24h / T-1h / T-10m / liftoff toasts and browser notifications, download `.ics` calendar events
- **Command palette** — `/` or `Cmd/Ctrl-K`, fuzzy search over launches, providers, and pads
- **PWA** — installable, offline shell via service worker
- **Deep links** — tab, filters, launch, and clock state all live in the URL hash
- Dark/light themes, Local/UTC toggle, keyboard shortcuts (`?`), reduced-motion support

## Data sources

Mission Control checks the schedule every five minutes while visible. It reuses upcoming records for 15 minutes, or 10 near launch, and recent history for 30 minutes. Refresh manually to bypass these intervals. Public feeds may rate-limit requests.

- [Launch Library 2](https://thespacedevs.com/llapi) — primary launch feed (crew, launch probability, weather concerns)
- [rocketlaunch.live](https://www.rocketlaunch.live/) — fallback feed
- [NOAA SWPC](https://www.swpc.noaa.gov/) — planetary Kp index for the space-weather panel
- [Open-Meteo](https://open-meteo.com/) — real launch-time weather forecasts
- [wheretheiss.at](https://wheretheiss.at/) — live ISS position
- [TLE API](https://tle.ivanstanojevic.me/) — orbital elements for the tracked craft
- Wikipedia — operator summaries

Upcoming and previous launches load independently. If Launch Library is unavailable, the app can use RocketLaunch.Live for the next five launches. It also keeps the last real responses in browser storage for up to a day. The status indicates live data, cached data, history only or sample data. Samples appear only when no usable real records are available. Dates known only to the day, month, quarter or year appear without a countdown.

### Rocket photos

Launch Library provides launch and vehicle photography. The fleet uses images from the individual booster records. A photo may show a previous flight of the vehicle. Open a mission and select the photo credit to see the original. For vehicles still in development, the catalog includes labeled pictures of real hardware such as the [Gravity-2 engine](https://www.china-in-space.com/p/orienspace-ispace-reusable-rockets) and [Neutron fairing](https://www.space.com/space-exploration/launches-spacecraft/rocket-labs-hungry-hippo-neutron-fairing-arrives-at-spaceport-in-virginia). [HASTE](https://www.space.com/rocket-lab-haste-first-suborbital-launch) has a separate photo from Electron.

Photos are hosted externally and may be unavailable offline. An illustration fills in when no matching photo loads.

## Files

```
index.html            the entire app (HTML/CSS/JS)
manifest.webmanifest  PWA manifest
sw.js                 service worker (offline shell, notification clicks)
icons/                app icons
tools/                Playwright checks and offline vector map tooling
index.baseline.html   pre-rebuild version, kept for reference
fable-rebuild-prompt.md  the design brief the rebuild was built against
CLAUDE.md             architecture notes / contributor guide
```

## Notes for contributors

- Architecture, constraints, and gotchas live in [CLAUDE.md](CLAUDE.md) — read it before changing anything.
- Verify vehicle matches, image credits and loading from both local files and HTTP before adding new fallback photos. Run `tools/qa-live-feed.playwright.js` with a fresh Playwright page and an index.html URL to test outages and recovery.
- YouTube embeds only work over http(s); from `file://` the Launch Feed launches out to YouTube instead.
- Pushing to `main` redeploys GitHub Pages.
