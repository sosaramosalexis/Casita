/* Count 2–10 with the same cow-and-pig pair: rising notes and an upbeat finish sound. */

import * as audio from "../audio.js";
import { store } from "../store.js";
import { NUM_ES, NUM_EN, t, confetti } from "../content.js";

export function counting(app, content, options) {
  let disposed = false;
  const timers = [];
  function later(fn, ms) {
    const id = setTimeout(function () { if (!disposed) fn(); }, ms);
    timers.push(id);
    return id;
  }

  const pair = [content.byId.vaca, content.byId.cerdo].filter(Boolean);
  let total = 2;
  let counted = 0;

  const el = document.createElement("section");
  el.className = "view count-view";
  if (options && options.world === "music") el.classList.add("world-music-active");

  const numberWord = function (n) {
    return store.lang() === "en" ? NUM_EN[n] : NUM_ES[n];
  };

  el.innerHTML =
    '<div class="count-head">' +
      '<div class="count-prompt" id="prompt"></div>' +
      '<div class="count-sub">' + t("del 1 al 10", "from 1 to 10") + "</div>" +
    "</div>" +
    '<div class="count-field" id="field"></div>' +
    '<div class="numbers" id="numbers">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
        return '<div class="num" data-n="' + n + '"><span>' + n + "</span><small>" + numberWord(n) + "</small></div>";
      }).join("") +
    "</div>" +
    '<div class="action-row"><button class="big-btn" id="again" hidden>↻ ' + t("Otra vez", "Again") + "</button></div>";
  app.appendChild(el);

  const field = el.querySelector("#field");
  const numbersEl = el.querySelector("#numbers");
  const prompt = el.querySelector("#prompt");
  const againBtn = el.querySelector("#again");

  function newRound() {
    total = 2 + Math.floor(Math.random() * 9);
    counted = 0;
    const firstCount = 1 + Math.floor(Math.random() * (total - 1));
    const counts = [firstCount, total - firstCount];
    field.innerHTML = pair.map(function (a, groupIndex) {
      const name = store.lang() === "en" ? a.en : a.es;
      let animals = "";
      for (let i = 0; i < counts[groupIndex]; i++) {
        const rot = (Math.random() * 12 - 6).toFixed(1);
        animals += '<button class="count-animal" aria-label="' + name + '" style="--r:' + rot + 'deg">' +
          '<img src="img/animals/' + a.id + '" alt="" draggable="false" decoding="async"></button>';
      }
      return '<div class="count-group"><div class="count-group-name">' + name + '</div><div class="count-group-animals">' + animals + "</div></div>";
    }).join("");
    Array.prototype.forEach.call(numbersEl.children, function (n) { n.classList.remove("on"); });
    againBtn.hidden = true;
    prompt.textContent = t("¿Cuántos animalitos hay?", "How many animals are there?");
  }

  function tap(btn) {
    if (btn.classList.contains("counted")) return;
    btn.classList.add("counted");
    counted++;
    const numEl = numbersEl.querySelector('.num[data-n="' + counted + '"]');
    if (numEl) numEl.classList.add("on");
    audio.playTone([196, 220, 247, 262, 294, 330, 349, 392, 440, 494][counted - 1], 0, 0.26);

    if (counted === total) {
      later(function () {
        [261.63, 329.63, 392].forEach(function (freq) {
          audio.playTone(freq, 0, 0.5);
        });
        window.dispatchEvent(new CustomEvent("casita:activity-complete"));
        confetti();
        later(function () { againBtn.hidden = false; }, 700);
      }, 380);
    }
  }

  function onFieldClick(e) {
    const b = e.target.closest(".count-animal");
    if (b) tap(b);
  }

  field.addEventListener("click", onFieldClick);
  againBtn.addEventListener("click", newRound);

  newRound();

  return {
    cleanup: function () {
      disposed = true;
      timers.forEach(clearTimeout);
      timers.length = 0;
      field.removeEventListener("click", onFieldClick);
    },
  };
}
