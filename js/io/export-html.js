import { esc } from "../core/dom.js";
import { templateById } from "../domain/templates.js";
import { renderBody, renderHead, hasContent } from "../domain/resume.js";

export function buildStandaloneHtml(resume) {
  const template = templateById(resume.template);
  const head = renderHead(resume);
  const body = renderBody(resume, { useBullets: template.bullets });
  const title = "CV " + (resume.name || "Saya");

  return (
    "<!DOCTYPE html><html lang=\"id\"><head><meta charset=\"utf-8\">" +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>" + esc(title) + "</title>" +
    "<style>" +
    "body{background:#fff;margin:0;font-family:Georgia,'Times New Roman',serif}" +
    ".cv-preview{margin:24px auto;box-shadow:none;max-width:496px}" +
    "@media print{@page{size:A4;margin:12mm 13mm}.cv-preview{margin:0;max-width:none}}" +
    "</style>" +
    "</head><body>" +
    '<div class="cv-preview tpl-' + template.id + '">' + head + body + "</div>" +
    "</body></html>"
  );
}

export function slugifyFilename(value) {
  const base = String(value || "saya")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "saya";
}

export function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function exportHtmlFile(resume) {
  if (!hasContent(resume)) return false;
  const filename = "cv-" + slugifyFilename(resume.name) + ".html";
  downloadBlob(buildStandaloneHtml(resume), filename, "text/html;charset=utf-8");
  return filename;
}
