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

    '<div class="card casita-update-card">' +
      "<h2>Actualizaciones de Casita / Casita updates</h2>" +
      "<p>Las actualizaciones son manuales. Casita no descarga ni instala nada sin tu decisión.</p>" +
      '<div id="updatePairBox">' +
        "<p>Autoriza este dispositivo una sola vez con el código generado en el servidor.</p>" +
        '<div class="row"><input id="updatePairCode" type="password" inputmode="text" autocomplete="off" maxlength="12" placeholder="Código de emparejamiento"><button class="chip" id="updatePair">Autorizar dispositivo / Pair</button></div>' +
      "</div>" +
      '<div class="row"><button class="chip" id="updateCheck">Buscar actualizaciones / Check</button><button class="chip" id="updateApply" hidden>Instalar actualización / Install</button></div>' +
      '<p id="updateVersions" aria-live="polite"></p>' +
      '<ul id="updateChanges" style="margin:.3em 0 .3em 1.1em;padding:0"></ul>' +
      '<p id="updateStatus" role="status" aria-live="polite">Pulsa Buscar actualizaciones cuando quieras comprobar GitHub.</p>' +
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

  const updatePairBox = el.querySelector("#updatePairBox");
  const updatePairCode = el.querySelector("#updatePairCode");
  const updatePair = el.querySelector("#updatePair");
  const updateCheck = el.querySelector("#updateCheck");
  const updateApply = el.querySelector("#updateApply");
  const updateStatus = el.querySelector("#updateStatus");
  const updateVersions = el.querySelector("#updateVersions");
  const updateChanges = el.querySelector("#updateChanges");
  let updateInProgress = false;
  const english = s.lang === "en";
  const both = s.lang === "dos";
  function updateText(es, en) { return both ? es + " / " + en : english ? en : es; }
  function updateMessage(es, en) { updateStatus.textContent = updateText(es, en); }

  function parseResponse(response) {
    return response.json().then(function (data) {
      if (!response.ok) throw new Error(data.details || data.error || response.statusText);
      return data;
    });
  }

  fetch("/api/update/session", { cache: "no-store" })
    .then(parseResponse)
    .then(function () { updatePairBox.hidden = true; })
    .catch(function () { /* Pairing remains available until the administrator authorizes this device. */ });

  updatePair.addEventListener("click", function () {
    if (updateInProgress) return;
    const code = updatePairCode.value.trim();
    if (!/^[a-fA-F0-9]{12}$/.test(code)) {
      updateMessage("Introduce el código de 12 caracteres generado en el servidor.", "Enter the 12-character code generated on the server.");
      return;
    }
    updateInProgress = true;
    updatePair.disabled = true;
    fetch("/api/update/pair", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code })
    }).then(parseResponse).then(function () {
      updatePairBox.hidden = true;
      updatePairCode.value = "";
      updateMessage("Dispositivo autorizado. Ya puedes buscar actualizaciones.", "Device authorized. You can now check for updates.");
    }).catch(function (error) {
      updateMessage("No se pudo autorizar: " + error.message, "Authorization failed: " + error.message);
    }).finally(function () {
      updateInProgress = false;
      updatePair.disabled = false;
    });
  });

  updateCheck.addEventListener("click", function () {
    if (updateInProgress) return;
    updateInProgress = true;
    updateCheck.disabled = true;
    updateApply.hidden = true;
    updateChanges.replaceChildren();
    updateVersions.textContent = "";
    updateMessage("Consultando GitHub…", "Checking GitHub…");
    fetch("/api/update/status", { cache: "no-store" }).then(parseResponse).then(function (data) {
      updateVersions.textContent = updateText("Instalada: " + data.current + " · Disponible: " + data.remote, "Installed: " + data.current + " · Available: " + data.remote);
      if (!data.available) {
        updateMessage("Casita está al día.", "Casita is up to date.");
        return;
      }
      (data.commits || []).forEach(function (item) {
        const li = document.createElement("li");
        li.textContent = item.sha + " — " + item.message;
        updateChanges.appendChild(li);
      });
      updateMessage("Hay una actualización. Revisa los cambios y decide si deseas instalarla.", "An update is available. Review the changes and decide whether to install it.");
      updateApply.hidden = false;
    }).catch(function (error) {
      updateMessage("No se pudo comprobar: " + error.message, "Check failed: " + error.message);
      if (error.message.indexOf("no está autorizado") >= 0 || error.message.indexOf("not authorized") >= 0) updatePairBox.hidden = false;
    }).finally(function () {
      updateInProgress = false;
      updateCheck.disabled = false;
    });
  });

  updateApply.addEventListener("click", function () {
    if (updateInProgress || !window.confirm(updateText("¿Instalar esta actualización y reiniciar Casita? La aplicación podría no estar disponible brevemente.", "Install this update and restart Casita? The app may be briefly unavailable."))) return;
    updateInProgress = true;
    updateApply.disabled = true;
    updateCheck.disabled = true;
    updateMessage("Instalación solicitada. Casita se reiniciará…", "Installation requested. Casita will restart…");
    fetch("/api/update/apply", { method: "POST" }).then(parseResponse).then(function () {
      updateMessage("Actualización en proceso. Espera unos segundos y vuelve a cargar Casita.", "Update in progress. Wait a few seconds, then reload Casita.");
      window.setTimeout(function () { location.reload(); }, 8000);
    }).catch(function (error) {
      updateMessage("No se pudo iniciar la actualización: " + error.message, "Could not start update: " + error.message);
      updateApply.disabled = false;
      updateCheck.disabled = false;
      updateInProgress = false;
    });
  });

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
