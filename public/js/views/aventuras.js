/* Casita Adventures — a storybook map that groups existing activities by world. */
import { t } from "../content.js";

const WORLDS = [
  { id:"farm", es:"La granja", en:"The Farm", noteEs:"Conoce a los animales de la granja", noteEn:"Meet the farm animals", art:"farm", activities:[
    { route:"#/animales?habitat=granja", es:"Conocer los animales", en:"Meet the animals", descEs:"Míralos y escucha sus sonidos tranquilamente", descEn:"Look at them and listen to their sounds", icon:"🐮" },
    { route:"#/isla?habitat=granja", es:"¡Te encontré!", en:"Hide and Seek", descEs:"Busca los animales que se esconden", descEn:"Find the animals hiding", icon:"🙈" },
    { route:"#/rebanio?habitat=granja", es:"Reúne a la familia", en:"Gather the Herd", descEs:"Ayuda a cada animal a volver a casa", descEn:"Help every animal find its family", icon:"🐑" }
  ]},
  { id:"forest", es:"El bosque", en:"The Forest", noteEs:"Un mundo lleno de sorpresas", noteEn:"A world full of surprises", art:"forest", activities:[
    { route:"#/animales?habitat=bosque", es:"Conocer los animales", en:"Meet the animals", descEs:"Míralos y escucha sus sonidos tranquilamente", descEn:"Look at them and listen to their sounds", icon:"🦊" },
    { route:"#/isla?habitat=bosque", es:"¡Te encontré!", en:"Hide and Seek", descEs:"Busca quién se esconde", descEn:"Find the animals hiding", icon:"🙈" },
    { route:"#/rebanio?habitat=bosque", es:"Reúne a la familia", en:"Gather the Herd", descEs:"Devuelve los animalitos a casa", descEn:"Bring the little animals home", icon:"🐺" }
  ]},
  { id:"ocean", es:"El océano", en:"The Ocean", noteEs:"Bajo las olas hay mucho por descubrir", noteEn:"There's so much beneath the waves", art:"ocean", activities:[
    { route:"#/animales?habitat=oceano", es:"Conocer los animales", en:"Meet the animals", descEs:"Mira y escucha a los animales marinos", descEn:"Look at and listen to ocean animals", icon:"🐬" },
    { route:"#/isla?habitat=oceano", es:"¡Te encontré!", en:"Hide and Seek", descEs:"Busca los animales que se esconden", descEn:"Find the animals hiding", icon:"🙈" },
    { route:"#/rebanio?habitat=oceano", es:"Reúne a la familia", en:"Gather the Herd", descEs:"Ayuda a los animales a reunirse", descEn:"Help the animals reunite", icon:"🐳" }
  ]},
  { id:"garden", es:"El jardín", en:"The Garden", noteEs:"Colores, formas y creatividad", noteEn:"Colors, shapes and creativity", art:"garden", activities:[
    { route:"#/animales?habitat=jardin", es:"Conocer los animales", en:"Meet the animals", descEs:"Un encuentro tranquilo con ellos", descEn:"A quiet visit with them", icon:"🐦" },
    { route:"#/isla?habitat=jardin", es:"¡Te encontré!", en:"Hide and Seek", descEs:"Busca los animalitos escondidos", descEn:"Find the little animals hiding", icon:"🙈" },
    { route:"#/rebanio?habitat=jardin", es:"Reúne a la familia", en:"Gather the Herd", descEs:"Ayuda a los animales del jardín", descEn:"Help the garden animals reunite", icon:"🐸" },
    { route:"#/colores?world=garden", es:"La canasta de colores", en:"Color Basket", descEs:"Ordena cada cosa por color", descEn:"Sort everything by color", icon:"🧺" },
    { route:"#/formas?world=garden", es:"La casita de las formas", en:"Shape House", descEs:"Encuentra dónde va cada forma", descEn:"Find where each shape belongs", icon:"⭐" },
    { route:"#/pintar?world=garden", es:"¡A pintar!", en:"Let's Paint!", descEs:"Dibuja y colorea", descEn:"Draw and color", icon:"🎨" }
  ]},
  { id:"music", es:"La pradera musical", en:"Musical Meadow", noteEs:"Un lugar donde la música despierta a todos", noteEn:"A place where music wakes everyone up", art:"music", activities:[
    { route:"#/animales?habitat=pradera", es:"Conocer los animales", en:"Meet the animals", descEs:"Escucha a los animalitos de la pradera", descEn:"Listen to the meadow animals", icon:"🐦" },
    { route:"#/isla?habitat=pradera", es:"¡Te encontré!", en:"Hide and Seek", descEs:"Busca los animalitos escondidos", descEn:"Find the little animals hiding", icon:"🙈" },
    { route:"#/rebanio?habitat=pradera", es:"Reúne a la familia", en:"Gather the Herd", descEs:"Reúne a los animalitos cantores", descEn:"Bring the singing animals together", icon:"🐸" },
    { route:"#/piano?world=music", es:"El piano", en:"The Piano", descEs:"Los animales cantan", descEn:"The animals sing", icon:"🎹" },
    { route:"#/contar?world=music", es:"Contar", en:"Count", descEs:"Cuenta del 1 al 10", descEn:"Count from 1 to 10", icon:"🔢" }
  ]}
];

export function aventuras(app) {
  const el = document.createElement("section");
  el.className = "view adventures-view";
  el.innerHTML =
    '<div class="adventure-intro"><div class="adventure-sky-art" aria-hidden="true"><span>☁️</span><span>☀️</span><span>☁️</span></div>' +
      '<h2>' + t("¡El mundo de Casita te espera!", "The world of Casita is waiting!") + '</h2>' +
      '<p>' + t("Elige un lugar y descubre qué podemos hacer allí.", "Choose a place and discover what we can do there.") + '</p></div>' +
    '<div class="adventure-worlds" id="adventureWorlds"></div>' +
    '<div class="adventure-activities" id="adventureActivities" hidden></div>';

  app.appendChild(el);
  const worldsEl = el.querySelector("#adventureWorlds");
  const activitiesEl = el.querySelector("#adventureActivities");

  worldsEl.innerHTML = WORLDS.map(function (world, index) {
    return '<button type="button" class="adventure-world world-' + world.art + '" data-world="' + world.id + '" style="--world-tilt:' + (index % 2 ? "1.2deg" : "-1deg") + '">' +
      '<span class="world-art" aria-hidden="true">' + ({farm:"🐓",forest:"🌳",ocean:"🐚",garden:"🌻",music:"🎵"}[world.id]) + '</span>' +
      '<span class="world-name">' + t(world.es, world.en) + '</span>' +
      '<span class="world-note">' + t(world.noteEs, world.noteEn) + '</span>' +
      '<span class="world-visit">' + t("¡Vamos!", "Let's go!") + ' →</span></button>';
  }).join("");

  function showWorld(id) {
    window.dispatchEvent(new CustomEvent('casita:navigation-state', { detail: { canGoBack: true } }));
    const world = WORLDS.find(function (item) { return item.id === id; });
    if (!world) return;
    worldsEl.hidden = true;
    activitiesEl.innerHTML =
      '<button type="button" class="adventure-back" data-adventure-back>← ' + t("Todos los lugares", "All places") + '</button>' +
      '<div class="adventure-selected world-' + world.art + '">' +
        '<div class="selected-world-art" aria-hidden="true">' + ({farm:"🐓",forest:"🌳",ocean:"🐚",garden:"🌻",music:"🎵"}[world.id]) + '</div>' +
        '<div><h2>' + t(world.es, world.en) + '</h2><p>' + t(world.noteEs, world.noteEn) + '</p></div>' +
      '</div>' +
      '<div class="adventure-doors">' + world.activities.map(function (activity) {
        return '<button type="button" class="adventure-door" data-go="' + activity.route + '">' +
          '<span class="door-icon" aria-hidden="true">' + activity.icon + '</span>' +
          '<span class="door-copy"><strong>' + t(activity.es, activity.en) + '</strong><small>' + t(activity.descEs, activity.descEn) + '</small></span>' +
          '<span class="door-arrow" aria-hidden="true">→</span></button>';
      }).join("") + '</div>';
    activitiesEl.hidden = false;
  }

  function showMap() {
    window.dispatchEvent(new CustomEvent('casita:navigation-state', { detail: { canGoBack: false } }));
    activitiesEl.hidden = true;
    activitiesEl.innerHTML = "";
    worldsEl.hidden = false;
  }

  function handleClick(event) {
    const worldButton = event.target.closest("[data-world]");
    if (worldButton && el.contains(worldButton)) {
      showWorld(worldButton.dataset.world);
      return;
    }
    const activityButton = event.target.closest("[data-go]");
    if (activityButton && activitiesEl.contains(activityButton)) {
      const destination = activityButton.getAttribute("data-go");
      if (destination) location.hash = destination;
      return;
    }
    const backButton = event.target.closest("[data-adventure-back]");
    if (backButton && activitiesEl.contains(backButton)) showMap();
  }

  function navigateBack(event) {
    if (!activitiesEl.hidden) {
      showMap();
      event.detail.handled = true;
    }
  }
  window.dispatchEvent(new CustomEvent("casita:navigation-state", { detail: { canGoBack: false } }));
  el.addEventListener("click", handleClick);
  window.addEventListener("casita:navigate-back", navigateBack);
  return { cleanup: function () {
    el.removeEventListener("click", handleClick);
    window.removeEventListener("casita:navigate-back", navigateBack);
    window.dispatchEvent(new CustomEvent('casita:navigation-state', { detail: { canGoBack: false } }));
  } };
}
