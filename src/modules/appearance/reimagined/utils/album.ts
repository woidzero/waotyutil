export function wrapAlbumBlocks(
  container_selector_or_element: string | JQuery<HTMLElement>,
  target_selector: string = ".albumBlock",
  element_id: string = ""
): void {
  const blocks: HTMLElement[] = [];

  const wrapAlbumGroup = () => {
    if (!blocks.length) return;
    $(blocks).wrapAll(`<div class='${element_id}'></div>`);
    blocks.length = 0;
  };

  const container = typeof container_selector_or_element === "string"
    ? $(container_selector_or_element)
    : container_selector_or_element;

  container.children().each((_, element) => {
    if (element.matches(target_selector)) {
      blocks.push(element);
    } else {
      wrapAlbumGroup();
    }
  });

  wrapAlbumGroup();
}
