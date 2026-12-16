/* resumeku.cv — CV builder. Semua data hanya di browser (localStorage). */
(function () {
  "use strict";

  var STORAGE_KEY = "resumeku.cv.v1";
  var form = document.getElementById("cv-form");
  var preview = document.getElementById("cv-preview");
  var statusEl = document.getElementById("status");
  var expList = document.getElementById("exp-list");
  var eduList = document.getElementById("edu-list");

  var MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  /* ---------- repeatable entries ---------- */

  function entryHTML(kind, data) {
    data = data || {};
    var isExp = kind === "exp";
    return (
      '<div class="repeat-item" data-kind="' + kind + '">' +
      '<button type="button" class="remove-item" title="Hapus" aria-label="Hapus baris ini">✕</button>' +
      '<div class="grid-2">' +
      '<label>' + (isExp ? "Posisi" : "Jurusan") +
      '<input name="' + kind + '-title" type="text" placeholder="' + (isExp ? "Frontend Developer" : "S1 Teknik Informatika") + '" value="' + esc(data.title) + '">' +
      "</label>" +
      '<label>' + (isExp ? "Perusahaan" : "Institusi") +
      '<input name="' + kind + '-org" type="text" placeholder="' + (isExp ? "PT Contoh Jaya" : "Universitas Indonesia") + '" value="' + esc(data.org) + '">' +
      "</label>" +
      "</div>" +
      '<div class="grid-2">' +
      '<label>Mulai<input name="' + kind + '-start" type="month" value="' + esc(data.start) + '"></label>' +
      '<label>Selesai<input name="' + kind + '-end" type="month" value="' + esc(data.end) + '"><span class="hint" style="margin:0">Kosongkan jika masih berjalan</span></label>' +
      "</div>" +
      (isExp
        ? '<label>Deskripsi singkat<textarea name="' + kind + '-desc" rows="2" placeholder="Bangun dan rawat aplikasi web dipakai 10 ribu pengguna.">' + esc(data.desc) + "</textarea></label>"
        : "")
    );
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function addItem(kind, data, silent) {
    var wrap = kind === "exp" ? expList : eduList;
    var div = document.createElement("div");
    div.innerHTML = entryHTML(kind, data);
    wrap.appendChild(div.firstChild);
    if (!silent) save();
  }

  function onRemoveClick(e) {
    if (e.target.classList.contains("remove-item")) {
      e.target.closest(".repeat-item").remove();
      save();
    }
  }
  expList.addEventListener("click", onRemoveClick);
  eduList.addEventListener("click", onRemoveClick);

  document.querySelectorAll("[data-add]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      addItem(btn.dataset.add);
      var wrap = btn.dataset.add === "exp" ? expList : eduList;
      var inputs = wrap.querySelectorAll(".repeat-item:last-child input");
      if (inputs[0]) inputs[0].focus();
    });
  });

  /* ---------- collect / render ---------- */

  function monthLabel(v) {
    if (!v) return "";
    var p = v.split("-");
    if (p.length !== 2) return v;
    var y = p[0], m = parseInt(p[1], 10);
    if (m < 1 || m > 12) return v;
    return MONTHS_ID[m - 1] + " " + y;
  }

  function range(start, end) {
    var s = monthLabel(start);
    var e = end ? monthLabel(end) : "Sekarang";
    return s ? s + " – " + e : e;
  }

  function collect() {
    var fd = new FormData(form);
    var data = {
      name: fd.get("name") || "",
      role: fd.get("role") || "",
      email: fd.get("email") || "",
      phone: fd.get("phone") || "",
      city: fd.get("city") || "",
      link: fd.get("link") || "",
      summary: (fd.get("summary") || "").trim(),
      skills: fd.get("skills") || "",
      template: (form.querySelector('input[name=template]:checked') || {}).value || "harvard",
      exp: [],
      edu: []
    };
    expList.querySelectorAll(".repeat-item").forEach(function (it) {
      var g = function (n) { var el = it.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };
      if (g("exp-title") || g("exp-org")) {
        data.exp.push({ title: g("exp-title"), org: g("exp-org"), start: g("exp-start"), end: g("exp-end"), desc: g("exp-desc") });
      }
    });
    eduList.querySelectorAll(".repeat-item").forEach(function (it) {
      var g = function (n) { var el = it.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };
      if (g("edu-title") || g("edu-org")) {
        data.edu.push({ title: g("edu-title"), org: g("edu-org"), start: g("edu-start"), end: g("edu-end") });
      }
    });
    return data;
  }

  function contactHTML(d) {
    var parts = [];
    if (d.city) parts.push(esc(d.city));
    if (d.phone) parts.push(esc(d.phone));
    if (d.email) parts.push(esc(d.email));
    if (d.link) parts.push(esc(d.link));
    return parts.length ? '<p class="cv-contact">' + parts.map(function (p) { return "<span>" + p + "</span>"; }).join("") + "</p>" : "";
  }

  function sectionHTML(title, inner) {
    if (!inner) return "";
    return "<h4>" + title + "</h4>" + inner;
  }

  /* urutan kronologis terbalik: yang sedang berjalan paling atas, lalu tanggal selesai terbaru */
  function sortRecent(list) {
    return list.slice().sort(function (a, b) {
      var ae = a.end || "9999-99";
      var be = b.end || "9999-99";
      if (ae !== be) return ae < be ? 1 : -1;
      var as = a.start || "";
      var bs = b.start || "";
      if (as !== bs) return as < bs ? 1 : -1;
      return 0;
    });
  }

  function entryBlock(e, withDesc, style) {
    var top =
      '<div class="cv-entry-top"><span class="cv-entry-title">' + esc(e.title || e.org) + "</span>" +
      '<span class="cv-entry-date">' + esc(range(e.start, e.end)) + "</span></div>";
    var sub = e.title && e.org ? '<div class="cv-entry-sub">' + esc(e.org) + "</div>" : "";
    var body = "";
    if (withDesc && e.desc) {
      var lines = e.desc.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (style === "harvard" && lines.length) {
        body = '<div class="cv-entry-body"><ul>' + lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul></div>";
      } else {
        body = '<div class="cv-entry-body">' + esc(e.desc).replace(/\n/g, "<br>") + "</div>";
      }
    }
    return '<div class="cv-entry">' + top + sub + body + "</div>";
  }

  function render(d) {
    var skills = (d.skills || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var skillsHTML = skills.length
      ? '<div class="cv-skills">' + skills.map(function (s) { return '<span class="cv-skill">' + esc(s) + "</span>"; }).join("") + "</div>"
      : "";

    var hasAny = d.name || d.role || d.email || d.phone || d.city || d.link || d.summary || skills.length || d.exp.length || d.edu.length;

    var headHTML =
      '<p class="cv-name">' + (d.name ? esc(d.name) : '<span class="cv-placeholder">Nama Kamu</span>') + "</p>" +
      '<p class="cv-role">' + (d.role ? esc(d.role) : '<span class="cv-placeholder">Posisi yang dilamar</span>') + "</p>" +
      contactHTML(d);

    var mainHTML =
      (d.summary ? sectionHTML("Ringkasan", '<p style="margin:0">' + esc(d.summary).replace(/\n/g, "<br>") + "</p>") : "") +
      sectionHTML("Pengalaman Kerja", sortRecent(d.exp).map(function (e) { return entryBlock(e, true, d.template); }).join("")) +
      sectionHTML("Pendidikan", sortRecent(d.edu).map(function (e) { return entryBlock(e, false, d.template); }).join("")) +
      sectionHTML("Keahlian", skillsHTML);

    var inner;
    if (d.template === "modern") {
      inner = '<div class="m-head"><div class="cv-head">' + headHTML + "</div></div>" +
              '<div class="m-body">' + mainHTML + "</div>";
    } else {
      inner = '<div class="cv-head">' + headHTML + "</div>" + mainHTML;
    }

    if (!hasAny) {
      inner +=
        '<div style="margin-top:90px;text-align:center;color:#b9c0c6;font-size:11px">' +
        "Isi form di sebelah kiri, pratinjau CV muncul di sini.</div>";
    }

    preview.className = "cv-preview tpl-" + d.template;
    preview.innerHTML = inner;
  }

  /* ---------- persistence ---------- */

  function save() {
    var d = collect();
    render(d);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch (e) { /* mode privat */ }
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { return false; }
    if (!raw) return false;
    var d;
    try { d = JSON.parse(raw); } catch (e) { return false; }
    if (!d || typeof d !== "object") return false;
    form.elements.name.value = d.name || "";
    form.elements.role.value = d.role || "";
    form.elements.email.value = d.email || "";
    form.elements.phone.value = d.phone || "";
    form.elements.city.value = d.city || "";
    form.elements.link.value = d.link || "";
    form.elements.summary.value = d.summary || "";
    form.elements.skills.value = d.skills || "";
    var radio = form.querySelector('input[name=template][value="' + (d.template === "klasik" ? "harvard" : d.template || "harvard") + '"]');
    if (radio) radio.checked = true;
    (d.exp || []).forEach(function (e) { addItem("exp", e, true); });
    (d.edu || []).forEach(function (e) { addItem("edu", e, true); });
    return (d.exp || []).length + (d.edu || []).length > 0;
  }

  form.addEventListener("input", save);
  form.addEventListener("change", save);

  /* ---------- sample data ---------- */

  var CONTOH = {
    name: "Rifqi Ahmad",
    role: "Frontend Developer",
    email: "rifqi@example.com",
    phone: "+62 812 3456 7890",
    city: "Jakarta",
    link: "linkedin.com/in/rifqiahmad",
    summary: "Frontend developer dengan 4 tahun pengalaman membangun aplikasi web berbasis React dan TypeScript. Fokus pada performa, aksesibilitas, dan pengalaman pengguna.",
    skills: "JavaScript, TypeScript, React, Next.js, Figma, Git",
    template: "harvard",
    exp: [
      { title: "Frontend Developer", org: "PT Teknologi Nusantara", start: "2023-02", end: "", desc: "Memimpin rewrite dashboard internal ke React, memangkas waktu muat 60%.\nMentor untuk 3 developer junior, dua di antaranya naik jadi mid-level." },
      { title: "Web Developer", org: "Studio Kreatif Cendekia", start: "2021-07", end: "2023-01", desc: "Membangun 12 situs klien dengan skor Lighthouse rata-rata 95.\nMenyusun komponen bersama yang memotong waktu pengerjaan proyek baru sekitar 30%." }
    ],
    edu: [
      { title: "S1 Teknik Informatika", org: "Universitas Indonesia", start: "2017-08", end: "2021-06" }
    ]
  };

  document.getElementById("btn-contoh").addEventListener("click", function () {
    form.reset();
    expList.innerHTML = "";
    eduList.innerHTML = "";
    form.elements.name.value = CONTOH.name;
    form.elements.role.value = CONTOH.role;
    form.elements.email.value = CONTOH.email;
    form.elements.phone.value = CONTOH.phone;
    form.elements.city.value = CONTOH.city;
    form.elements.link.value = CONTOH.link;
    form.elements.summary.value = CONTOH.summary;
    form.elements.skills.value = CONTOH.skills;
    form.querySelector('input[name=template][value="' + CONTOH.template + '"]').checked = true;
    CONTOH.exp.forEach(function (e) { addItem("exp", e, true); });
    CONTOH.edu.forEach(function (e) { addItem("edu", e, true); });
    save();
    setStatus("Contoh data diisi. Ganti dengan datamu sendiri.");
  });

  document.getElementById("btn-reset").addEventListener("click", function () {
    form.reset();
    expList.innerHTML = "";
    eduList.innerHTML = "";
    addItem("exp", null, true);
    addItem("edu", null, true);
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    render(collect());
    setStatus("Form dikosongkan.");
  });

  /* ---------- export ---------- */

  function setStatus(msg) {
    statusEl.textContent = msg || "";
  }

  function buildExportHTML() {
    var d = collect();
    var tpl = d.template;
    var body = preview.innerHTML;
    var cssHref = "styles.css";
    return (
      '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>CV " + esc(d.name || "") + "</title>" +
      '<link rel="stylesheet" href="' + cssHref + '">' +
      "<style>body{background:#fff;margin:0}.cv-preview{margin:24px auto;box-shadow:none}</style>" +
      "</head><body>" +
      '<div class="cv-preview tpl-' + tpl + '">' + body + "</div>" +
      "</body></html>"
    );
  }

  document.getElementById("btn-html").addEventListener("click", function () {
    var blob = new Blob([buildExportHTML()], { type: "text/html" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cv-" + (collect().name || "saya").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".html";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    setStatus("HTML tersimpan. Buka filenya lalu Ctrl/Cmd+P untuk PDF.");
  });

  document.getElementById("btn-pdf").addEventListener("click", function () {
    var d = collect();
    if (!d.name && !d.exp.length && !d.edu.length) {
      setStatus("Isi dulu datamu, atau klik 'Isi contoh' untuk mencoba.");
      return;
    }
    setStatus("Membuka dialog cetak: pilih 'Save as PDF', ukuran A4, margin Default, matikan header/footer.");
    window.print();
  });

  /* ---------- init ---------- */

  var hadData = load();
  if (!expList.children.length) addItem("exp", null, true);
  if (!eduList.children.length) addItem("edu", null, true);
  render(collect());
  if (!hadData) setStatus("Isi datamu atau klik 'Isi contoh'. Semua tersimpan otomatis di browser ini.");
})();
