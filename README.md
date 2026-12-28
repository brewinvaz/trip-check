# Trip Check

**Is my trip okay right now?** Trip Check is a commute checker for people who take the TTC in Toronto. Save the trip you make, and Home answers with a plain verdict, the next departures, and anything in the way.

- **Open it:** https://tripcheck.bluemintiq.com
- **How it behaves, in detail:** [docs/spec.md](docs/spec.md)

Trip Check is unofficial. The TTC doesn't make or endorse it.

![Home in a wide window, in the dark theme, beside the live map](docs/images/wide.webp)

<p>
  <img src="docs/images/home.webp" width="32%" alt="Home on a phone: yes, your trip looks okay, and when to leave" />
  <img src="docs/images/stop.webp" width="32%" alt="A stop on a phone, with the next streetcars and how full they are" />
  <img src="docs/images/map.webp" width="32%" alt="The live map on a phone, with buses in red and streetcars in blue" />
</p>

## Why this matters to me

> My wife takes transit to work and to pick up our kids from school. When there's a delay or a closure, our kids are the ones left waiting. I made this so we know before we leave.

It's for anyone whose day falls apart when one bus doesn't come. They don't need another map of everything. They need one answer before they put their shoes on.

## What works

- **Commutes.** Build a trip from rides, walks and changes on buses, streetcars and all five lines. Home says whether it's okay, slower, disrupted or not running, why, the latest you can leave, and about when you'd arrive. When the live data is missing, it says it can't tell. When a trip is disrupted, it suggests another direct bus or streetcar, if one is running. The way back is one tap.
- **Notifications.** A disruption on a commute reaches your phone once, and an "all clear" follows. A commute can also tell you when it's time to leave. A test notification has arrived on a real Android phone.
- **Live map.** Every bus and streetcar, coloured by type, lateness or how full it is, with subway trains as estimates. Tap a vehicle or a train to see its next stops, and show Bike Share docks and road closures.
- **Stops, stations and routes.** Next arrivals, cancelled trips, bunches and long gaps, first and last trips, step-free access, and a departure board for a big screen.
- **Alerts.** The status of each line, detours, slow zones, and elevators that are out.
- **Search, places near you, and saved places.** None of these need an account.
- **Accounts.** Sign in with a code by email. Download or delete everything you've saved.
- Light and dark, phones and wide windows, and it installs like an app.

## What's incomplete

- **Offline mode and a 3D ride-along** aren't built. With no connection, the app says so and shows no old times. More ideas are on the project board for later.
- **Trains on the map are estimates.** The TTC doesn't publish where trains are, so they come from next-train times, and some jump when new times arrive.
- **Many subway trips at once.** The TTC's next-train service takes about 20 requests a minute. Past that, some trips say "We can't tell right now" for a moment.
- **Tested only with made-up data:** a live feed that goes down, an alert that hasn't started, a cancelled trip, and another way around a closure. None of them came up on a commute during testing.
- **Known bugs:** a missing stop, station or route shows a blank page when JavaScript is off, a long destination is cut off on a vehicle's card, and a commute's name on Home is a little faint at dusk.
- **Not tested:** notifications on an iPhone, and the "time to leave" one on a real phone.

## Run it

You need Docker, and no keys.

```bash
make up
```

Then open http://localhost:3500. The first start takes a few minutes, because it downloads the TTC's timetable. To sign in, use any address and read the code from the log:

```bash
make logs
```

| Command      | What it does                                   |
| ------------ | ---------------------------------------------- |
| `make up`    | Starts the app and its database                |
| `make logs`  | Follows the logs, where sign-in codes appear   |
| `make test`  | Runs the tests                                 |
| `make check` | Types, lint, tests and a build, as GitHub does |
| `make down`  | Stops everything and keeps the database        |

[.env.example](.env.example) lists the settings. You only need them to send real email.

## How it's built

Next.js, React and TypeScript, with Postgres. The server draws every screen with its data, so nothing jumps, and the browser only refreshes it.

- `scripts/` turns the TTC's timetable into small files when the image is built.
- `lib/server/` reads the live feeds, keeps accounts and commutes, and sends notifications.
- `lib/commutes/` holds the rules for the verdict, the arrival time and the way back. They are plain functions with tests.
- `components/` has the screens. `components/ui.tsx` has the glass parts they share.

**Data:** the TTC's live feeds and timetable, and Bike Share Toronto and road closures from the City of Toronto's open data. The map is from OpenFreeMap and OpenStreetMap contributors.

## How AI was used

I set the requirements and the working rules, and chose the design. I directed Claude Code, which wrote the code, tests and docs, with several agents working at once on separate parts, each in its own pull request with a check. I tested the live app on my own phone, sent back what was wrong, and made the calls on what it should do and what to leave out.

## Shortcuts

- **Live data is kept in memory,** so each copy of the app asks the TTC for its own. One copy is enough for now.
- **Notifications are sent by the web server itself,** not by a separate worker. A lock in the database stops two copies from sending the same one.
- **The timetable lives in files, not in the database.** The app looks for a newer one once a day and swaps it in.
- **The database is set up at each start** by adding what's missing. There are no migrations.
- **Tests cover the rules, not the screens.** The screens were checked in a browser, in both themes and at several sizes.
