/* Free drawing canvas with simple, remote-friendly painting tools. */

import { t } from "../content.js";

const COLORS = ["#e64b3c", "#f28c28", "#f5c542", "#51a85a", "#3186c8", "#7655ad", "#e477a1", "#302b28"];

export function painting(app, content, options) {
  let disposed = false;
  let tool = "crayon";
  let color = COLORS[0];
  let selectedAnimal = null;
  const stampImages = new Map();
  let drawing = false;
  let last = null;
  let resizeObserver = null;
  let clearTimer = null;
  const history = [];
  const historyLimit = 5;

  const el = document.createElement("section");
  el.className = "view painting-view";
  if (options && options.world === "garden") el.classList.add("world-garden-active");
  el.innerHTML =
    '<div class="paint-toolbar" role="toolbar" aria-label="' + t("Herramientas de pintura", "Painting tools") + '">' +
      '<details class="paint-menu-group"><summary>🖍️ <span>' + t("Herramientas", "Tools") + '</span></summary><div class="paint-menu-panel"><div class="paint-tools">'
        '<button class="paint-tool on" data-tool="crayon" aria-label="' + t("Crayón", "Crayon") + '" title="' + t("Crayón", "Crayon") + '"><span aria-hidden="true">🖍️</span><small>' + t("Crayón", "Crayon") + '</small></button>' +
        '<button class="paint-tool" data-tool="brush" aria-label="' + t("Pincel", "Brush") + '" title="' + t("Pincel", "Brush") + '"><span aria-hidden="true">🖌️</span><small>' + t("Pincel", "Brush") + '</small></button>' +
        '<button class="paint-tool" data-tool="bucket" aria-label="' + t("Balde de pintura", "Paint bucket") + '" title="' + t("Balde de pintura", "Paint bucket") + '"><span aria-hidden="true">🪣</span><small>' + t("Rellenar", "Fill") + '</small></button>' +
      '<button class="paint-tool" data-tool="stamp" aria-label="' + t("Stickers", "Stickers") + '" title="' + t("Stickers", "Stickers") + '"><span aria-hidden="true">🐾</span><small>' + t("Stickers", "Stickers") + '</small></button>' +
      '</div></div></details>' +
      '<details class="paint-menu-group"><summary>🎨 <span>' + t("Colores", "Colors") + '</span></summary><div class="paint-menu-panel"><div class="paint-colors" role="group" aria-label="' + t("Colores", "Colors") + '">' +
        COLORS.map(function (c, i) {
          return '<button class="paint-color' + (i === 0 ? " on" : "") + '" data-color="' + c + '" style="--swatch:' + c + '" aria-label="' + t("Color", "Color") + " " + (i + 1) + '" aria-pressed="' + (i === 0) + '"></button>';
        }).join("") +
      '</div></div></details>' +
      '<div class="paint-actions">' +
        '<button class="paint-action" data-action="undo" aria-label="' + t("Deshacer", "Undo") + '" title="' + t("Deshacer", "Undo") + '">↶ <span>' + t("Deshacer", "Undo") + '</span></button>' +
        '<button class="paint-action clear" data-action="clear" aria-label="' + t("Limpiar dibujo", "Clear drawing") + '" title="' + t("Limpiar dibujo", "Clear drawing") + '">⌫ <span>' + t("Limpiar", "Clear") + '</span></button>' +
      '</div>' +
      '<details class="paint-menu-group paint-sticker-menu"><summary>🐾 <span>' + t("Stickers", "Stickers") + '</span></summary><div class="paint-menu-panel"><div class="paint-stamps" role="group" aria-label="' + t("Stickers de animales", "Animal stickers") + '">' +
        (Array.isArray(content && content.animals) ? content.animals : []).map(function (animal) {
          return '<button class="paint-stamp" type="button" data-stamp="' + animal.id + '" aria-label="' + (animal.es || animal.id) + '" title="' + (animal.es || animal.id) + '"><img src="img/animals/' + animal.id + '" alt="" loading="lazy" decoding="async"></button>';
        }).join("") +
      '</div></div></details>' +
      '<div class="paint-status" id="paintStatus" aria-live="polite"></div>' +
    '</div>' +
    '<div class="paint-paper" id="paintPaper"><canvas id="paintCanvas" aria-label="' + t("Lienzo para dibujar", "Drawing canvas") + '"></canvas></div>';
  app.appendChild(el);
  const topbar = document.getElementById("topbar");
  const toolbar = el.querySelector(".paint-toolbar");
  if (topbar && toolbar) topbar.appendChild(toolbar);

  const canvas = el.querySelector("#paintCanvas");
  const paper = el.querySelector("#paintPaper");
  const status = el.querySelector("#paintStatus");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  function saveUndo() {
    try {
      history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (history.length > historyLimit) history.shift();
    } catch (e) { /* Keep drawing available if a device limits canvas memory. */ }
  }

  function resizeCanvas() {
    if (disposed) return;
    const rect = paper.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const previous = document.createElement("canvas");
    previous.width = canvas.width;
    previous.height = canvas.height;
    if (previous.width && previous.height) previous.getContext("2d").drawImage(canvas, 0, 0);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1200000 / (rect.width * rect.height)));
    const width = Math.max(1, Math.round(rect.width * ratio));
    const height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(0, 0, width, height);
    if (previous.width && previous.height) ctx.drawImage(previous, 0, 0, width, height);
    history.length = 0;
  }

  function pointFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * canvas.width / rect.width,
      y: (e.clientY - rect.top) * canvas.height / rect.height,
      scale: canvas.width / rect.width,
    };
  }

  function drawStamp(point) {
    if (!selectedAnimal) return;
    let img = stampImages.get(selectedAnimal.id);
    if (!img) {
      img = new Image();
      img.src = "img/animals/" + selectedAnimal.id;
      stampImages.set(selectedAnimal.id, img);
    }
    if (!img.complete || !img.naturalWidth) {
      img.onload = function () { if (!disposed && tool === "stamp") drawStamp(point); };
      setStatus(t("Preparando sticker…", "Loading sticker…"));
      return;
    }
    const size = Math.min(canvas.width, canvas.height) * 0.19;
    const ratio = img.naturalWidth / img.naturalHeight || 1;
    const width = ratio >= 1 ? size : size * ratio;
    const height = ratio >= 1 ? size / ratio : size;
    ctx.drawImage(img, point.x - width / 2, point.y - height / 2, width, height);
    setStatus(t("¡Sticker añadido!", "Sticker added!"));
  }

  function drawSegment(from, to) {
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = (tool === "brush" ? 25 : 18) * to.scale;
    ctx.globalAlpha = tool === "crayon" ? 0.72 : 1;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();
  }

  function fillAt(point) {
    const width = canvas.width;
    const height = canvas.height;
    const image = ctx.getImageData(0, 0, width, height);
    const pixels = image.data;
    const x = Math.max(0, Math.min(width - 1, Math.floor(point.x)));
    const y = Math.max(0, Math.min(height - 1, Math.floor(point.y)));
    const seed = (y * width + x) * 4;
    const targetR = pixels[seed];
    const targetG = pixels[seed + 1];
    const targetB = pixels[seed + 2];
    const targetA = pixels[seed + 3];
    const visited = new Uint8Array(width * height);
    const replacement = color.match(/[\da-f]{2}/gi).map(function (v) { return parseInt(v, 16); });
    if (targetR === replacement[0] && targetG === replacement[1] && targetB === replacement[2] && targetA === 255) return;

    const tolerance = 26;
    const matches = function (pixel, index) {
      if (visited[pixel]) return false;
      return Math.abs(pixels[index] - targetR) <= tolerance &&
        Math.abs(pixels[index + 1] - targetG) <= tolerance &&
        Math.abs(pixels[index + 2] - targetB) <= tolerance &&
        Math.abs(pixels[index + 3] - targetA) <= tolerance;
    };
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;
    queue[tail++] = y * width + x;
    visited[y * width + x] = 1;
    pixels[seed] = replacement[0];
    pixels[seed + 1] = replacement[1];
    pixels[seed + 2] = replacement[2];
    pixels[seed + 3] = 255;

    function addPixel(next) {
      const index = next * 4;
      if (!matches(next, index)) return;
      visited[next] = 1;
      pixels[index] = replacement[0];
      pixels[index + 1] = replacement[1];
      pixels[index + 2] = replacement[2];
      pixels[index + 3] = 255;
      queue[tail++] = next;
    }

    while (head < tail) {
      const current = queue[head++];
      const cx = current % width;
      const cy = (current - cx) / width;
      if (cx > 0) addPixel(current - 1);
      if (cx + 1 < width) addPixel(current + 1);
      if (cy > 0) addPixel(current - width);
      if (cy + 1 < height) addPixel(current + width);
    }
    ctx.putImageData(image, 0, 0);
  }

  function setStatus(text) { status.textContent = text; }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const point = pointFromEvent(e);
    saveUndo();
    if (tool === "stamp") {
      drawStamp(point);
      return;
    }
    if (tool === "bucket") {
      fillAt(point);
      setStatus(t("¡Qué bonito!", "Nice and colorful!"));
      return;
    }
    drawing = true;
    last = point;
    canvas.setPointerCapture(e.pointerId);
    drawSegment(point, point);
  }

  function onPointerMove(e) {
    if (!drawing || !last) return;
    const point = pointFromEvent(e);
    drawSegment(last, point);
    last = point;
  }

  function onPointerUp() { drawing = false; last = null; }

  function onToolbarClick(e) {
    const toolButton = e.target.closest("[data-tool]");
    if (toolButton) {
      tool = toolButton.dataset.tool;
      el.classList.toggle("stamps-open", tool === "stamp");
      el.querySelectorAll(".paint-stamp").forEach(function (button) { button.classList.remove("on"); });
      el.querySelectorAll(".paint-tool").forEach(function (button) {
        button.classList.toggle("on", button === toolButton);
      });
      setStatus(tool === "bucket" ? t("Toca un espacio para rellenarlo", "Tap an area to fill it") : tool === "stamp" ? t("Elige un animal y toca el lienzo", "Choose an animal and tap the canvas") : t("¡A pintar!", "Let’s paint!"));
      return;
    }
    const stampButton = e.target.closest("[data-stamp]");
    if (stampButton) {
      const animals = Array.isArray(content && content.animals) ? content.animals : [];
      selectedAnimal = animals.find(function (animal) { return animal.id === stampButton.dataset.stamp; }) || null;
      tool = "stamp";
      el.classList.add("stamps-open");
      el.querySelectorAll(".paint-tool").forEach(function (button) { button.classList.toggle("on", button.dataset.tool === "stamp"); });
      el.querySelectorAll(".paint-stamp").forEach(function (button) { button.classList.toggle("on", button === stampButton); });
      setStatus(t("Toca el lienzo para poner el sticker", "Tap the canvas to place the sticker"));
      return;
    }
    const colorButton = e.target.closest("[data-color]");
    if (colorButton) {
      color = colorButton.dataset.color;
      el.querySelectorAll(".paint-color").forEach(function (button) {
        const active = button === colorButton;
        button.classList.toggle("on", active);
        button.setAttribute("aria-pressed", String(active));
      });
      if (tool === "bucket") setStatus(t("Toca un espacio para rellenarlo", "Tap an area to fill it"));
      return;
    }
    const action = e.target.closest("[data-action]");
    if (!action) return;
    if (action.dataset.action === "undo") {
      const previous = history.pop();
      if (previous) ctx.putImageData(previous, 0, 0);
      setStatus(previous ? t("¡Deshecho!", "Undone!") : t("Todavía no hay nada que deshacer", "Nothing to undo yet"));
      return;
    }
    if (action.dataset.action === "clear") {
      if (action.dataset.confirm === "yes") {
        if (clearTimer) clearTimeout(clearTimer);
        clearTimer = null;
        action.dataset.confirm = "";
        action.querySelector("span").textContent = t("Limpiar", "Clear");
        saveUndo();
        ctx.fillStyle = "#fffdf7";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setStatus(t("¡Lienzo nuevo!", "Fresh canvas!"));
      } else {
        action.dataset.confirm = "yes";
        action.querySelector("span").textContent = t("¿Seguro?", "Clear it?");
        if (clearTimer) clearTimeout(clearTimer);
        clearTimer = setTimeout(function () {
          clearTimer = null;
          if (!disposed) {
            action.dataset.confirm = "";
            action.querySelector("span").textContent = t("Limpiar", "Clear");
          }
        }, 2500);
      }
    }
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  el.querySelector(".paint-toolbar").addEventListener("click", onToolbarClick);
  resizeCanvas();
  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(paper);
  } else window.addEventListener("resize", resizeCanvas);

  return {
    cleanup: function () {
      disposed = true;
      if (clearTimer) clearTimeout(clearTimer);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", resizeCanvas);
      if (toolbar && toolbar.parentNode) toolbar.remove();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      el.querySelector(".paint-toolbar").removeEventListener("click", onToolbarClick);
    },
  };
}
