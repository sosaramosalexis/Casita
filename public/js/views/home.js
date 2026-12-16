/* Casita Home — an open play world, not a menu of cards. */
import { t } from "../content.js";

const ACTIVITIES = [
  { id:"animals", art:"🐾", es:"Animales", en:"Animals", route:"#/animales", x:12, y:32 },
  { id:"hide", art:"🙈", es:"Escondite", en:"Hide & Seek", route:"#/isla", x:31, y:20 },
  { id:"herd", art:"🐑", es:"Rebaño", en:"Gather the Herd", route:"#/rebanio", x:51, y:31 },
  { id:"wanted", art:"🔎", es:"Se busca", en:"Wanted", route:"#/wanted", x:75, y:22 },
  { id:"memory", art:"🃏", es:"Memoria", en:"Memory", route:"#/memory", x:89, y:43 },
  { id:"count", art:"🔢", es:"Contar", en:"Count", route:"#/contar", x:19, y:75 },
  { id:"shapes", art:"⭐", es:"Formas", en:"Shapes", route:"#/formas", x:39, y:82 },
  { id:"colors", art:"🧺", es:"Colores", en:"Colors", route:"#/colores", x:61, y:75 },
  { id:"paint", art:"🎨", es:"Pintar", en:"Paint", route:"#/pintar", x:79, y:82 },
  { id:"piano", art:"🎹", es:"Piano", en:"Piano", route:"#/piano", x:94, y:72 }
];

export function home(app) {
  const el = document.createElement("section");
  el.className = "view home home-playground";
  function render() {
    window.dispatchEvent(new CustomEvent("casita:navigation-state", { detail: { canGoBack: false } }));
    el.innerHTML =
      '<header class="home-playground-heading"><h2>' + t("¡Bienvenido a Casita!", "Welcome to Casita!") + '</h2><p>' + t("¿Qué quieres descubrir hoy?", "What would you like to discover today?") + '</p></header>' +
      '<div class="home-playground-map" aria-label="' + t("Explora Casita y toca una actividad", "Explore Casita and tap an activity") + '">' +
        '<div class="home-scenery home-hill-one" aria-hidden="true"></div><div class="home-scenery home-hill-two" aria-hidden="true"></div>' +
        '<div class="home-scenery home-house" aria-hidden="true"><span>🏡</span></div>' +
        '<div class="home-scenery home-tree home-tree-one" aria-hidden="true">🌳</div><div class="home-scenery home-tree home-tree-two" aria-hidden="true">🌲</div>' +
        '<div class="home-scenery home-pond" aria-hidden="true">💧</div><div class="home-scenery home-cloud-one" aria-hidden="true">☁️</div><div class="home-scenery home-cloud-two" aria-hidden="true">☁️</div>' +
        ACTIVITIES.map(function (activity) {
          return '<button type="button" class="home-world-activity" data-go="' + activity.route + '" style="--spot-x:' + activity.x + '%;--spot-y:' + activity.y + '%" aria-label="' + t(activity.es, activity.en) + '">' +
            '<span class="home-world-art" aria-hidden="true">' + activity.art + '</span><span class="home-world-label">' + t(activity.es, activity.en) + '</span></button>';
        }).join("") +
      '</div>';
  }
  function click(event) {
    const button = event.target.closest("[data-go]");
    if (button && el.contains(button)) location.hash = button.dataset.go;
  }
  render();
  el.addEventListener("click", click);
  app.appendChild(el);
  return { cleanup: function () {
    el.removeEventListener("click", click);
    window.dispatchEvent(new CustomEvent("casita:navigation-state", { detail: { canGoBack: false } }));
  } };
}
