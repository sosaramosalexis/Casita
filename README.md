# La Casita 🖍️

A tiny **offline** world of learning games for a toddler — built for a Puerto Rican
family raising a Spanish-first, English-second kid. One Node process, one port,
no internet, no accounts, no ads. Designed to be used from the couch with an
**LG TV + Magic Remote** as much as from a PC.

Working name: **La Casita** ("the little house"). Rename freely — it's only in
`index.html`, `package.json`, and this file.

---

## Status (what works today)

| Piece | State |
|---|---|
| Crayon playroom home (4 big doors) | ✅ |
| **Animal piano** — 22 animals in two banks (10 + 12) | ✅ |
| Piano modes: Toca / Canta / Eco (copy-me) | ✅ |
| Bilingual labels, three language settings: `ES` / `EN` / `ES+EN` | ✅ |
| **Counting** with the same cow-and-pig pair, random totals from 2–10, rising notes and an upbeat finish sound | ✅ |
| **Animal Island** — explore eight habitats, catch hiding animals, and track captured / total | ✅ |
| **Painting** — full-screen canvas with crayon, brush, fill bucket, colors, undo and clear | ✅ |
| Nonverbal audio throughout; no spoken voice or Old MacDonald song | ✅ |
| Sticker album (persists locally) | ✅ |
| Magic Remote / native browser pointer support | ✅ |
| 10-foot TV layout (4K-aware, everything scales with the screen) | ✅ |
| Parent page (`#/padre`): language, volume, reset | ✅ |
| Bible Bay | 🚧 planned |

The app is intended to be played **with a parent nearby**. There is no fail
state, no timer, and no way to lose.

### Latest changes and current limits

- **Animal piano now has two banks.** Bank 1 is the original ten animals; bank 2
  adds elephant, zebra, monkey, owl, wolf, fox, whale, dolphin, seagull, penguin,
  seal, and polar bear. The two round buttons above the keys switch banks; each
  bank keeps its own order (low→high) and stickers.
- **Animal Island now has eight habitats.** The original four are joined by
  La sabana, El bosque, El océano, and El polo. Each new habitat has three
  animals and five interactive hiding spots.
- **Twelve new animals are drawn but still need recordings.** They use a soft
  neutral two-note chime until a real clip is added. There is no synthesized
  fake animal call anywhere. Drop a file named after the animal into
  `public/audio/animal-sounds/` and refresh; the server's manifest detects it
  automatically.
- **Counting** keeps the same cow-and-pig pair from round to round, randomizes
  the group sizes and total (2–10), plays a rising tone as each animal is
  counted, then gives a short upbeat tone finish. There is no voice or song.
- **Animal Island** shows the caught count as `captured / total`. Animals hide
  among biome-specific interactive cover; multiple animals can hide, with a
  new hiding run about every 1.8–3 seconds while space is available.
- **Piano** uses local sampled acoustic piano notes. It reveals the selected
  animal only after a key/animal is pressed, then fades the picture and label
  out. Piano playback has no animal calls or spoken voice.
- **Painting** gives the canvas the remaining full-screen play area below its
  tool strip, with crayons, brush, fill, colors, undo, and clear.
- **Animal recordings:** the original ten animals use real, bundled recordings.
  Nine come from Pixabay (cow, pig, dog, sheep, hen, duck, cat, bird, coquí) and
  the lion from Mixkit. Each clip is trimmed, faded, and level-matched. The
  twelve new animals play a soft chime until a real clip is added. Sources and
  licenses are listed in
  [`public/audio/animal-sounds/SOURCES.md`](public/audio/animal-sounds/SOURCES.md).
  The app does not stream audio from the internet.
- Animal clips and piano samples play locally. Spoken animal names are not
  generated; names and facts appear as on-screen text.

---

## Run it

```bash
cd ~/casita
npm start                # http://localhost:8000
PORT=9000 npm start      # pick another port
```

On startup the server prints every address it can be reached at:

```
This PC:   http://localhost:8000
Network:   http://10.0.0.3:8000
LG TV:     http://10.0.0.3:8000/tv
```

Keep the PC running; the TV just opens the URL. Everything is served from the
PC — **no internet is needed at runtime**, and nothing leaves the house. The
server listens on the whole LAN, so keep it inside the home network (don't
forward the port on the router).

### On the LG TV

1. Open the TV's **web browser**.
2. Go to `http://<PC-LAN-IP>:8000/tv` (the URL the server prints).
3. Use the **Magic Remote** pointer and click with the wheel/OK button. Casita
   uses the browser's native pointer; no custom firefly cursor is required.
4. The page needs one click ("Toca para empezar") before audio is allowed. This
   is a browser autoplay rule, not a bug.

`/tv` marks the session as a TV (webOS is also auto-detected from the user
agent): it fades the parent link almost completely out of sight. The *sizing*
is already 10-foot-first everywhere — every measurement is proportional to the
screen, so the same page fills a 1080p laptop and a 75" 4K TV correctly.
`?mode=tv` still works for old links, and `?mode=pc` just forces the non-TV class.

> Later upgrade: package the app as a real webOS `.ipk` (Developer Mode /
> webosbrew) so it gets an icon on the TV home screen and runs fullscreen
> without browser chrome. This is deliberately deferred.

### GitHub workflow

The working copy on the home server is the Git clone at `/home/asosa/casita`.
The `casita.service` systemd unit runs `server.js` from this same directory on
port 8000. Treat this directory as the single working copy; do not maintain a
second active clone.

Pull committed changes from GitHub and restart the service:

```bash
cd /home/asosa/casita
git pull --ff-only
sudo systemctl restart casita
```

After making and testing local changes, commit and push them:

```bash
cd /home/asosa/casita
git status
git add -A
git commit -m "Describe the change"
git push
```

Avoid running `git reset --hard` on the working directory unless you have
explicitly decided to discard local changes. Check `git status` before pulling
or switching versions. The original pre-migration folder is kept separately as
a backup and is not the active server directory.

### Keep the server running

On this machine Casita is installed as a systemd service so it survives reboots:

```bash
sudo systemctl status casita      # is it running?
sudo systemctl restart casita     # after editing server.js
sudo systemctl enable casita      # start on boot (already enabled)
journalctl -u casita -f           # follow logs
```

The unit lives at `/etc/systemd/system/casita.service` and runs `node server.js`
from this folder on port 8000. Without systemd, the portable equivalent is:

```bash
cd ~/casita
nohup setsid node server.js > tools/tmp/server.log 2>&1 < /dev/null &
```

---

## Screens

| Hash | Screen | Notes |
|---|---|---|
| `#/` | Playroom | Four crayon doors, including Animal Island and Painting. |
| `#/piano` | Animal piano | Two banks of animals (10 + 12). Sampled acoustic piano only; an animal appears after a key/animal press and fades away cleanly. `1`–`9`,`0` on a keyboard play the first ten keys of the active bank. Modes: Toca, Canta, Eco. |
| `#/contar` | Counting | Same cow-and-pig pair each round; random totals from 2–10, rising tones per tap, upbeat finish. |
| `#/isla` | Animal Island | Calm Magic Remote catch game across eight habitats: granja, selva, laguna, jardín, sabana, bosque, océano, and polo. Shows captured / total for the selected biome. Each habitat has five interactive hiding spots; several animals can hide at once, and hiding runs start about every 1.8–3 seconds. Tap a hiding spot to reveal an animal, then press OK to catch it. The original ten animals use real bundled recordings; the twelve new ones play a soft chime until their audio is added. |
| `#/pintar` | Painting | Full-screen free drawing canvas below its tool strip, with crayon and brush strokes, a tap-to-fill bucket, eight colors, undo and clear; designed for the Magic Remote. |
| `#/album` | Sticker album | Every animal ever pressed. Tap a collected one to hear it. |
| `#/padre` | Parent page | Hidden from the kid: the faint "papá" link must be **held** ~1 second (or opened directly via the hash). |

Language switch (top right) applies to the whole app immediately.

---

## How it works (file map)

```
casita/
├── server.js                  # static server (port 8000) + /api/audio-manifest
├── package.json               # npm start
├── content/
│   └── animals.json           # ⭐ ALL animal content lives here
├── public/
│   ├── index.html             # shell + splash
│   ├── css/style.css          # all styling, crayon design system
│   ├── js/
│   │   ├── main.js            # boot, routing, splash, TV detection
│   │   ├── audio.js           # animal calls + musical feedback
│   │   ├── content.js         # fetches animals.json, numbers, helpers
│   │   ├── store.js           # localStorage: language, stickers, volume
│   │   └── views/
│   │       ├── home.js        # the four doors
│   │       ├── piano.js       # keys, modes, echo game
│   │       ├── counting.js    # count the cow and pig, totals 2–10
│   │       ├── isla.js         # animal discovery across eight habitats
│   │       ├── painting.js     # full-screen toddler art canvas
│   │       ├── album.js       # sticker album
│   │       └── padre.js       # parent settings
│   ├── img/animals/*.svg      # hand-authored crayon animal faces (source)
│   ├── img/animals/*.png      # pre-rendered fast copies used by the app
│   ├── img/objects/*.svg      # piano / numbers / door art (source)
│   ├── img/objects/*.png      # pre-rendered fast copies used by the app
│   ├── audio/animal-sounds/   # offline animal calls and source credits
│   ├── audio/piano/           # sampled piano notes and license
│   └── fonts/                 # Caveat Brush + Patrick Hand (local)
└── tools/
    ├── preview/               # Playwright (dev-only visual checks)
    └── render-art.js          # SVG -> PNG pre-render for smooth TV playback
```

No framework, no build step, no bundler. Edit a file → refresh the browser.
The front end uses native ES modules and modern-ish CSS (`clamp`, `grid`), so it
targets **Chromium 88+** (webOS 6 / 2021+ TVs). If a much older TV browser is
used, use a PC + HDMI instead.

---

## Adding content

### Add an animal (no code)

1. Add an entry to `content/animals.json`:

```json
{
  "id": "caballo",
  "es": "caballo",
  "en": "horse",
  "articleEs": "El",
  "soundEs": "¡Jiiii!",
  "soundEn": "Neigh!",
  "color": "#e8d3b8",
  "bank": 1,
  "factEs": "El caballo corre rápido.",
  "factEn": "The horse runs fast."
}
```

`bank` picks the piano group: `1` or `2`. Within a bank, JSON order is
left→right / low→high.

2. Draw it: `public/img/animals/caballo.svg` (viewBox `0 0 120 120`, crayon
   outlines, face-on works best — copy an existing file).
3. Make it fast on the TV: run `node tools/render-art.js`. It turns every animal
   and object SVG into a pre-rendered PNG (the crayon filter is expensive to
   rasterize at 4K). The app requests `img/animals/caballo`; the server serves
   `caballo.png` when it exists and falls back to `caballo.svg` if not, so the
   drawing works immediately and gets faster after the render step.
4. Optional audio: drop a real recording at
   `public/audio/animal-sounds/caballo.mp3`. The server lists the folder at
   `/api/audio-manifest`, so the file is picked up automatically on refresh. If
   the clip is missing or fails to load, the app plays a soft neutral chime —
   never a fake animal call.
5. Optional island placement: add the id to a habitat's `animals` list in
   `public/js/views/isla.js`. The eight habitats and their hiding spots live in
   that file's `HABITATS` array.
6. Refresh. It appears in its piano bank and in the album.

Animal Island lets the child discover animals by exploring hiding spots. Catching
one plays its real recording (or the chime placeholder) and displays its name and
fact in the selected language. Audio feedback uses animal calls, chimes, and
instrumental tones.

---

## Design rules (please keep these)

These came out of long conversations and are the heart of the thing:

1. **Bilingual labels.** Spanish first by default, with English as a second
   label when `ES+EN` is selected. Never mix languages inside one label.
2. **Pictures and sounds.** Every screen should be playable with large visual
   targets and gentle nonverbal sounds; text is optional support.
3. **Let him explore.** Give him time to point, try things, and repeat an action.
4. **Errorless.** No buzzers, no "wrong", no losing. Taps invite more exploring.
5. **No fail states, no timers, no streaks, no locked content.** Rewards are
   decorative.
6. **TV first — not mobile first.** The primary experience is a television
   viewed from the couch, controlled with the LG Magic Remote. The reference
   device is a **75-inch LG 4K TV**. Design and test the main experience for the
   TV first; PC and mobile are secondary compatibility targets, not the design
   baseline. Big targets, high contrast, calm motion, and nothing depends on
   tiny text. Minimum effective target ~3rem.
7. **Design at 1080p, render beautifully at 4K.** Use **1920×1080 as the
   logical layout reference**, then let the interface scale cleanly to
   **3840×2160**. Do not simply double CSS dimensions because the TV is 4K.
   Use proportional sizing and responsive space so 4K gains sharper artwork
   and detail while the layout remains balanced and readable from the couch.
8. **Gameplay owns the screen.** Activities and minigames should use the
   available TV screen generously. Avoid narrow mobile-style columns, tiny
   controls, and unnecessary empty space. Keep instructions, scores, and
   interactive targets comfortably visible at couch distance.
9. **Remote-first interaction.** Every essential action must be easy to point
   at and select with the Magic Remote. Use large hit areas and clear visual
   feedback; never rely on hover-only behavior, keyboard input, or precise
   small taps.
10. **Responsive means adapting down, not designing up from mobile.** Preserve
    the TV composition on large screens. On laptops and phones, rearrange or
    scale elements only as needed to keep the experience usable.
7. **Sound before letters.** Animal calls and musical tones provide feedback;
   names appear as labels.
8. **Spanish is home, English rides on known concepts.** He already knows
   *vaca*; English is a second label for a concept he owns, not a new concept.
9. **Repetition is the mechanic.** Keep interactions predictable and musical.
10. **One persistent character per animal.** The cow on the piano is the cow in
    the album and (later) the cow in the story.

---

## Roadmap / intentional stubs

- **Bible Bay** — planned as a future playroom door.
  Planned: Bible Animal Safari (donkey, dove, rooster, lion, great fish), Good
  Shepherd find-the-sheep, Creation Days, "¿Quién hizo…? ¡Dios!", prayer time,
  "Jesús me ama" sing-along, and **el coquí** as the mascot.
- **Book Mode** — photograph a page of his real books, circle objects, tag them,
  make them tappable.
- **Animal Island** — more habitat scenes, animals, and real photos.
- **Word Woods** — first letters, rhyming, opposites.
- **More categories** — vehicles, colors, body parts, feelings, food.
- **webOS `.ipk` packaging** for an icon on the TV home screen.
- **Spaced repetition** under the hood + a "knows 37 words" parent view.
- **Remote-control / phone companion** for the parent.

---

## Handover notes (for the next AI)

- **Do not add a framework or build step.** The family needs to be able to edit
  this in five years. Vanilla ES modules + one CSS file + JSON is the whole plan.
- **`content/animals.json` is the source of truth.** Views must keep working if
  an animal is added/removed. Within each `bank` (1 or 2), key order = piano
  pitch order. Biomes live in `public/js/views/isla.js` (`HABITATS`).
- **Audio stays local and nonverbal.** Keep animal recordings and musical
  feedback bundled with the app; never add runtime network audio. Missing
  recordings fall back to a neutral chime, not a synthesized animal call.
  `/api/audio-manifest` auto-detects dropped `<id>.mp3` files.
- **`store.js` is the only persistence.** Keys: `lang` (`es|en|dos`),
  `stickers[]`, `volume`, `tv`. Don't add accounts.
- **Language changes trigger a full route re-render** (`casita:lang` event). Any
  new view must read language at render time (use `t()` / `animalName()`).
- **Route contract:** each view is `function(app, content)` and returns
  `{ cleanup() }` or a cleanup function. Timers must be cleared in cleanup.
- **TV-first is a product requirement:** the reference display is a 75-inch LG
  4K TV, viewed from the couch with the Magic Remote. Do not redesign the app
  around smartphones. Mobile and PC are secondary adaptations.
- **TV layout:** use 1920×1080 as the logical design reference and scale cleanly
  to 3840×2160. All sizes should be proportional (`vmin` + a root font-size of
  `1.5vmin`); avoid fixed `px` max-widths/max-heights that constrain the game
  area on a large TV. Use the extra 4K resolution for sharper artwork and detail,
  not blindly doubled interface dimensions. Test at both 1920×1080 and 3840×2160.
- **Gameplay sizing:** activities and arcade minigames should occupy the
  available TV screen generously. Keep text, scores, instructions, and hit areas
  readable from couch distance. Do not let mobile-sized containers or narrow
  max-widths unnecessarily constrain TV gameplay.
- **Magic Remote:** essential controls must have large, obvious pointer targets
  and clear selection feedback. Never make a required action hover-only.
- **TV performance:** the crayon SVGs use an expensive
  `feTurbulence`/`feDisplacementMap` filter. `node tools/render-art.js` bakes them
  into 640px PNGs; the app requests extensionless paths (`img/animals/vaca`) and
  the server prefers the PNG. Re-run the renderer whenever you change animal or
  object art. On `.tv` the grain blend layer and per-image drop-shadows are also
  switched off, and Animal Island does not animate `left`/`top`.
- **Audio latency matters.** Animal calls and musical feedback use local files
  and Web Audio synthesis.
- **Accessibility:** keep `prefers-reduced-motion`, large hit areas, and calm
  transitions.
- **Verification:** syntax-check modules, then run the server and check
  `curl http://localhost:8000/`, `/animals.json`, and a clip path. Playwright
  lives in `tools/preview`: with the server running, `node verify.js` walks
  every route at 1920×1080 and 3840×2160 (layout, text clipping, local audio
  requests, hold-to-open parent page), and `node spot.js` checks ES+EN labels,
  a full album, and localStorage persistence. If `node_modules` is missing,
  `cd tools/preview && npm i playwright && npx playwright install chromium`.
- **Pointer behavior:** Casita no longer includes the experimental Firefly
  pointer. Keep the browser / LG Magic Remote's native pointer available; do not
  hide the system cursor on coarse pointers.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| TV can't reach the app | Same Wi-Fi? Check the PC firewall for port 8000. Try `http://IP:8000`. |
| No sound on TV | Click "Toca para empezar" once. Check TV volume in `#/padre`. |
| Sound lags | Close other TV apps; the Web Audio synth is instant, but the TV browser can be busy. |
| UI feels sluggish on the TV | Run `node tools/render-art.js` after art changes, then reload. It pre-renders the crayon-filter SVGs to PNG and the TV stops re-rasterizing them. Close other TV apps too. |
| Layout small on the 4K TV | Confirm the URL is `/tv` (or `?mode=tv`); check the TV browser zoom is 100%. |
| A new animal has no recording | It plays a soft chime. Add a credited local file named `<id>.mp3` under `public/audio/animal-sounds/` and refresh; it is detected automatically. |
| Sticker progress vanished | It is per-browser `localStorage`. Clearing the TV browser data clears it. |
| Server "port in use" | `PORT=4322 npm start`, or stop the old process. |

---

Built at home, for one small boy and his books. 🐄🐸🐓
