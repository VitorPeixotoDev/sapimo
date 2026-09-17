const BLOCK_TAGS = new Set(["P", "H1", "H2", "BLOCKQUOTE", "BR", "DIV"]);
const MARK_TAGS = new Set(["B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SPAN"]);

function unwrapNode(node: ChildNode) {
  const parent = node.parentNode;
  if (!parent) {
    node.remove();
    return;
  }
  while (node.firstChild) parent.insertBefore(node.firstChild, node);
  parent.removeChild(node);
}

function convertInlineStyles(root: ParentNode) {
  const doc = root.ownerDocument!;
  for (const element of [...root.querySelectorAll("span, font")]) {
    if (!(element instanceof HTMLElement)) continue;
    const italic = /italic/.test(element.style.fontStyle);
    const bold = Number.parseInt(element.style.fontWeight, 10) >= 600 || element.style.fontWeight === "bold";
    const underline = /underline/.test(element.style.textDecoration);
    let node: Node = element;
    if (italic) node = wrapWith(doc, node, "em");
    if (bold) node = wrapWith(doc, node, "strong");
    if (underline) node = wrapWith(doc, node, "u");
  }
}

function wrapWith(doc: Document, node: Node, tag: string) {
  if (!(node instanceof HTMLElement) || !node.parentNode) return node;
  const wrapper = doc.createElement(tag);
  node.parentNode.insertBefore(wrapper, node);
  wrapper.append(node);
  return wrapper;
}

function convertLists(root: ParentNode) {
  const lists = [...root.querySelectorAll("ul, ol")];
  for (const list of lists) {
    const parent = list.parentNode;
    if (!parent) continue;
    for (const item of [...list.querySelectorAll(":scope > li")]) {
      const paragraph = root.ownerDocument!.createElement("p");
      while (item.firstChild) paragraph.append(item.firstChild);
      parent.insertBefore(paragraph, list);
    }
    parent.removeChild(list);
  }
}

function stripNoise(root: ParentNode) {
  for (const node of [...root.querySelectorAll("script, style, meta, link, xml, title")]) {
    node.remove();
  }

  for (const node of [...root.querySelectorAll("pre, code, hr, table, img, svg, figure")]) {
    if (node.tagName === "HR") {
      const breakEl = root.ownerDocument!.createElement("p");
      breakEl.textContent = "* * *";
      node.replaceWith(breakEl);
      continue;
    }
    unwrapNode(node);
  }
}

function cleanAttributes(root: ParentNode) {
  for (const element of [...root.querySelectorAll("*")]) {
    if (!(element instanceof HTMLElement)) continue;
    const tag = element.tagName;
    if (tag === "DIV" && element.getAttribute("data-type") === "page-break") continue;

    if (!BLOCK_TAGS.has(tag) && !MARK_TAGS.has(tag)) {
      unwrapNode(element);
      continue;
    }

    const align = element.style.textAlign;
    const indent = element.style.textIndent;
    [...element.attributes].forEach((attr) => {
      if (attr.name === "style" || attr.name.startsWith("data-")) return;
      element.removeAttribute(attr.name);
    });

    const nextStyle: string[] = [];
    if (align === "center" || align === "right" || align === "justify" || align === "left") {
      nextStyle.push(`text-align: ${align}`);
    }
    if (indent && indent !== "0px") nextStyle.push(`text-indent: ${indent}`);
    if (nextStyle.length > 0) element.setAttribute("style", nextStyle.join("; "));
    else element.removeAttribute("style");
  }
}

export function sanitizePastedHtml(html: string) {
  if (typeof DOMParser === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  stripNoise(doc.body);
  convertLists(doc.body);
  convertInlineStyles(doc.body);
  cleanAttributes(doc.body);
  return doc.body.innerHTML;
}

export function plainTextToHtml(text: string) {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ");
  const blocks = normalized.split(/\n{2,}/);
  if (blocks.length === 1 && !normalized.includes("\n")) {
    return escapeHtml(normalized);
  }

  return blocks
    .map((block) => {
      const lines = escapeHtml(block.trim()).replaceAll("\n", "<br>");
      return `<p>${lines || "<br>"}</p>`;
    })
    .join("");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
