# Animal sound credits

All clips are bundled locally and play offline. Nothing is streamed at runtime.

## Pixabay (9 animals)

Each clip is from the [Pixabay](https://pixabay.com/sound-effects/) sound-effects
library and is used under the
[Pixabay Content License](https://pixabay.com/service/license-summary/).
Attribution is not required by that license; it is recorded here for provenance.
Clips were trimmed to the clearest call, faded, and level-matched for the app.

| Casita animal | Recording (Pixabay sound ID) | Creator |
|---|---|---|
| Cow (`vaca`) | Cow moo (122255) | Universfield |
| Pig (`cerdo`) | Pig oink (47167) | Freesound Community |
| Dog (`perro`) | Friendly small dog bark 1 (535470) | Yodguard |
| Sheep (`oveja`) | Sheep bleat (122256) | Universfield |
| Hen (`gallina`) | Chicken sound (402826) | Wings of Freedom |
| Duck (`pato`) | Duck (405716) | MagiaZ / Mauricio Póvoa |
| Cat (`gato`) | Cat meow (401729) | Dragon Studio |
| Bird (`pajaro`) | Pigeon sound HD (404243) | Virtual Vibes |
| Coquí (`coqui`) | Coqui (88362) | Freesound Community |

An alternate, longer sheep recording (`sheep bleat 60778`) and the full 5-second
duck source (`duck 405716`) were reviewed; only the trimmed edits above are
bundled. The duck uses the first two seconds of its source.

## Mixkit (1 animal)

| Casita animal | Mixkit clip | Preview URL |
|---|---|---|
| Lion (`leon`) | Wild lion animal roar | https://assets.mixkit.co/active_storage/sfx/6/6-preview.mp3 |

Included under the Mixkit Sound Effects Free License:
https://mixkit.co/license/modal/sfxFree/ (attribution not required; kept for
provenance). The lion has no replacement in the supplied folder, so the original
recording remains.

## Pending recordings — twelve new animals

These animals are in the app and can be caught, but their recordings have not
been sourced yet. They play a soft neutral chime (never a fake animal call)
until a real clip is dropped in. The filename must match the animal id:

| Casita animal | Filename | Sound to look for |
|---|---|---|
| Elephant (`elefante`) | `elefante.mp3` | trumpet / rumble |
| Zebra (`cebra`) | `cebra.mp3` | bray / neigh |
| Monkey (`mono`) | `mono.mp3` | chatter / ooh-ooh |
| Owl (`buho`) | `buho.mp3` | hoot |
| Wolf (`lobo`) | `lobo.mp3` | howl |
| Fox (`zorro`) | `zorro.mp3` | yip / bark |
| Whale (`ballena`) | `ballena.mp3` | whale song |
| Dolphin (`delfin`) | `delfin.mp3` | clicks / whistles |
| Seagull (`gaviota`) | `gaviota.mp3` | squawk |
| Penguin (`pinguino`) | `pinguino.mp3` | bray / honk |
| Seal (`foca`) | `foca.mp3` | bark |
| Polar bear (`osopolar`) | `osopolar.mp3` | growl / huff |

Trim each clip to the clearest 0.7–2 second call, fade the edges, and level-match
to roughly −18 dB mean. The server lists this folder at `/api/audio-manifest`,
so no code or JSON change is needed after the file is added — just refresh the
browser.
