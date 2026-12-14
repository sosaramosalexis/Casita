/* Parent page — not linked for the kid. Reached by opening #/padre. */

import * as audio from "../audio.js";
import { store } from "../store.js";
import { t } from "../content.js";

export function padre(app, content) {
  const s = store.get();
  const el = document.createElement("section");
  el.className = "view padre";

  el.innerHTML =
    '<div class="card">' +
      "<h2>Idioma / Language</h2>" +
      '<label><input type="radio" name="lang" value="es"' + (s.lang === "es" ? " checked" : "") + "> Español primero (English en pequeño)</label>" +
      '<label><input type="radio" name="lang" value="en"' + (s.lang === "en" ? " checked" : "") + "> English first (Español en pequeño)</label>" +
      '<label><input type="radio" name="lang" value="dos"' + (s.lang === "dos" ? " checked" : "") + "> Los dos (Spanish, then English)</label>" +
    "</div>" +

    '<div class="card">' +
      "<h2>Volumen</h2>" +
      '<div class="row"><input type="range" id="vol" min="0" max="100" value="' + Math.round(store.volume() * 100) + '"> <span id="volVal">' + Math.round(store.volume() * 100) + "%</span></div>" +
    "</div>" +

    '<div class="card">' +
      "<h2>Pantalla</h2>" +
      '<p>Abre la Casita en el televisor con el navegador de LG:</p>' +
      '<div class="row"><span class="chip">' + location.origin + "/tv</span></div>" +
      '<div class="row" style="margin-top:.7em">' +
        '<a class="chip" href="/tv">Modo TV</a>' +
        '<a class="chip" href="/">Modo PC</a>' +
      "</div>" +
      "<p>El puntero del Magic Remote funciona como un ratón. En modo TV la letra y los botones se hacen más grandes.</p>" +
    "</div>" +

    '<div class="card">' +
      "<h2>Añadir un animal</h2>" +
      '<ol style="margin:.3em 0 .3em 1.1em;padding:0">' +
        "<li>Añade una entrada en <b>content/animals.json</b> (id, es, en, color, sonido y <b>bank</b>: 1 o 2).</li>" +
        "<li>Pon el dibujo en <b>public/img/animals/&lt;id&gt;.svg</b>. Para que el televisor vaya rápido, ejecuta <b>node tools/render-art.js</b> una vez: crea el PNG optimizado que usa la app.</li>" +
        "<li>Para que suene, deja el audio en <b>public/audio/animal-sounds/&lt;id&gt;.mp3</b>. Se detecta solo.</li>" +
        "<li>Para la Isla Animal, añade el id a un hábitat en <b>public/js/views/isla.js</b>.</li>" +
        "<li>Recarga la página.</li>" +
      "</ol>" +
      "<p>Los bancos 1 y 2 son los dos grupos del piano. Si un animal aún no tiene audio, suena un timbre suave en vez de una voz falsa.</p>" +
    "</div>" +

    '<div class="card casita-update-card">' +
      "<h2>Actualizar Casita</h2>" +
      "<p>Busca cambios en GitHub y descárgalos. Después podrás confirmar el reinicio para aplicar la actualización.</p>" +
      '<div class="row"><button class="chip" id="updateCheck">Buscar actualizaciones</button><button class="chip" id="updateApply" hidden>Aplicar y reiniciar</button></div>' +
      '<p id="updateStatus" role="status" aria-live="polite">Preparando comprobación…</p>' +
    "</div>" +

    '<div class="card">' +
      "<h2>Progreso</h2>" +
      "<p id=\"progress\">" + store.stickerCount() + " de " + content.animals.length + " animales coleccionados.</p>" +
      '<button class="chip danger" id="reset">Borrar progreso</button>' +
    "</div>" +

    '<div class="card">' +
      "<h2>Lo que viene</h2>" +
      "<ul style=\"margin:.3em 0 .3em 1.1em;padding:0\">" +
        "<li>Fotos de sus libros para explorar dibujos y sonidos.</li>" +
        "<li>Biblia: el coquí, el arca, el buen pastor, el gallo de Pedro.</li>" +
        "<li>Más animales, vehículos, colores y partes del cuerpo.</li>" +
      "</ul>" +
    "</div>";
  app.appendChild(el);

  const updateCheck = el.querySelector("#updateCheck");
  const updateApply = el.querySelector("#updateApply");
  const updateStatus = el.querySelector("#updateStatus");
  let updateInProgress = false;

  function updateMessage(message) { updateStatus.textContent = message; }
  function checkUpdates() {
    updateMessage("Consultando GitHub…");
    fetch("/api/update/status", { cache: "no-store" })
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.details || data.error); return data; }); })
      .then(function (data) {
        if (data.busy) { updateMessage("Hay una actualización en curso."); return; }
        if (data.available) updateMessage("Hay una versión nueva en GitHub. Pulsa «Buscar actualizaciones» para descargarla.");
        else updateMessage("Casita está al día. Versión instalada: " + (data.current || "desconocida") + ".");
      })
      .catch(function (error) { updateMessage("No se pudo consultar GitHub: " + error.message); });
  }

  updateCheck.addEventListener("click", function () {
    if (updateInProgress) return;
    updateInProgress = true;
    updateCheck.disabled = true;
    updateApply.hidden = true;
    updateMessage("Descargando cambios de GitHub…");
    fetch("/api/update/pull", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.details || data.error); return data; }); })
      .then(function (data) {
        updateMessage(data.message + (data.after ? " (" + data.before + " → " + data.after + ")" : ""));
        updateApply.hidden = !data.changed;
      })
      .catch(function (error) { updateMessage("No se pudo descargar la actualización: " + error.message); })
      .finally(function () { updateInProgress = false; updateCheck.disabled = false; });
  });

  updateApply.addEventListener("click", function () {
    if (updateInProgress || !window.confirm("¿Reiniciar Casita ahora para aplicar los cambios?")) return;
    updateInProgress = true;
    updateApply.disabled = true;
    updateMessage("Reiniciando Casita…");
    fetch("/api/update/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.details || data.error); return data; }); })
      .then(function () { updateMessage("Reinicio solicitado. La página se recargará en unos segundos…"); setTimeout(function () { location.reload(); }, 4500); })
      .catch(function (error) { updateMessage("No se pudo reiniciar: " + error.message); updateApply.disabled = false; updateInProgress = false; });
  });

  checkUpdates();

  const vol = el.querySelector("#vol");
  const volVal = el.querySelector("#volVal");
  vol.addEventListener("input", function () {
    const v = Number(vol.value) / 100;
    audio.setVolume(v);
    store.setVolume(v);
    volVal.textContent = Math.round(v * 100) + "%";
  });

  el.querySelectorAll('input[name="lang"]').forEach(function (r) {
    r.addEventListener("change", function () {
      store.setLang(r.value);
      window.dispatchEvent(new CustomEvent("casita:lang"));
    });
  });

  el.querySelector("#reset").addEventListener("click", function () {
    if (!window.confirm("¿Borrar todas las estrellas y empezar de nuevo?")) return;
    store.clearStickers();
    window.dispatchEvent(new CustomEvent("casita:stickers"));
    el.querySelector("#progress").textContent = "0 de " + content.animals.length + " animales coleccionados.";
  });

  return { cleanup: function () {} };
}
