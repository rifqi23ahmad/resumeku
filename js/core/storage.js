function safeStorage() {
  try {
    const probe = "__resumeku_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

export function createLocalStorageRepository(key, backend = safeStorage()) {
  return {
    get available() {
      return backend !== null;
    },

    load() {
      if (!backend) return null;
      let raw = null;
      try {
        raw = backend.getItem(key);
      } catch (error) {
        return null;
      }
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (error) {
        return null;
      }
    },

    save(data) {
      if (!backend) return false;
      try {
        backend.setItem(key, JSON.stringify(data));
        return true;
      } catch (error) {
        return false;
      }
    },

    clear() {
      if (!backend) return false;
      try {
        backend.removeItem(key);
        return true;
      } catch (error) {
        return false;
      }
    }
  };
}
