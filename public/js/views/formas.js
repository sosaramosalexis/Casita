/* Shape House — match big, friendly shapes by tapping. */
import * as audio from "../audio.js";
import { t, confetti } from "../content.js";

const SHAPES = [
  { id: "circle", es: "Círculo", en: "Circle", freq: 523.25 },
  { id: "star", es: "Estrella", en: "Star", freq: 659.25 },
  { id: "square", es: "Cuadrado", en: "Square", freq: 587.33 },
  { id: "triangle", es: "Triángulo", en: "Triangle", freq: 698.46 }
];

export function formas(app) {
  let disposed = false;
  let round = 0;
  let matched = new Set();
  let selected = null;
  const timers = [];
  function later(fn, ms) {
    const id = setTimeout(function () { if (!disposed) fn(); }, ms);
    timers.push(id);
  }

  const el = document.createElement("section");
  el.className = "view shapes-view";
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

  function currentPair() {
    if (round < 3) return SHAPES.slice(0, 2);
    const pool = SHAPES.slice(0, Math.min(4, 2 + Math.floor((round - 1) / 2)));
    const first = pool[(round - 3) % pool.length];
    let second = pool[(round + 1) % pool.length];
    if (first.id === second.id) second = pool[(round + 2) % pool.length];
    return [first, second];
  }

  function shapeMarkup(shape, target) {
    return '<span class="shape-art shape-' + shape.id + (target ? ' is-target' : '') + '" aria-hidden="true"></span>';
  }

  function renderRound() {
    matched = new Set();
    selected = null;
    const pair = currentPair();
    prompt.textContent = t("¡Vamos a jugar con las formas!", "Let's play with shapes!");
    progress.textContent = t("Formas: ", "Shapes: ") + (round + 1);
    windows.innerHTML = pair.map(function (shape) {
      return '<button class="shape-slot" data-shape="' + shape.id + '" aria-label="' + t(shape.es, shape.en) + '">' +
        shapeMarkup(shape, true) + '<span class="shape-slot-label">' + t(shape.es, shape.en) + '</span></button>';
    }).join("");
    tray.innerHTML = pair.map(function (shape) {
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
    if (slot) slot.classList.add("filled");
    if (piece) {
      piece.classList.add("placed");
      piece.disabled = true;
    }
    const shape = SHAPES.find(function (item) { return item.id === id; });
    if (shape) audio.playTone(shape.freq, 0, 0.28, 0.17);
    selected = null;
    if (matched.size === 2) {
      prompt.textContent = t("¡Todas las formas encontraron su lugar!", "Every shape found its place!");
      [523.25, 659.25, 783.99].forEach(function (freq, i) {
        audio.playTone(freq, i * 0.12, 0.38, 0.14);
      });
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
      const shape = SHAPES.find(function (item) { return item.id === selected; });
      if (shape) prompt.textContent = t("Busca el " + shape.es.toLowerCase(), "Find the " + shape.en.toLowerCase());
      const matching = windows.querySelector('[data-shape="' + selected + '"]');
      if (matching) matching.classList.add("hint");
      return;
    }
    if (slot && !matched.has(slot.dataset.shape)) {
      const id = slot.dataset.shape;
      /* Tapping the matching opening also works, so the game never gets stuck
         if a toddler skips the tray and explores the house directly. */
      if (!selected || selected === id) celebrate(id);
      else {
        selected = id;
        tray.querySelectorAll(".shape-piece").forEach(function (node) {
          node.classList.toggle("selected", node.dataset.shape === id);
        });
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
