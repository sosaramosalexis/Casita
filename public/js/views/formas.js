/* Shape House — explore a shuffled collection of familiar shapes. */
import * as audio from "../audio.js";
import { t, confetti, shuffle } from "../content.js";

const SHAPES = [
  { id: "circle", es: "Círculo", en: "Circle", freq: 523.25 },
  { id: "star", es: "Estrella", en: "Star", freq: 659.25 },
  { id: "square", es: "Cuadrado", en: "Square", freq: 587.33 },
  { id: "triangle", es: "Triángulo", en: "Triangle", freq: 698.46 },
  { id: "rectangle", es: "Rectángulo", en: "Rectangle", freq: 783.99 },
  { id: "oval", es: "Óvalo", en: "Oval", freq: 880.00 },
  { id: "diamond", es: "Rombo", en: "Diamond", freq: 987.77 },
  { id: "heart", es: "Corazón", en: "Heart", freq: 1046.50 },
  { id: "pentagon", es: "Pentágono", en: "Pentagon", freq: 1174.66 },
  { id: "hexagon", es: "Hexágono", en: "Hexagon", freq: 1318.51 },
  { id: "crescent", es: "Luna creciente", en: "Crescent", freq: 1396.91 },
  { id: "octagon", es: "Octágono", en: "Octagon", freq: 1567.98 }
];

export function formas(app, options) {
  let disposed = false;
  let round = 0;
  let matched = new Set();
  let selected = null;
  let deck = [];
  const timers = [];
  function later(fn, ms) {
    const id = setTimeout(function () { if (!disposed) fn(); }, ms);
    timers.push(id);
  }

  function nextPair() {
    if (deck.length < 2) deck = shuffle(SHAPES);
    return deck.splice(0, 2);
  }

  const el = document.createElement("section");
  el.className = "view shapes-view";
  if (options && options.world === "garden") el.classList.add("world-garden-active");
  el.innerHTML =
    '<div class="shapes-heading">' +
      '<div class="shapes-prompt" id="shapePrompt"></div>' +
      '<div class="shapes-hint">' + t("Toca una forma y encuentra su espacio", "Tap a shape and find its place") + '</div>' +
    '</div>' +
    '<div class="shape-house" aria-label="' + t("Casita de las formas", "Shape House") + '">' +
      '<div class="shape-roof"><span>⌂</span></div>' +
      '<div class="shape-windows" id="shapeWindows"></div>' +
      '<div class="shape-door"></div>' +
    '</div>' +
    '<div class="shape-tray" id="shapeTray"></div>' +
    '<div class="shapes-footer"><span id="shapeProgress"></span><button class="big-btn" id="shapeAgain" hidden>↻ ' + t("¡Otra vez!", "Play again!") + '</button></div>';
  app.appendChild(el);

  const prompt = el.querySelector("#shapePrompt");
  const windows = el.querySelector("#shapeWindows");
  const tray = el.querySelector("#shapeTray");
  const progress = el.querySelector("#shapeProgress");
  const again = el.querySelector("#shapeAgain");

  function shapeMarkup(shape, target) {
    return '<span class="shape-art shape-' + shape.id + (target ? ' is-target' : '') + '" aria-hidden="true"></span>';
  }

  function renderRound() {
    matched = new Set();
    selected = null;
    const pair = nextPair();
    const houseOrder = shuffle(pair);
    const trayOrder = shuffle(pair);
    prompt.textContent = t("¡Vamos a jugar con las formas!", "Let's play with shapes!");
    progress.textContent = t("Ronda: ", "Round: ") + (round + 1) + " · " + t("12 formas", "12 shapes");
    windows.innerHTML = houseOrder.map(function (shape) {
      return '<button class="shape-slot" data-shape="' + shape.id + '" aria-label="' + t(shape.es, shape.en) + '">' +
        shapeMarkup(shape, true) + '<span class="shape-slot-label">' + t(shape.es, shape.en) + '</span></button>';
    }).join("");
    tray.innerHTML = trayOrder.map(function (shape) {
      return '<button class="shape-piece" data-shape="' + shape.id + '">' +
        shapeMarkup(shape, false) + '<span>' + t(shape.es, shape.en) + '</span></button>';
    }).join("");
    again.hidden = true;
  }

  function celebrate(id) {
    if (matched.has(id)) return;
    matched.add(id);
    const slot = windows.querySelector('[data-shape="' + id + '"]');
    const piece = tray.querySelector('[data-shape="' + id + '"]');
    if (slot) {
      slot.classList.add("filled");
      slot.classList.remove("hint");
    }
    if (piece) {
      piece.classList.add("placed");
      piece.disabled = true;
      piece.classList.remove("selected");
    }
    const shape = SHAPES.find(function (item) { return item.id === id; });
    if (shape) audio.playTone(shape.freq, 0, 0.28, 0.17);
    selected = null;
    tray.querySelectorAll(".shape-piece").forEach(function (node) {
      node.classList.remove("selected");
    });
    if (matched.size === 2) {
      prompt.textContent = t("¡Todas las formas encontraron su lugar!", "Every shape found its place!");
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        audio.playTone(freq, i * 0.12, 0.38, 0.14);
      });
      window.dispatchEvent(new CustomEvent("casita:activity-complete"));
      confetti();
      round++;
      later(function () { again.hidden = false; }, 650);
    } else {
      prompt.textContent = t("¡Muy bien! ¡Una forma más!", "Great job! One more shape!");
    }
  }

  function onTap(e) {
    const piece = e.target.closest(".shape-piece");
    const slot = e.target.closest(".shape-slot");
    if (piece && !piece.disabled) {
      selected = piece.dataset.shape;
      tray.querySelectorAll(".shape-piece").forEach(function (node) {
        node.classList.toggle("selected", node.dataset.shape === selected);
      });
      windows.querySelectorAll(".shape-slot").forEach(function (node) {
        node.classList.toggle("hint", node.dataset.shape === selected);
      });
      const shape = SHAPES.find(function (item) { return item.id === selected; });
      if (shape) prompt.textContent = t("Busca el " + shape.es.toLowerCase(), "Find the " + shape.en.toLowerCase());
      return;
    }
    if (slot && !matched.has(slot.dataset.shape)) {
      const id = slot.dataset.shape;
      /* Tapping the opening itself is also accepted for little hands. */
      if (!selected || selected === id) celebrate(id);
      else {
        selected = id;
        celebrate(id);
      }
    }
  }

  tray.addEventListener("click", onTap);
  windows.addEventListener("click", onTap);
  again.addEventListener("click", renderRound);
  renderRound();

  return { cleanup: function () {
    disposed = true;
    timers.forEach(clearTimeout);
    tray.removeEventListener("click", onTap);
    windows.removeEventListener("click", onTap);
    again.removeEventListener("click", renderRound);
  }};
}
