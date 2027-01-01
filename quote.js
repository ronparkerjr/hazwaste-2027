// The quote request: reading typed lines into items, drawing the truck, and the quote form.
// Loaded by page.js's pages before page.js; page.js owns the saved draft.
window.Load = (() => {
  const TYPES = [['steel', '55-gallon steel drum'], ['poly', '55-gallon poly drum'], ['d30', '30-gallon drum'], ['pail', '5-gallon pail'], ['tote', 'Tote (275 / 330 gallon)'], ['box', 'Cubic yard box'], ['bulk', 'Bulk / tanker'], ['other', 'Other / not sure']];
  const NAME = Object.fromEntries(TYPES);
  const clampQty = v => Math.max(1, Math.min(999, Math.round(+v) || 1));
  const count = items => items.reduce((n, i) => n + clampQty(i.qty), 0);

  // ---------- "4 drums of used solvent" -> { qty: 4, ty: 'steel', w: 'used solvent' }
  const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const NUM = `\\d{1,3}|${WORDS.join('|')}`;
  const BOXES = '(?:drum|barrel|tote|ibc|pail|bucket|box|boxe|tanker)s?';
  const kind = t => /tote|ibc/.test(t) ? 'tote' : /pail|bucket/.test(t) ? 'pail' : /box/.test(t) ? 'box' : /tanker|bulk/.test(t) ? 'bulk'
    : /30[\s-]*gal/.test(t) ? 'd30' : /poly|plastic/.test(t) ? 'poly' : 'steel';
  const line = s => {
    // count, a few describing words ("55-gallon poly"), the container, then what is in it
    const m = s.match(new RegExp(`^(?:(${NUM})\\b(?![\\s-]*gal)\\s*(?:x\\s+|×\\s*)?|an?\\s+)?((?:(?:\\d+[\\s-]*(?:gal(?:lon)?s?)|steel|metal|poly|plastic|ibc|cubic|yard|full|large|small)[\\s-]+)*${BOXES})\\b\\s*(?:of|with|containing|:|-|–)?\\s*(.*)$`, 'i'));
    if (m) return { qty: m[1] ? +m[1] || WORDS.indexOf(m[1].toLowerCase()) + 1 : 1, ty: kind(m[2].toLowerCase()), w: m[3].trim(), set: true };
    // anything else: keep every word, and take the count only when it is clearly a container count
    const n = s.match(new RegExp(`\\b(${NUM})\\b(?![\\s-]*gal)(?:[\\s-]+[\\w-]+){0,3}?[\\s-]+(${BOXES})\\b`, 'i'));
    return { qty: n ? +n[1] || WORDS.indexOf(n[1].toLowerCase()) + 1 : 1, ty: n ? kind(n[0].toLowerCase()) : 'other', w: s };
  };
  const SPLIT = new RegExp(`[\\n;]+|,\\s*(?:and\\s+)?(?=(?:${NUM})\\s)|\\s+(?:and|plus|&|\\+)\\s+(?=(?:${NUM})\\s)`, 'i');
  const parse = text => text.split(SPLIT).map(x => x.trim().replace(/^[-•*]\s*/, '')).filter(Boolean).map(line);

  // ---------- the truck, loaded with exactly the containers in the list
  const SIZE = { steel: [25, 37], poly: [25, 37], d30: [21, 30], pail: [15, 18], tote: [45, 44], box: [44, 40], bulk: [112, 44], other: [32, 32] };
  const draw = (t, x, y) => {
    const [w, h] = SIZE[t], r = (a, b, c, d, f, e = '') => `<rect x="${x + a}" y="${y + b}" width="${c}" height="${d}" fill="${f}"${e}/>`;
    if (t === 'tote') return r(1, 1, w - 2, h - 8, '#eaf2ff', ' rx="2"') + r(3, 14, w - 6, h - 23, '#8fb4f2') + [11, 22, 33].map(a => r(a, 1, 1.6, h - 8, '#5b6b8c')).join('') + r(1, 13, w - 2, 1.6, '#5b6b8c') + r(1, 25, w - 2, 1.6, '#5b6b8c') + r(16, -2, 13, 3, '#00082e') + r(0, h - 7, w, 3, '#00082e') + [1, 19, 38].map(a => r(a, h - 4, 6, 4, '#00082e')).join('');
    if (t === 'pail') return `<path d="M${x + 1} ${y + 3}h13l-1.5 15h-10z" fill="#fff"/>` + r(0, 1, 15, 3, '#0f3a92');
    if (t === 'box') return r(1, 0, w - 2, h - 5, '#d9a566') + r(1, 0, w - 2, 5, '#b98344') + r(18, 0, 8, h - 5, '#e9c08c') + r(0, h - 5, w, 5, '#7c5528');
    if (t === 'bulk') return r(0, 2, w, h - 8, '#dfe8f7', ' rx="18"') + r(4, 19, w - 8, 6, '#0f3a92') + r(50, -2, 12, 5, '#8294b5') + r(14, h - 7, 10, 7, '#00082e') + r(88, h - 7, 10, 7, '#00082e');
    if (t === 'other') return r(1, 1, w - 2, h - 2, '#fff', ' rx="2" stroke="#5b6b8c" stroke-width="2" stroke-dasharray="4 3"') + `<text x="${x + w / 2}" y="${y + 23}" text-anchor="middle" font-size="19" font-weight="800" fill="#0f3a92">?</text>`;
    const c = t === 'poly' ? '#1f5fe0' : t === 'd30' ? '#0f3a92' : '#118a0d';
    return r(0, 1, w, h - 1, c, ' rx="2"') + [0, h * .33, h * .64, h - 3].map(b => r(-1, b, w + 2, 2.6, c, ' rx="1.3"') + r(-1, b, w + 2, 2.6, '#00000030', ' rx="1.3"')).join('') + r(3, 3, 3, h - 6, '#ffffff45') + `<path d="M${x + w / 2} ${y + h * .4}l4.5 5.5-4.5 5.5-4.5-5.5z" fill="#fff"/>`;
  };
  const truck = items => {
    const all = items.flatMap(i => Array(Math.min(60, clampQty(i.qty))).fill(NAME[i.ty] ? i.ty : 'other'));
    // a small load is drawn large; it shrinks to fit as containers are added
    const need = all.reduce((n, t) => n + SIZE[t][0] + 4, 0), s = [2, 1.5, 1].find(k => need * k <= 334) || 1, X0 = 22 / s, X1 = 356 / s;
    const rows = [[]]; let x = X0, shown = 0;
    for (const t of all) {
      const w = SIZE[t][0];
      if (x + w > X1) { if (rows.length === 3) break; rows.push([]); x = X0; }
      rows.at(-1).push([t, x]); x += w + 4; shown++;
    }
    const more = count(items) - shown, floors = rows.length === 1 ? [184] : rows.length === 2 ? [184, 121] : [184, 133, 82];
    const load = rows.map((row, k) => (k ? `<rect x="16" y="${floors[k]}" width="340" height="4" fill="#5b6b8c"/>` : '') + `<g transform="scale(${s})">` + row.map(([t, a]) => draw(t, a, floors[k] / s - SIZE[t][1])).join('') + '</g>').join('');
    return `<svg viewBox="0 0 520 250" role="img" aria-label="Truck carrying ${count(items)} containers"><ellipse cx="262" cy="236" rx="250" ry="9" fill="#00082e" opacity=".22"/>
<path d="M10 24h352v166H10z" fill="#fff"/><path d="M16 30h340v154H16z" fill="#c9d8f3"/><path d="M10 24h352v8H10z" fill="#0f3a92"/>${load}
<path d="M6 184h380v18H6z" fill="#00082e"/><path d="M372 76h72q10 0 15 9l25 45 22 8q8 3 8 12v46q0 6-6 6H372z" fill="#0f3a92"/><path d="M396 90h42q6 0 9 5l20 37h-71z" fill="#cfe0ff"/><path d="M500 158h14v14h-14z" fill="#fff"/><path d="M372 142h142v6H372z" fill="#5fef45"/><path d="M500 190h18v12h-18z" fill="#00082e"/>
${[74, 128, 448].map(c => `<circle cx="${c}" cy="208" r="27" fill="#00082e"/><circle cx="${c}" cy="208" r="12" fill="#dfe8f7"/><circle cx="${c}" cy="208" r="4" fill="#00082e"/>`).join('')}
${more > 0 ? `<g><rect x="262" y="36" width="88" height="26" fill="#00082e"/><text x="306" y="54" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">+ ${more} more</text></g>` : ''}</svg>`;
  };
  return { TYPES, NAME, clampQty, count, parse, truck };
})();

// ---------- the form on the quote page. draft is the saved quote; save() stores it; clear() empties it
window.QuoteForm = (draft, save, clear) => {
  const $ = i => document.getElementById(i), { TYPES, NAME, clampQty, count } = window.Load;
  const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
  const files = { sds: [], photos: [] };
  let active = 0;
  const blank = () => ({ w: '', ty: draft.load || 'steel', qty: 1 });

  const cap = () => {
    const shown = draft.items.length ? draft.items : [blank()];
    const im = $('load'), src = im.src.replace(/[^/]+$/, `load-${(shown[active] || shown[0]).ty}.jpg`);
    if (im.src !== src) im.src = src;
    const n = count(shown);
    $('cap').innerHTML = `<b>Your load: ${n} container${n === 1 ? '' : 's'}</b><ul>${shown.map(i => `<li>${clampQty(i.qty)} × ${NAME[i.ty]}${i.w.trim() ? `<span>${esc(i.w.trim())}</span>` : ''}</li>`).join('')}</ul><span>${$('freq').value}</span>`;
  };
  const render = () => {
    const list = draft.items.length ? draft.items : (draft.items = [blank()]);
    active = Math.min(active, list.length - 1);
    $('items').innerHTML = list.map((it, i) => `<div class="item" role="group" aria-label="Item ${i + 1}" data-i="${i}">
<div class="ih"><b>Item ${i + 1}</b>${list.length > 1 ? `<button type="button" class="rm" aria-label="Remove item ${i + 1}">Remove</button>` : ''}</div>
<label class="f">What is the waste?<textarea class="iw" required placeholder="e.g. spent acetone and paint-related solvents from a finishing line">${esc(it.w)}</textarea></label>
<div class="f" role="group" aria-label="Container type, item ${i + 1}">Container type<div class="ty">${TYPES.map(([v, n]) => `<label><input type="radio" name="ty${i}" value="${v}"${v === it.ty ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div></div>
<div class="f"><label for="qty${i}">Quantity</label><div class="qn"><button type="button" data-d="-1" aria-label="One fewer, item ${i + 1}">−</button><input class="iq" id="qty${i}" type="number" min="1" max="999" required value="${esc(it.qty)}" inputmode="numeric"><button type="button" data-d="1" aria-label="One more, item ${i + 1}">+</button></div></div></div>`).join('');
    cap();
  };
  const fill = () => {
    render();
    if (draft.hz) $(draft.hz).checked = true;
    if (draft.freq) $('freq').value = draft.freq;
    $('city').value = draft.city; $('state').value = draft.state;
    $('qh').innerHTML = draft.town ? `Your ${esc(draft.town)} pickup, quoted today.` : 'Get your <span class="nb">same-day</span> quote.';
    cap();
  };
  const cardOf = el => { const c = el.closest('.item'); return c && +c.dataset.i; };

  $('form').addEventListener('input', e => {
    const t = e.target, i = cardOf(t);
    if (i != null) {
      active = i; const it = draft.items[i]; it.set = true;
      if (t.matches('.iw')) it.w = t.value;
      else if (t.matches('.iq')) it.qty = clampQty(t.value);
      else if (t.type === 'radio') it.ty = t.value;
    } else if (/^hz/.test(t.id)) draft.hz = t.id;
    else if (['freq', 'city', 'state'].includes(t.id)) { draft[t.id] = t.value; if (draft.city !== draft.town) draft.town = ''; }
    save(); cap();
  });
  $('items').addEventListener('click', e => {
    const b = e.target.closest('button'), i = b && cardOf(b);
    if (!b) return;
    if (b.dataset.d) {
      const q = b.parentNode.querySelector('.iq');
      q.value = clampQty((+q.value || 0) + +b.dataset.d); q.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      draft.items.splice(i, 1); active = Math.max(0, i - 1); save(); render();
      $('items').querySelectorAll('.iw')[active].focus();
    }
  });
  $('add').onclick = () => {
    draft.items.push(blank()); active = draft.items.length - 1; save(); render();
    $('items').querySelectorAll('.iw')[active].focus();
  };

  // ---------- uploads: each button adds to its own list, several at a time
  const MAX = (window.QUOTE?.maxMB || 20) * 1048576;
  const mb = n => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
  const size = () => [...files.sds, ...files.photos].reduce((n, f) => n + f.size, 0);
  const showFiles = () => {
    for (const k of ['sds', 'photos']) $(k + '-l').innerHTML = files[k].map((f, i) => `<li><span>${esc(f.name)}</span><i>${mb(f.size)}</i><button type="button" data-k="${k}" data-n="${i}" aria-label="Remove ${esc(f.name)}">×</button></li>`).join('');
    const over = size() > MAX;
    $('ferr').hidden = !over;
    $('ferr').textContent = over ? `These files come to ${mb(size())}. The limit is ${mb(MAX)} in total. Please remove one or more.` : '';
    return !over;
  };
  for (const k of ['sds', 'photos']) {
    $(k).onchange = e => {
      for (const f of e.target.files) if (!files[k].some(g => g.name === f.name && g.size === f.size && g.lastModified === f.lastModified)) files[k].push(f);
      e.target.value = ''; showFiles();
    };
    $(k + '-l').onclick = e => { const b = e.target.closest('button'); if (b) { files[k].splice(+b.dataset.n, 1); showFiles(); } };
  }

  // ---------- sending: plain named fields, so any inbox, form service or CRM can read them
  const payload = () => {
    const d = new FormData, v = i => $(i).value.trim(), items = draft.items;
    d.append('subject', `Quote request: ${count(items)} containers from ${v('co')}`);
    d.append('company', v('co')); d.append('email', v('email')); d.append('phone', v('phone'));
    d.append('waste_street', v('street')); d.append('waste_city', v('city')); d.append('waste_state', v('state'));
    d.append('pickup_frequency', $('freq').value);
    d.append('hazardous', document.querySelector('[name=hz]:checked')?.value || 'Not stated');
    d.append('item_count', items.length); d.append('container_count', count(items));
    items.forEach((it, i) => {
      d.append(`item_${i + 1}_quantity`, clampQty(it.qty)); d.append(`item_${i + 1}_container`, NAME[it.ty]); d.append(`item_${i + 1}_contents`, it.w.trim());
    });
    files.sds.forEach((f, i) => d.append(`sds_sheet_${i + 1}`, f, f.name));
    files.photos.forEach((f, i) => d.append(`photo_${i + 1}`, f, f.name));
    return d;
  };
  const say = (t, bad) => { const p = $('done'); p.textContent = t; p.className = bad ? 'bad' : ''; p.hidden = false; p.focus(); };
  const CALL = 'call (855) 754-3598 or email info@HazWasteSolutions.com';
  $('form').onsubmit = async e => {
    e.preventDefault();
    $('done').hidden = true;
    const empty = [...$('items').querySelectorAll('.iw')].find(t => !t.value.trim());
    if (empty) { empty.focus(); return say('Please say what the waste is for every item.', true); }
    if (!showFiles()) return $('ferr').scrollIntoView({ block: 'center' });
    const url = window.QUOTE?.endpoint;
    if (!url) return say(`Design preview: this form isn’t connected yet, so nothing was sent. To reach the company now, ${CALL}.`, true);
    const b = $('send'), label = b.textContent;
    b.disabled = true; b.textContent = 'Sending…';
    try {
      const r = await fetch(url, { method: 'POST', body: payload(), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const s = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
      const sent = `Sent: ${s(draft.items.length, 'item')}, ${s(count(draft.items), 'container')}, ${s(files.sds.length, 'SDS sheet')}, ${s(files.photos.length, 'photo')}. Your quote will go to ${$('email').value.trim()}.`;
      files.sds.length = files.photos.length = 0; clear(); $('form').reset(); showFiles(); fill(); say(sent);
    } catch (err) {
      console.error('Quote not sent:', err);
      say(`Your request was not sent. Nothing you entered is lost: please try again, or ${CALL}.`, true);
    } finally { b.disabled = false; b.textContent = label; }
  };
  return { fill };
};
