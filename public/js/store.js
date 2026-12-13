/* Tiny local settings + sticker collection. Nothing leaves the machine. */

const KEY = "casita.v1";
const defaults = { lang: "es", stickers: [], volume: 0.9, tv: false };

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return Object.assign({}, defaults, raw);
  } catch (e) {
    return Object.assign({}, defaults);
  }
}

function write(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  return state;
}

export const store = {
  get: read,
  set: function (patch) { return write(Object.assign(read(), patch)); },

  lang: function () { return read().lang || "es"; },
  setLang: function (v) { write(Object.assign(read(), { lang: v })); },

  volume: function () { return typeof read().volume === "number" ? read().volume : 0.9; },
  setVolume: function (v) { write(Object.assign(read(), { volume: v })); },

  stickers: function () { return read().stickers || []; },
  hasSticker: function (id) { return (read().stickers || []).indexOf(id) !== -1; },
  addSticker: function (id) {
    const s = read();
    const list = s.stickers || [];
    if (list.indexOf(id) !== -1) return false;
    list.push(id);
    write(Object.assign(s, { stickers: list }));
    return true;
  },
  stickerCount: function () { return (read().stickers || []).length; },
  clearStickers: function () { write(Object.assign(read(), { stickers: [] })); },
};
