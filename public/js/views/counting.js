/* Count each animal as it is tapped, then celebrate with a species-by-species total. */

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

  const animals = (content.animals || []).filter(function (a) {
    return a && a.id && a.es && a.en;
  });
  const plural = {
    perro:["perros","dogs"], gato:["gatos","cats"], vaca:["vacas","cows"],
    cerdo:["cerdos","pigs"], oveja:["ovejas","sheep"], gallina:["gallinas","hens"],
    pato:["patos","ducks"], leon:["leones","lions"], pajaro:["pájaros","birds"],
    coqui:["coquíes","coquís"], elefante:["elefantes","elephants"], cebra:["cebras","zebras"],
    mono:["monos","monkeys"], buho:["búhos","owls"], lobo:["lobos","wolves"],
    zorro:["zorros","foxes"], ballena:["ballenas","whales"], delfin:["delfines","dolphins"],
    gaviota:["gaviotas","seagulls"], pinguino:["pingüinos","penguins"], foca:["focas","seals"],
    osopolar:["osos polares","polar bears"]
  };
  let groups = [];
  let total = 0;
  let counted = 0;

  const el = document.createElement("section");
  el.className = "view count-view";
  if (options && options.world === "music") el.classList.add("world-music-active");

  const numberWord = function (n) {
    return store.lang() === "en" ? NUM_EN[n] : NUM_ES[n];
  };
  const langName = function (animal) {
    return store.lang() === "en" ? animal.en : animal.es;
  };
  const pluralName = function (animal) {
    const forms = plural[animal.id];
    return forms ? forms[store.lang() === "en" ? 1 : 0] : langName(animal) + (store.lang() === "en" ? "s" : "s");
  };

  el.innerHTML =
    '<div class="count-head">' +
      '<div class="count-prompt" id="prompt"></div>' +
      '<div class="count-sub">' + t("Toca cada animal para contarlo", "Tap each animal to count it") + "</div>" +
    "</div>" +
    '<div class="count-field" id="field"></div>' +
    '<div class="numbers" id="numbers" aria-live="polite"></div>' +
    '<div class="count-finish-choices" id="finishChoices" hidden>' +
      '<button class="count-choice count-choice-again" id="again"><span class="count-choice-icon">↻</span><strong>' + t("Otra vez", "Play again") + '</strong><small>' + t("Contar de nuevo", "Count again") + '</small></button>' +
      '<button class="count-choice count-choice-next" id="nextGame"><span class="count-choice-icon">🎹</span><strong>' + t("El piano", "The Piano") + '</strong><small>' + t("¡Vamos a jugar!", "Let’s play!") + '</small></button>' +
    "</div>";
  app.appendChild(el);

  const field = el.querySelector("#field");
  const numbersEl = el.querySelector("#numbers");
  const prompt = el.querySelector("#prompt");
  const againBtn = el.querySelector("#again");
  const finishChoices = el.querySelector("#finishChoices");
  const nextGameBtn = el.querySelector("#nextGame");

  function makeCounts(target, speciesCount) {
    const counts = Array(speciesCount).fill(1);
    let left = target - speciesCount;
    while (left > 0) {
      const index = Math.floor(Math.random() * speciesCount);
      counts[index]++; left--;
    }
    return counts;
  }

  function newRound() {
    total = 1 + Math.floor(Math.random() * 10);
    counted = 0;
    const shuffled = animals.slice().sort(function () { return Math.random() - 0.5; });
    const speciesCount = total === 1 ? 1 : Math.min(shuffled.length, total < 4 ? 2 : 1 + Math.floor(Math.random() * 3));
    const selected = shuffled.slice(0, speciesCount);
    const counts = makeCounts(total, speciesCount);
    groups = selected.map(function (animal, index) {
      return { animal: animal, total: counts[index], counted: 0 };
    });

    field.innerHTML = groups.map(function (group, groupIndex) {
      const name = langName(group.animal);
      let items = "";
      for (let i = 0; i < group.total; i++) {
        const rot = (Math.random() * 12 - 6).toFixed(1);
        items += '<button class="count-animal" data-group="' + groupIndex + '" aria-label="' + name + '" style="--r:' + rot + 'deg">' +
          '<img src="img/animals/' + group.animal.id + '" alt="" draggable="false" decoding="async">' +
          '<span class="count-animal-number" aria-hidden="true"></span></button>';
      }
      return '<div class="count-group"><div class="count-group-name">' + name + '</div><div class="count-group-animals">' + items + "</div></div>";
    }).join("");

    numbersEl.innerHTML = "";
    finishChoices.hidden = true;
    prompt.textContent = t("¿Cuántos animalitos hay?", "How many animals are there?");
  }

  function finishRound() {
    const breakdown = groups.map(function (group) {
      const noun = group.total === 1 ? langName(group.animal) : pluralName(group.animal);
      return group.total + " " + noun;
    });
    const totalPhrase = store.lang() === "en"
      ? (total === 1 ? "There was " : "There were ") + breakdown.join(" and ") + " — " + total + " " + (total === 1 ? "animal" : "animals") + " in total!"
      : (total === 1 ? "¡Había " : "¡Había ") + breakdown.join(" y ") + " — " + total + " " + (total === 1 ? "animalito en total!" : "animalitos en total!");
    prompt.textContent = totalPhrase;
    [261.63,329.63,392].forEach(function (freq, i) {
      later(function () { audio.playTone(freq, 0, 0.45); }, i * 120);
    });
    window.dispatchEvent(new CustomEvent("casita:activity-complete"));
    confetti();
    later(function () { finishChoices.hidden = false; }, 700);
  }

  function tap(btn) {
    if (btn.classList.contains("counted") || counted >= total) return;
    const group = groups[Number(btn.dataset.group)];
    if (!group) return;
    btn.classList.add("counted");
    counted++;
    group.counted++;
    btn.querySelector(".count-animal-number").textContent = String(counted);
    btn.querySelector(".count-animal-number").classList.add("show");
    const numEl = document.createElement("div");
    numEl.className = "num on";
    numEl.innerHTML = "<span>" + counted + "</span><small>" + numberWord(counted) + "</small>";
    numbersEl.appendChild(numEl);
    audio.playTone([196,220,247,262,294,330,349,392,440,494][counted - 1], 0, 0.26);
    if (counted === total) later(finishRound, 380);
  }

  function onFieldClick(e) {
    const b = e.target.closest(".count-animal");
    if (b) tap(b);
  }
  field.addEventListener("click", onFieldClick);
  againBtn.addEventListener("click", newRound);
  nextGameBtn.addEventListener("click", function () {
    location.hash = options && options.world === "music" ? "#/piano?world=music" : "#/piano";
  });
  newRound();

  return {
    cleanup: function () {
      disposed = true;
      timers.forEach(clearTimeout);
      timers.length = 0;
      field.removeEventListener("click", onFieldClick);
      againBtn.removeEventListener("click", newRound);
    }
  };
}
