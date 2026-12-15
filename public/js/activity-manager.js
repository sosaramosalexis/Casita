/* Casita Activity Manager — tracks activity flow without owning game logic. */

const history = [];
let current = "";
let recommendations = [];
let lastChangeAt = 0;

function normalize(route) {
  return String(route || "").split("?")[0] || "";
}

export const activityManager = {
  enter(route) {
    const next = normalize(route);
    if (current && current !== next) {
      history.push({ route: current, at: Date.now() });
      if (history.length > 12) history.shift();
    }
    current = next;
    lastChangeAt = Date.now();
    window.dispatchEvent(new CustomEvent("casita:activity-change", {
      detail: { route: current, previous: history.length ? history[history.length - 1].route : "" }
    }));
    return current;
  },

  setRecommendations(routes) {
    recommendations = Array.from(new Set((routes || []).map(normalize).filter(Boolean)));
    return recommendations.slice();
  },

  next() {
    return recommendations[0] || "";
  },

  recent() {
    return history.slice();
  },

  snapshot() {
    return {
      current,
      recommendations: recommendations.slice(),
      historyLength: history.length,
      timeOnActivityMs: current ? Math.max(0, Date.now() - lastChangeAt) : 0
    };
  }
};
