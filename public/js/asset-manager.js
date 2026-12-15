/* Casita Asset Manager — prepare TV artwork without blocking the interface. */
const decodedImages = new Map();
const MAX_IMAGE_LOADS = 3;
const FIRST_WAVE = 8;

function idle(callback) {
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(callback, { timeout: 1800 });
  } else {
    window.setTimeout(callback, 120);
  }
}

function decodeImage(id) {
  const key = "img/animals/" + encodeURIComponent(id);
  if (decodedImages.has(key)) return decodedImages.get(key).promise;
  const image = new Image();
  image.decoding = "async";
  image.loading = "eager";
  image.fetchPriority = "low";
  const task = new Promise(function (resolve) {
    image.onload = function () { resolve(true); };
    image.onerror = function () { resolve(false); };
    image.src = key;
    if (typeof image.decode === "function") {
      image.decode().then(function () { resolve(true); }).catch(function () {
        // Older TV engines may not implement decode consistently; onload remains the fallback.
      });
    }
  });
  // Retain the decoded Image object for the lifetime of the page. This keeps
  // prepared artwork available instead of only retaining its completion promise.
  decodedImages.set(key, { image: image, promise: task });
  return task;
}

async function loadBatch(ids) {
  let cursor = 0;
  async function worker() {
    while (cursor < ids.length) {
      const id = ids[cursor++];
      await decodeImage(id);
    }
  }
  const workers = [];
  for (let i = 0; i < Math.min(MAX_IMAGE_LOADS, ids.length); i++) workers.push(worker());
  await Promise.all(workers);
}

/**
 * Load a small first wave before audio work begins. Remaining animal art is
 * scheduled during idle time so it does not compete with the first screen.
 */
export async function preloadAnimalImages(animals) {
  const ids = Array.from(new Set((animals || []).map(function (animal) { return animal.id; }).filter(Boolean)));
  if (!ids.length) return;
  await loadBatch(ids.slice(0, FIRST_WAVE));
  const remaining = ids.slice(FIRST_WAVE);
  if (remaining.length) {
    idle(function () {
      loadBatch(remaining).catch(function (error) {
        console.warn("Casita image preload failed:", error);
      });
    });
  }
}

export function imageStatus() {
  return { prepared: decodedImages.size };
}
