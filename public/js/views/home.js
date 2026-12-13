/* The playroom: four big crayon doors. */

import { t } from "../content.js";

export function home(app) {
  const el = document.createElement("section");
  el.className = "view home";
  el.innerHTML =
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
      '<button class="portal" data-go="#/pintar" style="--tilt:-1deg">' +
        '<img src="img/objects/paint" decoding="async" alt="">' +
        '<span class="label">' + t("Pintar", "Paint") + "</span>" +
        '<span class="sub">' + t("dibuja y colorea", "draw and color") + "</span>" +
      "</button>" +
    "</div>";

  app.appendChild(el);

  function onClick(e) {
    const p = e.target.closest(".portal");
    if (!p) return;
    location.hash = p.getAttribute("data-go");
  }

  el.addEventListener("click", onClick);
  return { cleanup: function () { el.removeEventListener("click", onClick); } };
}
