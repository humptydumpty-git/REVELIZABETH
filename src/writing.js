const SAFE_TAGS = new Set(['P','STRONG','B','EM','I','U','UL','OL','LI','BLOCKQUOTE','H1','H2','H3','H4','H5','H6','BR','A']);
const DROP_TAGS = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','SVG','MATH','TEMPLATE']);

function appendInline(target, text) {
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*(.+?)\*\*|__(.+?)__|\*([^*\n]+)\*|_([^_\n]+)_/g;
  let cursor = 0;
  let match;
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) target.append(document.createTextNode(text.slice(cursor, match.index)));
    if (match[1] !== undefined) {
      const link = document.createElement('a');
      link.href = match[2];
      link.rel = 'noopener noreferrer';
      appendInline(link, match[1]);
      target.append(link);
    } else if (match[3] !== undefined || match[4] !== undefined) {
      const strong = document.createElement('strong');
      appendInline(strong, match[3] ?? match[4]);
      target.append(strong);
    } else {
      const emphasis = document.createElement('em');
      appendInline(emphasis, match[5] ?? match[6]);
      target.append(emphasis);
    }
    cursor = pattern.lastIndex;
  }
  if (cursor < text.length) target.append(document.createTextNode(text.slice(cursor)));
}

function renderTextBlocks(target, text) {
  text.replace(/\r/g, '').split(/\n\s*\n/).map(block => block.trim()).filter(Boolean).forEach(block => {
    const heading = /^(#{1,6})\s+(.+)$/.exec(block);
    if (heading) {
      const label = heading[2].trim();
      // Section labels are useful in the editor, but not as generic reader headings.
      if (!/^(?:main\s+)?body$/i.test(label)) {
        const headingElement = document.createElement(heading[1].length === 3 ? 'h3' : 'h2');
        appendInline(headingElement, label);
        target.append(headingElement);
      }
      return;
    }

    const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length && lines.every(line => /^[-*•]\s+/.test(line))) {
      const list = document.createElement('ul');
      lines.forEach(line => {
        const item = document.createElement('li');
        appendInline(item, line.replace(/^[-*•]\s+/, ''));
        list.append(item);
      });
      target.append(list);
      return;
    }
    if (lines.length && lines.every(line => /^\d+[.)]\s+/.test(line))) {
      const list = document.createElement('ol');
      lines.forEach(line => {
        const item = document.createElement('li');
        appendInline(item, line.replace(/^\d+[.)]\s+/, ''));
        list.append(item);
      });
      target.append(list);
      return;
    }
    if (lines.every(line => /^>\s?/.test(line))) {
      const quote = document.createElement('blockquote');
      appendInline(quote, lines.map(line => line.replace(/^>\s?/, '')).join(' '));
      target.append(quote);
      return;
    }

    const paragraph = document.createElement('p');
    appendInline(paragraph, lines.join(' '));
    target.append(paragraph);
  });
}

function appendInlineSanitized(target, source) {
  if (source.nodeType === Node.TEXT_NODE) {
    appendInline(target, source.textContent);
    return;
  }
  if (source.nodeType !== Node.ELEMENT_NODE || DROP_TAGS.has(source.tagName)) return;
  if (['P','H1','H2','H3','H4','H5','H6','UL','OL','LI','BLOCKQUOTE'].includes(source.tagName)) {
    appendSanitized(target, source);
    return;
  }
  if (source.tagName === 'BR') {
    target.append(document.createElement('br'));
    return;
  }

  const tag = source.tagName;
  const isInline = ['STRONG','B','EM','I','U','A'].includes(tag);
  if (!isInline) {
    [...source.childNodes].forEach(child => appendInlineSanitized(target, child));
    return;
  }
  const normalizedTag = tag === 'B' ? 'STRONG' : tag === 'I' ? 'EM' : tag;
  const element = document.createElement(normalizedTag.toLowerCase());
  if (tag === 'A') {
    const href = source.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href)) {
      [...source.childNodes].forEach(child => appendInlineSanitized(target, child));
      return;
    }
    element.href = href;
    element.rel = 'noopener noreferrer';
  }
  [...source.childNodes].forEach(child => appendInlineSanitized(element, child));
  target.append(element);
}

function appendSanitized(target, source) {
  if (source.nodeType === Node.TEXT_NODE) {
    if (source.textContent.trim()) renderTextBlocks(target, source.textContent);
    return;
  }
  if (source.nodeType !== Node.ELEMENT_NODE || DROP_TAGS.has(source.tagName)) return;

  const tag = source.tagName;
  if (['DIV','SECTION','ARTICLE','MAIN'].includes(tag)) {
    [...source.childNodes].forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) renderTextBlocks(target, child.textContent);
      else appendSanitized(target, child);
    });
    return;
  }
  if (!SAFE_TAGS.has(tag)) {
    // Preserve semantic emphasis from styled spans (common in AI and Word HTML),
    // while deliberately dropping font, size, color, and alignment attributes.
    const style = source.style;
    const emphasis = [];
    if (style?.fontWeight === 'bold' || Number(style?.fontWeight) >= 600) emphasis.push('strong');
    if (style?.fontStyle === 'italic') emphasis.push('em');
    if (style?.textDecorationLine?.includes('underline') || style?.textDecoration?.includes('underline')) emphasis.push('u');
    let parent = target;
    emphasis.forEach(name => {
      const wrapper = document.createElement(name);
      parent.append(wrapper);
      parent = wrapper;
    });
    [...source.childNodes].forEach(child => appendInlineSanitized(parent, child));
    return;
  }

  const normalizedTag = ['H1','H2'].includes(tag) ? 'H2' : /^H[3-6]$/.test(tag) ? 'H3' : tag === 'B' ? 'STRONG' : tag === 'I' ? 'EM' : tag;
  const element = document.createElement(normalizedTag.toLowerCase());
  if (tag === 'A') {
    const href = source.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href)) {
      [...source.childNodes].forEach(child => appendInlineSanitized(target, child));
      return;
    }
    element.href = href;
    element.rel = 'noopener noreferrer';
  }
  if (/^H[1-6]$/.test(tag)) {
    const title = source.textContent.trim();
    if (/^(?:main\s+)?body$/i.test(title)) return;
  }
  if (tag === 'BR') {
    target.append(element);
    return;
  }
  const inlineContainer = ['P','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','LI','STRONG','B','EM','I','U','A'].includes(tag);
  [...source.childNodes].forEach(child => inlineContainer
    ? appendInlineSanitized(element, child)
    : appendSanitized(element, child));
  target.append(element);
}

/** Render article-like content from admin HTML, pasted Markdown, or plain text
 * through the same safe semantic markup and shared reader CSS. */
export function renderWriting(container, content) {
  container.replaceChildren();
  const source = String(content || '');
  if (!source.trim()) return;
  const parsed = new DOMParser().parseFromString(`<div>${source}</div>`, 'text/html').body.firstElementChild;
  [...parsed.childNodes].forEach(node => appendSanitized(container, node));
}
