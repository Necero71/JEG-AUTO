/* JEG Auto test app — Phase 1 customer app (find → quote → WhatsApp) */
(() => {
  'use strict';

  const BRANCHES = [
    { id: 'boks-eg', city: 'Boksburg', unit: 'Engine & Gearbox', address: '231 Commissioner St, Boksburg, 1459', phones: ['+27 63 049 3038', '+27 11 892 4747'], wa: '27630493038' },
    { id: 'geo-eg',  city: 'George',   unit: 'Engine & Gearbox', address: '13 Buitekant Street, George Industria', phones: ['+27 73 284 4218'], wa: '27732844218' },
    { id: 'boks-p',  city: 'Boksburg', unit: 'New & Used Parts', address: '216 Commissioner St, Boksburg, 1459', phones: ['+27 63 049 3038', '+27 10 446 9957'], wa: '27630493038' },
    { id: 'geo-p',   city: 'George',   unit: 'New & Used Parts', address: '13 Buitekant Street, George Industria', phones: ['+27 71 876 3034'], wa: '27718763034' }
  ];
  const CATEGORIES = ['Engines', 'Gearboxes', 'Used parts', 'New parts', 'Strip vehicles', 'Earth moving'];
  const MAKES = ['Toyota', 'VW', 'Opel', 'BMW', 'Ford', 'Audi', 'Nissan', 'Mercedes-Benz'];

  const state = { items: [], q: '', cat: 'All', make: 'All', sel: null, branch: 'boks-eg', tab: 'find' };

  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== null && v !== undefined) n.setAttribute(k, v);
    }
    for (const kid of kids.flat()) n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    return n;
  };
  const rand = (n) => (n == null ? 'POA' : 'R' + Number(n).toLocaleString('en-ZA').replace(/[\s, ]/g, ' '));
  const telHref = (p) => 'tel:' + p.replace(/\s/g, '');
  const store = {
    get(k) { try { return localStorage.getItem(k) || ''; } catch { return ''; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
  };

  /* ---------- data ---------- */
  async function loadStock() {
    try {
      const res = await fetch('data/stock.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      state.items = Array.isArray(data.items) ? data.items : [];
    } catch (err) {
      console.warn('[JEG] stock load failed', err);
      state.items = [];
    }
    renderResults();
  }

  /* ---------- find ---------- */
  function renderChips(container, values, key) {
    container.replaceChildren(...['All', ...values].map((v) =>
      el('button', {
        class: 'chip', type: 'button', 'aria-pressed': String(state[key] === v),
        onclick: () => { state[key] = v; renderChips(container, values, key); renderResults(); }
      }, v)
    ));
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return state.items.filter((it) =>
      (state.cat === 'All' || it.category === state.cat) &&
      (state.make === 'All' || it.make === state.make) &&
      (!q || [it.name, it.code, it.make, it.category].join(' ').toLowerCase().includes(q))
    );
  }

  function renderResults() {
    const list = filtered();
    $('count').textContent = `${list.length} in stock`;
    $('results').replaceChildren(...list.map((it) =>
      el('article', { class: 'card' },
        el('div', { class: 'card-top' },
          el('div', {},
            el('p', { class: 'tag' }, `${it.make} · ${it.category}`),
            el('h2', { class: 'card-name' }, it.name),
            el('p', { class: 'card-meta' }, `Code ${it.code} · ${it.branch}`)
          ),
          el('p', { class: 'price' }, rand(it.price))
        ),
        el('button', { class: 'btn', type: 'button', onclick: () => pickItem(it) }, 'Request quote')
      )
    ));
    $('empty').hidden = list.length !== 0;
  }

  function pickItem(it) {
    state.sel = it;
    const city = it.branch === 'George' ? 'geo' : 'boks';
    state.branch = city + (['Engines', 'Gearboxes'].includes(it.category) ? '-eg' : '-p');
    go('quote');
  }

  /* ---------- quote ---------- */
  function renderQuote() {
    const it = state.sel;
    $('selCard').hidden = !it;
    $('partWrap').hidden = !!it;
    if (it) {
      $('selTag').textContent = `${it.make} · ${it.category}`;
      $('selName').textContent = it.name;
      $('selMeta').textContent = `Code ${it.code} · Listed ${rand(it.price)}`;
    }
    $('branchGrid').replaceChildren(...BRANCHES.map((b) =>
      el('button', {
        class: 'branch', type: 'button', role: 'radio', 'aria-checked': String(state.branch === b.id),
        onclick: () => { state.branch = b.id; renderQuote(); }
      }, el('strong', {}, b.city), el('span', {}, b.unit))
    ));
    updateLinks();
  }

  function updateLinks() {
    const b = BRANCHES.find((x) => x.id === state.branch) || BRANCHES[0];
    const it = state.sel;
    const vehicle = $('vehicle').value.trim();
    const what = it ? `${it.name} (${it.code}), listed at ${rand(it.price)}` : ($('partReq').value.trim() || '[describe the part]');
    const msg = `Hi JEG Auto (${b.city} · ${b.unit}), I'd like a quote on: ${what}.` +
      (vehicle ? ` Vehicle: ${vehicle}.` : '') + ' (Sent from the JEG Auto app)';
    $('waBtn').href = `https://wa.me/${b.wa}?text=${encodeURIComponent(msg)}`;
    $('callBtn').href = telHref(b.phones[0]);
    $('callBtn').textContent = `Call ${b.city} · ${b.phones[0]}`;
  }

  /* ---------- branches ---------- */
  function renderBranches() {
    $('branchList').replaceChildren(...BRANCHES.map((b) =>
      el('article', { class: 'br-card' },
        el('p', { class: 'tag' }, b.unit),
        el('h2', {}, b.city),
        el('p', { class: 'muted' }, b.address),
        el('p', { class: 'muted' }, b.phones.join(' · ')),
        el('div', { class: 'br-actions' },
          el('a', { class: 'btn wa', href: `https://wa.me/${b.wa}`, target: '_blank', rel: 'noopener' }, 'WhatsApp'),
          el('a', { class: 'btn outline', href: telHref(b.phones[0]) }, 'Call')
        )
      )
    ));
  }

  /* ---------- nav ---------- */
  function go(tab, push = true) {
    if (!['find', 'quote', 'branches'].includes(tab)) tab = 'find';
    state.tab = tab;
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== tab;
    for (const t of document.querySelectorAll('.tab')) {
      if (t.dataset.tab === tab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    }
    if (tab === 'quote') renderQuote();
    if (push && location.hash !== '#' + tab) history.pushState(null, '', '#' + tab);
    window.scrollTo(0, 0);
  }

  /* ---------- install prompt ---------- */
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    $('installBtn').hidden = false;
  });
  window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; deferredPrompt = null; });

  /* ---------- boot ---------- */
  function init() {
    renderChips($('catChips'), CATEGORIES, 'cat');
    renderChips($('makeChips'), MAKES, 'make');
    renderBranches();

    $('q').addEventListener('input', (e) => { state.q = e.target.value; renderResults(); });
    $('askBtn').addEventListener('click', () => {
      state.sel = null;
      $('partReq').value = state.q;
      go('quote');
    });
    $('clearSel').addEventListener('click', () => { state.sel = null; go('find'); });
    $('vehicle').value = store.get('jeg.vehicle');
    $('vehicle').addEventListener('input', (e) => { store.set('jeg.vehicle', e.target.value); updateLinks(); });
    $('partReq').addEventListener('input', updateLinks);
    $('installBtn').addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      $('installBtn').hidden = true;
    });
    for (const t of document.querySelectorAll('.tab')) t.addEventListener('click', () => go(t.dataset.tab));
    window.addEventListener('popstate', () => go(location.hash.slice(1), false));

    go(location.hash.slice(1) || 'find', false);
    loadStock();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch((err) => console.warn('[JEG] SW failed', err));
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
