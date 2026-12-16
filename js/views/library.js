// Çıra — Bilgi kütüphanesi
import { h, icon, clear, rich, norm, debounce } from '../util.js';
import { chips, input, empty, sectionTitle } from '../ui.js';
import { ARTICLES, CATS, LEVELS, articleById } from '../content.js';

export function renderLibrary() {
  let level = null, query = '';
  const list = h('div');
  const draw = () => {
    clear(list);
    let arts = ARTICLES;
    if (level) arts = arts.filter(a => a.level === level);
    if (query) { const q = norm(query); arts = arts.filter(a => norm(a.title + ' ' + a.short + ' ' + a.body.join(' ')).includes(q)); }
    if (!arts.length) { list.append(empty('search', 'Sonuç yok', '')); return; }
    for (const c of CATS) {
      const inCat = arts.filter(a => a.cat === c.id);
      if (!inCat.length) continue;
      list.append(h('section', null, sectionTitle(c.name), h('div', { class: 'list' }, inCat.map(a =>
        h('a', { href: '#/yazi/' + a.id, class: 'card art-card' },
          h('span', { class: 'lvl lvl-' + a.level }, LEVELS[a.level].label),
          h('h3', null, a.title),
          h('p', { class: 'muted small' }, rich(a.short)))))));
    }
  };
  draw();
  const search = input({ type: 'search', placeholder: 'Ara: uyku, erteleme, ilaç…', oninput: debounce(() => { query = search.value; draw(); }, 150) });
  return h('div', { class: 'library' },
    h('div', { class: 'lib-intro' },
      h('h2', null, 'Kanıta dayalı, abartısız.'),
      h('p', { class: 'muted' }, 'Her yazının bir kanıt rozeti ve kaynakları var. Tekrarlanamamış popüler bulgular açıkça işaretli.')),
    search,
    chips(Object.entries(LEVELS).map(([k, v]) => [k, v.label]), null, v => { level = v; draw(); }, 'scroll toggle'),
    list);
}

export function renderArticle(ctx) {
  const a = articleById(ctx.args[0]);
  if (!a) return empty('bulb', 'Yazı bulunamadı', '', h('a', { href: '#/bilgi', class: 'btn' }, 'Kütüphaneye dön'));
  ctx.setTitle(CATS.find(c => c.id === a.cat)?.name || 'Bilgi');
  const lv = LEVELS[a.level];
  const idx = ARTICLES.indexOf(a);
  const next = ARTICLES[(idx + 1) % ARTICLES.length];
  return h('article', { class: 'article' },
    h('div', { class: 'lvl-box lvl-' + a.level }, h('b', null, lv.label), h('span', null, lv.desc)),
    h('h1', null, a.title),
    h('p', { class: 'lead' }, rich(a.short)),
    a.body.map(p => h('p', null, rich(p))),
    a.doIt && a.doIt.length ? h('div', { class: 'art-box do' }, h('h3', null, icon('check'), 'Uygulamada'), h('ul', null, a.doIt.map(x => h('li', null, rich(x))))) : null,
    a.caution && a.caution.length ? h('div', { class: 'art-box caution' }, h('h3', null, icon('alert'), 'Sınırlar ve dikkat'), h('ul', null, a.caution.map(x => h('li', null, rich(x))))) : null,
    a.links && a.links.length ? h('div', { class: 'row gap wrap' }, a.links.map(([l, href]) => h('a', { href, class: 'btn small' }, l, icon('right')))) : null,
    h('details', { class: 'refs' }, h('summary', null, `Kaynaklar (${a.refs.length})`), h('ol', null, a.refs.map(r => h('li', null, r)))),
    h('a', { href: '#/yazi/' + next.id, class: 'card next-art' }, h('span', { class: 'muted small' }, 'Sonraki'), h('b', null, next.title), icon('right')));
}
