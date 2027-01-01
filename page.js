{
const $ = i => document.getElementById(i), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// ---------- a refresh starts at the top of the page; Back and Forward still return to where you were
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  const top = () => scrollTo({ top: 0, behavior: 'instant' });
  history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  top();
  addEventListener('load', () => { top(); setTimeout(() => history.scrollRestoration = 'auto', 300); });
}

// ---------- quote draft: what the visitor has picked so far, kept for this browser tab only.
// Contact details and files are never stored.
const KEY = 'hw-quote';
const EMPTY = () => ({ items: [], hz: '', freq: '', city: '', state: '', town: '', load: '' });
const draft = EMPTY();
const readDraft = () => { Object.assign(draft, EMPTY()); try { Object.assign(draft, JSON.parse(sessionStorage.getItem(KEY))); } catch {} };
const saveDraft = () => { try { sessionStorage.setItem(KEY, JSON.stringify(draft)); } catch {} };
const clearDraft = () => { const load = draft.load; Object.assign(draft, EMPTY(), { load }); saveDraft(); };
readDraft();
// an item counts once it says what it is, or its container or count has been chosen
const real = () => draft.items.filter(i => i.w.trim() || i.set);
const at = t => draft.items.findIndex(i => i.w.trim() === t);
const sync = () => {
  $$('[data-pick]').forEach(b => {
    const on = at(b.dataset.pick) >= 0;
    b.setAttribute('aria-pressed', on);
    if (b.closest('.items')) b.textContent = on ? 'Added' : 'Add to quote';
  });
  const n = real().length;
  $('tray').hidden = !n || !!$('form');
  $('tn').textContent = `${n} item${n === 1 ? '' : 's'} in your quote`;
  truck();
};
// tapping a material adds it as an item of its own; tapping again takes it back out
const toggle = t => {
  draft.items = real();
  if (at(t) >= 0) draft.items.splice(at(t), 1); else draft.items.push({ w: t, ty: draft.load || 'steel', qty: 1 });
  saveDraft(); sync();
};

// ---------- home page box: each line becomes an item, and the truck shows the load as it is typed
function truck() {
  if (!$('truck')) return;
  const mine = [...real(), ...Load.parse($('start').value)], list = mine.length ? mine : Load.parse($('start').placeholder), n = Load.count(list);
  $('truck').innerHTML = Load.truck(list);
  $('tl').innerHTML = `Your load: ${n} container${n === 1 ? '' : 's'}${mine.length ? '' : ' <span>Example</span>'}`;
}
if ($('ask')) {
  $('start').oninput = truck;
  $('ask').onsubmit = e => {
    e.preventDefault();
    draft.items = [...real(), ...Load.parse($('start').value)];
    saveDraft(); $('start').value = '';
    location.href = document.querySelector('header .btn').href;
  };
}

if ($('look')) $('look').oninput = e => {
  const q = e.target.value.trim().toLowerCase().replace(/\?+$/, '').replace(/(ies|s)$/, '');
  const cs = new Set;
  $$('.cat').forEach(c => {
    const h = c.querySelector('h3').textContent;
    let any = !q || h.toLowerCase().includes(q);
    if (q && any) cs.add(h);
    $$('.m', c).forEach(b => {
      const y = !!q && b.textContent.toLowerCase().includes(q);
      b.classList.toggle('hit', y);
      if (y) { any = true; cs.add(h); }
    });
    c.classList.toggle('off', !any);
  });
  $('hit').classList.toggle('no', !!q && !cs.size);
  $('hit').textContent = !q ? 'Tap any material below to add it to your quote.'
    : cs.size ? `Yes. Listed under ${[...cs].join(', ').toLowerCase()}.`
    : 'Not listed by that name. Call (855) 754-3598 and ask us.';
};

// ---------- service map
const land = (d, f) => `<path d="${d}" fill="${f}" stroke="#e4edf9" stroke-width="2.5"/>`;
const drawMaps = () => $$('svg[data-map]:empty').forEach(m => m.innerHTML =
  land(MAP.near, '#c9d8f3') + land(MAP.pa, '#1f5fe0') + land(MAP.nj, '#118a0d') + land(MAP.md, '#0f3a92') + land(MAP.nc, '#0f3a92') + land(MAP.ga, '#1f5fe0') +
  [['Pennsylvania', 400, 82], ['North Carolina', 368, 474], ['Georgia', 108, 628], ['Maryland', 622, 222, 1]].map(([n, x, y, out]) => `<text class="sn${out ? ' out' : ''}" x="${x}" y="${y}" text-anchor="${out ? 'start' : 'middle'}">${n}</text>`).join('') +
  SITE.states.flatMap(s => s[2].map(t => [s[0], ...t])).map(([s, n, lon, lat, tx, ty, an, out]) => {
    const x = ((lon + 85.7) * 51.2).toFixed(1), y = ((42.45 - lat) * 64).toFixed(1);
    return `<g class="t" data-t="${n}, ${s}">${out ? `<path d="M${x} ${y}L${an === 'end' ? tx + 4 : tx - 4} ${ty - 5}"/>` : ''}<circle class="pt" cx="${x}" cy="${y}" r="4.5"/><text x="${tx}" y="${ty}" text-anchor="${an}"${out ? ' class="out"' : ''}>${n}</text></g>`;
  }).join(''));
drawMaps();
const hover = on => e => {
  const t = e.target.closest?.('li[data-t],a[data-town]');
  if (t) $$(`.t[data-t="${t.dataset.t || `${t.dataset.town}, ${t.dataset.state}`}"]`).forEach(g => g.classList.toggle('on', on));
  const p = on && e.target.closest?.('[data-ph]');
  if (p) $('swap').src = $('swap').src.replace(/[^/]+$/, p.dataset.ph + '.jpg');
};
document.addEventListener('mouseover', hover(true));
document.addEventListener('mouseout', hover(false));
document.addEventListener('focusin', hover(true));

// ---------- quote page
if (document.body.dataset.load) { draft.load = document.body.dataset.load; saveDraft(); }
const form = $('form') && QuoteForm(draft, saveDraft, clearDraft);
form?.fill();
sync();
// the back button can restore a page as it was: catch up with picks made since
addEventListener('pageshow', e => { if (e.persisted) { readDraft(); form?.fill(); sync(); } });
// TODO when going live: post the contact form to the company's inbox as well
if ($('msg')) $('msg').onsubmit = e => { e.preventDefault(); $('sent').hidden = false; };

// ---------- Services, Industries and Markets submenus: hover with a mouse, arrow button for touch and keyboard
$$('.dd').forEach(d => {
  const b = d.querySelector('button');
  let wait;
  const set = on => { clearTimeout(wait); d.classList.toggle('open', on); b.setAttribute('aria-expanded', on); };
  const later = (on, ms) => { clearTimeout(wait); wait = setTimeout(set, ms, on); };
  b.onclick = () => set(!d.classList.contains('open'));
  if (d.closest('#menu')) return;
  // short pauses: no flash as the pointer crosses the menu, no slamming shut if it slips off
  d.onpointerenter = e => { if (e.pointerType === 'mouse') later(true, 90); };
  d.onpointerleave = e => { if (e.pointerType === 'mouse') later(false, 160); };
  // with a mouse the panel is already open, so clicking the arrow must not close it
  b.onclick = e => set(e.detail && d.matches(':hover') && matchMedia('(hover:hover)').matches ? true : !d.classList.contains('open'));
  d.addEventListener('focusout', e => { if (e.relatedTarget && !d.contains(e.relatedTarget)) set(false); });
  d.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('pointerdown', e => { if (!d.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !d.classList.contains('open')) return;
    if (d.contains(document.activeElement)) b.focus();
    set(false);
  });
});

// ---------- clicks shared by every page
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pick]');
  if (b) return toggle(b.dataset.pick);
  const a = e.target.closest('a');
  if (!a) return;
  if (a.closest('#menu')) $('menu').open = false;
  if (a.dataset.town) { draft.city = draft.town = a.dataset.town; draft.state = a.dataset.state; saveDraft(); }
  // already on the quote page: update the form in place so nothing typed is lost
  if (form && a.href === location.href.split(/[?#]/)[0]) { e.preventDefault(); form.fill(); scrollTo({ top: 0 }); }
});
}
