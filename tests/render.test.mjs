import test from "node:test";
import assert from "node:assert/strict";

import { renderResume, renderBody, renderHead } from "../js/domain/resume.js";
import { buildStandaloneHtml, slugifyFilename } from "../js/io/export-html.js";
import { normalizeResume } from "../js/domain/resume.js";
import { sampleResume } from "../js/data/sample.js";

const sample = normalizeResume(sampleResume());

test("renderResume menghasilkan kelas template sesuai pilihan", () => {
  ["harvard", "modern", "minimalis"].forEach((template) => {
    const view = renderResume({ ...sample, template });
    assert.equal(view.className, "cv-preview tpl-" + template);
    assert.match(view.html, /cv-name/);
  });
});

test("harvard memakai bullet, modern tidak", () => {
  const harvard = renderResume({ ...sample, template: "harvard" }).html;
  const modern = renderResume({ ...sample, template: "modern" }).html;
  assert.match(harvard, /<ul><li>/);
  assert.doesNotMatch(modern, /<ul><li>/);
  assert.match(modern, /m-head/);
});

test("urutan pengalaman di HTML selalu terbaru lebih dulu", () => {
  const html = renderBody(sample, { useBullets: true });
  const dates = Array.from(html.matchAll(/cv-entry-date">([^<]+)</g)).map((match) => match[1]);
  assert.equal(dates[0], "Feb 2023 – Sekarang");
  assert.equal(dates[1], "Jul 2021 – Jan 2023");
});

test("konten pengguna selalu di-escape", () => {
  const html = renderBody(
    { ...sample, summary: '<img src=x onerror="alert(1)">', exp: [] },
    { useBullets: true }
  );
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test("CV kosong menampilkan petunjuk, CV terisi tidak", () => {
  const empty = renderResume(normalizeResume(null));
  assert.match(empty.html, /cv-empty-hint/);
  assert.doesNotMatch(renderResume(sample).html, /cv-empty-hint/);
});

test("renderHead memakai placeholder saat nama belum diisi", () => {
  const head = renderHead(normalizeResume(null));
  assert.match(head, /Nama Kamu/);
  assert.match(head, /cv-placeholder/);
  assert.doesNotMatch(head, /cv-contact/, "kontak kosong tidak dirender");
});

test("buildStandaloneHtml mandiri tanpa aset eksternal", () => {
  const html = buildStandaloneHtml(sample);
  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /@page\{size:A4/);
  assert.doesNotMatch(html, /<link /);
  assert.doesNotMatch(html, /<script/);
});

test("slugifyFilename aman untuk nama file", () => {
  assert.equal(slugifyFilename("Rifqi Ahmad"), "rifqi-ahmad");
  assert.equal(slugifyFilename("  Siti Nurhaliza!! "), "siti-nurhaliza");
  assert.equal(slugifyFilename(""), "saya");
  assert.equal(slugifyFilename(null), "saya");
  assert.doesNotMatch(slugifyFilename("../../etc/passwd"), /[\/.]/);
});
