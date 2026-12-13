/* A nonverbal animal piano with two animal banks, free-play, phrases and echo. */

import * as audio from "../audio.js";
import { store } from "../store.js";
import { noteFor, animalName, t, randInt } from "../content.js";

function makeBanks(list) {
  const byNumber = {};
  list.forEach(function (a) {
    const n = a.bank || 1;
    (byNumber[n] = byNumber[n] || []).push(a);
  });
  return Object.keys(byNumber)
    .sort(function (a, b) { return Number(a) - Number(b); })
    .map(function (n) { return { number: Number(n), animals: byNumber[n] }; });
}

export function piano(app, content, options) {
  const banks = makeBanks(content.animals);
  let bankIndex = 0;
  let animals = banks.length ? banks[0].animals : [];
  let disposed = false;
  let mode = "libre";
  let ecoLen = 2;
  let ecoSeq = [];
  let ecoInput = [];
  let ecoPlaying = false;
  let ecoToken = 0;
  let singToken = 0;
  let revealToken = 0;
  let revealTimer = null;
  let keyEls = [];
  const timers = new Set();

  function later(fn, ms) {
    const id = setTimeout(function () {
      timers.delete(id);
      if (!disposed) fn();
    }, ms);
    timers.add(id);
    return id;
  }
  function clearTimers() { timers.forEach(clearTimeout); timers.clear(); }

  function bankButtons() {
    if (banks.length < 2) return "";
    return '<div class="bank-row" role="group" aria-label="' + t("Grupo de animales", "Animal set") + '">' +
      banks.map(function (bank, i) {
        const first = bank.animals[0];
        return '<button class="bank-btn" data-bank="' + i + '" aria-label="' +
          t("Animales", "Animals") + " " + (i + 1) + '">' +
          (first ? '<img src="img/animals/' + first.id + '" alt="" draggable="false" decoding="async">' : "") +
          '<span class="n">' + (i + 1) + "</span></button>";
      }).join("") +
    "</div>";
  }

  const el = document.createElement("section");
  el.className = "view piano";
  if (options && options.world === "music") el.classList.add("world-music-active");
  el.innerHTML =
    '<div class="piano-top">' +
      '<div class="piano-controls">' +
        '<div class="mode-row">' +
          '<button data-mode="libre">' + t("Toca", "Play") + "</button>" +
          '<button data-mode="canta">' + t("Canta", "Sing") + "</button>" +
          '<button data-mode="eco">' + t("Eco", "Echo") + "</button>" +
        "</div>" +
        bankButtons() +
      "</div>" +
      '<div class="stage">' +
        '<div class="stage-art"><img id="stageArt" alt=""></div>' +
        '<div class="stage-copy">' +
          '<div class="stage-name" id="stageName"></div>' +
          '<div class="stage-en" id="stageEn"></div>' +
          '<div class="stage-hint" id="hint"></div>' +
        "</div>" +
      "</div>" +
    "</div>" +
    '<div class="keys" id="keys"></div>';
  app.appendChild(el);

  const keysEl = el.querySelector("#keys");
  const stageArt = el.querySelector("#stageArt");
  stageArt.decoding = "async";
  const stage = el.querySelector(".stage");
  const stageArtWrap = stageArt.parentNode;
  const stageName = el.querySelector("#stageName");
  const stageEn = el.querySelector("#stageEn");
  const hint = el.querySelector("#hint");
  const modeBtns = Array.prototype.slice.call(el.querySelectorAll(".mode-row button"));
  const bankRow = el.querySelector(".bank-row");
  const bankBtns = Array.prototype.slice.call(el.querySelectorAll(".bank-btn"));

  function keyName(a) {
    // Keys stay compact even in ES+EN mode: Spanish first, English as the small
    // second line. The stage above can show the full "es · en" pairing.
    return store.lang() === "en" ? { main: a.en, sub: a.es } : { main: a.es, sub: a.en };
  }

  function renderKeys() {
    keysEl.style.setProperty("--cols", animals.length);
    keysEl.innerHTML = animals.map(function (a, i) {
      const nm = keyName(a);
      return '<button class="key' + (store.hasSticker(a.id) ? " got" : "") + '" data-i="' + i + '" style="--c:' + a.color + '">' +
        '<span class="star-mark">★</span>' +
        '<img src="img/animals/' + a.id + '" alt="' + a.es + '" draggable="false" decoding="async">' +
        '<span class="es">' + nm.main + "</span>" +
        (nm.sub ? '<span class="en">' + nm.sub + "</span>" : "") +
      "</button>";
    }).join("");
    keyEls = Array.prototype.slice.call(keysEl.querySelectorAll(".key"));
    bankBtns.forEach(function (button, i) {
      button.classList.toggle("on", i === bankIndex);
    });
  }

  function showAnimal(a) {
    const token = ++revealToken;
    if (revealTimer) { clearTimeout(revealTimer); timers.delete(revealTimer); revealTimer = null; }
    stage.classList.remove("stage-animal-fading");
    stageArt.src = "img/animals/" + a.id;
    stageArt.alt = a.es;
    const nm = animalName(a);
    stageName.textContent = nm.main;
    stageEn.textContent = nm.sub;
    stageArtWrap.classList.remove("pop");
    void stageArtWrap.offsetWidth;
    stageArtWrap.classList.add("pop");
    revealTimer = later(function () {
      revealTimer = null;
      if (token !== revealToken) return;
      stage.classList.add("stage-animal-fading");
      revealTimer = later(function () {
        revealTimer = null;
        if (token !== revealToken) return;
        stageArt.removeAttribute("src");
        stageArt.alt = "";
        stageName.textContent = "";
        stageEn.textContent = "";
        stage.classList.remove("stage-animal-fading");
      }, 450);
    }, 2200);
  }

  function flash(i, ms) {
    const key = keyEls[i];
    if (!key) return;
    key.classList.add("glow");
    later(function () { key.classList.remove("glow"); }, ms || 260);
  }

  function updateHint() {
    const l = store.lang();
    const hints = {
      libre: ["Toca una tecla", "Tap a key"],
      canta: ["Elige un animal para oír su melodía", "Choose an animal to hear its tune"],
      eco: ["Mira las luces y repite el patrón", "Watch the lights and copy the pattern"],
    };
    const text = hints[mode];
    hint.textContent = l === "en" ? text[1] : l === "dos" ? text[0] + " · " + text[1] : text[0];
  }

  function updateStickerCount() { window.dispatchEvent(new CustomEvent("casita:stickers")); }

  function singAnimal(a, i) {
    const token = ++singToken;
    audio.singPiano(noteFor(i), function () {
      if (!disposed && token === singToken && mode === "canta") flash(i, 220);
    });
  }

  function press(i, user) {
    if (disposed) return;
    const a = animals[i];
    if (!a) return;
    if (mode === "eco") {
      if (user) ecoPress(i);
      return;
    }
    if (mode === "canta") {
      showAnimal(a);
      singAnimal(a, i);
      return;
    }

    audio.playPianoNote(noteFor(i));
    const key = keyEls[i];
    if (key) {
      key.classList.add("pressed");
      later(function () { key.classList.remove("pressed"); }, 90);
    }
    flash(i, 300);
    showAnimal(a);
    if (user && store.addSticker(a.id)) {
      if (key) key.classList.add("got");
      updateStickerCount();
      window.dispatchEvent(new CustomEvent("casita:confetti"));
    }
  }

  function startEco(len) {
    ecoLen = len;
    ecoSeq = [];
    ecoInput = [];
    ecoToken++;
    for (let i = 0; i < len; i++) ecoSeq.push(randInt(animals.length));
    playEco(ecoToken);
  }

  function playEco(token) {
    ecoPlaying = true;
    const stepMs = 720;
    ecoSeq.forEach(function (keyIndex, i) {
      later(function () {
        if (token !== ecoToken) return;
        flash(keyIndex, 320);
        audio.playPianoNote(noteFor(keyIndex));
      }, i * stepMs);
    });
    later(function () { if (token === ecoToken) ecoPlaying = false; }, ecoSeq.length * stepMs + 180);
  }

  function ecoPress(i) {
    if (ecoPlaying) return;
    flash(i, 300);
    showAnimal(animals[i]);
    audio.playPianoNote(noteFor(i));
    const pos = ecoInput.length;
    ecoInput.push(i);
    if (i !== ecoSeq[pos]) {
      ecoInput = [];
      later(function () { playEco(ecoToken); }, 850);
      return;
    }
    if (ecoInput.length === ecoSeq.length) {
      ecoInput = [];
      window.dispatchEvent(new CustomEvent("casita:activity-complete"));
      window.dispatchEvent(new CustomEvent("casita:confetti"));
      later(function () { if (mode === "eco") startEco(Math.min(ecoLen + 1, 5)); }, 1500);
    }
  }

  function switchBank(index) {
    if (index === bankIndex || !banks[index]) return;
    audio.silence();
    clearTimers();
    revealTimer = null;
    revealToken++;
    singToken++;
    ecoToken++;
    ecoPlaying = false;
    stage.classList.remove("stage-animal-fading");
    stageArt.removeAttribute("src");
    stageArt.alt = "";
    stageName.textContent = "";
    stageEn.textContent = "";
    bankIndex = index;
    animals = banks[index].animals;
    ecoLen = 2;
    ecoSeq = [];
    ecoInput = [];
    renderKeys();
    updateHint();
    if (mode === "eco") startEco(2);
  }

  function onKeysDown(e) {
    const key = e.target.closest(".key");
    if (!key) return;
    e.preventDefault();
    press(Number(key.dataset.i), true);
  }

  function onMode(e) {
    const button = e.target.closest("button[data-mode]");
    if (!button) return;
    audio.silence();
    clearTimers();
    revealTimer = null;
    revealToken++;
    stage.classList.add("stage-animal-fading");
    revealTimer = later(function () {
      revealTimer = null;
      stageArt.removeAttribute("src");
      stageArt.alt = "";
      stageName.textContent = "";
      stageEn.textContent = "";
      stage.classList.remove("stage-animal-fading");
    }, 450);
    singToken++;
    ecoToken++;
    ecoPlaying = false;
    mode = button.dataset.mode;
    modeBtns.forEach(function (item) { item.classList.toggle("on", item.dataset.mode === mode); });
    updateHint();
    if (mode === "eco") startEco(2);
  }

  function onBank(e) {
    const button = e.target.closest("button[data-bank]");
    if (!button) return;
    switchBank(Number(button.dataset.bank));
  }

  function onKeyDown(e) {
    if (e.key >= "1" && e.key <= "9") press(Number(e.key) - 1, true);
    else if (e.key === "0") press(9, true);
  }

  renderKeys();
  keysEl.addEventListener("pointerdown", onKeysDown);
  el.querySelector(".mode-row").addEventListener("click", onMode);
  if (bankRow) bankRow.addEventListener("click", onBank);
  window.addEventListener("keydown", onKeyDown);
  modeBtns.forEach(function (item) { item.classList.toggle("on", item.dataset.mode === mode); });
  updateHint();

  return {
    cleanup: function () {
      disposed = true;
      singToken++;
      ecoToken++;
      clearTimers();
      audio.silence();
      keysEl.removeEventListener("pointerdown", onKeysDown);
      el.querySelector(".mode-row").removeEventListener("click", onMode);
      if (bankRow) bankRow.removeEventListener("click", onBank);
      window.removeEventListener("keydown", onKeyDown);
    },
  };
}
