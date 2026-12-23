/* LocalStorage: o'yin holatini saqlash va tiklash */
window.CheckersStorage = (function () {
  const KEY = 'shashka_v1';
  return {
    KEY,
    save(state) {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    },
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    clear() {
      try { localStorage.removeItem(KEY); } catch (e) {}
    }
  };
})();
