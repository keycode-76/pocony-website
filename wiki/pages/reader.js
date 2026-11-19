
(() => {
  const route = '#wiki/pages/';
  const directory = './wiki/pages/';
  let pagesRequest;
  let activePageRequest;

  async function readJson(path) {
    const response = await fetch(directory + path);
    if (!response.ok) throw new Error('Wiki page request failed');
    return response.json();
  }

  function loadPages() {
    pagesRequest ??= readJson('index.json').catch(error => {
      pagesRequest = null;
      throw error;
    });
    return pagesRequest;
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function pageLink(label, key, className) {
    const link = element('a', label, className);
    link.href = route + key;
    return link;
  }

  function retryButton(label, action) {
    const button = element('button', label, 'btn');
    button.type = 'button';
    button.onclick = action;
    return button;
  }

  window.loadWikiPageCards = async function loadWikiPageCards(folderIcon) {
    const status = document.getElementById('wiki-page-status');
    status.textContent = 'Loading guides…';
    try {
      const pages = await loadPages();
      for (const { id, title } of pages) {
        const link = pageLink(title, id, 'card');
        const image = element('span', '', 'fl');
        image.innerHTML = folderIcon;
        link.prepend(image);
        status.before(link);
      }
      status.remove();
    } catch {
      status.replaceChildren(retryButton('Retry loading guides', () => loadWikiPageCards(folderIcon)));
    }
  };

  function renderRows(rows) {
    const article = element('article', '', 'wiki-page-rows');
    let bullets;
    for (const row of rows) {
      if (row && typeof row.bullet === 'string') {
        if (!bullets) {
          bullets = element('ul');
          article.append(bullets);
        }
        bullets.append(element('li', row.bullet));
        continue;
      }
      bullets = null;
      if (typeof row === 'string') {
        article.append(element('p', row.trim()));
      } else if (Array.isArray(row)) {
        const images = element('div', '', 'wiki-page-icons');
        for (const key of row.filter(Boolean)) {
          const image = element('img');
          image.src = directory + 'icons/' + encodeURIComponent(key) + '.png';
          image.alt = '';
          images.append(image);
        }
        article.append(images);
      }
    }
    return article;
  }

  window.openWikiPage = async function openWikiPage(id) {
    const title = document.getElementById('wiki-page-title');
    const content = document.getElementById('wiki-page-content');
    const links = document.getElementById('wiki-page-links');
    const hash = location.hash;
    const request = Symbol();
    activePageRequest = request;
    const isCurrent = () => activePageRequest === request && location.hash === hash;

    title.textContent = 'Wiki';
    content.replaceChildren(element('p', 'Loading page…'));
    links.replaceChildren();

    try {
      const pages = await loadPages();
      if (!isCurrent()) return;
      const index = pages.findIndex(page => page.id === id);
      if (index < 0) {
        content.replaceChildren(element('p', 'This Wiki page could not be found.'));
        return;
      }

      const { writer, rows } = await readJson(id + '/page.json');
      if (!isCurrent()) return;
      title.textContent = pages[index].title;
      content.replaceChildren(element('p', writer, 'lead'), renderRows(rows));
      if (index > 0) links.append(pageLink('Previous', pages[index - 1].id, 'btn'));
      if (index + 1 < pages.length) links.append(pageLink('Next', pages[index + 1].id, 'btn'));
    } catch {
      if (!isCurrent()) return;
      content.replaceChildren(
        element('p', 'Could not load this Wiki page.'),
        retryButton('Try again', () => openWikiPage(id))
      );
    }
  };
})();
