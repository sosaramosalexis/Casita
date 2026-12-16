/* Mundo Animal: all animals, real local recordings and bilingual discovery. */
import * as audio from "../audio.js";
import { t, animalName } from "../content.js";
import { store } from "../store.js";

/* Short, toddler-friendly observations. Keep both languages together and local
   so the whole animal library works offline. */
const DETAILS = {
  leon:{look:["Tiene una melena alrededor de la cabeza.","A lion has a mane around its head."],do:["Camina con sus patas fuertes y ruge.","It walks on strong paws and roars."],home:["Vive en praderas y sabanas de África.","It lives in African grasslands and savannas."]},
  vaca:{look:["Tiene cuatro patas, dos cuernos y manchas.","A cow has four legs, two horns and spots."],do:["Come hierba y muge.","It eats grass and moos."],home:["Vive en granjas y pastizales.","It lives on farms and in pastures."]},
  cerdo:{look:["Tiene un hocico redondito y una cola pequeña.","A pig has a round snout and a little tail."],do:["Olfatea y disfruta revolcarse en el lodo.","It sniffs around and enjoys rolling in mud."],home:["Vive en granjas.","It lives on farms."]},
  perro:{look:["Tiene hocico, cuatro patas y cola.","A dog has a snout, four legs and a tail."],do:["Corre, olfatea y mueve la cola.","It runs, sniffs and wags its tail."],home:["Vive con personas y también puede vivir en el campo.","It lives with people and can also live in the countryside."]},
  oveja:{look:["Tiene mucha lana suave y cuatro patas.","A sheep has lots of soft wool and four legs."],do:["Come hierba y hace beee.","It eats grass and goes baa."],home:["Vive en granjas y pastizales.","It lives on farms and in pastures."]},
  gallina:{look:["Tiene plumas, alas, pico y dos patas.","A hen has feathers, wings, a beak and two legs."],do:["Picotea el suelo y pone huevos.","It pecks at the ground and lays eggs."],home:["Vive en granjas y gallineros.","It lives on farms and in chicken coops."]},
  pato:{look:["Tiene pico ancho y patas palmeadas.","A duck has a wide bill and webbed feet."],do:["Nada, camina y hace cuac cuac.","It swims, walks and quacks."],home:["Vive cerca de lagunas, ríos y estanques.","It lives near ponds, rivers and lakes."]},
  gato:{look:["Tiene bigotes, orejas puntiagudas y cola.","A cat has whiskers, pointed ears and a tail."],do:["Salta, trepa y ronronea.","It jumps, climbs and purrs."],home:["Vive con personas y también puede vivir al aire libre.","It lives with people and can also live outdoors."]},
  pajaro:{look:["Tiene plumas, alas, pico y dos patas.","A bird has feathers, wings, a beak and two legs."],do:["Vuela, salta y canta.","It flies, hops and sings."],home:["Vive en árboles, jardines y muchos otros lugares.","It lives in trees, gardens and many other places."]},
  coqui:{look:["Es una ranita pequeña de Puerto Rico.","It is a tiny frog from Puerto Rico."],do:["Salta y canta co-quí, co-quí.","It hops and sings co-kee, co-kee."],home:["Vive en lugares húmedos, especialmente entre hojas y plantas.","It lives in damp places, especially among leaves and plants."]},
  elefante:{look:["Tiene orejas grandes, patas gruesas y trompa larga.","An elephant has big ears, thick legs and a long trunk."],do:["Usa su trompa para oler, beber y agarrar cosas.","It uses its trunk to smell, drink and pick things up."],home:["Vive en praderas y bosques de África y Asia.","It lives in grasslands and forests in Africa and Asia."]},
  cebra:{look:["Tiene rayas blancas y negras.","A zebra has black and white stripes."],do:["Corre en grupo y come hierba.","It runs in a group and eats grass."],home:["Vive en las praderas de África.","It lives in African grasslands."]},
  mono:{look:["Tiene brazos largos y una cola.","A monkey has long arms and a tail."],do:["Trepa árboles y salta entre ramas.","It climbs trees and jumps between branches."],home:["Vive en bosques y selvas.","It lives in forests and jungles."]},
  buho:{look:["Tiene ojos grandes, pico curvo y plumas.","An owl has big eyes, a curved beak and feathers."],do:["Vuela casi sin hacer ruido y suele estar activo de noche.","It flies almost silently and is often active at night."],home:["Vive en bosques y árboles.","It lives in forests and trees."]},
  lobo:{look:["Tiene orejas puntiagudas, patas fuertes y pelaje espeso.","A wolf has pointed ears, strong legs and thick fur."],do:["Vive en manadas y se comunica con aullidos.","It lives in packs and communicates with howls."],home:["Vive en bosques, montañas y tundras.","It lives in forests, mountains and tundra."]},
  zorro:{look:["Tiene orejas puntiagudas y una cola muy peluda.","A fox has pointed ears and a very bushy tail."],do:["Camina con cuidado y usa su oído para encontrar comida.","It walks carefully and uses its hearing to find food."],home:["Vive en bosques, campos y otros hábitats.","It lives in forests, fields and other habitats."]},
  ballena:{look:["Tiene un cuerpo enorme y una cola ancha.","A whale has an enormous body and a wide tail."],do:["Nada en el océano y sale a respirar aire.","It swims in the ocean and comes up to breathe air."],home:["Vive en el océano.","It lives in the ocean."]},
  delfin:{look:["Tiene cuerpo alargado, aleta y hocico sonriente.","A dolphin has a streamlined body, a fin and a curved snout."],do:["Nada rápido, salta y usa sonidos para orientarse.","It swims fast, jumps and uses sounds to find its way."],home:["Vive en mares y océanos.","It lives in seas and oceans."]},
  gaviota:{look:["Tiene alas largas, pico y patas.","A seagull has long wings, a beak and legs."],do:["Vuela sobre el agua y busca comida en la costa.","It flies over the water and looks for food along the shore."],home:["Vive cerca de costas, playas y lagos.","It lives near coasts, beaches and lakes."]},
  pinguino:{look:["Tiene plumas oscuras y un pecho claro.","A penguin has dark feathers and a light-colored chest."],do:["Camina balanceándose y nada muy bien.","It waddles when it walks and swims very well."],home:["Vive en el hemisferio sur; algunas especies viven en lugares helados.","It lives in the Southern Hemisphere; some species live in icy places."]},
  foca:{look:["Tiene cuerpo redondo, aletas y bigotes.","A seal has a rounded body, flippers and whiskers."],do:["Nada con sus aletas y descansa en la orilla o el hielo.","It swims with its flippers and rests on shore or ice."],home:["Vive en costas y aguas frías o templadas.","It lives along coasts and in cold or temperate waters."]},
  osopolar:{look:["Tiene pelaje claro, patas grandes y cuerpo robusto.","A polar bear has pale fur, big paws and a strong body."],do:["Camina sobre el hielo y nada en aguas frías.","It walks on ice and swims in cold water."],home:["Vive en la región ártica.","It lives in the Arctic."]}
};

export function animales(app, content) {
  const animals = Array.isArray(content && content.animals) ? content.animals.slice() : [];
  let selected = null;
  let playingAnimal = null;
  const el = document.createElement("section");
  el.className = "view animal-world";
  el.innerHTML =
    '<header class="animal-world-heading"><div><h2>' + t("Mundo Animal", "Animal World") + '</h2><p>' +
      t("Conoce a los 22 animales. Toca uno para descubrir más.", "Meet all 22 animals. Tap one to discover more.") +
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
    const detail = DETAILS[animal.id] || {};
    const fact = isEnglish ? animal.factEn : animal.factEs;
    const sound = isEnglish ? animal.soundEn : animal.soundEs;
    const nameLine = isBoth ? animal.es + " · " + animal.en : (isEnglish ? animal.en : animal.es);
    const soundLine = isBoth ? animal.soundEs + " · " + animal.soundEn : sound;
    const look = detail.look ? detail.look[isEnglish ? 1 : 0] : fact;
    const action = detail.do ? detail.do[isEnglish ? 1 : 0] : fact;
    const home = detail.home ? detail.home[isEnglish ? 1 : 0] : (isEnglish ? "Different natural habitats" : "Distintos hábitats naturales");
    const factText = isBoth ? animal.factEs + " · " + animal.factEn : fact;
    const soundText = isBoth ? animal.soundEs + " · " + animal.soundEn : sound;
    profile.innerHTML =
      '<div class="animal-profile-art' + (animal.id === "vaca" ? ' animal-profile-art--vaca' : '') + '" style="--animal-paper:' + animal.color + '"><img src="img/animals/' + animal.id + '" alt="' + nameLine + '" draggable="false"></div>' +
      '<div class="animal-profile-copy"><h3>' + nameLine + '</h3>' +
      '<div class="animal-profile-sound"><span class="animal-profile-label">' + t("Así suena", "Listen to its sound") + '</span>' +
      '<button class="animal-sound-button" type="button" data-play-sound="' + animal.id + '"><span aria-hidden="true">🔊</span><strong>' + soundText + '</strong><small>' + t("Toca para escuchar", "Tap to hear") + '</small></button></div>' +
      '<div class="animal-profile-fact"><span aria-hidden="true">👀</span><div><strong>' + t("Cómo es", "What it looks like") + '</strong><p>' + look + '</p></div></div>' +
      '<div class="animal-profile-fact"><span aria-hidden="true">🐾</span><div><strong>' + t("Qué hace", "What it does") + '</strong><p>' + action + '</p></div></div>' +
      '<div class="animal-profile-fact"><span aria-hidden="true">💡</span><div><strong>' + t("Dato curioso", "Fun fact") + '</strong><p>' + factText + '</p></div></div>' +
      '<div class="animal-profile-home"><span aria-hidden="true">🏡</span><div><strong>' + t("Dónde vive", "Where it lives") + '</strong><p>' + home + '</p></div></div></div>';
    grid.querySelectorAll(".animal-world-card").forEach(function (card) {
      const active = card.dataset.animal === animal.id;
      card.classList.toggle("selected", active);
      card.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function onGridClick(event) {
    const card = event.target.closest("[data-animal]");
    if (!card) return;
    const animal = animals.find(function (item) { return item.id === card.dataset.animal; });
    if (animal) {
      showAnimal(animal);
      playAnimal(animal.id, card);
    }
  }
  async function playAnimal(id, card) {
    if (playingAnimal) return;
    playingAnimal = id;
    const button = profile.querySelector('[data-play-sound="' + id + '"]');
    const small = button && button.querySelector("small");
    if (button) {
      button.disabled = true;
      button.classList.add("is-playing");
    }
    if (small) small.textContent = t("Cargando sonido…", "Loading sound…");
    if (card) {
      card.classList.remove("wiggle");
      void card.offsetWidth;
      card.classList.add("wiggle");
    }
    const art = profile.querySelector(".animal-profile-art img");
    if (art) {
      art.classList.remove("wiggle");
      void art.offsetWidth;
      art.classList.add("wiggle");
    }
    audio.unlock();
    const played = await audio.playAnimalSoundAsync(id);
    if (playingAnimal !== id) return;
    playingAnimal = null;
    if (button && button.isConnected) {
      button.disabled = false;
      button.classList.remove("is-playing");
    }
    if (small && small.isConnected) {
      small.textContent = played ? t("¡Escuchar otra vez!", "Play again!") : t("Grabación no disponible", "Recording unavailable");
    }
  }
  function onProfileClick(event) {
    const button = event.target.closest("[data-play-sound]");
    if (!button || !selected || button.disabled) return;
    playAnimal(button.dataset.playSound, grid.querySelector('[data-animal="' + button.dataset.playSound + '"]'));
  }
  grid.addEventListener("click", onGridClick);
  profile.addEventListener("click", onProfileClick);
  return { cleanup: function () {
    grid.removeEventListener("click", onGridClick);
    profile.removeEventListener("click", onProfileClick);
    audio.silence();
  } };

}
