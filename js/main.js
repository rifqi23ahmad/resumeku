import { byId } from "./core/dom.js";
import { createLocalStorageRepository } from "./core/storage.js";
import { createFormView } from "./ui/form-view.js";
import { createEntryList } from "./ui/entry-list.js";
import { createPreviewView } from "./ui/preview-view.js";
import { createStatusView } from "./ui/status-view.js";
import { emptyResume, hasContent, normalizeResume } from "./domain/resume.js";
import { sampleResume } from "./data/sample.js";
import { exportHtmlFile } from "./io/export-html.js";

const STORAGE_KEY = "resumeku.cv.v1";
const AUTOSAVE_DELAY = 250;

export function createApp(doc = document) {
  const form = doc.getElementById("cv-form");
  const previewNode = doc.getElementById("cv-preview");
  const statusNode = doc.getElementById("status");
  const expContainer = doc.getElementById("exp-list");
  const eduContainer = doc.getElementById("edu-list");

  if (!form || !previewNode || !statusNode || !expContainer || !eduContainer) return null;

  const repository = createLocalStorageRepository(STORAGE_KEY);
  const entryLists = {
    exp: createEntryList("exp", expContainer),
    edu: createEntryList("edu", eduContainer)
  };
  const formView = createFormView(form, entryLists);
  const preview = createPreviewView(previewNode);
  const status = createStatusView(statusNode);

  let autosaveTimer = null;

  function currentResume() {
    return formView.read();
  }

  function paint() {
    const resume = currentResume();
    preview.render(resume);
    return resume;
  }

  function persist() {
    const resume = currentResume();
    const ok = repository.save(resume);
    if (!ok && repository.available) {
      status.set("Penyimpanan browser penuh. Unduh PDF dulu sebelum menutup halaman.", { tone: "warn" });
    }
    return ok;
  }

  function scheduleSave() {
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
      autosaveTimer = null;
      persist();
    }, AUTOSAVE_DELAY);
  }

  function onChange() {
    paint();
    scheduleSave();
  }

  function fillSample() {
    const sample = normalizeResume(sampleResume());
    formView.reset();
    formView.fill(sample);
    sample.exp.forEach((entry) => entryLists.exp.add(entry));
    sample.edu.forEach((entry) => entryLists.edu.add(entry));
    paint();
    persist();
    status.set("Contoh data diisi. Ganti dengan datamu sendiri.", { tone: "success" });
  }

  function resetAll() {
    formView.reset();
    entryLists.exp.add(null);
    entryLists.edu.add(null);
    repository.clear();
    paint();
    status.set("Form dikosongkan.", { tone: "info" });
  }

  function exportHtml() {
    const resume = currentResume();
    if (!hasContent(resume)) {
      status.set("Isi dulu datamu, atau klik 'Isi contoh' untuk mencoba.", { tone: "warn" });
      return;
    }
    const filename = exportHtmlFile(resume);
    status.set("Tersimpan sebagai " + filename + ". Buka filenya lalu Ctrl/Cmd+P untuk PDF.", {
      tone: "success"
    });
  }

  function printPdf() {
    const resume = currentResume();
    if (!hasContent(resume)) {
      status.set("Isi dulu datamu, atau klik 'Isi contoh' untuk mencoba.", { tone: "warn" });
      return;
    }
    status.set("Dialog cetak terbuka. Pilih 'Save as PDF', ukuran A4, margin Default, matikan header/footer.");
    paint();
    window.print();
  }

  function bindEvents() {
    form.addEventListener("input", onChange);
    form.addEventListener("change", onChange);

    form.addEventListener("click", (event) => {
      const removeButton = event.target.closest(".remove-item");
      if (removeButton) {
        const item = removeButton.closest(".repeat-item");
        const container = item.parentElement;
        entryLists[item.dataset.kind].remove(item);
        if (container.children.length === 0) {
          entryLists[item.dataset.kind].add(null);
        }
        onChange();
        return;
      }

      const addButton = event.target.closest("[data-add]");
      if (addButton) {
        entryLists[addButton.dataset.add].add(null, { focus: true });
        onChange();
      }
    });

    const bind = (id, handler) => {
      const node = byId(id);
      if (node) node.addEventListener("click", handler);
    };

    bind("btn-pdf", printPdf);
    bind("btn-html", exportHtml);
    bind("btn-contoh", fillSample);
    bind("btn-reset", resetAll);

    window.addEventListener("beforeunload", () => {
      if (autosaveTimer) {
        clearTimeout(autosaveTimer);
        autosaveTimer = null;
        persist();
      }
    });
  }

  function start() {
    const stored = normalizeResume(repository.load());
    const storedHasData = hasContent(stored);

    if (storedHasData) {
      formView.fill(stored);
      stored.exp.forEach((entry) => entryLists.exp.add(entry));
      stored.edu.forEach((entry) => entryLists.edu.add(entry));
    } else {
      entryLists.exp.add(null);
      entryLists.edu.add(null);
      formView.fill(emptyResume());
    }

    paint();
    bindEvents();

    if (!storedHasData) {
      status.set("Isi datamu atau klik 'Isi contoh'. Semua tersimpan otomatis di browser ini.");
    } else if (!repository.available) {
      status.set("Mode privat terdeteksi: data tidak akan tersimpan setelah halaman ditutup.", {
        tone: "warn"
      });
    }
  }

  return { start, currentResume, paint, persist, repository };
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  const register = () => navigator.serviceWorker.register("sw.js").catch(() => {});
  if (document.readyState === "complete") {
    register();
    return;
  }
  window.addEventListener("load", register, { once: true });
}

if (typeof document !== "undefined") {
  const bootstrap = () => {
    const app = createApp();
    if (app) app.start();
    registerServiceWorker();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
}
