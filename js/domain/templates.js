const singleColumn = (head, body) => head + body;

const modernShell = (head, body) =>
  '<div class="m-head">' + head + '</div><div class="m-body">' + body + "</div>";

export const TEMPLATES = [
  {
    id: "harvard",
    label: "Harvard",
    summary: "Satu kolom, huruf serif, urutan terbaru di atas. Aman untuk ATS.",
    bullets: true,
    shell: singleColumn
  },
  {
    id: "modern",
    label: "Modern",
    summary: "Header berwarna dengan aksen tegas. Untuk peran kreatif dan teknologi.",
    bullets: false,
    shell: modernShell
  },
  {
    id: "minimalis",
    label: "Minimalis",
    summary: "Tanpa warna, tipografi tenang. Untuk industri konservatif.",
    bullets: false,
    shell: singleColumn
  }
];

export const DEFAULT_TEMPLATE_ID = "harvard";

const LEGACY_ALIASES = { klasik: "harvard" };

export function resolveTemplateId(candidate) {
  if (typeof candidate !== "string") return DEFAULT_TEMPLATE_ID;
  const id = LEGACY_ALIASES[candidate] || candidate;
  return TEMPLATES.some((template) => template.id === id) ? id : DEFAULT_TEMPLATE_ID;
}

export function templateById(id) {
  const resolved = resolveTemplateId(id);
  return TEMPLATES.find((template) => template.id === resolved) || TEMPLATES[0];
}
