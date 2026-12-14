# Casita 🖍️

**Casita** is a Spanish-first, bilingual learning and playroom app built for a young child and designed primarily for a television. It brings together animal discovery, music, early-learning activities, creative play, and a growing arcade of faithful minigame ports.

The primary experience is a **75-inch LG 4K TV viewed from the couch**, controlled with an LG Magic Remote. A PC and phone can access the app too, but they are secondary layouts—not the design target.

Casita is a private, self-hosted web app. It runs on the family's local network, keeps its content and audio on the server, and does not need an internet connection during normal play.

---

## Project principles

- **Spanish first.** Spanish is the default language. English and side-by-side Spanish + English are available.
- **TV first.** Design for a 1920×1080 logical layout and scale cleanly to 3840×2160.
- **Couch distance matters.** Large controls, readable text, generous gameplay space, and clear feedback.
- **Magic Remote first.** Essential actions must work with the TV pointer and OK/select button. No hover-only actions.
- **Original Casita artwork and audio.** Use our own animal illustrations, characters, sounds, and code.
- **Local by design.** No accounts, ads, analytics, cloud dependency, or runtime streaming.
- **Keep it maintainable.** Vanilla JavaScript modules, CSS, JSON, and Node.js. No framework or build pipeline.
- **Activities and arcade games are different experiences.** Learning activities stay gentle and exploratory. Arcade ports retain their defining original rules, challenge, scoring, and game-over/replay behavior instead of being simplified into generic toddler activities.

---

## What's in Casita

### Explore the worlds

The home screen is an illustrated world with five places:

- **The Farm** — animal families and familiar farm animals.
- **The Forest** — woodland animals and discovery.
- **The Ocean** — sea life and underwater exploration.
- **The Garden** — colors, shapes, and creative play.
- **The Musical Meadow** — animal music, sounds, and counting.

Activities can also be browsed by category.

### Learning and discovery activities

| Route | Activity | What it does |
|---|---|---|
| `#/animales` | Animal World | Explore animal profiles, illustrations, sounds, facts, and habitats. |
| `#/isla` | Animal Island / Hide and Seek | Find animals hiding in interactive habitat scenes. |
| `#/rebanio` | Gather the Herd | Return wandering animals to their families. |
| `#/contar` | Counting | Count groups of animals, with totals from 2 to 10. |
| `#/formas` | Shapes | Recognize and place different shapes. |
| `#/colores` | Color Basket | Sort objects by color. |
| `#/piano` | Animal Piano | Play sampled piano notes and explore two banks of animal keys. |
| `#/pintar` | Painting | Draw freely with crayon and brush tools, fill, colors, undo, and clear. |
| `#/album` | Sticker Album | Review animals collected through play. |
| `#/padre` | Parent Page | Language, volume, and parent-facing controls. |

### Arcade minigames

The arcade is a separate game experience. These games are based on the mechanics of minigames from *Super Mario 64 DS*, re-created with Casita's own animals, artwork, sound, and code. The goal is faithful gameplay mechanics—not Nintendo assets.

| Route | Game | Current behavior |
|---|---|---|
| `#/wanted` | Wanted! | Find the target animal among a crowd. The crowd grows and later moves; score, timer, best score, and replay are included. |
| `#/memory` | Memory Match | Match face-down animal pairs. Cards stay in their dealt positions; matched cards leave empty spaces instead of causing the remaining cards to shift. |

**Arcade accuracy is intentional.** Do not replace a game's defining rules with easier generic interactions. When porting a game, verify its original rules and preserve its sequence, controls, scoring, penalties, and progression as closely as practical. Use original Casita assets; do not copy Nintendo sprites, music, sound effects, or code.

---

## Language and audio

- Language settings: `es`, `en`, and `dos` (Spanish + English).
- Spanish is the default.
- Animal calls, piano samples, and musical feedback are stored locally.
- The app does not generate spoken animal names.
- Missing animal recordings use a soft neutral chime rather than a fabricated animal call.
- The app needs one initial user interaction before browsers allow audio playback.

Animal sound credits and license notes are maintained in [`public/audio/animal-sounds/SOURCES.md`](public/audio/animal-sounds/SOURCES.md). Piano sample credits are kept alongside the piano audio assets.

---

## Run Casita

### Requirements

- Node.js 18 or newer.
- A computer or home server on the same local network as the TV.
- A modern browser. The TV browser must support native ES modules and modern CSS.

### Start

```bash
cd /home/asosa/casita
npm start
```

By default, Casita listens on port **8000**:

- This computer: `http://localhost:8000`
- Another device on the LAN: `http://<SERVER-LAN-IP>:8000`
- TV browser: `http://<SERVER-LAN-IP>:8000/tv`

Choose a different port if needed:

```bash
PORT=9000 npm start
```

Keep the server running while using Casita. The browser loads the app from this server; normal gameplay does not require internet access. The server listens on the LAN, so keep it on the trusted home network. **Do not configure router port forwarding for Casita.**

### Manual in-app updates

Updates are **manual and optional**. Casita does not check GitHub on startup, download updates in the background, or install anything unless an administrator explicitly requests it from `#/padre`.

The parent page provides:
1. One-time device pairing using a code generated on the NAS.
2. A manual **Buscar actualizaciones / Check** action that displays the installed commit, available commit, and recent commit summaries.
3. A separate **Instalar actualización / Install** action with a confirmation prompt.

#### Install the updater on the NAS

The production checkout is `/opt/casita`, and the main service runs as the unprivileged `casita` account. Merge the updater implementation into `main`, then update the production checkout using your normal administrator workflow. Do not run the setup script from the old `/home/asosa/casita` copy.

Run:

```bash
sudo bash /opt/casita/scripts/install-casita-updater.sh
```

The installer:
- Installs a fixed, root-owned updater helper and a dedicated systemd oneshot unit.
- Grants the `casita` account permission to start only `casita-updater.service`; it does not grant a shell or general root access.
- Creates a one-time pairing code and prints it once. Enter it in the pairing field in **Para papá**. Do not share the code or paste it into chat.
- Does not run an update during installation.

To revoke the paired browser and generate a new one-time code:

```bash
sudo bash /opt/casita/scripts/reset-casita-pairing.sh
```

#### What the updater does

When the administrator confirms installation, the server can request only the fixed `casita-updater.service` operation. The helper:
- Requires the expected repository, the `main` branch, and a clean working tree.
- Fetches the fixed GitHub remote and accepts only a fast-forward update.
- Creates a restricted-permission Git bundle backup before changing the checkout.
- Disables Git hooks, checks Node.js syntax, restarts Casita, and verifies an HTTP response.
- Attempts to restore the previous commit and restart the previous version if validation fails.

It never accepts shell commands, branch names, repository URLs, or file paths from the browser. Keep local changes out of the production checkout; the updater refuses to proceed if it detects modifications.

#### Network security note

The TV browser currently connects over plain HTTP on the trusted home LAN. The pairing code and session cookie are therefore **not encrypted in transit**. The cookie is HttpOnly and SameSite=Strict, the session is bound to the pairing device's IP, and write requests validate their origin, but these controls do not protect against someone able to intercept LAN traffic. Do not expose Casita to the public internet, do not configure router port forwarding, and use pairing only on a trusted network. HTTPS would be required for transport encryption.

### LG TV and Magic Remote

1. Open the LG TV web browser.
2. Visit the server's `/tv` URL.
3. Use the Magic Remote pointer and wheel/OK button to select controls.
4. Select the start prompt once to enable browser audio.

The `/tv` route marks the session as TV mode. webOS is also detected automatically. The older `?mode=tv` and `?mode=pc` query options remain supported.

A packaged webOS app is not currently part of the project; Casita is served through the TV browser.

---

## TV layout and full-screen gameplay

The reference display is a **75-inch LG 4K TV**.

- Use **1920×1080** as the logical design baseline.
- Support **3840×2160** without blindly doubling CSS dimensions.
- Let the 4K display provide sharper artwork and detail while preserving readable physical sizing.
- Use the available screen generously for gameplay. Avoid narrow mobile-style max-widths and unnecessary blank space.
- Keep scores, instructions, cards, and controls visible from the couch.
- Mobile layouts are adaptations for testing and occasional access, not the source of the design.
- Full-screen arcade games may take over the viewport when that gives the game the space it needs.
- Check both 1080p and 4K layouts. Also check portrait and landscape mobile behavior when changing responsive rules.

The root stylesheet uses viewport-based sizing. Avoid fixed pixel caps that unintentionally constrain the play area on a large TV.

---

## Game design rules

### Learning activities

- Keep the experience calm, inviting, and exploratory.
- Use large visual targets and predictable interactions.
- Encourage repetition and discovery.
- Avoid unnecessary reading requirements.
- Use gentle, nonverbal feedback.
- Do not add timers, streak pressure, or failure states to ordinary learning activities unless the activity's established design specifically calls for them.

### Arcade ports

- Preserve the original minigame's defining mechanics and challenge.
- Do not simplify an arcade game merely because the broader app is toddler-oriented.
- Reproduce the rules and game flow, not copyrighted Nintendo art, audio, or source code.
- Keep each game self-contained, with its own instructions, HUD, scoring, game-over state, and replay behavior where appropriate.
- Do not let the global activity-completion menu interfere with an arcade game's own ending or replay flow.
- For Memory Match, the dealt card positions remain fixed for the entire round. A matched pair becomes two empty slots; the other cards must never slide into those spaces.
- Give a minigame the full screen when its playfield benefits from it.

### Shared visual and interaction rules

- Keep the hand-drawn crayon / paper aesthetic.
- Keep existing animal artwork consistent across the piano, activities, album, and games.
- Do not introduce tiny controls or hover-only requirements.
- Support reduced-motion preferences.
- Keep important text and controls legible at TV viewing distance.

---

## Technical overview

Casita is intentionally simple:

- Node.js static server.
- Native browser ES modules.
- One main stylesheet.
- JSON animal content.
- Local SVG/PNG artwork, fonts, and audio.
- Browser localStorage for small pieces of local progress and preferences.

There is no framework, bundler, compilation step, or database.

### Repository layout

```
casita/
├── server.js
├── package.json
├── content/
│   └── animals.json
├── public/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── main.js
│   │   ├── audio.js
│   │   ├── content.js
│   │   ├── store.js
│   │   └── views/
│   │       ├── home.js
│   │       ├── piano.js
│   │       ├── counting.js
│   │       ├── animales.js
│   │       ├── isla.js
│   │       ├── rebanio.js
│   │       ├── formas.js
│   │       ├── colores.js
│   │       ├── painting.js
│   │       ├── aventuras.js
│   │       ├── wanted.js
│   │       ├── memory.js
│   │       ├── album.js
│   │       └── padre.js
│   ├── img/
│   │   ├── animals/
│   │   └── objects/
│   ├── audio/
│   │   ├── animal-sounds/
│   │   └── piano/
│   └── fonts/
└── tools/
    ├── preview/
    └── render-art.js
```

### Important files

| File | Responsibility |
|---|---|
| `server.js` | Serves the app and exposes the local audio manifest. |
| `content/animals.json` | Main animal data source. |
| `public/js/main.js` | App startup, route table, language refresh, and shared navigation. |
| `public/js/content.js` | Content loading and shared helpers. |
| `public/js/audio.js` | Local audio and musical feedback. |
| `public/js/store.js` | Language, volume, stickers, and other small local preferences. |
| `public/css/style.css` | Shared visual system and responsive layouts. |
| `public/js/views/memory.js` | Memory Match arcade implementation. |
| `public/js/views/wanted.js` | Wanted! arcade implementation. |
| `tools/render-art.js` | Pre-renders SVG artwork to PNG for smoother TV rendering. |

---

## Adding an animal

Animal content is defined in `content/animals.json`. A typical entry contains an ID, Spanish and English names, display details, color, bank assignment, and bilingual facts.

Example:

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

To add an animal:

1. Add its data to `content/animals.json`.
2. Add an original illustration at `public/img/animals/<id>.svg`.
3. Run `node tools/render-art.js` to generate optimized PNG artwork.
4. Add a properly licensed local recording at `public/audio/animal-sounds/<id>.mp3`, if available.
5. Add it to the appropriate habitat or game roster where needed.
6. Test it in the animal profile, piano, album, and any affected activities.

Piano bank order is defined by the animal data. Check the current view implementation before changing the meaning of fields or ordering.

---

## Development and deployment workflow

The active server checkout is:

```
/home/asosa/casita
```

The `casita.service` systemd unit runs the app from this directory on port 8000.

### Pull updates from GitHub onto the NAS

```bash
cd /home/asosa/casita
git pull --ff-only
sudo systemctl restart casita
```

### Check the service and logs

```bash
sudo systemctl status casita
sudo journalctl -u casita -f
```

### Commit and push changes made on the NAS

```bash
cd /home/asosa/casita
git status
git add -A
git commit -m "Describe the change"
git push
```

Check `git status` before pulling or switching versions. Do not use `git reset --hard` unless intentionally discarding local work. Keep the original backup directory intact.

---

## Verification

Before considering a change complete:

1. Check JavaScript syntax for edited modules.
2. Start the server and confirm the home page loads.
3. Confirm the relevant route works and that the browser console has no new errors.
4. Test interactions, cleanup, timers, and audio affected by the change.
5. Check the layout at **1920×1080** and **3840×2160**.
6. Test Magic Remote pointer selection for essential controls.
7. Check mobile portrait/landscape when responsive behavior was changed.
8. For arcade ports, compare the mechanics against reliable footage or documentation of the original game. Do not label an approximation as an exact port.

Playwright helpers are in `tools/preview`. Inspect their current instructions before running them; install browser tooling only in that development folder if it is not already available.

---

## Current development direction

- Continue expanding the arcade collection with carefully researched, mechanics-faithful minigame ports.
- Keep the arcade visually and behaviorally distinct from ordinary toddler learning activities.
- Continue refining the TV-first layout and full-screen gameplay.
- Add animals, habitats, and recordings while preserving a consistent character identity.
- Keep the project self-hosted, offline-capable, and easy to maintain.

Ideas discussed for later work include Bible-themed activities, book-page interaction, early word and letter activities, additional animal/world content, and a possible webOS package. These are ideas, not currently implemented features.

---

## Handover notes

For anyone—including an AI assistant—continuing development:

- Read the relevant source file before editing. Do not assume this README describes every implementation detail.
- Do not add a framework, bundler, database, accounts, analytics, ads, or runtime network dependencies without explicit approval.
- Keep Spanish as the default and preserve all three language settings.
- Keep animal content centralized in `content/animals.json`.
- Keep audio local and properly credited.
- Preserve the TV-first design target. Do not redesign around smartphones.
- Use the full available play area on TV. Avoid arbitrary max-widths that make games small.
- Make all essential controls usable with the LG Magic Remote.
- Keep each arcade game's own rules and game-over/replay flow. Do not apply the ordinary activity-completion flow to an arcade game unless that game explicitly needs it.
- Preserve cleanup behavior when routes change: stop timers, animation frames, and event listeners.
- Do not claim a game is a one-to-one recreation until its rules and behavior have been checked against the original.
- Use Casita's original artwork, audio, and implementation. Do not import copyrighted game assets or code.

---

## Troubleshooting

| Problem | Things to check |
|---|---|
| TV cannot reach Casita | Confirm both devices are on the same home network; check the server IP and firewall; use the `/tv` URL. |
| No sound | Select the start prompt once, check TV volume, and check the parent settings. |
| TV rendering is slow | Run `node tools/render-art.js` after artwork changes; close other TV apps and reload. |
| Layout looks too small | Check browser zoom is 100%, use the `/tv` URL, and verify the layout at the intended resolution. |
| New animal has no call | Confirm a licensed local `<id>.mp3` exists in `public/audio/animal-sounds/`; the neutral chime is the fallback. |
| Progress or settings changed | Local browser storage is device/browser-specific and may be cleared by browser data cleanup. |
| Port 8000 is occupied | Start with another port, for example `PORT=9000 npm start`. |

---

**Built at home, for curious little hands—and a big screen.** 🐄🐸🐓
