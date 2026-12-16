import { renderResume } from "../domain/resume.js";

export function createPreviewView(node) {
  let lastMarkup = "";

  return {
    render(resume) {
      const view = renderResume(resume);
      if (view.html === lastMarkup && node.className === view.className) return;
      lastMarkup = view.html;
      node.className = view.className;
      node.innerHTML = view.html;
    },

    get templateId() {
      return (node.className.match(/tpl-([a-z]+)/) || [])[1] || "harvard";
    }
  };
}
