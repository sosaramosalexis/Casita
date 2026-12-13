/* The playroom: big crayon doors for every game. */

import { t } from "../content.js";

export function home(app) {
  const el = document.createElement("section");
  el.className = "view home";
  el.innerHTML =
    '<div class="home-featured-adventure"><button class="adventure-launch" data-go="#/aventuras"><span class="adventure-launch-art" aria-hidden="true">🌈 🏡 🌳</span><span><strong>' + t("Aventuras de Casita", "Casita Adventures") + '</strong><small>' + t("¡explora todos nuestros mundos!", "explore all our worlds!") + '</small></span><span aria-hidden="true">→</span></button></div>' +
    '<div class="portals">' +
      '<button class="portal" data-go="#/piano" style="--tilt:-1.6deg">' +
        '<img src="img/objects/piano" decoding="async" alt="">' +
        '<span class="label">Piano</span>' +
        '<span class="sub">' + t("los animales cantan", "the animals sing") + "</span>" +
      "</button>" +
      '<button class="portal" data-go="#/contar" style="--tilt:1.3deg">' +
        '<img src="img/objects/numeros" decoding="async" alt="">' +
        '<span class="label">' + t("Contar", "Count") + "</span>" +
        '<span class="sub">' + t("del 1 al 10", "1 to 10") + "</span>" +
      "</button>" +
      '<button class="portal" data-go="#/isla" style="--tilt:-0.8deg">' +
        '<img src="img/animals/pajaro" decoding="async" alt="">' +
        '<span class="label">' + t("Isla Animal", "Animal Island") + "</span>" +
        '<span class="sub">' + t("busca animalitos", "find the animals") + "</span>" +
      "</button>" +
      '<button class="portal" data-go="#/rebanio" style="--tilt:1.4deg">' +
        '<img src="img/animals/oveja" decoding="async" alt="">' +
        '<span class="label">' + t("¡Reúne al rebaño!", "Gather the Herd") + "</span>" +
        '<span class="sub">' + t("devuelve cada animal a su familia", "bring animals back to family") + "</span>" +
      "</button>" +
      '<button class="portal" data-go="#/formas" style="--tilt:-1.2deg">' +
        '<span class="shape-portal-art" aria-hidden="true"><i class="shape-art shape-circle"></i><i class="shape-art shape-star"></i><i class="shape-art shape-hexagon"></i><i class="shape-art shape-heart"></i></span>' +
        '<span class="label">' + t("La casita de las formas", "Shape House") + "</span>" +
        '<span class="sub">' + t("círculos, estrellas y más", "circles, stars and more") + "</span>" +
      "</button>" +
      '<button class="portal" data-go="#/colores" style="--tilt:1.1deg">' +
        '<span class="color-portal-art" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
        '<span class="label">' + t("La canasta de colores", "Color Basket") + "</span>" +
        '<span class="sub">' + t("ordena por color", "sort by color") + "</span>" +
      "</button>" +
      '<button class="portal" data-go="#/pintar" style="--tilt:-1deg">' +
        '<img src="img/objects/paint" decoding="async" alt="">' +
        '<span class="label">' + t("Pintar", "Paint") + "</span>" +
        '<span class="sub">' + t("dibuja y colorea", "draw and color") + "</span>" +
      "</button>" +
    "</div>";

  app.appendChild(el);

  function onClick(e) {
    const p = e.target.closest(".portal, .adventure-launch");
    if (!p) return;
    location.hash = p.getAttribute("data-go");
  }

  el.addEventListener("click", onClick);
  return { cleanup: function () { el.removeEventListener("click", onClick); } };
}
