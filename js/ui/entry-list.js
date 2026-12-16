import { createElement, esc } from "../core/dom.js";

const FIELD_LABELS = {
  exp: { title: "Posisi", org: "Perusahaan", titlePlaceholder: "Frontend Developer", orgPlaceholder: "PT Contoh Jaya" },
  edu: { title: "Jurusan", org: "Institusi", titlePlaceholder: "S1 Teknik Informatika", orgPlaceholder: "Universitas Indonesia" }
};

function entryMarkup(kind, entry) {
  const labels = FIELD_LABELS[kind];
  const data = entry || {};
  const isExperience = kind === "exp";

  return (
    '<div class="repeat-item" data-kind="' + kind + '">' +
    '<button type="button" class="remove-item" title="Hapus" aria-label="Hapus baris ini">✕</button>' +
    '<div class="grid-2">' +
    "<label>" + labels.title +
    '<input name="' + kind + '-title" type="text" autocomplete="off" placeholder="' + labels.titlePlaceholder +
    '" value="' + esc(data.title) + '">' +
    "</label>" +
    "<label>" + labels.org +
    '<input name="' + kind + '-org" type="text" autocomplete="off" placeholder="' + labels.orgPlaceholder +
    '" value="' + esc(data.org) + '">' +
    "</label>" +
    "</div>" +
    '<div class="grid-2">' +
    "<label>Mulai" +
    '<input name="' + kind + '-start" type="month" value="' + esc(data.start) + '"></label>' +
    "<label>Selesai" +
    '<input name="' + kind + '-end" type="month" value="' + esc(data.end) + '">' +
    '<span class="hint">Kosongkan jika masih berjalan</span></label>' +
    "</div>" +
    (isExperience
      ? "<label>Deskripsi singkat" +
        '<textarea name="' + kind + '-desc" rows="2" placeholder="Bangun dan rawat aplikasi web dipakai 10 ribu pengguna.">' +
        esc(data.desc) + "</textarea></label>"
      : "")
  );
}

export function createEntryList(kind, container) {
  return {
    add(entry, options = {}) {
      const node = createElement(entryMarkup(kind, entry));
      container.appendChild(node);
      if (options.focus) {
        const firstInput = node.querySelector("input");
        if (firstInput) firstInput.focus();
      }
      return node;
    },

    clear() {
      container.textContent = "";
    },

    count() {
      return container.querySelectorAll(".repeat-item").length;
    },

    read() {
      return Array.from(container.querySelectorAll(".repeat-item")).map((item) => {
        const value = (name) => {
          const field = item.querySelector('[name="' + name + '"]');
          return field ? field.value.trim() : "";
        };
        return {
          title: value(kind + "-title"),
          org: value(kind + "-org"),
          start: value(kind + "-start"),
          end: value(kind + "-end"),
          desc: kind === "exp" ? value(kind + "-desc") : ""
        };
      });
    },

    remove(node) {
      if (node) node.remove();
    }
  };
}
