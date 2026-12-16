export function createStatusView(node) {
  let timer = null;

  return {
    set(message, options = {}) {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      node.textContent = message || "";
      node.dataset.tone = options.tone || "info";
      if (options.clearAfter) {
        timer = setTimeout(() => {
          node.textContent = "";
          timer = null;
        }, options.clearAfter);
      }
    },

    clear() {
      this.set("");
    }
  };
}
