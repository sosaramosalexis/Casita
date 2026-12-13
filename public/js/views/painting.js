/* Free drawing canvas with simple, remote-friendly painting tools. */

import { t } from "../content.js";

const COLORS = ["#e64b3c", "#f28c28", "#f5c542", "#51a85a", "#3186c8", "#7655ad", "#e477a1", "#302b28"];

export function painting(app, options) {
  let disposed = false;
  let tool = "crayon";
  let color = COLORS[0];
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
      '<div class="paint-tools">' +
        '<button class="paint-tool on" data-tool="crayon" aria-label="' + t("Crayón", "Crayon") + '" title="' + t("Crayón", "Crayon") + '"><span aria-hidden="true">🖍️</span><small>' + t("Crayón", "Crayon") + '</small></button>' +
        '<button class="paint-tool" data-tool="brush" aria-label="' + t("Pincel", "Brush") + '" title="' + t("Pincel", "Brush") + '"><span aria-hidden="true">🖌️</span><small>' + t("Pincel", "Brush") + '</small></button>' +
        '<button class="paint-tool" data-tool="bucket" aria-label="' + t("Balde de pintura", "Paint bucket") + '" title="' + t("Balde de pintura", "Paint bucket") + '"><span aria-hidden="true">🪣</span><small>' + t("Rellenar", "Fill") + '</small></button>' +
      '</div>' +
      '<div class="paint-colors" role="group" aria-label="' + t("Colores", "Colors") + '">' +
        COLORS.map(function (c, i) {
          return '<button class="paint-color' + (i === 0 ? " on" : "") + '" data-color="' + c + '" style="--swatch:' + c + '" aria-label="' + t("Color", "Color") + " " + (i + 1) + '" aria-pressed="' + (i === 0) + '"></button>';
        }).join("") +
      '</div>' +
      '<div class="paint-actions">' +
        '<button class="paint-action" data-action="home" aria-label="' + t("Volver", "Back") + '" title="' + t("Volver", "Back") + '">← <span>' + t("Volver", "Back") + '</span></button>' +
        '<button class="paint-action" data-action="undo" aria-label="' + t("Deshacer", "Undo") + '" title="' + t("Deshacer", "Undo") + '">↶ <span>' + t("Deshacer", "Undo") + '</span></button>' +
        '<button class="paint-action clear" data-action="clear" aria-label="' + t("Limpiar dibujo", "Clear drawing") + '" title="' + t("Limpiar dibujo", "Clear drawing") + '">⌫ <span>' + t("Limpiar", "Clear") + '</span></button>' +
      '</div>' +
      '<div class="paint-status" id="paintStatus">' + t("¡A pintar!", "Let’s paint!") + '</div>' +
    '</div>' +
    '<div class="paint-paper" id="paintPaper"><canvas id="paintCanvas" aria-label="' + t("Lienzo para dibujar", "Drawing canvas") + '"></canvas></div>';
  app.appendChild(el);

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
      el.querySelectorAll(".paint-tool").forEach(function (button) {
        button.classList.toggle("on", button === toolButton);
      });
      setStatus(tool === "bucket" ? t("Toca un espacio para rellenarlo", "Tap an area to fill it") : t("¡A pintar!", "Let’s paint!"));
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
    if (action.dataset.action === "home") {
      location.hash = "";
      return;
    }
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
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      el.querySelector(".paint-toolbar").removeEventListener("click", onToolbarClick);
    },
  };
}
