export function replaceTag(
  element: Element,
  tag: keyof HTMLElementTagNameMap,
): void {
  const replacement = document.createElement(tag);
  for (const attribute of Array.from(element.attributes)) {
    replacement.setAttribute(attribute.name, attribute.value);
  }
  replacement.append(...Array.from(element.childNodes));
  element.replaceWith(replacement);
}