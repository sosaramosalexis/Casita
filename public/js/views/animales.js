/* A quiet animal room: look, listen and learn with no game pressure. */
import * as audio from "../audio.js";
import { t, animalName } from "../content.js";
import { HABITATS } from "./isla.js";

export function animales(app, content, options) {
  const habitatId = options && options.habitat;
  const habitat = HABITATS.find(function (item) { return item.id === habitatId; });
  const allowed = habitat ? new Set(habitat.animals) : null;
  const animals = content.animals.filter(function (animal) { return !allowed || allowed.has(animal.id); });
  const el = document.createElement("section");
  el.className = "view animal-room";
  el.innerHTML =
    '<header class="animal-room-heading"><div><h2>' + t("Conoce a los animales", "Meet the animals") + '</h2><p>' +
      (habitat ? t("Un ratito tranquilo en " + habitat.es.toLowerCase(), "A quiet visit to " + habitat.en.toLowerCase()) : t("Míralos, escucha sus sonidos y descubre algo sobre ellos.", "Look, listen to their sounds and discover something about them.")) +
    '</p></div><span aria-hidden="true">🌿</span></header>' +
    '<div class="animal-room-grid" id="animalRoomGrid"></div>' +
    '<aside class="animal-room-fact" id="animalRoomFact" aria-live="polite">' +
      '<span class="animal-room-hint">' + t("Toca un animal para conocerlo.", "Tap an animal to meet it.") + '</span></aside>';
  app.appendChild(el);
  const grid = el.querySelector("#animalRoomGrid");
  const fact = el.querySelector("#animalRoomFact");
  grid.innerHTML = animals.map(function (animal) {
    const names = animalName(animal);
    return '<button class="animal-room-card" type="button" data-animal="' + animal.id + '" style="--animal-paper:' + animal.color + '">' +
      '<img src="img/animals/' + animal.id + '" alt="" draggable="false" decoding="async">' +
      '<strong>' + names.main + '</strong>' +
      '<small>' + (names.sub || "") + '</small></button>';
  }).join("");

  function onAnimalClick(event) {
    const card = event.target.closest("[data-animal]");
    if (!card) return;
    const animal = content.byId[card.dataset.animal];
    if (!animal) return;
    grid.querySelectorAll(".animal-room-card").forEach(function (item) {
      item.classList.toggle("selected", item === card);
    });
    const isEnglish = document.documentElement.lang === "en" || localStorage.getItem("casita.lang") === "en";
    fact.innerHTML = '<strong class="animal-room-fact-name">' + (isEnglish ? animal.en : animal.es) + '</strong><p>' +
      (isEnglish ? animal.factEn : animal.factEs) + '</p><span>' +
      (isEnglish ? animal.soundEn : animal.soundEs) + '</span>';
    if (!audio.playAnimalSound(animal.id)) audio.playMissingSound();
  }
  grid.addEventListener("click", onAnimalClick);
  return { cleanup: function () { grid.removeEventListener("click", onAnimalClick); audio.silence(); } };
}
