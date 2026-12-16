import { TEXT_FIELDS, normalizeResume } from "../domain/resume.js";

export function createFormView(form, entryLists) {
  const fields = {};
  TEXT_FIELDS.forEach((name) => {
    fields[name] = form.elements[name];
  });
  const templateInputs = Array.from(form.querySelectorAll('input[name="template"]'));

  return {
    read() {
      const resume = normalizeResume(null);
      TEXT_FIELDS.forEach((name) => {
        const field = fields[name];
        resume[name] = field ? field.value.trim() : "";
      });
      const checked = templateInputs.find((input) => input.checked);
      resume.template = checked ? checked.value : resume.template;
      resume.exp = entryLists.exp.read().filter((entry) => entry.title || entry.org);
      resume.edu = entryLists.edu.read().filter((entry) => entry.title || entry.org);
      return normalizeResume(resume);
    },

    fill(resume) {
      TEXT_FIELDS.forEach((name) => {
        const field = fields[name];
        if (field) field.value = resume[name] || "";
      });
      const target = templateInputs.find((input) => input.value === resume.template);
      if (target) target.checked = true;
    },

    reset() {
      form.reset();
      entryLists.exp.clear();
      entryLists.edu.clear();
    },

    focusFirstField() {
      const first = fields.name;
      if (first) first.focus();
    },

    get root() {
      return form;
    }
  };
}
