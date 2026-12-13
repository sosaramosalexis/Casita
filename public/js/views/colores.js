/* Color Basket — gentle color sorting with big, forgiving touch targets. */
import * as audio from "../audio.js";
import { t, confetti, shuffle } from "../content.js";

const COLORS = [
  { id:"red", es:"Rojo", en:"Red", hex:"#e95b50", freq:523.25 },
  { id:"blue", es:"Azul", en:"Blue", hex:"#55a8d8", freq:587.33 },
  { id:"yellow", es:"Amarillo", en:"Yellow", hex:"#f2cf42", freq:659.25 },
  { id:"green", es:"Verde", en:"Green", hex:"#69b86b", freq:783.99 }
];
const OBJECTS = [
  { id:"ball", es:"Pelota", en:"Ball", art:"ball" },
  { id:"apple", es:"Manzana", en:"Apple", art:"apple" },
  { id:"star", es:"Estrella", en:"Star", art:"star" },
  { id:"block", es:"Bloque", en:"Block", art:"block" },
  { id:"flower", es:"Flor", en:"Flower", art:"flower" },
  { id:"kite", es:"Cometa", en:"Kite", art:"kite" }
];

export function colores(app, options) {
  let disposed = false;
  let round = 0;
  let colors = [];
  let items = [];
  let selected = null;
  let matched = new Set();
  const timers = [];
  function later(fn, ms) {
    const id = setTimeout(function () { if (!disposed) fn(); }, ms);
    timers.push(id);
  }

  const el = document.createElement("section");
  el.className = "view colors-view";
  if (options && options.world === "garden") el.classList.add("world-garden-active");
  el.innerHTML =
    '<div class="colors-heading">' +
      '<div class="colors-prompt" id="colorsPrompt"></div>' +
      '<div class="colors-hint">' + t("Toca un objeto y luego su canasta del mismo color", "Tap an object, then its matching color basket") + '</div>' +
    '</div>' +
    '<div class="color-baskets" id="colorBaskets"></div>' +
    '<div class="color-play-area"><div class="color-objects" id="colorObjects"></div></div>' +
    '<div class="colors-footer"><span id="colorsProgress"></span><button class="big-btn" id="colorsAgain" hidden>↻ ' + t("¡Otra vez!", "Play again!") + '</button></div>';
  app.appendChild(el);

  const prompt = el.querySelector("#colorsPrompt");
  const baskets = el.querySelector("#colorBaskets");
  const objects = el.querySelector("#colorObjects");
  const progress = el.querySelector("#colorsProgress");
  const again = el.querySelector("#colorsAgain");

  function colorCount() {
    return round < 2 ? 2 : (round < 4 ? 3 : 4);
  }
  function currentColor(id) {
    return COLORS.find(function (c) { return c.id === id; });
  }
  function renderRound() {
    selected = null;
    matched = new Set();
    const count = colorCount();
    colors = shuffle(COLORS).slice(0, count);
    baskets.style.gridTemplateColumns = "repeat(" + count + ", minmax(0, 1fr))";
    items = [];
    colors.forEach(function (color, ci) {
      const amount = round < 2 ? 2 : (round < 4 ? (ci === 0 ? 2 : 1) : 2);
      for (let i = 0; i < amount; i++) {
        const obj = OBJECTS[(round * 2 + ci * 3 + i) % OBJECTS.length];
        items.push({ id:color.id + "-" + i, color:color.id, object:obj });
      }
    });
    items = shuffle(items);
    prompt.textContent = t("¡Vamos a llenar las canastas!", "Let's fill the baskets!");
    progress.textContent = t("Ronda ", "Round ") + (round + 1) + " · " + count + " " + t("colores", "colors");
    baskets.innerHTML = colors.map(function (color) {
      return '<button class="color-basket" data-color="' + color.id + '" style="--basket-color:' + color.hex + '" aria-label="' + t("Canasta " + color.es, color.en + " basket") + '">' +
        '<span class="basket-mouth"></span><span class="basket-body"><span class="basket-weave"></span><span class="basket-fill" aria-hidden="true"></span></span>' +
        '<span class="basket-label">' + t(color.es, color.en) + '</span></button>';
    }).join("");
    objects.innerHTML = items.map(function (item, index) {
      const color = currentColor(item.color);
      return '<button class="color-object" data-item="' + item.id + '" data-color="' + item.color + '" style="--object-color:' + color.hex + '" aria-label="' + t(item.object.es + " " + color.es, color.en + " " + item.object.en) + '">' +
        '<span class="object-art art-' + item.object.art + '"></span><span class="object-name">' + t(item.object.es, item.object.en) + '</span></button>';
    }).join("");
    again.hidden = true;
  }

  function chooseObject(button) {
    if (button.disabled) return;
    selected = button.dataset.item;
    objects.querySelectorAll(".color-object").forEach(function (node) {
      node.classList.toggle("selected", node.dataset.item === selected);
    });
    const item = items.find(function (entry) { return entry.id === selected; });
    const color = currentColor(item.color);
    baskets.querySelectorAll(".color-basket").forEach(function (node) {
      node.classList.toggle("inviting", node.dataset.color === item.color);
    });
    prompt.textContent = t("¡Busca la canasta " + color.es.toLowerCase() + "!", "Find the " + color.en.toLowerCase() + " basket!");
    audio.playTone(color.freq, 0, 0.16, 0.09);
  }

  function sortInto(button) {
    if (!selected) {
      button.classList.add("basket-wiggle");
      later(function () { button.classList.remove("basket-wiggle"); }, 500);
      return;
    }
    const item = items.find(function (entry) { return entry.id === selected; });
    if (!item) return;
    if (button.dataset.color !== item.color) {
      button.classList.remove("basket-wrong");
      void button.offsetWidth;
      button.classList.add("basket-wrong");
      later(function () { button.classList.remove("basket-wrong"); }, 420);
      return;
    }
    const objectButton = objects.querySelector('[data-item="' + selected + '"]');
    const color = currentColor(item.color);
    if (objectButton) {
      objectButton.disabled = true;
      objectButton.classList.remove("selected");
      objectButton.classList.add("sorted");
    }
    const fill = button.querySelector(".basket-fill");
    if (fill) {
      const piece = document.createElement("i");
      piece.style.setProperty("--piece-color", color.hex);
      fill.appendChild(piece);
    }
    button.classList.add("basket-wiggle");
    button.classList.remove("inviting");
    matched.add(item.id);
    selected = null;
    objects.querySelectorAll(".color-object").forEach(function (node) { node.classList.remove("selected"); });
    baskets.querySelectorAll(".color-basket").forEach(function (node) { node.classList.remove("inviting"); });
    audio.playTone(color.freq, 0, 0.24, 0.14);
    prompt.textContent = t("¡Muy bien! ¡A la canasta!", "Great job! Into the basket!");
    if (matched.size === items.length) {
      prompt.textContent = t("¡Todas las cosas encontraron su color!", "Everything found its color!");
      [523.25,659.25,783.99].forEach(function (freq, i) { audio.playTone(freq, i * 0.12, 0.34, 0.14); });
      window.dispatchEvent(new CustomEvent("casita:activity-complete"));
      confetti();
      round++;
      later(function () { again.hidden = false; }, 650);
    }
  }

  function onObjectClick(e) {
    const button = e.target.closest(".color-object");
    if (button) chooseObject(button);
  }
  function onBasketClick(e) {
    const button = e.target.closest(".color-basket");
    if (button) sortInto(button);
  }
  objects.addEventListener("click", onObjectClick);
  baskets.addEventListener("click", onBasketClick);
  again.addEventListener("click", renderRound);
  renderRound();

  return { cleanup:function () {
    disposed = true;
    timers.forEach(clearTimeout);
    objects.removeEventListener("click", onObjectClick);
    baskets.removeEventListener("click", onBasketClick);
    again.removeEventListener("click", renderRound);
  }};
}
