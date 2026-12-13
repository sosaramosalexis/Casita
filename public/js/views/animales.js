/* Mundo Animal: a calm, illustrated place to meet, hear and learn about every animal. */
import * as audio from "../audio.js";
import { t, animalName } from "../content.js";
import { store } from "../store.js";
import { HABITATS } from "./isla.js";

export function animales(app, content, options) {
  const habitatId = options && options.habitat;
  const habitat = HABITATS.find(function (item) { return item.id === habitatId; });
  const allowed = habitat ? new Set(habitat.animals) : null;
  const animals = content.animals.filter(function (animal) { return !allowed || allowed.has(animal.id); });
  let selected = null;
  const el = document.createElement("section");
  el.className = "view animal-world";
  el.innerHTML =
    '<header class="animal-world-heading"><div><h2>' + t("¡Vamos a conocerlos!", "Let’s meet the animals!") + '</h2><p>' +
      (habitat ? t("Explora los animales de " + habitat.es.toLowerCase() + ".", "Explore the animals of " + habitat.en.toLowerCase() + ".") : t("Toca un animal para descubrir cómo se llama, cómo suena y dónde vive.", "Tap an animal to learn its name, sound and home.")) +
    '</p></div><span class="animal-world-leaf" aria-hidden="true">🌿</span></header>' +
    '<div class="animal-world-layout"><div class="animal-world-grid" id="animalWorldGrid" aria-label="' + t("Animales", "Animals") + '"></div>' +
    '<aside class="animal-world-profile" id="animalWorldProfile" aria-live="polite"><div class="animal-world-empty"><span>🐾</span><strong>' + t("¿A quién quieres conocer?", "Who would you like to meet?") + '</strong><small>' + t("Escoge un animal.", "Choose an animal.") + '</small></div></aside></div>';
  app.appendChild(el);
  const grid = el.querySelector("#animalWorldGrid");
  const profile = el.querySelector("#animalWorldProfile");

  grid.innerHTML = animals.map(function (animal) {
    const names = animalName(animal);
    return '<button class="animal-world-card" type="button" data-animal="' + animal.id + '" style="--animal-paper:' + animal.color + '" aria-pressed="false">' +
      '<img src="img/animals/' + animal.id + '" alt="" draggable="false" decoding="async">' +
      '<strong>' + names.main + '</strong>' +
      (names.sub ? '<small>' + names.sub + '</small>' : '') + '</button>';
  }).join("");

  function showAnimal(animal) {
    selected = animal;
    const lang = store.lang();
    const isEnglish = lang === "en";
    const isBoth = lang === "dos";
    const names = animalName(animal);
    const home = HABITATS.find(function (item) { return item.animals.indexOf(animal.id) !== -1; });
    const habitatLabel = home ? (isEnglish ? home.en : home.es) : (isEnglish ? "A special place" : "Un lugar especial");
    const fact = isEnglish ? animal.factEn : animal.factEs;
    const sound = isEnglish ? animal.soundEn : animal.soundEs;
    const nameLine = isBoth ? animal.es + " · " + animal.en : (isEnglish ? animal.en : animal.es);
    const soundLine = isBoth ? animal.soundEs + " · " + animal.soundEn : sound;
    profile.innerHTML =
      '<div class="animal-profile-art" style="--animal-paper:' + animal.color + '"><img src="img/animals/' + animal.id + '" alt="' + nameLine + '" draggable="false"></div>' +
      '<div class="animal-profile-copy"><h3>' + nameLine + '</h3>' +
      '<div class="animal-profile-sound"><span class="animal-profile-label">' + t("Así suena", "Listen to its sound") + '</span>' +
      '<button class="animal-sound-button" type="button" data-play-sound="' + animal.id + '"><span aria-hidden="true">🔊</span><strong>' + soundLine + '</strong><small>' + t("¡Escuchar otra vez!", "Play again!") + '</small></button></div>' +
      '<div class="animal-profile-fact"><span aria-hidden="true">💡</span><div><strong>' + t("Dato curioso", "Fun fact") + '</strong><p>' + fact + (isBoth ? '<br><span class="animal-fact-translation">' + animal.factEn + '</span>' : '') + '</p></div></div>' +
      '<div class="animal-profile-home"><span aria-hidden="true">🏡</span><div><strong>' + t("Dónde vive", "Where it lives") + '</strong><p>' + habitatLabel + (isBoth && home ? " · " + home.en : "") + '</p></div></div></div>';
    grid.querySelectorAll(".animal-world-card").forEach(function (card) {
      const active = card.dataset.animal === animal.id;
      card.classList.toggle("selected", active);
      card.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function onGridClick(event) {
    const card = event.target.closest("[data-animal]");
    if (!card) return;
    const animal = content.byId[card.dataset.animal];
    if (animal) showAnimal(animal);
  }
  function onProfileClick(event) {
    const button = event.target.closest("[data-play-sound]");
    if (!button || !selected) return;
    audio.unlock();
    if (!audio.playAnimalSound(button.dataset.playSound)) audio.playMissingSound();
    button.classList.remove("is-playing");
    void button.offsetWidth;
    button.classList.add("is-playing");
  }
  grid.addEventListener("click", onGridClick);
  profile.addEventListener("click", onProfileClick);
  return { cleanup: function () {
    grid.removeEventListener("click", onGridClick);
    profile.removeEventListener("click", onProfileClick);
    audio.silence();
  } };
}
