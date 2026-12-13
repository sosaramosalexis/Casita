/* Content loading + shared little helpers. */

const PENTATONIC = [0, 2, 4, 7, 9];

/** A gentle pentatonic pitch for any key index, continuing upward by octave. */
export function noteFor(i) {
  const octave = Math.floor(i / PENTATONIC.length);
  const semitone = PENTATONIC[i % PENTATONIC.length] + octave * 12;
  return 261.63 * Math.pow(2, semitone / 12);
}

export const NUM_ES = {
  1: "uno", 2: "dos", 3: "tres", 4: "cuatro", 5: "cinco",
  6: "seis", 7: "siete", 8: "ocho", 9: "nueve", 10: "diez",
};
export const NUM_EN = {
  1: "one", 2: "two", 3: "three", 4: "four", 5: "five",
  6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten",
};

let cache = null;

export async function loadContent() {
  if (cache) return cache;
  const res = await fetch("animals.json", { cache: "no-cache" });
  const json = await res.json();
  cache = { animals: json.animals, byId: {} };
  json.animals.forEach(function (a) {
    if (!a.bank) a.bank = 1;
    cache.byId[a.id] = a;
  });
  return cache;
}

export function randInt(n) { return Math.floor(Math.random() * n); }

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/** Pick a label for the current language mode. */
export function t(es, en) {
  const l = storeLang();
  if (l === "en") return en;
  if (l === "dos") return es + " · " + en;
  return es;
}

function storeLang() {
  try { return JSON.parse(localStorage.getItem("casita.v1") || "{}").lang || "es"; }
  catch (e) { return "es"; }
}

export function animalName(a) {
  const l = storeLang();
  if (l === "en") return { main: a.en, sub: a.es };
  if (l === "dos") return { main: a.es + " · " + a.en, sub: "" };
  return { main: a.es, sub: a.en };
}

export function confetti() {
  const colors = ["#e04b3c", "#f6c344", "#63b35a", "#4a90d9", "#8c6bb1", "#e8879c", "#f29b38"];
  for (let i = 0; i < 26; i++) {
    const el = document.createElement("span");
    el.className = "confetti";
    const size = 8 + Math.random() * 14;
    el.style.left = Math.random() * 100 + "vw";
    el.style.width = size + "px";
    el.style.height = size * (0.5 + Math.random()) + "px";
    el.style.background = colors[i % colors.length];
    el.style.setProperty("--dx", (Math.random() * 200 - 100) + "px");
    el.style.setProperty("--spin", (Math.random() * 900 - 300) + "deg");
    el.style.animation = "confetti-fall " + (1.2 + Math.random() * 0.9) + "s ease-in forwards";
    el.style.animationDelay = Math.random() * 0.25 + "s";
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }
}
