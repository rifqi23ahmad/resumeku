import { esc } from "../core/dom.js";
import { rangeLabel } from "./format.js";
import { resolveTemplateId, templateById } from "./templates.js";

export const TEXT_FIELDS = ["name", "role", "email", "phone", "city", "link", "summary", "skills"];

export function emptyEntry() {
  return { title: "", org: "", start: "", end: "", desc: "" };
}

export function emptyResume() {
  return {
    name: "",
    role: "",
    email: "",
    phone: "",
    city: "",
    link: "",
    summary: "",
    skills: "",
    template: "harvard",
    exp: [],
    edu: []
  };
}

function asText(value) {
  return typeof value === "string" ? value.trim() : value == null ? "" : String(value);
}

function normalizeEntry(raw) {
  const entry = raw && typeof raw === "object" ? raw : {};
  return {
    title: asText(entry.title),
    org: asText(entry.org),
    start: asText(entry.start),
    end: asText(entry.end),
    desc: asText(entry.desc)
  };
}

function normalizeList(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeEntry).filter((entry) => entry.title || entry.org || entry.desc);
}

export function normalizeResume(raw) {
  const base = emptyResume();
  if (!raw || typeof raw !== "object") return base;

  const resume = { ...base };
  TEXT_FIELDS.forEach((field) => {
    resume[field] = asText(raw[field]);
  });
  resume.template = resolveTemplateId(raw.template);
  resume.exp = normalizeList(raw.exp);
  resume.edu = normalizeList(raw.edu);
  return resume;
}

export function hasContent(resume) {
  return (
    TEXT_FIELDS.some((field) => resume[field] !== "") ||
    resume.exp.length > 0 ||
    resume.edu.length > 0
  );
}

export function skillsOf(resume) {
  return (resume.skills || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function sortRecent(list) {
  return list.slice().sort((a, b) => {
    const endA = a.end || "9999-99";
    const endB = b.end || "9999-99";
    if (endA !== endB) return endA < endB ? 1 : -1;

    const startA = a.start || "";
    const startB = b.start || "";
    if (startA !== startB) return startA < startB ? 1 : -1;
    return 0;
  });
}

function contactHtml(resume) {
  const parts = [resume.city, resume.phone, resume.email, resume.link].filter(Boolean);
  if (!parts.length) return "";
  const spans = parts.map((part) => "<span>" + esc(part) + "</span>").join("");
  return '<p class="cv-contact">' + spans + "</p>";
}

function section(title, inner) {
  if (!inner) return "";
  return "<h4>" + esc(title) + "</h4>" + inner;
}

function paragraph(text) {
  return '<p class="cv-summary">' + esc(text).replace(/\n/g, "<br>") + "</p>";
}

function descriptionHtml(entry, useBullets) {
  if (!entry.desc) return "";

  const lines = entry.desc
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (useBullets && lines.length > 1) {
    const items = lines.map((line) => "<li>" + esc(line) + "</li>").join("");
    return '<div class="cv-entry-body"><ul>' + items + "</ul></div>";
  }

  if (useBullets && lines.length === 1) {
    return '<div class="cv-entry-body"><ul><li>' + esc(lines[0]) + "</li></ul></div>";
  }

  return '<div class="cv-entry-body">' + esc(entry.desc).replace(/\n/g, "<br>") + "</div>";
}

function entryHtml(entry, withDescription, useBullets) {
  const heading = esc(entry.title || entry.org);
  const date = esc(rangeLabel(entry.start, entry.end));
  const sub = entry.title && entry.org ? '<div class="cv-entry-sub">' + esc(entry.org) + "</div>" : "";

  return (
    '<div class="cv-entry">' +
    '<div class="cv-entry-top"><span class="cv-entry-title">' + heading + "</span>" +
    '<span class="cv-entry-date">' + date + "</span></div>" +
    sub +
    (withDescription ? descriptionHtml(entry, useBullets) : "") +
    "</div>"
  );
}

export function renderHead(resume) {
  const name = resume.name ? esc(resume.name) : '<span class="cv-placeholder">Nama Kamu</span>';
  const role = resume.role ? esc(resume.role) : '<span class="cv-placeholder">Posisi yang dilamar</span>';
  return (
    '<div class="cv-head"><p class="cv-name">' + name + '</p>' +
    '<p class="cv-role">' + role + "</p>" +
    contactHtml(resume) +
    "</div>"
  );
}

export function renderBody(resume, options = {}) {
  const useBullets = options.useBullets === true;
  const skills = skillsOf(resume);
  const skillsHtml = skills.length
    ? '<div class="cv-skills">' +
      skills.map((skill) => '<span class="cv-skill">' + esc(skill) + "</span>").join("") +
      "</div>"
    : "";

  const experience = sortRecent(resume.exp)
    .map((entry) => entryHtml(entry, true, useBullets))
    .join("");
  const education = sortRecent(resume.edu)
    .map((entry) => entryHtml(entry, false, useBullets))
    .join("");

  return (
    section("Ringkasan", resume.summary ? paragraph(resume.summary) : "") +
    section("Pengalaman Kerja", experience) +
    section("Pendidikan", education) +
    section("Keahlian", skillsHtml)
  );
}

export function renderResume(resume) {
  const template = templateById(resume.template);
  const head = renderHead(resume);
  const body =
    renderBody(resume, { useBullets: template.bullets }) +
    (hasContent(resume)
      ? ""
      : '<p class="cv-empty-hint">Isi form di sebelah kiri, pratinjau CV muncul di sini.</p>');

  return {
    templateId: template.id,
    className: "cv-preview tpl-" + template.id,
    html: template.shell(head, body)
  };
}
