export { esc } from "../../js/core/dom.js";

export function createElementStub(html) {
  const match = String(html).trim().match(/^<([a-z0-9]+)([^>]*)>([\s\S]*)<\/\1>$/i);
  if (!match) return null;
  const [, tag, attributes, inner] = match;
  const classMatch = attributes.match(/class="([^"]*)"/);
  return {
    tagName: tag.toUpperCase(),
    className: classMatch ? classMatch[1] : "",
    innerHTML: inner
  };
}
