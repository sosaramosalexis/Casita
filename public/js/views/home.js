/* Casita Home — one playful place, every activity appears once. */
import { t } from "../content.js";

const ACTIVITIES = [
  { id:"animals", art:"🐾", es:"Mundo Animal", en:"Animal World", noteEs:"Conoce y escucha", noteEn:"Meet and listen", route:"#/animales", color:"animal" },
  { id:"hide", art:"🙈", es:"¡Te encontré!", en:"Hide and Seek", noteEs:"¿Dónde se escondieron?", noteEn:"Where are they hiding?", route:"#/isla", color:"hide" },
  { id:"herd", art:"🐑", es:"Reúne a la familia", en:"Gather the Herd", noteEs:"Ayúdalos a volver", noteEn:"Help them get home", route:"#/rebanio", color:"herd" },
  { id:"wanted", art:"🔎", es:"¡Se busca!", en:"Wanted!", noteEs:"Encuentra al animal", noteEn:"Find the animal", route:"#/wanted", color:"wanted" },
  { id:"memory", art:"🃏", es:"Memorión", en:"Memory Match", noteEs:"Encuentra las parejas", noteEn:"Find the matching pairs", route:"#/memory", color:"memory" },
  { id:"count", art:"🔢", es:"Contar", en:"Count", noteEs:"Del 1 al 10", noteEn:"From 1 to 10", route:"#/contar", color:"count" },
  { id:"shapes", art:"⭐", es:"Formas", en:"Shapes", noteEs:"Descubre las formas", noteEn:"Discover shapes", route:"#/formas", color:"shapes" },
  { id:"colors", art:"🧺", es:"Canasta de colores", en:"Color Basket", noteEs:"¡A ordenar colores!", noteEn:"Sort the colors!", route:"#/colores", color:"colors" },
  { id:"paint", art:"🎨", es:"¡A pintar!", en:"Let's Paint!", noteEs:"Dibuja y crea", noteEn:"Draw and create", route:"#/pintar", color:"paint" },
  { id:"piano", art:"🎹", es:"El piano", en:"The Piano", noteEs:"Toca y escucha", noteEn:"Play and listen", route:"#/piano", color:"piano" }
];

export function home(app) {
  const el = document.createElement("section");
  el.className = "view home home-playground";
  function render() {
    window.dispatchEvent(new CustomEvent("casita:navigation-state", { detail: { canGoBack: false } }));
    el.innerHTML =
      '<header class="home-playground-heading"><span class="home-playground-sun" aria-hidden="true">☀️</span><div><h2>' + t("¿A qué jugamos?", "What shall we play?") + '</h2><p>' + t("Toca algo y comienza la aventura.", "Tap something and start an adventure.") + '</p></div><span class="home-playground-cloud" aria-hidden="true">☁️</span></header>' +
      '<div class="home-playground-map" aria-label="' + t("Juegos de Casita", "Casita games") + '">' +
      ACTIVITIES.map(function (activity, index) {
        return '<button type="button" class="home-play-card ' + activity.color + '" data-go="' + activity.route + '" style="--play-order:' + index + '">' +
          '<span class="home-play-art" aria-hidden="true">' + activity.art + '</span>' +
          '<strong>' + t(activity.es, activity.en) + '</strong>' +
          '<small>' + t(activity.noteEs, activity.noteEn) + '</small>' +
          '<span class="home-play-go" aria-hidden="true">↗</span></button>';
      }).join("") + '</div>';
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
