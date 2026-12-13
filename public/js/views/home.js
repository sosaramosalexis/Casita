/* The playroom: simple category doors, then a small choice of activities. */

import { t } from "../content.js";

const CATEGORIES = [
  {
    id: "learning", art: "🔤", tilt: "-1.2deg", color: "learning",
    name: ["Aprender", "Learning"],
    note: ["números, formas y colores", "numbers, shapes and colors"],
    activities: [
      ["🔢", ["Contar", "Count"], ["del 1 al 10", "from 1 to 10"], "#/contar"],
      ["⭐", ["La casita de las formas", "Shape House"], ["círculos, estrellas y más", "circles, stars and more"], "#/formas"],
      ["🧺", ["La canasta de colores", "Color Basket"], ["ordena por color", "sort by color"], "#/colores"]
    ]
  },
  {
    id: "games", art: "🐾", tilt: "1deg", color: "games",
    name: ["Jugar", "Games"],
    note: ["explora y juega con animales", "explore and play with animals"],
    activities: [
      ["🐾", ["Conocer animales", "Meet the animals"], ["míralos y escucha sus sonidos", "look at them and hear their sounds"], "#/animales"],
      ["🏝️", ["¡Te encontré!", "Hide and Seek"], ["busca animalitos", "find the animals"], "#/isla"],
      ["🐑", ["¡Reúne al rebaño!", "Gather the Herd"], ["devuelve cada animal a su familia", "bring animals back to family"], "#/rebanio"]
    ]
  },
  {
    id: "creativity", art: "🎨", tilt: "-.7deg", color: "creativity",
    name: ["Crear", "Creativity"],
    note: ["dibuja y colorea", "draw and color"],
    activities: [
      ["🖍️", ["Pintar", "Paint"], ["colores para crear", "colors to create"], "#/pintar"]
    ]
  },
  {
    id: "music", art: "🎹", tilt: "1.3deg", color: "music",
    name: ["Música", "Music"],
    note: ["ritmo y sonidos", "rhythm and sounds"],
    activities: [
      ["🎹", ["El piano", "The Piano"], ["los animales cantan", "the animals sing"], "#/piano"]
    ]
  }
];

export function home(app) {
  const el = document.createElement("section");
  el.className = "view home";
  let selected = null;

  function render() {
    const category = CATEGORIES.find(function (item) { return item.id === selected; });
    const adventure =
      '<div class="home-featured-adventure"><button class="adventure-launch" data-go="#/aventuras">' +
        '<span class="adventure-launch-art" aria-hidden="true">🌈 🏡 🌳</span>' +
        '<span><strong>' + t("Aventuras de Casita", "Casita Adventures") + '</strong>' +
        '<small>' + t("¡explora todos nuestros mundos!", "explore all our worlds!") + '</small></span>' +
        '<span aria-hidden="true">→</span></button></div>';

    if (category) {
      el.innerHTML = adventure +
        '<div class="home-category-detail">' +
          '<button class="home-category-back" data-home-back>← ' + t("Todas las categorías", "All categories") + '</button>' +
          '<header class="home-category-heading"><span>' + category.art + '</span><div><h2>' + t(category.name[0], category.name[1]) + '</h2><p>' + t(category.note[0], category.note[1]) + '</p></div></header>' +
          '<div class="home-activities">' + category.activities.map(function (activity) {
            return '<button class="home-activity" data-go="' + activity[3] + '">' +
              '<span class="home-activity-art" aria-hidden="true">' + activity[0] + '</span>' +
              '<span class="home-activity-copy"><strong>' + t(activity[1][0], activity[1][1]) + '</strong><small>' + t(activity[2][0], activity[2][1]) + '</small></span>' +
              '<span class="home-activity-arrow" aria-hidden="true">→</span></button>';
          }).join("") + '</div></div>';
    } else {
      el.innerHTML = adventure +
        '<div class="home-category-grid">' + CATEGORIES.map(function (item) {
          return '<button class="home-category ' + item.color + '" data-category="' + item.id + '" style="--category-tilt:' + item.tilt + '">' +
            '<span class="home-category-art" aria-hidden="true">' + item.art + '</span>' +
            '<strong>' + t(item.name[0], item.name[1]) + '</strong>' +
            '<small>' + t(item.note[0], item.note[1]) + '</small><span class="home-category-open">' + t("¡Vamos!", "Let's go!") + ' →</span></button>';
        }).join("") + '</div>';
    }
  }

  function onClick(e) {
    const go = e.target.closest("[data-go]");
    if (go) { location.hash = go.getAttribute("data-go"); return; }
    const back = e.target.closest("[data-home-back]");
    if (back) { selected = null; render(); return; }
    const button = e.target.closest("[data-category]");
    if (button) { selected = button.getAttribute("data-category"); render(); }
  }

  render();
  el.addEventListener("click", onClick);
  app.appendChild(el);
  return { cleanup: function () { el.removeEventListener("click", onClick); } };
}
