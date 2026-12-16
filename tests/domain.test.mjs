import test from "node:test";
import assert from "node:assert/strict";

import { esc, createElementStub } from "./helpers/dom-stub.js";
import { normalizeResume, sortRecent, skillsOf, hasContent, emptyResume } from "../js/domain/resume.js";
import { resolveTemplateId, templateById, TEMPLATES } from "../js/domain/templates.js";
import { rangeLabel } from "../js/domain/format.js";

test("esc meng-escape semua karakter berbahaya", () => {
  assert.equal(esc('<script>alert("x")</script>'), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  assert.equal(esc("O'Brien & co"), "O&#39;Brien &amp; co");
  assert.equal(esc(null), "");
  assert.equal(esc(undefined), "");
});

test("resolveTemplateId menerima id dikenal, alias lama, dan sampah", () => {
  assert.equal(resolveTemplateId("modern"), "modern");
  assert.equal(resolveTemplateId("klasik"), "harvard");
  assert.equal(resolveTemplateId("tidak-ada"), "harvard");
  assert.equal(resolveTemplateId(null), "harvard");
  assert.equal(resolveTemplateId(42), "harvard");
  TEMPLATES.forEach((template) => assert.equal(templateById(template.id).id, template.id));
});

test("rangeLabel memakai singkatan bulan Indonesia dan label berjalan", () => {
  assert.equal(rangeLabel("2023-02", ""), "Feb 2023 – Sekarang");
  assert.equal(rangeLabel("2021-07", "2023-01"), "Jul 2021 – Jan 2023");
  assert.equal(rangeLabel("", "2023-01"), "Jan 2023");
  assert.equal(rangeLabel("2023-13", "2023-01"), "2023-13 – Jan 2023");
});

test("sortRecent menaruh yang masih berjalan paling atas", () => {
  const list = [
    { title: "Magang", start: "2019-01", end: "2019-12" },
    { title: "Senior", start: "2024-03", end: "" },
    { title: "Mid", start: "2021-05", end: "2024-02" }
  ];
  assert.deepEqual(
    sortRecent(list).map((entry) => entry.title),
    ["Senior", "Mid", "Magang"]
  );
  assert.equal(list[0].title, "Magang", "array asli tidak boleh berubah");
});

test("normalizeResume menolak data rusak tanpa melempar error", () => {
  assert.deepEqual(normalizeResume(null), emptyResume());
  assert.deepEqual(normalizeResume("bukan objek"), emptyResume());
  const noisy = normalizeResume({
    name: "  Rifqi  ",
    template: "aneh",
    exp: [{ title: "Dev", org: "PT", start: 2020, end: null }, null, {}, "string"],
    edu: "bukan array"
  });
  assert.equal(noisy.name, "Rifqi");
  assert.equal(noisy.template, "harvard");
  assert.equal(noisy.exp.length, 1);
  assert.equal(noisy.exp[0].start, "2020");
  assert.deepEqual(noisy.edu, []);
});

test("skillsOf memecah koma, membuang kosong dan spasi", () => {
  assert.deepEqual(skillsOf({ skills: "React, , TypeScript ,  " }), ["React", "TypeScript"]);
  assert.deepEqual(skillsOf({ skills: "" }), []);
});

test("hasContent mengenali data kosong vs terisi", () => {
  assert.equal(hasContent(emptyResume()), false);
  assert.equal(hasContent({ ...emptyResume(), name: "A" }), true);
  assert.equal(hasContent({ ...emptyResume(), exp: [{ title: "Dev" }] }), true);
});

test("createElementStub mengembalikan elemen pertama", () => {
  const node = createElementStub('<div class="x"><span>a</span></div>');
  assert.equal(node.className, "x");
});
