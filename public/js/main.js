/* Casita — boot, routing and the splash gate. */

import { loadContent, confetti } from "./content.js";
import { store } from "./store.js";
import * as audio from "./audio.js";
import * as assets from "./asset-manager.js";
import { activityManager } from "./activity-manager.js";
import { memoryManager } from "./memory-manager.js";
import { transitionManager } from "./transition-manager.js";

import { home } from "./views/home.js";
import { piano } from "./views/piano.js";
import { counting } from "./views/counting.js";
import { isla } from "./views/isla.js";
import { album } from "./views/album.js";
import { padre } from "./views/padre.js";
import { painting } from "./views/painting.js";
import { rebanio } from "./views/rebanio.js";
import { formas } from "./views/formas.js";
import { colores } from "./views/colores.js";
import { aventuras } from "./views/aventuras.js";
import { animales } from "./views/animales.js";
import { wanted } from "./views/wanted.js";
import { memoryMatch } from "./views/memory.js";

const app = document.getElementById("app");
const shell = document.getElementById("shell");
const splash = document.getElementById("splash");
const startBtn = document.getElementById("startBtn");
const backBtn = document.getElementById("backBtn");
const albumBtn = document.getElementById("albumBtn");
const stickerCountEl = document.getElementById("stickerCount");
const titleEl = document.getElementById("viewTitle");
const subEl = document.getElementById("viewSub");
const langBtns = Array.prototype.slice.call(document.querySelectorAll("#langSwitch button"));

let content = null;
let cleanup = null;
let activeDiscoveryDock = null;
let nestedCanGoBack = false;
let routeHistory = [];
let lastRoute = location.hash;
let skipRouteHistory = false;

const routes = {
  "": { view: home, title: ["La Casita", "La Casita"], sub: ["jugar · aprender · en dos idiomas", "play · learn · in two languages"] },
  "#/piano": { view: function (node, data, params) { return piano(node, data, { world: params.get("world") }); }, title: ["El piano", "The piano"], sub: ["los animales cantan", "the animals sing"] },
  "#/contar": { view: function (node, data, params) { return counting(node, data, { world: params.get("world") }); }, title: ["Contar", "Count"], sub: ["del 1 al 10", "from 1 to 10"] },
  "#/wanted": { view: wanted, title: ["¡Se busca!", "Wanted!"], sub: ["encuentra al animal", "find the animal"] },
  "#/memory": { view: memoryMatch, title: ["Memorión", "Memory Match"], sub: ["encuentra las parejas", "find the matching pairs"] },
  "#/animales": { view: function (node, data, params) { return animales(node, data, { habitat: params.get("habitat") }); }, title: ["Mundo Animal", "Animal World"], sub: ["un ratito tranquilo", "a quiet little visit"] },
  "#/isla": { view: function (node, data, params) { return isla(node, data, { habitat: params.get("habitat") }); }, title: ["Isla Animal", "Animal Island"], sub: ["¡busca y conoce!", "find and meet them!"] },
  "#/rebanio": { view: function (node, data, params) { return rebanio(node, data, { habitat: params.get("habitat") }); }, title: ["¡Reúne a la familia!", "Gather the Herd"], sub: ["cada animal con los suyos", "bring each animal back home"] },
  "#/formas": { view: function (node, data, params) { return formas(node, data, { world: params.get("world") }); }, title: ["Formas", "Shapes"], sub: ["círculos, estrellas y más", "circles, stars and more"] },
  "#/colores": { view: function (node, data, params) { return colores(node, data, { world: params.get("world") }); }, title: ["La canasta de colores", "Color Basket"], sub: ["¡cada cosa en su color!", "everything in its color!"] },
  "#/aventuras": { view: aventuras, title: ["Aventuras", "Adventures"], sub: ["¡elige tu próximo destino!", "choose your next destination!"] },
  "#/pintar": { view: painting, title: ["¡A pintar!", "Let’s Paint!"], sub: ["colores para crear", "colors to create"] },
  "#/album": { view: album, title: ["Mi álbum", "My album"], sub: ["los animales que conoces", "the animals you know"] },
  "#/padre": { view: padre, title: ["Para papá", "For dad"], sub: ["ajustes y contenido", "settings and content"] },
};

function label(pair) {
  return store.lang() === "en" ? pair[1] : pair[0];
}

function syncLang() {
  const lang = store.lang();
  backBtn.setAttribute("aria-label", lang === "en" ? "Back" : "Volver");
  langBtns.forEach(function (b) { b.classList.toggle("on", b.dataset.lang === lang); });
}

function updateStickers() {
  stickerCountEl.textContent = String(store.stickerCount());
}

function render() {
  transitionManager.run(renderNow, location.hash);
}

function renderNow() {
  if (!content) return;
  let currentHash = location.hash;
  if (currentHash.split("?")[0] === "#/pintar" && currentHash.includes("?")) {
    history.replaceState(history.state, "", location.pathname + location.search + "#/pintar");
    currentHash = "#/pintar";
  }
  document.body.classList.toggle("painting-active", currentHash === "#/pintar");
  const hashParts = currentHash.split("?");
  const route = routes[hashParts[0]] || routes[""];
  activityManager.enter(hashParts[0]);
  const params = new URLSearchParams(hashParts[1] || "");

  if (cleanup) { try { cleanup(); } catch (e) { /* ignore */ } cleanup = null; }
  audio.silence();
  app.innerHTML = "";
  activeDiscoveryDock = null;
  app.classList.remove("casita-completion-open");

  titleEl.textContent = label(route.title);
  subEl.textContent = label(route.sub);
  const isHome = !location.hash;
  nestedCanGoBack = false;
  backBtn.hidden = isHome;
  albumBtn.style.visibility = location.hash === "#/album" ? "hidden" : "visible";

  try {
    const r = route.view(app, content, params);
    cleanup = typeof r === "function" ? r : (r && r.cleanup) || null;
  } catch (e) {
    console.error(e);
    app.innerHTML = '<div class="card" style="margin:auto">No se pudo abrir esta pantalla. Revisa la consola.<br><small>' + (e && e.message) + "</small></div>";
  }

  if (location.hash && !["#/album","#/padre"].includes(location.hash.split("?")[0])) mountDiscoveryDock(app, location.hash);
  syncLang();
  updateStickers();
}


function mountDiscoveryDock(root, hash) {
  const route=hash.split("?")[0];
  const query=new URLSearchParams(hash.split("?")[1]||"");
  const habitat=query.get("habitat");
  const world=query.get("world");
  const map={
    "#/animales":[["#/isla","🙈",["¡Te encontré!","Hide and Seek"]],["#/rebanio","🐑",["Reúne a la familia","Gather the Herd"]],["#/piano","🎹",["El piano","The Piano"]]],
    "#/isla":[["#/rebanio","🐑",["Reúne a la familia","Gather the Herd"]],["#/animales","🐾",["Mundo Animal","Animal World"]],["#/colores","🧺",["Canasta de colores","Color Basket"]]],
    "#/rebanio":[["#/isla","🙈",["¡Te encontré!","Hide and Seek"]],["#/animales","🐾",["Mundo Animal","Animal World"]],["#/piano","🎹",["El piano","The Piano"]]],
    "#/formas":[["#/colores","🧺",["Canasta de colores","Color Basket"]],["#/pintar","🎨",["Pintar","Paint"]],["#/animales","🐾",["Mundo Animal","Animal World"]]],
    "#/colores":[["#/formas","⭐",["Formas","Shapes"]],["#/pintar","🎨",["Pintar","Paint"]],["#/isla","🙈",["¡Te encontré!","Hide and Seek"]]],
    "#/pintar":[["#/colores","🧺",["Canasta de colores","Color Basket"]],["#/formas","⭐",["Formas","Shapes"]],["#/animales","🐾",["Mundo Animal","Animal World"]]],
    "#/piano":[["#/contar","🔢",["Contar","Count"]],["#/animales","🐾",["Mundo Animal","Animal World"]],["#/isla","🙈",["¡Te encontré!","Hide and Seek"]]],
    "#/contar":[["#/wanted","🔎",["¡Se busca!","Wanted!"]],["#/piano","🎹",["El piano","The Piano"]],["#/animales","🐾",["Mundo Animal","Animal World"]]],
    "#/wanted":[["#/memory","🃏",["Memorión","Memory Match"]],["#/isla","🙈",["¡Te encontré!","Hide and Seek"]],["#/contar","🔢",["Contar","Count"]]],
    "#/memory":[["#/wanted","🔎",["¡Se busca!","Wanted!"]],["#/isla","🙈",["¡Te encontré!","Hide and Seek"]],["#/animales","🐾",["Mundo Animal","Animal World"]]]
  };
  const choices=(map[route]||[["#/animales","🐾",["Mundo Animal","Animal World"]],["#/formas","⭐",["Formas","Shapes"]],["#/piano","🎹",["El piano","The Piano"]]]).map(function(choice){
    let destination=choice[0];
    if(habitat && /^#\/(animales|isla|rebanio)$/.test(destination)) destination += "?habitat="+encodeURIComponent(habitat);
    else if(world && /^#\/(piano|contar|formas|colores)$/.test(destination)) destination += "?world="+encodeURIComponent(world);
    return [destination,choice[1],choice[2]];
  });
  const dock=document.createElement("aside");dock.className="discovery-dock";
  dock.innerHTML='<div class="discovery-dock-title">'+(store.lang()==="en"?"Try another":"Prueba también")+'</div>'+choices.map(c=>'<button class="discovery-dock-item" data-discovery-go="'+c[0]+'"><span>'+c[1]+'</span><small>'+(store.lang()==="en"?c[2][1]:c[2][0])+'</small></button>').join("")+'<button class="discovery-dock-world" data-discovery-go="">🏡 '+(store.lang()==="en"?"Explore worlds":"Explorar mundos")+'</button>';
  dock.addEventListener("click",e=>{const b=e.target.closest("[data-discovery-go]");if(b)location.hash=b.dataset.discoveryGo});
  activeDiscoveryDock = dock;
  activityManager.setRecommendations(choices.map(function (choice) { return choice[0]; }));
  root.appendChild(dock);
}

/* ---------- events ---------- */

window.addEventListener("casita:activity-complete", function () {
  if (app.querySelector(".casita-completion-menu")) return;
  const lang = store.lang();
  const suggestion = activeDiscoveryDock && activeDiscoveryDock.querySelector(".discovery-dock-item");
  const nextRoute = suggestion ? suggestion.dataset.discoveryGo : "";
  const nextLabel = suggestion ? suggestion.querySelector("small").textContent : (lang === "en" ? "Explore worlds" : "Explorar mundos");
  const nextIcon = suggestion ? suggestion.querySelector("span").textContent : "🏡";
  const overlay = document.createElement("section");
  overlay.className = "casita-completion-menu";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", lang === "en" ? "Choose what to do next" : "Elige qué hacer ahora");
  overlay.innerHTML =
    '<div class="casita-completion-card">' +
      '<h2>' + (lang === "en" ? "Great job!" : "¡Muy bien!") + '</h2>' +
      '<p>' + (lang === "en" ? "What shall we do next?" : "¿Qué hacemos ahora?") + '</p>' +
      '<div class="casita-completion-options">' +
        '<button class="casita-completion-option completion-replay" data-completion-action="again"><span>↻</span><strong>' + (lang === "en" ? "Play again" : "Otra vez") + '</strong><small>' + (lang === "en" ? "Try this game again" : "Jugar de nuevo") + '</small></button>' +
        '<button class="casita-completion-option completion-next" data-completion-action="next"><span>' + nextIcon + '</span><strong>' + nextLabel + '</strong><small>' + (lang === "en" ? "Try another game" : "Probar otro juego") + '</small></button>' +
      '</div>' +
      '<button class="casita-completion-home" data-completion-action="home">🏡 ' + (lang === "en" ? "Explore worlds" : "Explorar mundos") + '</button>' +
    '</div>';
  overlay.addEventListener("click", function (event) {
    const button = event.target.closest("[data-completion-action]");
    if (!button) return;
    const action = button.dataset.completionAction;
    if (action === "again") {
      overlay.remove();
      app.classList.remove("casita-completion-open");
      render();
    } else if (action === "next") {
      location.hash = nextRoute;
    } else if (action === "home") {
      location.hash = "";
    }
  });
  app.classList.add("casita-completion-open");
  if (activeDiscoveryDock) activeDiscoveryDock.hidden = true;
  app.appendChild(overlay);
  const replay = overlay.querySelector('[data-completion-action="again"]');
  if (replay) replay.focus({ preventScroll: true });
});
window.addEventListener("casita:navigation-state", function (event) {
  nestedCanGoBack = Boolean(event.detail && event.detail.canGoBack);
  if (!location.hash) backBtn.hidden = !nestedCanGoBack;
});
window.addEventListener("hashchange", function () {
  const nextRoute = location.hash;
  if (!skipRouteHistory && nextRoute !== lastRoute) {
    if (lastRoute) routeHistory.push(lastRoute);
    if (routeHistory.length > 30) routeHistory.shift();
  }
  skipRouteHistory = false;
  lastRoute = nextRoute;
  render();
});
window.addEventListener("casita:lang", function () { syncLang(); render(); });
window.addEventListener("casita:stickers", updateStickers);
window.addEventListener("casita:confetti", confetti);

langBtns.forEach(function (b) {
  b.addEventListener("click", function () {
    if (store.lang() === b.dataset.lang) return;
    store.setLang(b.dataset.lang);
    window.dispatchEvent(new CustomEvent("casita:lang"));
  });
});

backBtn.addEventListener("click", function () {
  const detail = { handled: false };
  window.dispatchEvent(new CustomEvent("casita:navigate-back", { detail }));
  if (detail.handled) return;
  const previous = routeHistory.pop();
  skipRouteHistory = true;
  location.hash = previous || "";
});
albumBtn.addEventListener("click", function () {
  location.hash = location.hash === "#/album" ? "" : "#/album";
});

/* The parent page is hold-to-open so a toddler can't wander in. A plain
   click (mouse) or Enter (keyboard, detail === 0) is not enough. */
const dadLink = document.querySelector(".dad-link");
let dadTimer = null;
function cancelDad() {
  if (dadTimer) { clearTimeout(dadTimer); dadTimer = null; }
  dadLink.classList.remove("arming");
}
dadLink.addEventListener("pointerdown", function (e) {
  if (e.button && e.button !== 0) return;
  cancelDad();
  dadLink.classList.add("arming");
  dadTimer = setTimeout(function () {
    dadTimer = null;
    dadLink.classList.remove("arming");
    location.hash = "#/padre";
  }, 1100);
});
["pointerup", "pointerleave", "pointercancel"].forEach(function (type) {
  dadLink.addEventListener(type, cancelDad);
});
dadLink.addEventListener("click", function (e) {
  /* keyboard activation still works; pointer users must hold */
  if (e.detail !== 0) e.preventDefault();
});

syncLang();
updateStickers();

// Select a safe resource budget before background preparation begins.
const memoryProfile = memoryManager.start();
assets.setBudget(memoryProfile.mode);

// Read-only diagnostics for local TV testing; no data is sent off-device.
window.casitaRuntime = Object.freeze({
  snapshot: function () {
    return {
      activity: activityManager.snapshot(),
      memory: memoryManager.snapshot(),
      assets: assets.imageStatus(),
      transition: transitionManager.snapshot()
    };
  },
  cleanup: function () { memoryManager.cleanup("manual"); }
});

const isTV = /web0s|webos|smart-tv|netcast|hbbtv/i.test(navigator.userAgent) ||
  /^\/tv\/?$/.test(location.pathname) ||
  /(?:^|[?&])mode=tv(?:&|$)/.test(location.search) ||
  /(?:^|[?&])tv=1(?:&|$)/.test(location.search);
if (isTV) document.body.classList.add("tv");

// Keep the app shell current while caching large local media for repeat visits.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js").catch(function (error) {
      console.warn("Casita offline cache unavailable:", error);
    });
  }, { once: true });
}

function bundledAudioIds(data) {
  return fetch("api/audio-manifest", { cache: "no-cache" })
    .then(function (res) { return res.ok ? res.json() : { files: [] }; })
    .then(function (manifest) {
      const have = new Set((manifest.files || []).map(function (file) {
        return file.replace(/\.[^.]+$/, "");
      }));
      return data.animals.map(function (a) { return a.id; }).filter(function (id) {
        return have.has(id);
      });
    })
    .catch(function () {
      // Older server without the manifest: try every bundled name.
      return data.animals.map(function (a) { return a.id; });
    });
}

/* ---------- splash ---------- */

let startRequested = false;
function startApp() {
  if (startRequested) return;
  startRequested = true;
  startBtn.disabled = true;
  const loader = document.querySelector(".loader");
  const loaderText = loader.querySelector("span");
  loader.hidden = false;

  function go() {
    splash.classList.add("hide");
    shell.hidden = false;
    render();
    setTimeout(function () { if (splash.parentNode) splash.remove(); }, 750);
  }

  // The playroom is data-independent. Enter it now so a failed or slow
  // animals.json request can never strand the user on the start screen.
  content = content || { animals: [], byId: {} };
  go();
  audio.setVolume(store.volume());
  // TV browsers may reject Web Audio initialization. Keep that from aborting
  // the start transition; the interface still works without sound.
  try { audio.unlock(); } catch (e) { console.warn("audio unlock failed", e); }
  loadContent()
    .then(function (data) {
      content = data;
      render();
      // Give the first animal images priority; audio follows with a lower
      // concurrency limit so an older TV browser is not flooded at once.
      assets.preloadAnimalImages(data.animals)
        .then(function () { return bundledAudioIds(data); })
        .then(function (ids) {
          return audio.preload(ids, function (p) {
            loaderText.textContent = "Cargando… " + Math.round(p * 100) + "%";
          });
        })
        .catch(function (e) { console.warn("Casita background preload failed", e); });
    })
    .catch(function (e) {
      console.error("content load failed", e);
      content = content || { animals: [], byId: {} };
      app.innerHTML = '<div class="card" role="alert" style="margin:auto">No se pudo cargar el contenido. Recarga la página / Could not load game content. Reload the page.</div>';
    });
}
startBtn.addEventListener("pointerdown", startApp);
startBtn.addEventListener("click", startApp);
