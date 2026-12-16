#!/usr/bin/env node
/**
 * Pemeriksa kualitas statis untuk resumeku.cv.
 * Menjalankan tanpa dependensi: cek markup, SEO, keamanan dasar, dan kebijakan modul.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const notes = [];

function fail(message) {
  problems.push(message);
}

async function read(path) {
  return readFile(join(root, path), "utf8");
}

const html = await read("index.html");
const css = await read("styles.css");

function checkHtmlBasics(name, source) {
  if (!source.startsWith("<!DOCTYPE html>")) fail(name + ": tidak diawali DOCTYPE");
  if (!/<html lang="id"/.test(source)) fail(name + ": atribut lang=\"id\" hilang");
  if (!/<meta name="viewport"/.test(source)) fail(name + ": meta viewport hilang");
  if (!/<title>[^<]{10,70}<\/title>/.test(source)) fail(name + ": title harus 10-70 karakter");
  const description = source.match(/<meta name="description" content="([^"]*)"/);
  if (!description) fail(name + ": meta description hilang");
  else if (description[1].length < 70 || description[1].length > 165) {
    fail(name + ": meta description " + description[1].length + " karakter, harus 70-165");
  }
  const h1Count = (source.match(/<h1[\s>]/g) || []).length;
  if (h1Count !== 1) fail(name + ": harus tepat 1 h1, ditemukan " + h1Count);
  if (!/rel="canonical"/.test(source)) fail(name + ": canonical hilang");
  const images = source.match(/<img[^>]*>/g) || [];
  images.forEach((img) => {
    if (!/alt="/.test(img)) fail(name + ": ada <img> tanpa alt");
  });
  if (!/class="skip-link"/.test(source)) fail(name + ": tautan skip-to-content hilang");
}

checkHtmlBasics("index.html", html);
checkHtmlBasics("privasi.html", await read("privasi.html"));

const requiredMeta = ["og:title", "og:description", "og:image", "og:url", "og:type"];
requiredMeta.forEach((tag) => {
  if (!html.includes('property="' + tag + '"')) fail("index.html: meta " + tag + " hilang");
});

if (!/name="twitter:card"/.test(html)) fail("index.html: twitter card hilang");
if (!/"@type": "WebApplication"/.test(html)) fail("index.html: JSON-LD WebApplication hilang");
if (!/"@type": "FAQPage"/.test(html)) fail("index.html: JSON-LD FAQPage hilang");

const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
if (jsonLd) {
  try {
    JSON.parse(jsonLd[1]);
    notes.push("JSON-LD valid");
  } catch (error) {
    fail("index.html: JSON-LD bukan JSON valid (" + error.message + ")");
  }
} else {
  fail("index.html: blok JSON-LD tidak ditemukan");
}

if (!/type="module" src="js\/main\.js"/.test(html)) fail("index.html: harus memuat js/main.js sebagai module");
if (/<script[^>]+src="app\.js"/.test(html)) fail("index.html: masih memuat app.js lama");
if (!/rel="manifest"/.test(html)) fail("index.html: manifest PWA tidak ditautkan");
const mainJs = await read("js/main.js");
if (!/serviceWorker/.test(mainJs)) fail("js/main.js: registrasi service worker hilang");
if (/serviceWorker/.test(html)) fail("index.html: skrip inline masih ada, daftarkan SW di js/main.js");

const manifest = JSON.parse(await read("manifest.webmanifest"));
["name", "short_name", "start_url", "display", "theme_color", "icons"].forEach((key) => {
  if (!(key in manifest)) fail("manifest.webmanifest: properti " + key + " hilang");
});
manifest.icons.forEach((icon) => {
  if (!icon.sizes || !icon.type) fail("manifest.webmanifest: ikon tanpa sizes/type");
});

const sw = await read("sw.js");
if (!/self\.addEventListener\("fetch"/.test(sw)) fail("sw.js: handler fetch hilang");
if (!/isSecureContext/.test(mainJs)) fail("js/main.js: registrasi SW harus cek secure context");
if (!/readyState === "complete"/.test(mainJs)) fail("js/main.js: registrasi SW harus tetap jalan saat load sudah selesai");
const precache = sw.match(/const PRECACHE = \[([\s\S]*?)\];/);
if (precache) {
  const listed = Array.from(precache[1].matchAll(/"([^"]+)"/g)).map((match) => match[1]);
  for (const path of listed) {
    if (path === "/") continue;
    const target = path.replace(/^\//, "");
    try {
      await stat(join(root, target));
    } catch (error) {
      fail("sw.js: berkas precache tidak ada -> " + path);
    }
  }
} else {
  fail("sw.js: daftar PRECACHE tidak ditemukan");
}

if (!/@media print/.test(css)) fail("styles.css: aturan cetak hilang");
if (!/prefers-reduced-motion/.test(css)) fail("styles.css: dukungan reduced motion hilang");
for (const page of ["index.html", "privasi.html", "404.html"]) {
  const source = await read(page);
  if (!/http-equiv="Content-Security-Policy"/.test(source)) fail(page + ": CSP meta hilang");
  if (/<script(?![^>]*type="application)/.test(source) && page !== "index.html") fail(page + ": skrip inline tidak diizinkan");
}

// keamanan: jangan ada innerHTML dari input pengguna tanpa escape
const appFiles = [];
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (extname(entry.name) === ".js") appFiles.push(full);
  }
}
await walk(join(root, "js"));

let escapeUsers = 0;
for (const file of appFiles) {
  const source = await readFile(file, "utf8");
  const relative = file.replace(root + "/", "");
  if (/document\.write|eval\(|new Function\(/.test(source)) {
    fail(relative + ": memakai eval/document.write yang tidak aman");
  }
  if (relative === "js/core/dom.js") continue;
  if (/innerHTML/.test(source)) {
    const escapesLocally = /import \{[^}]*\besc\b/.test(source) || /render(Resume|Body|Head)\(/.test(source);
    if (!escapesLocally) fail(relative + ": innerHTML tanpa esc() atau renderer ter-escape");
    escapeUsers += 1;
  }
  if (/localStorage\./.test(source) && !/js\/core\/storage\.js$/.test(relative)) {
    fail(relative + ": akses localStorage harus lewat core/storage.js");
  }
}
if (!escapeUsers) notes.push("innerHTML tidak dipakai di luar lapisan tampilan");

// semua import relatif harus menunjuk berkas yang benar-benar ada
for (const file of appFiles) {
  const source = await readFile(file, "utf8");
  const relative = file.replace(root + "/", "");
  const imports = Array.from(source.matchAll(/from\s+"(\.[^"]+)"/g)).map((match) => match[1]);
  for (const specifier of imports) {
    const target = join(dirname(file), specifier);
    try {
      await stat(target);
    } catch (error) {
      fail(relative + ": import tidak ditemukan -> " + specifier);
    }
  }
}

// lapisan domain tidak boleh menyentuh DOM atau browser API
for (const file of appFiles.filter((name) => name.includes("/domain/"))) {
  const source = await readFile(file, "utf8");
  const relative = file.replace(root + "/", "");
  if (/\bwindow\.|\bdocument\.|localStorage|navigator\./.test(source)) {
    fail(relative + ": lapisan domain tidak boleh memakai API browser");
  }
}

const sitemap = await read("sitemap.xml");
if (!/xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/.test(sitemap)) {
  fail("sitemap.xml: namespace salah");
}
if (!/https:\/\/resumeku\.cv\//.test(sitemap)) fail("sitemap.xml: tidak memuat URL kanonis");

const files = ["index.html", "privasi.html", "404.html", "manifest.webmanifest", "sw.js", "robots.txt", "sitemap.xml"];
for (const file of files) {
  try {
    await stat(join(root, file));
  } catch (error) {
    fail("berkas wajib hilang: " + file);
  }
}

const stale = ["app.js"];
for (const file of stale) {
  try {
    await stat(join(root, file));
    fail("berkas lama belum dihapus: " + file);
  } catch (error) {
    /* diharapkan tidak ada */
  }
}

if (problems.length) {
  console.error("GAGAL (" + problems.length + "):");
  problems.forEach((problem) => console.error(" - " + problem));
  process.exit(1);
}

console.log("LULUS: " + html.length + " byte HTML, " + css.length + " byte CSS, " + appFiles.length + " modul JS.");
notes.forEach((note) => console.log("catatan: " + note));
