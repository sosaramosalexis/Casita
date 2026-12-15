/* Casita Transition Manager — coordinates lightweight, non-blocking route changes. */

let sequence = 0;
let activeStartedAt = 0;
let lastDuration = 0;

export const transitionManager = {
  run(render, route) {
    const id = ++sequence;
    const started = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    activeStartedAt = started;

    // No artificial loading screen or delay: the existing activity renders
    // immediately. The class is a hook for subtle CSS continuity effects.
    document.body.classList.add("casita-transitioning");
    document.body.dataset.casitaRoute = String(route || "").split("?")[0] || "home";

    try {
      render();
    } finally {
      const finish = function () {
        if (id !== sequence) return;
        document.body.classList.remove("casita-transitioning");
        const ended = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        lastDuration = Math.max(0, ended - started);
        window.dispatchEvent(new CustomEvent("casita:transition-complete", {
          detail: { route: document.body.dataset.casitaRoute, durationMs: lastDuration }
        }));
      };
      if (typeof window.requestAnimationFrame === "function") {
        window.requestAnimationFrame(finish);
      } else {
        window.setTimeout(finish, 0);
      }
    }
  },

  snapshot() {
    return { sequence, active: activeStartedAt > 0 && document.body.classList.contains("casita-transitioning"), lastDurationMs: lastDuration };
  }
};
