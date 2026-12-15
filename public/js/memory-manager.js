/* Casita Memory Manager — adapts optional work to the device, never blocks play. */

import * as assets from "./asset-manager.js";

let profile = null;
let lastCleanupAt = 0;

function detectProfile() {
  const nav = navigator;
  const memory = Number(nav.deviceMemory) || 0;
  const cores = Number(nav.hardwareConcurrency) || 0;
  const tv = /web0s|webos|smart-tv|netcast|hbbtv/i.test(nav.userAgent || "") || /^\/tv\/?$/.test(location.pathname) || /(?:^|[?&])mode=tv(?:&|$)/.test(location.search) || /(?:^|[?&])tv=1(?:&|$)/.test(location.search);
  const constrained = Boolean(nav.connection && nav.connection.saveData) ||
    (memory > 0 && memory <= 2) || (cores > 0 && cores <= 4) || tv;

  return {
    mode: constrained ? "conservative" : (memory >= 8 && cores >= 8 ? "aggressive" : "balanced"),
    deviceMemoryGB: memory || null,
    logicalCores: cores || null,
    isTV: tv
  };
}

function applyPressure(reason) {
  const now = Date.now();
  if (now - lastCleanupAt < 1500) return;
  lastCleanupAt = now;

  // Release only our retained preload references. Visible DOM images and
  // the browser's own HTTP cache remain under the browser's control.
  const keep = profile && profile.mode === "aggressive" ? 8 : 3;
  assets.releasePreparedImages(keep);
  window.dispatchEvent(new CustomEvent("casita:memory-cleanup", {
    detail: { reason: reason || "manual", retainedImages: assets.imageStatus().prepared }
  }));
}

export const memoryManager = {
  start() {
    if (profile) return this.snapshot();
    profile = detectProfile();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) applyPressure("hidden");
    });
    window.addEventListener("pagehide", function () { applyPressure("pagehide"); });
    window.addEventListener("casita:memory-pressure", function () { applyPressure("reported"); });
    return this.snapshot();
  },

  mode() {
    if (!profile) this.start();
    return profile.mode;
  },

  cleanup(reason) {
    if (!profile) this.start();
    applyPressure(reason);
  },

  snapshot() {
    if (!profile) profile = detectProfile();
    return Object.assign({}, profile, {
      preparedImages: assets.imageStatus().prepared,
      performanceMemory: (typeof performance !== "undefined" && performance.memory) ? {
        usedJSHeapSize: performance.memory.usedJSHeapSize,
        totalJSHeapSize: performance.memory.totalJSHeapSize,
        jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
      } : null
    });
  }
};
