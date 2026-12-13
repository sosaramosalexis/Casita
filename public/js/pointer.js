/* The Magic-Remote firefly. On a TV this replaces the tiny arrow with a
   glowing light that follows the pointer and gets bigger over buttons. */

export function initPointer() {
  const el = document.getElementById("firefly");
  if (!el) return;

  const core = el.querySelector(".core");
  const trails = [el.querySelector(".t1"), el.querySelector(".t2"), el.querySelector(".t3"), el.querySelector(".t4")];
  const fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!fine) return;

  document.body.classList.add("custom-cursor");

  let tx = window.innerWidth / 2;
  let ty = window.innerHeight / 2;
  let x = tx;
  let y = ty;
  const history = [];

  window.addEventListener("pointermove", function (e) {
    tx = e.clientX;
    ty = e.clientY;
    if (e.pointerType === "touch") el.style.display = "none";
    else el.style.display = "";
  }, { passive: true });

  window.addEventListener("pointerdown", function () {
    core.style.transform = "translate3d(-50%,-50%,0) scale(0.7)";
    setTimeout(function () { core.style.transform = "translate3d(-50%,-50%,0) scale(1)"; }, 120);
  }, { passive: true });

  let hotEl = null;
  function highlight(target) {
    const hot = target && target.closest ? target.closest("button, a, .portal, .key, .count-animal, .slot.got") : null;
    if (hot === hotEl) return;
    if (hotEl) hotEl.classList.remove("is-hot");
    hotEl = hot;
    if (hot) {
      hot.classList.add("is-hot");
      core.classList.add("hot");
    } else {
      core.classList.remove("hot");
    }
  }

  window.addEventListener("pointerover", function (e) { highlight(e.target); }, { passive: true });
  window.addEventListener("pointerout", function (e) {
    if (!e.relatedTarget) highlight(null);
  }, { passive: true });

  function frame() {
    x += (tx - x) * 0.55;
    y += (ty - y) * 0.55;
    history.push([x, y]);
    if (history.length > 26) history.shift();

    core.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    for (let i = 0; i < trails.length; i++) {
      const p = history[Math.max(0, history.length - 1 - (i + 1) * 4)] || [x, y];
      trails[i].style.transform = "translate3d(" + p[0] + "px," + p[1] + "px,0)";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
