/* A gentle catch game: animals wander into biome-specific cover and can be found again. */

import * as audio from "../audio.js";
import { store } from "../store.js";
import { t, confetti } from "../content.js";

export const HABITATS = [
  { id: "granja", es: "La granja", en: "Farm", animals: ["vaca", "cerdo", "perro", "oveja", "gallina", "pato"], covers: [
    { id: "seto", kind: "bush", es: "arbusto", en: "bush", x: 24, y: 72 },
    { id: "heno", kind: "hay", es: "heno", en: "haystack", x: 75, y: 69 },
    { id: "cerca", kind: "fence", es: "cerca", en: "fence", x: 49, y: 76 },
    { id: "manzano", kind: "tree", es: "manzano", en: "apple tree", x: 12, y: 57 },
    { id: "maiz", kind: "flowers", es: "maizal", en: "corn patch", x: 88, y: 76 },
  ] },
  { id: "selva", es: "La selva", en: "Jungle", animals: ["leon", "pajaro", "coqui", "gato"], covers: [
    { id: "palmera", kind: "tree", es: "árbol", en: "tree", x: 19, y: 62 },
    { id: "hojas", kind: "bush", es: "arbusto", en: "bush", x: 78, y: 72 },
    { id: "helechos", kind: "fern", es: "helechos", en: "ferns", x: 52, y: 78 },
    { id: "lianas", kind: "vine", es: "lianas", en: "vines", x: 88, y: 52 },
    { id: "tronco", kind: "log", es: "tronco", en: "fallen log", x: 12, y: 80 },
  ] },
  { id: "laguna", es: "La laguna", en: "Pond", animals: ["pato", "pajaro", "coqui", "gato"], covers: [
    { id: "juncos", kind: "reeds", es: "juncos", en: "reeds", x: 20, y: 64 },
    { id: "nenufar", kind: "lily", es: "nenúfar", en: "lily pad", x: 76, y: 67 },
    { id: "piedras", kind: "rocks", es: "piedras", en: "rocks", x: 49, y: 78 },
    { id: "totora", kind: "reeds", es: "totora", en: "tall reeds", x: 89, y: 61 },
    { id: "orilla", kind: "bush", es: "orilla", en: "shore bush", x: 10, y: 80 },
  ] },
  { id: "jardin", es: "El jardín", en: "Garden", animals: ["perro", "gato", "pajaro", "coqui"], covers: [
    { id: "seto", kind: "bush", es: "arbusto", en: "bush", x: 21, y: 72 },
    { id: "flores", kind: "flowers", es: "flores", en: "flowers", x: 77, y: 71 },
    { id: "arbol", kind: "tree", es: "árbol", en: "tree", x: 51, y: 56 },
    { id: "maceta", kind: "pot", es: "maceta", en: "flowerpot", x: 91, y: 82 },
    { id: "regadera", kind: "watering", es: "regadera", en: "watering can", x: 10, y: 81 },
  ] },
  { id: "sabana", es: "La sabana", en: "Savanna", animals: ["elefante", "cebra", "mono"], covers: [
    { id: "acacia", kind: "tree", es: "acacia", en: "acacia tree", x: 18, y: 58 },
    { id: "pasto", kind: "grass", es: "pasto alto", en: "tall grass", x: 38, y: 80 },
    { id: "termitero", kind: "mound", es: "termitero", en: "termite mound", x: 60, y: 72 },
    { id: "rocas", kind: "rocks", es: "rocas", en: "rocks", x: 82, y: 66 },
    { id: "arbusto", kind: "bush", es: "arbusto", en: "bush", x: 91, y: 82 },
  ] },
  { id: "bosque", es: "El bosque", en: "Forest", animals: ["buho", "lobo", "zorro"], covers: [
    { id: "pino", kind: "pine", es: "pino", en: "pine tree", x: 16, y: 56 },
    { id: "seta", kind: "mushroom", es: "seta", en: "mushroom", x: 38, y: 82 },
    { id: "tronco", kind: "log", es: "tronco", en: "fallen log", x: 60, y: 76 },
    { id: "helecho", kind: "fern", es: "helechos", en: "ferns", x: 81, y: 70 },
    { id: "arbusto", kind: "bush", es: "arbusto", en: "bush", x: 91, y: 84 },
  ] },
  { id: "oceano", es: "El océano", en: "Ocean", animals: ["ballena", "delfin", "gaviota"], covers: [
    { id: "islote", kind: "rocks", es: "islote rocoso", en: "rocky islet", x: 12, y: 54 },
    { id: "ola", kind: "wave", es: "ola", en: "wave", x: 32, y: 72 },
    { id: "coral", kind: "coral", es: "arrecife de coral", en: "coral reef", x: 53, y: 81 },
    { id: "roca", kind: "rocks", es: "roca submarina", en: "underwater rock", x: 78, y: 69 },
    { id: "alga", kind: "seaweed", es: "bosque de algas", en: "kelp forest", x: 91, y: 80 },
    { id: "estrella", kind: "starfish", es: "estrella de mar", en: "starfish", x: 24, y: 85 },
    { id: "conchas", kind: "shell", es: "conchas marinas", en: "seashells", x: 72, y: 88 },
    { id: "esponja", kind: "sponge", es: "esponja marina", en: "sea sponge", x: 43, y: 61 },
  ] },
  { id: "polo", es: "El polo", en: "Polar", animals: ["pinguino", "foca", "osopolar"], covers: [
    { id: "tempano", kind: "ice", es: "témpano", en: "iceberg", x: 18, y: 60 },
    { id: "nieve", kind: "snowdrift", es: "nieve", en: "snowdrift", x: 39, y: 82 },
    { id: "cueva", kind: "cave", es: "cueva de hielo", en: "ice cave", x: 62, y: 72 },
    { id: "rocas", kind: "rocks", es: "rocas", en: "rocks", x: 82, y: 66 },
    { id: "arbusto", kind: "bush", es: "arbusto", en: "bush", x: 93, y: 84 },
  ] },
  { id: "pradera", es: "La pradera musical", en: "Musical Meadow", animals: ["pajaro", "coqui", "buho", "mono"], covers: [
    { id: "arbol-cantor", kind: "tree", es: "árbol cantor", en: "singing tree", x: 17, y: 58 },
    { id: "flores-nota", kind: "flowers", es: "flores musicales", en: "musical flowers", x: 39, y: 79 },
    { id: "rocas-ritmo", kind: "rocks", es: "piedras del ritmo", en: "rhythm rocks", x: 62, y: 78 },
    { id: "arbusto-coro", kind: "bush", es: "arbusto del coro", en: "chorus bush", x: 84, y: 70 },
    { id: "pino-campana", kind: "pine", es: "pino campanita", en: "bell pine", x: 93, y: 53 },
  ] },
];

const PROGRESS_KEY = "casita-hide-and-seek-progress-v1";
const DIFFICULTIES = ["easy", "medium", "hard"];

function readProgress() {
  const empty = { unlocked: "easy", completed: { easy: [], medium: [], hard: [] } };
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
    if (!saved || !saved.completed) return empty;
    DIFFICULTIES.forEach(function (level) {
      if (!Array.isArray(saved.completed[level])) saved.completed[level] = [];
    });
    if (!DIFFICULTIES.includes(saved.unlocked)) saved.unlocked = "easy";
    return saved;
  } catch (error) { return empty; }
}

function saveProgress(progress) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (error) { /* Progress remains available for this session. */ }
}

export function isla(app, content, options) {
  const requestedHabitat = options && options.habitat;
  let progression = readProgress();
  let difficulty = progression.unlocked;
  if (progression.completed[difficulty].length >= HABITATS.length) {
    progression.completed[difficulty] = [];
    saveProgress(progression);
  }
  let selected = HABITATS.find(function (h) { return h.id === requestedHabitat; }) || HABITATS[0];
  if (!requestedHabitat) {
    const nextPending = HABITATS.find(function (habitat) {
      return progression.completed[difficulty].indexOf(habitat.id) === -1;
    });
    if (nextPending) selected = nextPending;
  }
  let disposed = false;
  let caughtCount = 0;
  let misses = 0;
  let gameOver = false;
  let runTimer = null;
  const timers = new Set();
  const spots = [[14, 48], [35, 30], [57, 48], [79, 36], [88, 58], [28, 59]];
  function later(fn, ms) {
    const id = setTimeout(function () {
      timers.delete(id);
      if (!disposed) fn();
    }, ms);
    timers.add(id);
    return id;
  }
  const el = document.createElement("section");
  el.className = "view isla-view";
  el.innerHTML =
    '<div class="habitat-header"><div class="habitat-tabs" role="group" aria-label="' + t("Elige un lugar", "Choose a place") + '">' +
      HABITATS.map(function (h) {
        return '<button class="habitat-tab" data-habitat="' + h.id + '">' + t(h.es, h.en) + "</button>";
      }).join("") +
    '</div><div class="isla-tools"><div class="isla-difficulty" role="group" aria-label="' + t("Dificultad", "Difficulty") + '">' +
      '<button class="difficulty-btn on" data-difficulty="easy">' + t("Fácil", "Easy") + '</button>' +
      '<button class="difficulty-btn" data-difficulty="medium">' + t("Medio", "Medium") + '</button>' +
      '<button class="difficulty-btn" data-difficulty="hard">' + t("Difícil", "Hard") + '</button>' +
    '</div><div class="habitat-count" role="status" aria-live="polite"><span aria-hidden="true">🐾</span><strong id="animalCountNumber"></strong><span id="animalCountLabel"></span></div>' +
    '<div class="isla-misses" id="missCount" role="status" aria-live="polite"></div></div></div>' +
    '<div class="isla-scene" id="scene">' +
      '<div class="scene-sun"></div><div class="scene-flora" id="flora"></div><div class="scene-hill hill-back"></div><div class="scene-hill hill-front"></div>' +
      '<div class="scene-covers" id="covers"></div>' +
      '<div class="scene-animals" id="animals"></div>' +
    "</div>" +
    '<div class="isla-caption" id="caption">' + t("Busca dónde se esconden y atrápalos", "Find their hiding spots and catch them") + "</div>";
  app.appendChild(el);

  const scene = el.querySelector("#scene");
  const flora = el.querySelector("#flora");
  const coversEl = el.querySelector("#covers");
  const animalLayer = el.querySelector("#animals");
  const caption = el.querySelector("#caption");
  const animalCountNumber = el.querySelector("#animalCountNumber");
  const animalCountLabel = el.querySelector("#animalCountLabel");
  const missCount = el.querySelector("#missCount");
  const difficultyButtons = Array.prototype.slice.call(el.querySelectorAll(".difficulty-btn"));
  const tabs = Array.prototype.slice.call(el.querySelectorAll(".habitat-tab"));

  function paint() {
    timers.forEach(clearTimeout);
    timers.clear();
    runTimer = null;
    gameOver = false;
    misses = 0;
    scene.querySelector(".isla-gameover")?.remove();
    el.querySelector(".isla-completion-overlay")?.remove();
    scene.dataset.habitat = selected.id;
    caughtCount = 0;
    updateCatchCount();
    updateMissCount();
    flora.className = "scene-flora flora-" + selected.id;
    coversEl.innerHTML = selected.covers.map(function (cover) {
      const label = store.lang() === "en" ? cover.en : cover.es;
      return '<button class="scene-cover cover-' + cover.kind + '" data-cover="' + cover.id + '" data-kind="' + cover.kind + '" aria-label="' + label + '" style="--x:' + cover.x + '%;--y:' + cover.y + '%">' +
        '<span class="cover-art" aria-hidden="true"></span><b class="cover-taunt" aria-hidden="true"></b></button>';
    }).join("");
    animalLayer.innerHTML = selected.animals.map(function (id, i) {
      const a = content.byId[id];
      if (!a) return "";
      const p = spots[i % spots.length];
      const name = store.lang() === "en" ? a.en : a.es;
      return '<button class="isla-animal" data-id="' + id + '" data-spot="' + i + '" aria-label="' + name + '" style="--x:' + p[0] + '%;--y:' + p[1] + '%;--tilt:' + (i % 2 ? "4deg" : "-4deg") + '">' +
        '<img src="img/animals/' + id + '" alt="" draggable="false" decoding="async"><span>' + name + '</span><b class="catch-pop" aria-hidden="true"></b></button>';
    }).join("");
    coversEl.querySelectorAll(".scene-cover").forEach(function (cover) {
      cover.disabled = difficulty === "easy";
      cover.setAttribute("aria-hidden", difficulty === "easy" ? "true" : "false");
    });
    tabs.forEach(function (b) { b.classList.toggle("on", b.dataset.habitat === selected.id); });
    const unlockedIndex = DIFFICULTIES.indexOf(progression.unlocked);
    difficultyButtons.forEach(function (b) {
      b.classList.toggle("on", b.dataset.difficulty === difficulty);
      b.disabled = DIFFICULTIES.indexOf(b.dataset.difficulty) > unlockedIndex;
      b.setAttribute("aria-disabled", String(b.disabled));
    });
    caption.textContent = difficulty === "easy"
      ? t("Fácil: los animales siempre están a la vista. ¡Tócalos para capturarlos!", "Easy: animals stay in sight. Tap them to catch them!")
      : t("Busca dónde se esconden y atrápalos", "Find their hiding spots and catch them");
    scheduleRun();
  }

  function updateCatchCount() {
    animalCountNumber.textContent = caughtCount + " / " + selected.animals.length;
    animalCountLabel.textContent = t("capturados", "caught");
  }

  function updateMissCount() {
    if (difficulty === "easy") {
      missCount.textContent = t("Sin límite de errores", "No miss limit");
    } else {
      const limit = difficulty === "hard" ? 2 : 4;
      missCount.textContent = t("Errores: " + misses + " / " + limit, "Misses: " + misses + " / " + limit);
    }
  }

  function scheduleRun() {
    if (difficulty === "easy" || runTimer || disposed || gameOver) return;
    runTimer = later(function () {
      runTimer = null;
      const hiddenCount = Array.prototype.filter.call(animalLayer.children, function (animal) {
        return !!animal.dataset.cover && !animal.classList.contains("captured");
      }).length;
      const available = Array.prototype.filter.call(animalLayer.children, function (animal) {
        return !animal.classList.contains("captured") && !animal.dataset.cover;
      });
      if (!available.length) return;
      // Several animals can hide together, keeping the scene lively.
      if (hiddenCount >= 3) {
        scheduleRun();
        return;
      }
      const button = available[Math.floor(Math.random() * available.length)];
      const occupied = Array.prototype.map.call(animalLayer.children, function (animal) { return animal.dataset.cover; });
      const openCovers = selected.covers.filter(function (item) { return occupied.indexOf(item.id) === -1; });
      if (!openCovers.length) return;
      const cover = openCovers[Math.floor(Math.random() * openCovers.length)];
      const coverButton = coversEl.querySelector('[data-cover="' + cover.id + '"]');
      if (!coverButton) return;
      const taunt = coverButton.querySelector(".cover-taunt");
      button.dataset.cover = cover.id;
      button.classList.add("in-cover");
      button.classList.add("hiding");
      taunt.textContent = t("¡No me atrapas!", "Too slow!");
      taunt.classList.remove("show");
      void taunt.offsetWidth;
      taunt.classList.add("show");
      coverButton.classList.add("rustle");
      button.style.setProperty("--x", cover.x + "%");
      button.style.setProperty("--y", cover.y + "%");
      later(function () {
        button.classList.remove("hiding");
        coverButton.classList.remove("rustle");
      }, 800);
      scheduleRun();
    }, 1800 + Math.random() * 1200);
  }

  function showGameOver() {
    gameOver = true;
    timers.forEach(clearTimeout);
    timers.clear();
    runTimer = null;
    const panel = document.createElement("div");
    panel.className = "isla-gameover";
    panel.innerHTML = '<div class="isla-gameover-card"><strong>' + t("¡Vamos otra vez!", "Let’s try again!") + '</strong><span>' + t("Podemos encontrar a los animales juntos.", "We can find the animals together.") + '</span><button type="button" class="big-btn" data-retry>' + t("Intentar de nuevo", "Try again") + '</button></div>';
    scene.appendChild(panel);
    caption.textContent = t("¡No te preocupes! Podemos volver a jugar.", "No worries! We can play again.");
  }

  function revealCover(coverButton) {
    if (gameOver) return;
    const cover = selected.covers.find(function (item) { return item.id === coverButton.dataset.cover; });
    if (!cover) return;
    const hidden = Array.prototype.find.call(animalLayer.children, function (animal) {
      return animal.dataset.cover === cover.id && !animal.classList.contains("captured");
    });
    coverButton.classList.add("rustle", "reacting");
    // Each hiding place has its own little physical reaction when touched.
    later(function () { coverButton.classList.remove("rustle", "reacting"); }, 720);
    if (!hidden) {
      if (difficulty !== "easy") {
        misses++;
        updateMissCount();
        const limit = difficulty === "hard" ? 2 : 4;
        caption.textContent = t("¡Casi! Vamos a buscar en otro lugar.", "¡Almost! Let’s look somewhere else.");
        if (misses >= limit) showGameOver();
      } else {
        caption.textContent = t("¡Vamos a mirar aquí!", "Let’s look over here!");
      }
      return;
    }
    const taunt = coverButton.querySelector(".cover-taunt");
    hidden.dataset.cover = "";
    hidden.classList.remove("in-cover", "hiding");
    hidden.style.setProperty("--x", Math.min(90, cover.x + 8) + "%");
    hidden.style.setProperty("--y", Math.max(25, cover.y - 14) + "%");
    hidden.classList.add("revealed");
    taunt.textContent = t("¡Me encontraste!", "You found me!");
    taunt.classList.remove("show");
    void taunt.offsetWidth;
    taunt.classList.add("show");
    caption.textContent = t("¡Ahí está! ¡Toca al animal para atraparlo!", "There it is! Tap the animal to catch it!");
    later(function () {
      coverButton.classList.remove("rustle");
      taunt.classList.remove("show");
      hidden.classList.remove("revealed");
      if (!hidden.classList.contains("captured")) scheduleRun();
    }, 900);
  }


  function nextUncompletedBiome() {
    const completed = new Set(progression.completed[difficulty]);
    for (let offset = 1; offset <= HABITATS.length; offset++) {
      const candidate = HABITATS[(HABITATS.indexOf(selected) + offset) % HABITATS.length];
      if (!completed.has(candidate.id)) return candidate;
    }
    return null;
  }

  function showProgressionOverlay(title, message, actions) {
    gameOver = true;
    timers.forEach(clearTimeout);
    timers.clear();
    runTimer = null;
    const overlay = document.createElement("section");
    overlay.className = "isla-completion-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML =
      '<div class="isla-completion-card"><div class="isla-completion-art">🐾</div><h2>' + title + '</h2><p>' + message + '</p><div class="isla-completion-actions">' +
      actions.map(function (action, index) {
        return '<button type="button" class="isla-completion-action ' + (index === 0 ? "primary" : "") + '" data-isla-action="' + index + '">' + action.label + '</button>';
      }).join("") +
      '</div></div>';
    overlay.addEventListener("click", function (event) {
      const button = event.target.closest("[data-isla-action]");
      if (!button) return;
      const action = actions[Number(button.dataset.islaAction)];
      if (!action) return;
      overlay.remove();
      if (action.run) action.run();
    });
    el.appendChild(overlay);
    const first = overlay.querySelector("button");
    if (first) first.focus({ preventScroll: true });
  }

  function completeBiome() {
    gameOver = true;
    timers.forEach(clearTimeout);
    timers.clear();
    runTimer = null;
    const completed = progression.completed[difficulty];
    if (completed.indexOf(selected.id) === -1) completed.push(selected.id);
    saveProgress(progression);
    confetti();

    const nextBiome = nextUncompletedBiome();
    if (nextBiome) {
      showProgressionOverlay(
        t("¡Capturaste a todos!", "You caught them all!"),
        t("Terminaste " + selected.es + ". El próximo lugar es " + nextBiome.es + ".", "You finished " + selected.en + ". Next stop: " + nextBiome.en + "."),
        [{ label: t("Siguiente bioma: " + nextBiome.es, "Next biome: " + nextBiome.en), run: function () { selected = nextBiome; paint(); } }]
      );
      return;
    }

    const levelIndex = DIFFICULTIES.indexOf(difficulty);
    const nextDifficulty = DIFFICULTIES[levelIndex + 1];
    if (nextDifficulty) {
      progression.unlocked = nextDifficulty;
      saveProgress(progression);
      const levelName = { easy: t("Fácil", "Easy"), medium: t("Medio", "Medium"), hard: t("Difícil", "Hard") };
      showProgressionOverlay(
        t("¡Completaste todos los biomas!", "You completed every biome!"),
        t("Terminaste todos los lugares en " + levelName[difficulty] + ". ¿Listo para el siguiente nivel?", "You finished every biome on " + levelName[difficulty] + ". Ready for the next level?"),
        [
          { label: t("Continuar en " + levelName[nextDifficulty], "Continue on " + levelName[nextDifficulty]), run: function () { difficulty = nextDifficulty; selected = HABITATS[0]; paint(); } },
          { label: t("Probar otro minijuego", "Try another mini-game"), run: function () { location.hash = "#/rebanio?habitat=granja"; } }
        ]
      );
      return;
    }

    showProgressionOverlay(
      t("¡Completaste Fácil, Medio y Difícil!", "You completed Easy, Medium and Hard!"),
      t("¡Encontraste todos los animales en todos los biomas! ¿Qué quieres hacer ahora?", "You found every animal in every biome! What would you like to do next?"),
      [
        { label: t("Probar otro minijuego", "Try another mini-game"), run: function () { location.hash = "#/rebanio?habitat=granja"; } },
        { label: t("Jugar otra vez en Difícil", "Play Hard again"), run: function () { progression.completed.hard = []; saveProgress(progression); selected = HABITATS[0]; paint(); } }
      ]
    );
  }

  function onClick(e) {
    const retry = e.target.closest("[data-retry]");
    if (retry) { paint(); return; }
    const difficultyButton = e.target.closest(".difficulty-btn");
    if (difficultyButton) {
      const nextLevel = difficultyButton.dataset.difficulty;
      if (nextLevel !== difficulty && progression.completed[nextLevel].length >= HABITATS.length) {
        progression.completed[nextLevel] = [];
        saveProgress(progression);
      }
      difficulty = nextLevel;
      audio.silence();
      caption.textContent = difficulty === "easy" ? t("Fácil: los animales siempre están a la vista.", "Easy: animals stay in sight.") : t("Busca dónde se esconden y atrápalos", "Find their hiding spots and catch them");
      paint();
      return;
    }
    const cover = e.target.closest(".scene-cover");
    if (cover) { if (difficulty !== "easy") revealCover(cover); return; }
    const tab = e.target.closest(".habitat-tab");
    if (tab) {
      selected = HABITATS.find(function (h) { return h.id === tab.dataset.habitat; }) || selected;
      audio.silence();
      caption.textContent = difficulty === "easy" ? t("Fácil: los animales siempre están a la vista.", "Easy: animals stay in sight.") : t("Busca dónde se esconden y atrápalos", "Find their hiding spots and catch them");
      paint();
      return;
    }
    const button = e.target.closest(".isla-animal");
    if (!button || gameOver) return;
    const a = content.byId[button.dataset.id];
    if (!a) return;
    button.classList.remove("caught");
    void button.offsetWidth;
    button.classList.add("caught");
    button.classList.add("captured");
    caughtCount++;
    updateCatchCount();
    const catchPop = button.querySelector(".catch-pop");
    catchPop.textContent = t("¡Te atrapé!", "Gotcha!");
    catchPop.classList.add("show");
    caption.textContent = store.lang() === "en" ? a.en + "! " + a.factEn : a.es + "! " + a.factEs;
    if (!audio.playAnimalSound(a.id)) audio.playMissingSound();
    if (caughtCount === selected.animals.length) {
      completeBiome();
    } else scheduleRun();
  }

  el.addEventListener("click", onClick);
  paint();
  return { cleanup: function () { disposed = true; timers.forEach(clearTimeout); timers.clear(); el.removeEventListener("click", onClick); } };
}
