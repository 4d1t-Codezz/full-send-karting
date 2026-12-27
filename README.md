# Full Send Karting

A kart racing simulator for Windows, macOS and the browser. Drive 82 real kart track layouts in 64 US cities and Melbourne, Australia, or build your own in the track editor and send it to a friend.

![A race in Full Send Karting](docs/screenshot.jpg)

- **Five karts:** Adult, Super, Junior, Drift and Petrol, each with its own handling.
- **82 real layouts**, forwards or in reverse, by day or at night.
- **Track editor:** pieces, dragging, hills, bridges and scenery. Share a track with a code or a link.
- **Garage:** see your kart and driver in 3D as you change them.
- **AI racers** from Rookie to Unbeatable, rolling or standing starts.
- **Online:** a world leaderboard for every real track, and live races for up to 6.

| Garage | Tracks | Track editor |
| --- | --- | --- |
| ![Garage](docs/garage.jpg) | ![Track picker](docs/tracks.jpg) | ![Track editor](docs/editor.jpg) |

## Play in your browser

**https://4d1t-codezz.github.io/full-send-karting/** — nothing to install. Works in Chrome, Edge, Safari and Firefox on a laptop or desktop with a keyboard or gamepad. Your best laps and settings are saved in that browser.

## Install

**Windows:** open PowerShell and run:

```powershell
irm https://raw.githubusercontent.com/4d1t-Codezz/full-send-karting/main/install.ps1 | iex
```

**Mac:** open Terminal and run:

```bash
curl -fsSL https://raw.githubusercontent.com/4d1t-Codezz/full-send-karting/main/install.sh | bash
```

Each installer downloads the latest release, installs it, and starts the game. Run the same line again to update.

Prefer to download by hand? Grab the latest build from the [Releases page](https://github.com/4d1t-Codezz/full-send-karting/releases/latest):

- **Windows:** `Full-Send-Karting-Setup.exe`. Windows may show "Windows protected your PC" because the app isn't code-signed; click **More info → Run anyway**.
- **Mac:** `Full-Send-Karting-mac-arm64.dmg` (Apple Silicon) or `-x64.dmg` (Intel). The app isn't notarized, so the first time, right-click it and choose **Open**, or allow it under **System Settings → Privacy & Security**.

### Coming from Houston Kart Sim?

This is the same game under a new name. The app updates itself as before and keeps your laps and settings. The browser version moved to the address above; because it's the same site, laps saved in that browser carry over.

## Controls

New to it? The game offers a short driving walkthrough on your first visit, and you can take it again from the **Drive** or **Settings** page.

Every key below except Esc and F11 can be changed under **Settings → Controls**.

| Action | Keys |
| --- | --- |
| Throttle / brake (hold brake at a stop to reverse) | W / S or ↑ / ↓ (Space also brakes) |
| Steer | A / D or ← / → |
| Look left / right | Q / E |
| Change camera (helmet, chase, trackside, broadcast) | C |
| Steady camera on/off | B |
| Restart from the grid | T |
| Marshal reset | R |
| Sound on/off | M |
| Pause / resume | Esc |
| Fullscreen | F11 (Windows) · Ctrl+Cmd+F (Mac) |

**Steady camera** stops the shaking, bouncing and tilting in the helmet view. Turn it on if the ride makes you feel sick. It doesn't change how the kart drives.

**Gamepad:** navigate menus with the D-pad or left stick, A to select, B to go back and shoulder buttons to switch tabs. On track, right trigger throttle, left trigger brake, left stick steer, shoulder buttons look left and right, Y (top) camera, X (left) reset, Start pause.

**Phone:** on-screen buttons appear by themselves.

## Tracks

Pick a track on the **Tracks** page. Houston has its full building and pit lane. Bayswater (Melbourne) has its real hall, barriers and 9 hp petrol karts, and picking it switches you to the Petrol kart. The others are traced from the tracks' public maps and sized from their real lap records where one is known; 26 have no known record, so their size is an estimate (the Tracks page marks them). Every track has its own laps, ghost and leaderboard, and reverse counts separately.

Only Houston has a pit lane. On other tracks, practice starts on the track, races start from a rolling line-up or the grid, and sessions end by themselves.

## Track editor

1. Start from an empty field, an oval or a figure of 8 with a bridge.
2. Add straights and corners, then **Close the loop**. Or drag points, and click the road to add one.
3. Set width and height for each point. Roads can cross if one passes high enough over the other.
4. Place the start line and scenery, and choose an indoor hall or outdoors.
5. **Test drive** at any time; Esc brings you back to the editor.
6. **Save** puts it in **My tracks**. **Share** gives you a code and a link.

To add someone's track, open their link or paste the code under **Tracks → My tracks**. Custom tracks need no account or server. Their laps stay on your computer and don't go to the leaderboard.

## Sessions

- **Practice:** a 12-lap session. At Houston you start in the pits (13 mph limiter), drive out and set laps; after lap 12 the chequered flag comes out. Stop in a pit box (any time, to end early) to see your lap list.
- **Race:** 12 laps from a rolling start. At Houston the field leaves the pits one by one. Follow it round single file, pair up two by two on the last straight (a blue marker on the track shows your slot), and the race goes green as the pole kart crosses the line. The AI drivers race you hard but leave room: they hold their lane side by side, back off rather than punt you, and give way when there is no space. After the flag, do a cool-down lap and stop in the pits for the results. **Reverse grid** puts the fastest drivers at the back.
- **Standing start (race option):** the field lines up on the grid instead. Five red lights come on one a second and go out after a random wait. Go when they go out: the game shows your reaction time. Throttle already down when the lights go out is a jump start, and the kart is held for 1.5 s. The AI drivers react too, the better ones quicker.
- **AI skill:** Rookie to Alien, then Legend (101 to 119) and Unbeatable (120). From 101 the drivers use a line and braking plan worked out for the exact kart they're driving, make no mistakes, and plan their passes a couple of seconds ahead. They get no extra grip or power: it's the same kart you drive. At 120 an Adult kart laps Houston in about 26.8, roughly three seconds quicker than Alien. (Drift karts stop at Alien.) Their laps don't count as track records, so the record stays one a person set.
- **Reverse layout:** drive the whole track the other way round, pit lane included. Every track's reverse has its own leaderboard and ghost laps.
- **Timing:** the track record is shown under your best: the fastest lap anyone in the world has posted for your kart class and direction (enter a driver name on the **Online** page and your record laps are shared automatically), or a faster lap by an AI driver up to Alien on this computer. Each sector shows its time and how much faster or slower it was than the record lap's sector, F1-style (purple = quicker than the record, green = your best this session, yellow = slower), and the live delta counts against the record. In practice the ghost kart drives the record lap. In races, a strip along the top shows the time gaps to the karts around you.
- **Drift kart:** hard rear tyres that slide on the throttle. Catch a slide with opposite lock and balance it on the throttle to hold the drift; lift to straighten up. Steer into the slide and you'll spin.
- **Handling:** the simple rental-kart grip model: the kart grips up to a fixed limit, runs wide past it, and the rear steps out if you ask too much of it. Brake before the corner, turn in, and get back on the throttle at the apex.
- **Super kart:** a second take on the adult kart. Grip builds with speed, so Houston's T5 is flat out. Turn in faster than the corner allows and the fronts wash out until you've slowed to the corner's speed, then the rear steps out. A quick tap on the brake key works like a real squeeze of the pedal, and turning never slows you down for free, so the brakes have to do it.
- **Tune:** the Tune button (top right) opens live sliders for grip, turn-in sharpness, brakes, steering lock and keyboard steering speeds. Settings save per kart class; laps driven with changed settings don't count for the leaderboard or track record. "Copy settings" copies your changes to send back.
- **Pit lane (Houston):** walled off from the track, opening onto it only at the entry and the exit, and modelled on the real one: two queues either side of the marshals' counter with STOP/GO cards, spare karts parked on the blue stalls, chevron walls, and the marshals hold you until the kart ahead has gone.
- **Garage:** pick your kart colour, accent, livery (carbon, gloss, split, stealth), number, helmet colours and design, and suit colour.
- **Night race:** the hall lights go down and every barrier lights up as an animated LED display.

## Online play

- **World leaderboard:** enter a driver name on the **Online** page; your best laps are posted automatically, and **Lap times** shows the top 10 for your kart class and track.
- **Online races:** open **Online**, then **Quick race** (anyone on the same track), **New room** (share the 6-letter code with friends) or **Join** a code. The first driver in the room is the host: the room races on the host's track, and everyone else gets a button to switch to it, custom tracks included. Up to 6 drivers, 12 laps.

Online features use a free [Supabase](https://supabase.com) project. To run your own backend: create a project, paste [`docs/supabase-setup.sql`](docs/supabase-setup.sql) into its SQL editor, then add two repository secrets, `HKS_SUPABASE_URL` (the project URL) and `HKS_SUPABASE_KEY` (the publishable/anon key), and push a new version tag. Without them the game still works fully offline. If your project was set up before v2.0.0, run the update block at the end of that file once.

## Build from source

```bash
npm install
npm start              # run the game
npm run dist:mac       # Mac .dmg/.zip in dist/
npm run dist:win       # Windows installer in dist/
npm run test:tracks    # the AI laps every track in every kart
npm run test:editor    # track codes, limits and the editor's checks
```

Releases are built by GitHub Actions whenever a tag like `v1.0.1` is pushed.

## About

The kart and driver 3D model is a licensed asset (CGTrader, royalty-free license). It ships inside the built app only; the repository holds an encrypted copy that release builds decrypt with a private key. Builds from source without that key use the built-in karts.

The outdoor scenery and tyre assets are from [Poly Haven](https://polyhaven.com) (CC0).

Unofficial fan project, not affiliated with or endorsed by any karting company. Layouts are traced from publicly posted track maps, so corner radii and widths are approximate. Code is MIT licensed.
