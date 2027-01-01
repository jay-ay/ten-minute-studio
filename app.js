'use strict';
{
const $ = i => document.getElementById(i), view = $('view'), dlg = $('dlg'), run = $('run');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TYPE = Object.fromEntries(WEEK.map(w => [w.id, w])), DAY = 864e5;
const still = matchMedia('(prefers-reduced-motion:reduce)');
const slotsOf = t => (TYPE[t].slots || []).flatMap(s => s.split('/'));
const mmss = s => { s = Math.max(0, Math.ceil(s - 1e-6)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); };
const midnight = t => new Date(t).setHours(0, 0, 0, 0);
const weeksApart = (a, b) => Math.round((monday(b) - monday(a)) / (7 * DAY));
const dayName = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'short' });
const dateName = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/* ---------- storage: IndexedDB on the device; the Claude-hosted copy also syncs to its own store ---------- */
let rows = new Map(), set = { sound: 'voice', warm: true }, idb = null, cloud = null, canSave = true;
const tx = (store, mode, fn) => new Promise((ok, no) => { if (!idb) return ok(); const t = idb.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); });
const openDb = () => new Promise(ok => { try { const r = indexedDB.open('ten-minute-studio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('sessions', { keyPath: 'id' }); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
const all = () => [...rows.values()].filter(r => !r._d).sort((a, b) => a.at - b.at);
const strip = ({ _p, _d, ...r }) => r;
const keep = async r => { try { await tx('sessions', 'readwrite', s => s.put(r)); } catch { canSave = false; } };
const drop = async id => { try { await tx('sessions', 'readwrite', s => s.delete(id)); } catch { } };
const queue = {};
function push(id) {
  if (!cloud) return;
  queue[id] = (queue[id] || Promise.resolve()).then(async () => {
    const r = rows.get(id); if (!r || !r._p) return;
    try {
      if (r._d) { await cloud.doc('sessions/' + id).delete(); if (rows.get(id) === r) { rows.delete(id); await drop(id); } }
      else { await cloud.doc('sessions/' + id).set(strip(r)); if (rows.get(id) === r) { const c = strip(r); rows.set(id, c); await keep(c); } }
    } catch { /* stays marked and is sent next time */ }
  });
}
async function save(r) { r = { ...r, _p: 1 }; rows.set(r.id, r); await keep(r); push(r.id); }
async function remove(id) { const r = rows.get(id); if (!r) return; const d = { ...r, _d: 1, _p: 1 }; rows.set(id, d); await keep(d); push(id); }
const saveSet = () => tx('kv', 'readwrite', s => s.put(set, 'settings')).catch(() => { });
async function boot() {
  idb = await openDb(); if (!idb) canSave = false;
  try { for (const r of await tx('sessions', 'readonly', s => s.getAll()) || []) rows.set(r.id, r); Object.assign(set, await tx('kv', 'readonly', s => s.get('settings'))); } catch { }
  navigator.storage?.persist?.().catch(() => { });
  show('home');
  if (window.claude?.use) {
    cloud = await window.claude.use('db').catch(() => null);
    if (cloud) cloud.collection('sessions').onSnapshot(q => {
      if (q.metadata.fromCache) return;
      const seen = new Set();
      for (const d of q.docs) { const r = clean({ ...d.data(), id: d.id }); if (!r) continue; seen.add(r.id); if (!rows.get(r.id)?._p) { rows.set(r.id, r); keep(r); } }
      for (const [id, r] of rows) if (r._p) push(id); else if (!seen.has(id)) { rows.delete(id); drop(id); }
      if (run.hidden && !dlg.open) show(tab);
    }, () => { cloud = null; });
  }
}
function clean(r) {
  if (!r || typeof r.id !== 'string' || !/^[\w-]{1,80}$/.test(r.id) || !TYPE[r.type] || !Number.isFinite(r.at)) return null;
  const n = x => Number.isFinite(x) ? Math.max(0, Math.round(x)) : 0;
  return { id: r.id, type: r.type, at: r.at, done: !!r.done, secs: n(r.secs), work: n(r.work), manual: !!r.manual, eq: Array.isArray(r.eq) ? r.eq.filter(x => typeof x === 'string').slice(0, 9) : [],
    ex: (Array.isArray(r.ex) ? r.ex : []).filter(x => x && BY[x.id]).map(x => ({ id: x.id, lvl: Math.min(n(x.lvl), BY[x.id].steps.length - 1), secs: n(x.secs), rate: ['easy', 'right', 'hard'].includes(x.rate) ? x.rate : null })) };
}

/* ---------- coaching rules ---------- */
const has = e => e.eq.every(q => Array.isArray(KIT[q]) ? KIT[q].length : KIT[q]);
const forSlot = s => EX.filter(e => e.slot.split(' ').includes(s) && has(e));
/* easy: next step. hard twice running: back one. */
function level(id) {
  let l = BY[id].start || 0, last = null;
  for (const s of all()) for (const x of s.ex) if (x.id === id) {
    l = x.lvl; if (x.rate === 'easy') l++; if (x.rate === 'hard' && last === 'hard') { l--; last = null; } else last = x.rate;
    l = Math.max(0, Math.min(l, BY[id].steps.length - 1));
  }
  return l;
}
function choose(type, now = Date.now()) {
  const list = all(), block = list.length ? Math.max(0, Math.floor(weeksApart(list[0].at, now) / BLOCK_WEEKS)) : 0, used = {}, out = [];
  for (const s of list) for (const x of s.ex) used[x.id] = s.at;
  TYPE[type].slots.forEach((pair, pos) => pair.split('/').forEach((slot, half, parts) => {
    let c = forSlot(slot).filter(e => !out.some(o => o.id === e.id)); if (!c.length) return; if (c.some(e => !e.alt)) c = c.filter(e => !e.alt);
    const e = type === 'C' ? c.reduce((a, b) => (used[b.id] || 0) < (used[a.id] || 0) ? b : a) : c[block % c.length];
    out.push({ id: e.id, lvl: level(e.id), slot, pos, rd: parts.length > 1 ? half + 1 : 0 });
  }));
  return out;
}
function segments(type, items) {
  const { prep, work } = TIMING[type], out = []; let t = 0;
  for (let r = 1; r <= 2; r++) items.filter(it => !it.rd || it.rd === r).forEach((it, i) => { for (const [kind, dur] of [['prep', prep], ['work', work]]) { out.push({ kind, it, i, round: r, start: t, end: t += dur }); } });
  if (t !== 600) throw Error('Plan is ' + t + ' seconds, not 600');
  return out;
}
const thisWeek = () => { const m = monday(Date.now()), d = {}; for (const s of all()) if (s.done && s.at >= m) d[s.type] ??= s; return d; };
function next() {
  const d = thisWeek(), left = WEEK.filter(w => !d[w.id]); if (!left.length) return WEEK[0].id;
  const str = t => t === 'A' || t === 'B', recent = all().some(s => s.done && str(s.type) && midnight(Date.now()) - midnight(s.at) < 1.6 * DAY);
  return (recent && left.find(w => !str(w.id)) || left[0]).id;
}

/* ---------- moving figures ---------- */
const movers = new Map(); let raf = 0;
function animate(el, fn) { fn(0, el); movers.set(el, { fn, t0: null }); if (!raf) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0; for (const [el, m] of movers) { if (!el.isConnected || el.closest('[hidden]')) { movers.delete(el); continue; } m.t0 ??= now; m.fn(Math.max(0, now - m.t0) / 1000, el); }
  if (movers.size) raf = requestAnimationFrame(frame);
}
const swing = x => { x = (1 - Math.cos(2 * Math.PI * x)) / 2; return x * x * (3 - 2 * x); };
function moving(el, e, speed = 1) {
  el.innerHTML = figure(e, 1, true); if (still.matches) return;
  el.innerHTML = figure(e, 0); const g = el.querySelector('.live');
  animate(el, t => { if (!R || el.id !== 'rfig' || R.t0) g.innerHTML = body(e, mix(e.p[0], e.p[1], swing(t / (e.sp * speed)))); });
}
function sun(el) {
  el.innerHTML = figure(SUN, 0); if (still.matches) return; const g = el.querySelector('.live'), n = SUN.p.length;
  animate(el, t => { const x = t / 1.8, i = Math.floor(x) % n, k = Math.min(1, (x % 1) * 1.6); g.innerHTML = body(SUN, mix(SUN.p[i], SUN.p[(i + 1) % n], k * k * (3 - 2 * k))); });
}
function parade(el, items) {
  let cur = -1; el.innerHTML = '<p></p><div style="height:100%"></div>'; const p = el.firstChild, f = el.lastChild;
  if (still.matches) { p.textContent = BY[items[0].id].n; f.innerHTML = figure(atStep(BY[items[0].id], items[0].lvl), 1, true); return; }
  animate(el, t => { const i = Math.floor(t / 6) % items.length, e = atStep(BY[items[i].id], items[i].lvl); if (i !== cur) { cur = i; p.textContent = e.n; f.innerHTML = figure(e, 0); } f.querySelector('.live').innerHTML = body(e, mix(e.p[0], e.p[1], swing(t % 6 / 3))); });
}

/* ---------- screens ---------- */
let tab = 'home', pick = null, plans = {}, filter = 'all';
const plan = t => plans[t] ??= choose(t);
function show(t) { tab = t; for (const [k, i] of [['home', 'n-home'], ['lib', 'n-lib'], ['hist', 'n-hist']]) t === k ? $(i).setAttribute('aria-current', 'page') : $(i).removeAttribute('aria-current'); ({ home, lib, hist })[t](); }
function home() {
  const d = thisWeek(), n = next(), t = pick || n, w = TYPE[t], full = WEEK.every(x => d[x.id]), dr = draft();
  const label = full ? 'Week complete. One more?' : d[t] ? 'Done this week' : t === n ? 'Next up' : 'Your pick';
  view.innerHTML = (dr ? `<div class="note" data-s="${dr.type}"><span>${TYPE[dr.type].name} is paused with ${mmss(600 - dr.base)} to go</span><button class="pri" id="resume">Resume</button><button id="nodraft">Discard</button></div>` : '')
    + (canSave ? '' : '<div class="note"><span>This browser is blocking storage, so sessions will not be kept.</span></div>')
    + `<section id="hero" data-s="${t}"><div><p><b>${label}</b></p><h1>${w.name}</h1>${t === 'M' ? '<p style="max-width:28em;margin-bottom:24px">Your sun salutation, at your own pace. Tap when you have finished and it counts towards the week.</p>' : `<ol>${plan(t).map(i => `<li><b>${BY[i.id].n}${i.rd ? `<small>, round ${i.rd}</small>` : ''}</b><span>${BY[i.id].steps[i.lvl]}</span></li>`).join('')}</ol><p id="ready"><b>Have ready:</b> ${gearFor(plan(t)).join(', ')}</p>`}
      <div class="go">${t === 'M' ? '<button class="dark" id="mob">Mark as done</button>' : '<button class="dark" id="start">Start 10:00</button><button id="adjust">Adjust</button><button id="warm" aria-pressed="' + set.warm + '">2 min warm-up: ' + (set.warm ? 'on' : 'off') + '</button>'}</div></div><div id="stage"></div></section>
    <section id="week" aria-label="This week">${WEEK.map(x => `<button data-s="${x.id}" data-pick="${x.id}" class="${d[x.id] ? 'ok' : ''}" aria-pressed="${x.id === t}"><b>${x.name}</b>${d[x.id] ? 'Done ' + dayName(d[x.id].at) : x.sub}</button>`).join('')}</section>`;
  t === 'M' ? sun($('stage')) : parade($('stage'), plan(t));
}
const typeOf = e => e.slot.split(' ').some(s => slotsOf('A').includes(s)) ? 'A' : e.slot.split(' ').some(s => slotsOf('B').includes(s)) ? 'B' : 'C';
function lib() {
  const list = EX.filter(e => has(e) && (filter === 'all' || slotsOf(filter).some(s => e.slot.split(' ').includes(s))));
  view.innerHTML = `<div class="pad"><div class="tabs">${[['all', 'All'], ['A', 'Strength A'], ['B', 'Strength B'], ['C', 'Core']].map(([k, n]) => `<button class="b" data-filter="${k}" aria-pressed="${filter === k}">${n}</button>`).join('')}</div><div class="lib">${list.map(e => `<button data-s="${typeOf(e)}" data-ex="${e.id}">${figure(e, 1, true)}<span>${e.n}</span></button>`).join('')}</div></div>`;
}
function hist() {
  const list = all(), ok = list.filter(s => s.done), now = monday(Date.now()), wk = {};
  for (const s of ok) (wk[weeksApart(s.at, now)] ??= new Set()).add(s.type);
  const weeks = [...Array(12)].map((_, i) => 11 - i), lifts = EX.filter(e => ok.concat(list).some(s => s.ex.some(x => x.id === e.id)));
  const wkDate = i => { const d = new Date(now); d.setDate(d.getDate() - 7 * i); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  view.innerHTML = `<div class="pad"><section class="sec"><h2>Last 12 weeks</h2><div class="grid">${WEEK.map(w => `<span>${w.name}</span>${weeks.map(i => `<i data-s="${w.id}" class="${wk[i]?.has(w.id) ? 'y' : ''}"></i>`).join('')}`).join('')}<span></span>${weeks.map(i => `<small>${i % 4 === 3 || i === 0 ? (i ? wkDate(i) : 'Now') : ''}</small>`).join('')}</div></section>
  <section class="nums"><div><b>${wk[0]?.size || 0}/4</b>this week</div><div><b>${Object.values(wk).filter(s => s.size === 4).length}</b>full weeks</div><div><b>${ok.length}</b>sessions completed</div><div><b>${Math.round(list.reduce((a, s) => a + s.secs, 0) / 60)}</b>minutes on the timer</div></section>
  <div class="two"><section><h2>Where you are</h2>${lifts.length ? '<div>' + lifts.map(e => { const l = level(e.id); return `<div class="row" data-s="${typeOf(e)}"><div>${e.n}<br><small>${e.steps[l]}</small></div><div class="dots" style="flex:none" role="img" aria-label="Step ${l + 1} of ${e.steps.length}">${e.steps.map((_, i) => `<i class="${i <= l ? 'y' : ''}"></i>`).join('')}</div></div>`; }).join('') + '</div>' : '<p class="soft">After your first strength or core session, each exercise shows its current step here. Rating one "easy" moves it up.</p>'}</section>
  <section><h2>Sessions</h2><div>${list.length ? list.slice().reverse().slice(0, 60).map(s => `<div class="row" data-s="${s.type}"><i style="${s.done ? '' : 'opacity:.35'}"></i><div>${TYPE[s.type].name}<br><small>${dateName(s.at)}${s.secs ? ', ' + mmss(s.secs) : ''}${s.done ? '' : ', stopped early'}${s.manual && s.type !== 'M' ? ', added by hand' : ''}</small></div><button data-del="${esc(s.id)}" aria-label="Delete ${TYPE[s.type].name}, ${dateName(s.at)}">Delete</button></div>`).join('') : '<p class="soft">Nothing yet. Your first session will appear here.</p>'}</div>
  <h3 style="font-size:24px;margin-top:12px">Add one you did off the app</h3><div class="form"><select id="addt" aria-label="Session">${WEEK.map(w => `<option value="${w.id}"${w.id === 'M' ? ' selected' : ''}>${w.name}</option>`).join('')}</select><input type="date" id="addd" aria-label="Date"><button class="b" id="add">Add</button></div></section></div></div>`;
  const d = new Date(), v = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); $('addd').value = $('addd').max = v;
}
function toast(msg, act, fn) { const t = $('toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${act}</button>` : '<span></span>'}`; t.hidden = false; if (act) t.querySelector('button').onclick = () => { t.hidden = true; fn(); }; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 7000); }
const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
async function log(type, at = Date.now()) {
  const r = { id: uid(), type, at, done: true, secs: 0, work: 0, manual: true, eq: type === 'M' ? ['mat'] : [], ex: [] };
  await save(r); pick = null; plans = {}; show(tab); toast(TYPE[type].name + ' added', 'Undo', async () => { await remove(r.id); show(tab); });
}

/* ---------- dialogs ---------- */
function open(html, s) { dlg.innerHTML = html; s ? dlg.dataset.s = s : delete dlg.dataset.s; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function detail(id) {
  const e = BY[id], l = level(id), alt = EX.filter(x => x.id !== id && has(x) && x.slot.split(' ').some(s => e.slot.split(' ').includes(s)));
  open(`<div class="dtop" id="dfig"></div><div class="dlg"><h2>${e.n}</h2><p class="soft">${e.mus}</p><ul>${e.tip.map(t => `<li>${t}</li>`).join('')}</ul><p>${e.care}</p><div><b>Steps</b><ol class="lad" style="margin:6px 0 0;padding-left:22px">${e.steps.map((s, i) => `<li${i === l ? ' aria-current="step"' : ''}>${s}${i === l ? ' (you are here)' : ''}</li>`).join('')}</ol></div>${alt.length ? `<p class="soft">Swaps with ${alt.map(a => a.n.toLowerCase()).join(', ')}</p>` : ''}<div class="act"><button class="pri" data-close>Close</button></div></div>`, typeOf(e));
  moving($('dfig'), atStep(e, l));
}
function adjust() {
  const t = pick || next(), items = plan(t);
  open(`<div class="dlg"><h2>Adjust ${TYPE[t].name}</h2><div>${items.map((it, i) => { const e = BY[it.id]; return `<div class="row"><div>${e.n}<br><small>${e.steps[it.lvl]}</small></div><button class="b" data-lv="${i},-1" ${it.lvl ? '' : 'disabled style="opacity:.35"'}>Easier</button><button class="b" data-lv="${i},1" ${it.lvl < e.steps.length - 1 ? '' : 'disabled style="opacity:.35"'}>Harder</button><button class="b" data-sw="${i}">Swap</button></div>`; }).join('')}</div><div class="act"><button class="pri" data-close>Done</button></div></div>`, t);
}
const others = (it, items) => forSlot(it.slot).filter(e => !items.some(x => x.id === e.id));
function settings() {
  open(`<div class="dlg"><h2>Settings</h2><div><b>Sound during sessions</b><div class="tabs" style="margin-top:8px">${[['voice', 'Voice and beeps'], ['beep', 'Beeps only'], ['off', 'Off']].map(([k, n]) => `<button class="b" data-sound="${k}" aria-pressed="${set.sound === k}">${n}</button>`).join('')}</div><p class="soft" style="margin-top:8px">Hearing nothing? Check Silent Mode is off in Control Centre.</p></div>
  <div><b>Your kit</b><p class="soft">Kettlebell ${KIT.kettlebell.join(', ')} kg. Dumbbells ${KIT.dumbbells.join(' and ')} kg, in pairs. Two ${KIT.rings[0]} kg rings. Red loop band. Medium flat band. Bolster, about 5 kg. Two yoga blocks. Mat. Pull-up bar.</p></div>
  <div><b>Backup</b><p class="soft">Saves your whole history as one file, which you can keep in iCloud Drive.</p><div class="act" style="margin-top:8px"><button class="b" id="exp">Save backup</button><button class="b" id="imp">Restore backup</button></div></div><div class="act"><button class="pri" data-close>Close</button></div></div>`);
}
async function exportAll() {
  const data = JSON.stringify({ app: 'ten-minute-studio', version: 1, saved: new Date().toISOString(), settings: set, kit: KIT, sessions: all().map(strip) }, null, 1), filename = 'ten-minute-studio-backup.json';
  try {
    if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) return toast('Backup files are not available here'); await d.save({ filename, data }); return; }
    const f = new File([data], filename, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] }) && navigator.maxTouchPoints > 1) return await navigator.share({ files: [f] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
  } catch (e) { if (e?.name !== 'AbortError') toast('The backup was not saved'); }
}
async function importAll(f) {
  try {
    const d = JSON.parse(await f.text()); if (d.app !== 'ten-minute-studio' || !Array.isArray(d.sessions)) throw 0;
    let n = 0; for (const x of d.sessions) { const r = clean(x); if (r && (!rows.has(r.id) || rows.get(r.id)._d)) { await save(r); n++; } }
    if (d.settings) { if (['voice', 'beep', 'off'].includes(d.settings.sound)) set.sound = d.settings.sound; if (typeof d.settings.warm === 'boolean') set.warm = d.settings.warm; saveSet(); }
    plans = {}; dlg.close(); show(tab); toast(n === 1 ? '1 session restored' : n + ' sessions restored');
  } catch { toast('That file is not a backup from this app'); }
}

/* ---------- sound ---------- */
const wav = (hz, secs) => { const r = 11025, n = r * secs | 0, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0)); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, r, true); v.setUint32(28, r, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); for (let i = 0; i < n; i++) b[44 + i] = 128 + 100 * Math.sin(2 * Math.PI * hz * i / r) * Math.min(1, i / 60) * (1 - i / n); let s = ''; for (const x of b) s += String.fromCharCode(x); return 'data:audio/wav;base64,' + btoa(s); };
const snd = { tick: new Audio(wav(660, .14)), go: new Audio(wav(1040, .45)), end: new Audio(wav(520, .5)) };
function unlock() { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { } for (const a of Object.values(snd)) { a.muted = true; a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; }); } }
const beep = k => { if (set.sound !== 'off') { const a = snd[k]; a.currentTime = 0; a.play().catch(() => { }); } };
function say(t) { if (set.sound !== 'voice' || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/ × /g, ' times ').replace(/ kg ring/g, ' kilo ring').replace(/ kg/g, ' kilos')); u.lang = 'en-GB'; speechSynthesis.speak(u); } catch { } }

/* ---------- the timer: position is always worked out from the clock, never counted down ---------- */
let R = null, lock = null, beat = 0;
const pos = () => R.base + (R.t0 ? (Date.now() - R.t0) / 1000 : 0);
const draftKey = 'ten-minute-studio-draft';
const draft = () => { try { const d = JSON.parse(localStorage.getItem(draftKey)); return d && d.v === 2 && TIMING[d.type] && Date.now() - d.when < 3 * 36e5 && d.items.every(i => BY[i.id] && 'rd' in i) ? d : null; } catch { return null; } };
const noDraft = () => { try { localStorage.removeItem(draftKey); } catch { } };
function saveDraft() { if (R.warm) return; try { localStorage.setItem(draftKey, JSON.stringify({ v: 2, when: Date.now(), type: R.type, base: pos(), real: R.real, did: R.did, items: R.items, at: R.at, use: R.segs.map(s => R.items.indexOf(s.it)) })); } catch { } }
async function awake() { try { if (R?.t0 && !document.hidden && (!lock || lock.released)) { lock = await navigator.wakeLock.request('screen'); } } catch { } }
const total = () => R.segs[R.segs.length - 1].end;
function launch() {
  run.dataset.s = R.type; run.hidden = false; document.querySelector('#app').inert = true;
  $('rbar').innerHTML = R.segs.filter(s => s.kind === 'work').map(s => `<i style="flex:${s.end - s.start}"></i>`).join('');
  R.t0 = Date.now(); enter(); clearInterval(beat); beat = setInterval(tick, 100); awake();
}
function warmup(type) {
  unlock(); noDraft(); const items = WARMUP[type].map(id => ({ id, lvl: 0, slot: '' }));
  R = { type, warm: true, items, segs: items.map((it, i) => ({ kind: 'work', it, i, round: 1, start: i * 30, end: i * 30 + 30 })), base: 0, t0: null, idx: 0, did: items.map(() => 0), real: 0, last: 0, at: Date.now(), sec: null };
  launch();
}
function begin(type, d) {
  if (!R) unlock(); const items = d ? d.items : plan(type).map(i => ({ ...i, rate: null }));
  const first = d ? items.slice(0, slotsOf(type).length) : items, segs = segments(type, first);
  if (d) segs.forEach((s, i) => s.it = items[d.use[i]]);
  R = { type, items, segs, base: d ? d.base : 0, t0: null, idx: 0, did: d ? d.did : segs.map(() => 0), real: d ? d.real : 0, last: d ? d.base : 0, at: d ? d.at : Date.now(), sec: null };
  while (R.idx < segs.length - 1 && R.base >= segs[R.idx].end) R.idx++;
  launch();
}
const cur = () => R.segs[R.idx], load = it => BY[it.id].steps[it.lvl];
function enter(quiet) {
  const s = cur(), e = BY[s.it.id], work = s.kind === 'work', n = R.segs[R.idx + 1], up = R.warm ? n : R.segs.slice(R.idx + 1).find(x => x.kind === 'work' && x !== n);
  run.className = work && !R.warm ? 'work' : 'on-dark'; $('rname').textContent = TYPE[R.type].name + (R.warm ? ', warm-up' : `, round ${s.round} of 2`);
  $('rkick').textContent = R.warm ? 'Warm-up' : work ? 'Work' : R.idx ? 'Rest. Next:' : 'Get ready for'; $('rtitle').textContent = e.n; $('rload').textContent = load(s.it) + (isUni(e, s.it.lvl) ? '. Swap sides halfway' : '');
  $('rtips').innerHTML = (work ? e.tip : [e.care]).map(t => `<li>${t}</li>`).join('');
  $('rnext').textContent = work ? (up ? 'Next: ' + BY[up.it.id].n : R.warm ? 'Next: ' + TYPE[R.type].name : 'Last one') : '';
  $('rswap').textContent = R.warm ? 'Skip warm-up' : 'Swap'; $('rswap').hidden = !R.warm && !others(s.it, R.items).length; moving($('rfig'), atStep(e, s.it.lvl)); rateNow(); R.sec = null; R.half = false;
  if (!quiet) R.warm ? (beep('go'), say((R.idx ? '' : 'Warm-up. ') + e.n)) : work ? beep('go') : say((R.idx ? 'Rest. Next, ' : TYPE[R.type].name + '. First, ') + e.n + '. ' + load(s.it));
  paint(); saveDraft();
}
const RATES = [['easy', 'Easy'], ['right', 'Right'], ['hard', 'Hard']];
const rateBtns = (it, i) => RATES.map(([k, n]) => `<button class="b" data-rate="${i},${k}" aria-pressed="${it.rate === k}">${n}</button>`).join('');
function rateNow() { const s = cur(), p = R.segs[R.idx - 1], ask = s.kind === 'prep' && p && !R.segs.slice(R.idx).some(x => x.it === p.it) && R.did[R.idx - 1] > 5; $('rrate').innerHTML = ask ? `<span>${BY[p.it.id].n} felt</span>` + rateBtns(p.it, R.items.indexOf(p.it)) : ''; }
function paint() {
  const s = cur(), t = Math.min(R.last, s.end), left = s.end - t; $('clock').textContent = Math.max(0, Math.ceil(left - 1e-6)); $('rleft').textContent = mmss(total() - t) + ' left';
  const w = R.segs.filter(x => x.kind === 'work'); [...$('rbar').children].forEach((b, i) => b.style.setProperty('--w', 100 * Math.max(0, Math.min(1, (t - w[i].start) / (w[i].end - w[i].start))) + '%'));
  $('rpause').textContent = R.t0 ? 'Pause' : 'Resume';
}
function tick() {
  if (!R || !R.t0) return; let e = pos();
  if (e - R.last > 5) { pause(R.last); return; }                      /* the iPad slept: do not count time you were not training */
  R.real += e - R.last;
  while (R && e >= cur().end) {
    const s = cur(); if (s.kind === 'work') R.did[R.idx] += s.end - Math.max(s.start, R.last); R.last = s.end;
    if (R.idx === R.segs.length - 1) return finish(); R.idx++; enter();
  }
  const s = cur(); if (s.kind === 'work') R.did[R.idx] += e - Math.max(s.start, R.last); R.last = e;
  const left = Math.ceil(s.end - e), half = (s.start + s.end) / 2;
  if (s.kind === 'work' && isUni(BY[s.it.id], s.it.lvl) && !R.half && e >= half) { R.half = true; if (e < half + 2) { beep('go'); say('Swap sides'); $('rkick').textContent = 'Swap sides'; } }
  if (left !== R.sec) { R.sec = left; if (left <= 3 && left > 0) beep('tick'); }
  paint();
}
function pause(at) { if (!R?.t0) return; if (at == null) { tick(); if (!R?.t0) return; at = R.last; } R.base = R.last = at; R.t0 = null; speechSynthesis?.cancel(); lock?.release?.().catch(() => { }); paint(); saveDraft(); }
function resume() { if (!R || R.t0) return; R.t0 = Date.now(); paint(); awake(); }
function skip() { if (!R) return; tick(); if (!R) return; const on = !!R.t0; R.base = R.last = cur().end; if (R.idx === R.segs.length - 1) return finish(); R.t0 = on ? Date.now() : null; R.idx++; enter(); }
function stop() { clearInterval(beat); lock?.release?.().catch(() => { }); lock = null; run.hidden = true; document.querySelector('#app').inert = false; noDraft(); }
function record(r) {
  const by = new Map(); r.segs.forEach((s, i) => { if (s.kind === 'work' && r.did[i] > 0) by.set(s.it, (by.get(s.it) || 0) + r.did[i]); });
  const work = [...by.values()].reduce((a, b) => a + b, 0), goal = r.segs.filter(s => s.kind === 'work').reduce((a, s) => a + s.end - s.start, 0);
  return { id: r.id ??= uid(), type: r.type, at: r.at, done: work >= goal * DONE_AT, secs: Math.round(r.real), work: Math.round(work), manual: false, eq: [...new Set([...by.keys()].flatMap(i => BY[i.id].eq))], ex: [...by].map(([i, s]) => ({ id: i.id, lvl: i.lvl, secs: Math.round(s), rate: i.rate || null })) };
}
async function finish() {
  if (R.warm) return begin(R.type);
  const r = R; R = null; stop(); const rec = record(r); beep('end'); say(rec.done ? 'Workout complete. Well done.' : 'Session saved.'); pick = null; plans = {};
  const saved = save(rec); done = r; const d = thisWeek(), n = WEEK.filter(w => d[w.id]).length;
  open(`<div class="dtop" style="height:auto;padding:26px 22px"><p><b>${rec.done ? 'Session complete' : 'Stopped early'}</b></p><h1 style="font-size:52px;margin-top:4px">${rec.done ? (n === 4 ? 'That is the full week' : n + ' of 4 this week') : mmss(rec.secs) + ' on the timer'}</h1>${rec.done ? '' : '<p style="margin-top:8px">Under 80% of the work, so it is saved but does not tick off the week.</p>'}</div><div class="dlg"><p>How did each one feel? Easy moves you up a step next time.</p><div>${r.items.map((it, i) => rec.ex.some(x => x.id === it.id) ? `<div class="row" style="flex-wrap:wrap"><div style="min-width:170px">${BY[it.id].n}<br><small>${load(it)}</small></div><div class="rate" style="flex:none">${rateBtns(it, i)}</div></div>` : '').join('')}</div><div class="act"><button class="pri" data-close>Done</button></div></div>`, r.type);
  await saved; show('home');
}
let done = null;
function askEnd() { pause(); if (!R) return; if (R.warm) { open(`<div class="dlg"><h2>Stop here?</h2><p>The main session has not started, so nothing will be saved.</p><div class="act"><button class="pri" data-close>Keep going</button><button class="b" id="endbin">Stop</button></div></div>`, R.type); dlg.dataset.back = 1; return; } open(`<div class="dlg"><h2>End this session?</h2><p>${mmss(600 - R.last)} still to go.</p><div class="act"><button class="pri" data-close>Keep going</button><button class="b" id="endsave">Save and end</button><button class="b" id="endbin">Discard</button></div></div>`, R.type); dlg.dataset.back = 1; }
function askSwap() { pause(); if (!R) return; const it = cur().it; open(`<div class="dlg"><h2>Swap ${BY[it.id].n.toLowerCase()}</h2><div class="lib">${others(it, R.items).map(e => `<button data-to="${e.id}">${figure(e, 1, true)}<span>${e.n}<br><small>${e.steps[level(e.id)]}</small></span></button>`).join('')}</div><div class="act"><button class="pri" data-close>Keep it</button></div></div>`, R.type); dlg.dataset.back = 1; }

/* ---------- events ---------- */
dlg.addEventListener('close', () => { if (dlg.dataset.back) { delete dlg.dataset.back; if (R) resume(); } done = null; movers.delete($('dfig')); if (!R && tab === 'home') show('home'); });
document.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) { if (ev.target === dlg) dlg.close(); return; } const D = b.dataset;
  if ('close' in D) return dlg.close();
  if (D.pick) { pick = D.pick; return home(); }
  if (D.filter) { filter = D.filter; return lib(); }
  if (D.ex) return detail(D.ex);
  if (D.del) { const r = strip(rows.get(D.del)); await remove(D.del); plans = {}; hist(); return toast('Session deleted', 'Undo', async () => { await save(r); plans = {}; show(tab); }); }
  if (D.lv) { const [i, n] = D.lv.split(',').map(Number); plan(pick || next())[i].lvl += n; return adjust(); }
  if (D.sw) { const p = plan(pick || next()), it = p[D.sw], c = forSlot(it.slot), at = c.findIndex(e => e.id === it.id); for (let k = 1; k < c.length; k++) { const e = c[(at + k) % c.length]; if (!p.some(x => x.id === e.id)) { p[D.sw] = { ...it, id: e.id, lvl: level(e.id) }; break; } } return adjust(); }
  if (D.to && R) { const old = cur().it, now = { ...old, id: D.to, lvl: level(D.to), rate: null }; R.items.push(now); R.segs.forEach((s, i) => { if (i >= R.idx && s.it === old) s.it = now; }); enter(true); return dlg.close(); }
  if (D.rate) { const [i, k] = D.rate.split(','), r = R || done, it = r?.items[i]; if (!it) return; it.rate = it.rate === k ? null : k; for (const x of b.parentNode.querySelectorAll('[data-rate]')) x.setAttribute('aria-pressed', x === b && !!it.rate); if (R) saveDraft(); else { plans = {}; save(record(r)); } return; }
  if (D.sound) { set.sound = D.sound; saveSet(); return settings(); }
  ({ 'n-home': () => { pick = null; show('home'); }, 'n-lib': () => show('lib'), 'n-hist': () => show('hist'), gear: settings, start: () => { const t = pick || next(); set.warm ? warmup(t) : begin(t); }, warm: () => { set.warm = !set.warm; saveSet(); home(); }, adjust, mob: () => log('M'), resume: () => { const d = draft(); d ? begin(d.type, d) : home(); }, nodraft: () => { noDraft(); home(); },
    add: () => { const [y, m, d] = $('addd').value.split('-').map(Number); if (!d) return; const t = new Date(y, m - 1, d, 12).getTime(); log($('addt').value, Math.min(t, Date.now())); },
    exp: exportAll, imp: () => $('file').click(), rpause: () => R?.t0 ? pause() : resume(), rskip: skip, rend: askEnd, rswap: () => R?.warm ? begin(R.type) : askSwap(),
    endsave: () => { delete dlg.dataset.back; finish(); }, endbin: () => { delete dlg.dataset.back; R = null; stop(); dlg.close(); show('home'); } })[b.id]?.();
});
$('file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importAll(f); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (R?.t0) pause(R.last); } else if (!R && run.hidden && !dlg.open) show(tab); });
addEventListener('keydown', e => { if (!R || dlg.open || e.target.closest('button')) return; if (e.key === ' ') { e.preventDefault(); R.t0 ? pause() : resume(); } if (e.key === 'ArrowRight') skip(); });
if (!window.claude?.use && 'serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js');
window.studio = { choose, segments, next, level, all, forSlot, set: () => set };
boot();
}
