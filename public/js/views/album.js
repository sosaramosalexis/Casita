/* Sticker album: every animal he has pressed, in crayon. */

import * as audio from "../audio.js";
import { store } from "../store.js";
import { t } from "../content.js";

export function album(app, content) {
  const got = store.stickers();
  const el = document.createElement("section");
  el.className = "view album-view";

  let slots = "";
  content.animals.forEach(function (a) {
    const has = got.indexOf(a.id) !== -1;
    slots +=
      '<div class="slot' + (has ? " got" : "") + '" data-id="' + a.id + '" style="--c:' + a.color + '">' +
        '<img src="img/animals/' + a.id + '" alt="' + a.es + '" decoding="async">' +
        '<span class="slot-name">' + a.es + "</span>" +
      "</div>";
  });

  el.innerHTML =
    '<div class="album-head">' +
      '<h2 class="album-title">' + t("Mi álbum", "My album") + "</h2>" +
      '<div class="album-count">' + got.length + " / " + content.animals.length + " " + t("animales", "animals") + "</div>" +
    "</div>" +
    '<div class="album-grid">' + slots + "</div>";
  app.appendChild(el);

  function onClick(e) {
    const s = e.target.closest(".slot.got");
    if (!s) return;
    const a = content.byId[s.dataset.id];
    if (!a) return;
    if (!audio.playAnimalSound(a.id)) audio.playMissingSound();
  }

  el.addEventListener("click", onClick);
  return { cleanup: function () { el.removeEventListener("click", onClick); } };
}
