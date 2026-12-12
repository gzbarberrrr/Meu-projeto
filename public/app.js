// Public site: services, booking wizard, lookup/cancel.
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const eur = (v) => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(v);
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const wd = (d) => new Date(d + 'T12:00:00Z').getUTCDay();
const fmtDate = (d) => { const x = new Date(d + 'T12:00:00Z'); return `${DAYS[x.getUTCDay()]}, ${x.getUTCDate()} ${MONTHS[x.getUTCMonth()]}`; };
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) k === 'class' ? (n.className = v) : k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v);
  kids.flat().forEach((c) => n.append(c));
  return n;
};

async function api(url, opts = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const err = new Error(data.error || 'Ocorreu um erro.'); err.data = data; throw err; }
  return data;
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
}

let CFG;
const state = { step: 0, service: null, barber: 'any', date: null, time: null, promo: null };
const priceNow = () => (state.promo ? state.promo.price : state.service ? state.service.price : 0);
// Steps with a single choice (one service, one barber) are skipped.
const skipped = new Set();
const nextStep = (s) => { do s++; while (skipped.has(s)); return s; };
const prevStep = (s) => { do s--; while (s > 0 && skipped.has(s)); return skipped.has(s) ? state.step : s; };
const firstStep = () => (skipped.has(0) ? nextStep(0) : 0);

// ---------- Static content ----------
function renderShop() {
  const s = CFG.shop;
  $$('[data-shop]').forEach((n) => { if (s[n.dataset.shop]) n.textContent = s[n.dataset.shop]; });
  document.title = `${s.name} | Marcações online`;
  $('#phoneLink').href = `tel:${s.phone.replace(/\s/g, '')}`;
  $('#emailLink').href = `mailto:${s.email}`;
  $('#privacyEmail').href = `mailto:${s.email}`;
  $('#waFloat').href = `https://wa.me/${s.whatsapp}`;
  if (!s.whatsapp) $('#waFloat').remove();
  $('#year').textContent = new Date().getFullYear();

  const todayWd = wd(CFG.today);
  const hourRows = [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const r = CFG.hours[d] || [];
    return el('li', { class: d === todayWd ? 'today' : '' }, el('span', {}, DAYS[d]), el('span', {}, r.length ? r.map((x) => x.join('–')).join(' · ') : 'Fechado'));
  });
  $('#infoHours').append(...hourRows);

  // Open now?
  const now = new Date();
  const local = new Intl.DateTimeFormat('en-GB', { timeZone: s.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
  const [h, m] = local.split(':').map(Number);
  const mins = h * 60 + m;
  const ranges = CFG.closedDates.includes(CFG.today) ? [] : (CFG.hours[todayWd] || []);
  const toMin = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  const open = ranges.find(([a, b]) => mins >= toMin(a) && mins < toMin(b));
  const next = ranges.find(([a]) => toMin(a) > mins);
  $('#openDot').classList.toggle('open', !!open);
  $('#openText').textContent = open ? `Aberto agora · até às ${open[1]}` : next ? `Fechado · abre às ${next[0]}` : 'Fechado hoje';

  if (document.body.classList.contains('lux') && CFG.services.length === 1) renderFeature(CFG.services[0]);
  else $('#servicesList').append(...CFG.services.map((sv) => el('article', { class: 'service' },
    el('div', { class: 'top' }, el('h3', {}, sv.name), el('span', { class: 'price' }, eur(sv.price))),
    el('p', {}, sv.description),
    el('span', { class: 'chip' }, `⏱ ${sv.minutes} min`),
    el('a', { href: '#marcar', class: 'btn btn-ghost btn-sm', onclick: () => selectService(sv.id, true) }, CFG.services.length === 1 ? 'Marcar' : 'Marcar este')
  )));
}

// Single service shown as a feature card with a cursor-following glow
function renderFeature(sv) {
  const [whole, cents] = eur(sv.price).replace(/\s?€/, '').split(',');
  const card = el('article', { class: 'feature-card' },
    el('span', { class: 'label' }, 'Serviço'),
    el('h3', { class: 'name' }, sv.name),
    el('p', { class: 'muted', style: 'margin:0' }, sv.description),
    el('div', { class: 'big-price', 'aria-label': eur(sv.price) }, el('b', {}, whole + (cents && cents !== '00' ? ',' + cents : '')), el('span', {}, '€')),
    el('div', { class: 'meta' }, el('span', {}, `${sv.minutes} min`), el('span', {}, 'Pagamento no local')),
    el('a', { href: '#marcar', class: 'btn btn-primary btn-lg', 'data-funnel-open': '' }, 'Marcar o meu corte'));
  card.addEventListener('pointermove', (e) => {
    const b = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - b.left}px`);
    card.style.setProperty('--my', `${e.clientY - b.top}px`);
  });
  $('#servicesList').append(card);

  const sv0 = CFG.services[0];
  const words = [`${sv0.name} · ${eur(sv0.price)}`, `${sv0.minutes} minutos`, 'Marcação online', 'Lembrete no dia anterior', 'Since 2024', CFG.shop.name];
  const set = () => words.map((w) => el('span', {}, w));
  if ($('#marqueeTrack')) $('#marqueeTrack').append(...set(), ...set(), ...set(), ...set());
}

// Free places per day (one request): labels the day buttons and fills "Próxima vaga" in the hero
async function loadSummary() {
  if (!state.service) return;
  let days;
  try { ({ days } = await api(`/api/availability/summary?service=${state.service.id}&barber=${state.barber}`)); } catch { return; }
  const byDate = Object.fromEntries(days.map((d) => [d.date, d]));
  $$('#days .day').forEach((btn) => {
    const info = byDate[btn.dataset.date];
    const free = info ? info.free : 0;
    btn.disabled = !free;
    btn.classList.toggle('full', !free);
    let tag = $('.vagas', btn);
    if (!tag) { tag = el('span', { class: 'vagas' }); btn.append(tag); }
    tag.textContent = free ? `${free} vaga${free > 1 ? 's' : ''}` : 'cheio';
  });
  const first = days.find((d) => d.free);
  const box = $('#nextSlot');
  if (!first) { if (box) box.hidden = true; return; }
  const x = new Date(first.date + 'T12:00:00Z');
  if (box) {
    $('#nextSlotText').textContent = `${first.date === CFG.today ? 'Hoje' : DAYS_SHORT[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MONTHS[x.getUTCMonth()]} · ${first.first}`;
    box.hidden = false;
    // One tap: day and time already chosen, the funnel opens on the contact step
    box.onclick = async () => {
      state.userPicked = true;
      await pickDate(first.date);
      state.time = first.first;
      openFunnel(3);
    };
  }
  // Open on the first day that still has free places, unless the visitor already chose one
  const current = state.date && byDate[state.date];
  if (!state.userPicked && !state.time && (!current || !current.free)) pickDate(first.date);
}

// Floating golden dust in the hero (paused off-screen and with reduced motion)
function startDust() {
  const c = $('#dust');
  if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = c.getContext('2d');
  let w, h, parts = [], visible = true;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = c.clientWidth; h = c.clientHeight;
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(70, (w * h) / 16000));
    parts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.4 + .3, vy: -(Math.random() * .25 + .05), vx: (Math.random() - .5) * .12, a: Math.random() * .6 + .15, t: Math.random() * 6.28 }));
  };
  resize(); addEventListener('resize', resize);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(c);
  const tick = () => {
    if (visible && !document.hidden) {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.t += .02;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        ctx.globalAlpha = p.a * (.6 + .4 * Math.sin(p.t));
        ctx.fillStyle = '#e8d8b2';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  };
  tick();
}

// ---------- Wizard ----------
function selectService(id, jump) {
  const prev = state.service;
  state.service = CFG.services.find((s) => s.id === id);
  if (prev !== state.service) state.time = null;
  $$('#serviceOptions .option').forEach((o) => { const on = o.dataset.id === id; o.classList.toggle('selected', on); o.setAttribute('aria-checked', on); });
  if (jump) goTo(nextStep(0));
  update();
}
function renderOptions() {
  $('#serviceOptions').append(...CFG.services.map((s) => el('button', {
    type: 'button', class: 'option', role: 'radio', 'aria-checked': 'false', 'data-id': s.id,
    onclick: () => { selectService(s.id); setTimeout(() => goTo(nextStep(0)), 180); },
  }, el('strong', {}, s.name), el('small', {}, `${s.minutes} min · ${eur(s.price)}`))));

  const barbers = [{ id: 'any', name: 'Qualquer barbeiro', sub: 'Mais horários disponíveis' }, ...CFG.barbers.map((b) => ({ ...b, sub: 'Barbeiro' }))];
  $('#barberOptions').append(...barbers.map((b) => el('button', {
    type: 'button', class: 'option' + (b.id === 'any' ? ' selected' : ''), role: 'radio', 'aria-checked': String(b.id === 'any'), 'data-id': b.id,
    onclick: (e) => {
      state.barber = b.id; state.time = null;
      $$('#barberOptions .option').forEach((o) => { const on = o.dataset.id === b.id; o.classList.toggle('selected', on); o.setAttribute('aria-checked', on); });
      update(); setTimeout(() => goTo(nextStep(1)), 180);
    },
  }, el('strong', {}, b.name), el('small', {}, b.sub))));

  if (CFG.services.length === 1) { skipped.add(0); state.service = CFG.services[0]; }
  if (CFG.barbers.length === 1) { skipped.add(1); state.barber = CFG.barbers[0].id; }
  $$('.progress span').forEach((sp, i) => { sp.hidden = skipped.has(i); });
  let n = 1;
  $$('.step-pane').forEach((pane) => {
    const i = Number(pane.dataset.step), h = $('h3', pane);
    if (i < 4 && h && !skipped.has(i)) h.textContent = h.textContent.replace(/^\d+\./, `${n++}.`);
  });

  const days = [];
  const start = CFG.booking.startDate && CFG.booking.startDate > CFG.today ? CFG.booking.startDate : CFG.today;
  const last = addDays(CFG.today, CFG.booking.daysAhead);
  for (let i = 0; addDays(start, i) <= last; i++) {
    const d = addDays(start, i);
    const closed = !(CFG.hours[wd(d)] || []).length || CFG.closedDates.includes(d);
    if (closed) continue;
    const x = new Date(d + 'T12:00:00Z');
    const btn = el('button', { type: 'button', class: 'day', role: 'radio', 'data-date': d, 'aria-label': fmtDate(d) + (closed ? ' (fechado)' : ''), onclick: () => { state.userPicked = true; pickDate(d); } },
      el('small', {}, d === CFG.today ? 'Hoje' : DAYS_SHORT[x.getUTCDay()]), el('b', {}, String(x.getUTCDate())), el('small', {}, MONTHS[x.getUTCMonth()]));
    if (closed) btn.disabled = true;
    days.push(btn);
  }
  $('#days').append(...days);
}

async function pickDate(d) {
  state.date = d; state.time = null;
  $$('#days .day').forEach((b) => { const on = b.dataset.date === d; b.classList.toggle('selected', on); b.setAttribute('aria-checked', on); });
  update();
  await loadTimes();
}
async function loadTimes() {
  const box = $('#times');
  if (!state.date || !state.service) { box.replaceChildren(el('p', { class: 'empty' }, 'Escolha um dia para ver as horas livres.')); return; }
  box.replaceChildren(el('p', { class: 'empty' }, 'A procurar horários…'));
  try {
    const { slots } = await api(`/api/availability?service=${state.service.id}&barber=${state.barber}&date=${state.date}`);
    if (!slots.length) { box.replaceChildren(el('p', { class: 'empty' }, 'Sem horários livres neste dia. Experimente outro.')); return; }
    box.replaceChildren(...slots.map((s) => el('button', {
      type: 'button', class: 'time' + (s.time === state.time ? ' selected' : ''), role: 'radio', 'aria-checked': String(s.time === state.time), 'data-time': s.time,
      onclick: () => {
        state.time = s.time;
        $$('#times .time').forEach((t) => { const on = t.dataset.time === s.time; t.classList.toggle('selected', on); t.setAttribute('aria-checked', on); });
        update();
        setTimeout(() => { if (state.step === 2 && state.time === s.time) goTo(3); }, 260);
      },
    }, s.time)));
  } catch (e) { box.replaceChildren(el('p', { class: 'empty' }, e.message)); }
}

function goTo(step) {
  state.step = step;
  $$('.step-pane').forEach((p) => p.classList.toggle('active', Number(p.dataset.step) === step));
  $$('.progress span').forEach((s, i) => s.classList.toggle('on', i <= step));
  $('#wizardNav').style.display = step === 4 ? 'none' : 'flex';
  $('#backBtn').style.visibility = step === firstStep() || step === 4 ? 'hidden' : 'visible';
  $('#nextBtn').textContent = step === 3 ? 'Confirmar marcação' : 'Continuar';
  const visible = [0, 1, 2, 3].filter((i) => !skipped.has(i));
  const pos = visible.indexOf(step);
  $('#funnelStep').textContent = pos >= 0 ? `Passo ${pos + 1} de ${visible.length}` : 'Feito';
  $('#funnelTitle').textContent = ['Serviço', 'Barbeiro', 'Dia e hora', 'Os seus dados', 'Marcação confirmada'][step];
  hideError();
  if (step === 2) {
    if (!state.date) { const first = $('#days .day:not([disabled])'); if (first) pickDate(first.dataset.date); }
    else loadTimes();
    const sel = $('#days .day.selected'); if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  if (step === 3) setTimeout(() => $('#fName').focus(), 50);
  update();
}
function canContinue() {
  if (state.step === 0) return !!state.service;
  if (state.step === 1) return true;
  if (state.step === 2) return !!(state.date && state.time);
  if (state.step === 3) return true;
  return false;
}
function update() {
  const s = state.service;
  const set = (id, v) => { const n = $(id); if (n) n.textContent = v; };
  set('#sumService', s ? s.name : '—');
  set('#sumBarber', state.barber === 'any' ? 'Qualquer barbeiro' : (CFG.barbers.find((b) => b.id === state.barber) || {}).name || '—');
  set('#sumWhen', state.date ? `${fmtDate(state.date)}${state.time ? ' às ' + state.time : ''}` : '—');
  set('#sumDuration', s ? `${s.minutes} min` : '—');
  set('#sumPrice', s ? eur(priceNow()) : '—');
  const fs = $('#funnelSummary');
  if (fs) {
    const parts = [s ? `${s.name} · ${eur(priceNow())}` : null, s ? `${s.minutes} min` : null, state.date ? fmtDate(state.date) + (state.time ? ' · ' + state.time : '') : null].filter(Boolean);
    fs.replaceChildren(...parts.map((t, i) => el('span', { class: i === 2 && state.time ? 'hl' : '' }, t)));
    if (s && state.promo) fs.append(el('span', { class: 'promo-chip' }, `${state.promo.code} · −${eur(s.price - state.promo.price)}`));
  }
  $('#nextBtn').disabled = !canContinue();
}
function showError(msg) { const a = $('#bookingError'); a.textContent = msg; a.classList.add('show'); }
function hideError() { $('#bookingError').classList.remove('show'); }

async function submitBooking() {
  const f = $('#detailsForm');
  const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim();
  if (name.length < 2) return showError('Indique o seu nome.'), $('#fName').focus();
  if (!/^[+\d][\d\s-]{7,20}$/.test(phone)) return showError('Indique um telemóvel válido.'), $('#fPhone').focus();
  if (!$('#fConsent').checked) return showError('Aceite a política de privacidade para continuar.');
  const btn = $('#nextBtn'); btn.disabled = true; btn.textContent = 'A confirmar…';
  try {
    const { booking } = await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ serviceId: state.service.id, barberId: state.barber, date: state.date, time: state.time, name, phone, email: $('#fEmail').value, notes: $('#fNotes').value, consent: true, promoCode: state.promo ? state.promo.code : '' }),
    });
    $('#successText').textContent = `${booking.service} com ${booking.barber} · ${fmtDate(booking.date)} às ${booking.time} · ${eur(booking.price)}${booking.promo ? ` (código ${booking.promo})` : ''}`;
    clearPromo(true);
    $('#successCode').textContent = booking.code;
    f.reset();
    goTo(4);
    loadSummary();
  } catch (e) {
    if (e.data && e.data.promo) { clearPromo(); promoMsg(e.message, 'err'); showError(`${e.message} A marcação ainda não foi feita: carregue em Confirmar para marcar a ${eur(state.service.price)}.`); return; }
    showError(e.message);
    if (/ocupado/.test(e.message)) { state.time = null; setTimeout(() => goTo(2), 1200); }
  } finally { btn.textContent = state.step === 3 ? 'Confirmar marcação' : 'Continuar'; update(); }
}

// ---------- Promo code ----------
function promoMsg(text, kind) { const m = $('#promoMsg'); if (!m) return; m.textContent = text; m.className = 'promo-msg' + (kind ? ' ' + kind : ''); }
function clearPromo(all) {
  state.promo = null;
  if (all && $('#fPromo')) { $('#fPromo').value = ''; promoMsg(''); $('#promoBox').open = false; }
  update();
}
async function applyPromo() {
  const code = $('#fPromo').value.trim();
  if (!code) return promoMsg('Escreva o código.', 'err');
  const btn = $('#promoApply'); btn.disabled = true;
  try {
    const r = await api('/api/promo', { method: 'POST', body: JSON.stringify({ code, serviceId: state.service.id }) });
    state.promo = { code: r.code, price: r.price };
    $('#fPromo').value = r.code;
    promoMsg(`Código aplicado: ${state.service.name.toLowerCase()} a ${eur(r.price)}${r.remaining != null ? ` · ${r.remaining === 1 ? 'resta 1 desconto' : `restam ${r.remaining} descontos`}` : ''}.`, 'ok');
  } catch (e) { state.promo = null; promoMsg(e.message, 'err'); }
  finally { btn.disabled = false; update(); }
}

// ---------- Lookup / cancel ----------
async function lookup(e) {
  e.preventDefault();
  const code = $('#lCode').value.trim(), phone = $('#lPhone').value.trim();
  $('#lookupError').classList.remove('show');
  const box = $('#lookupResult'); box.replaceChildren();
  try {
    const { booking: b } = await api('/api/bookings/lookup', { method: 'POST', body: JSON.stringify({ code, phone }) });
    const label = { confirmada: 'Confirmada', concluida: 'Concluída', cancelada: 'Cancelada', falta: 'Falta' }[b.status];
    const card = el('div', { class: 'panel', style: 'margin-top:16px' },
      el('strong', {}, `${b.service} · ${eur(b.price)}${b.promo ? ` (código ${b.promo})` : ''}`),
      el('p', { class: 'muted', style: 'margin:.3em 0' }, `${fmtDate(b.date)} às ${b.time} com ${b.barber}`),
      el('span', { class: 'chip' }, label));
    if (b.status === 'confirmada') {
      card.append(el('div', { style: 'margin-top:14px' }, el('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: async () => {
        if (!confirm('Cancelar esta marcação?')) return;
        try { await api('/api/bookings/cancel', { method: 'POST', body: JSON.stringify({ code, phone }) }); toast('Marcação cancelada.'); lookup(e); }
        catch (err) { $('#lookupError').textContent = err.message; $('#lookupError').classList.add('show'); }
      } }, 'Cancelar marcação')));
    }
    box.append(card);
  } catch (err) { $('#lookupError').textContent = err.message; $('#lookupError').classList.add('show'); }
}

// ---------- Funnel overlay ----------
let lastFocus = null;
function openFunnel(step) {
  const f = $('#funnel');
  if (!f.hidden && step == null) return;
  lastFocus = document.activeElement;
  f.hidden = false;
  document.body.classList.add('funnel-open');
  $('#nav').classList.remove('open');
  if (step != null) goTo(step);
  else if (state.step === 4 || state.step < firstStep()) { state.time = null; goTo(firstStep()); }
  else goTo(state.step);
  requestAnimationFrame(() => f.classList.add('show'));
  setTimeout(() => { const t = state.step === 3 ? $('#fName') : $('.funnel-top [data-funnel-close]'); if (t) t.focus({ preventScroll: true }); }, 60);
  if (location.hash !== '#marcar') history.replaceState(null, '', '#marcar');
}
function closeFunnel() {
  const f = $('#funnel');
  if (f.hidden) return;
  f.classList.remove('show');
  document.body.classList.remove('funnel-open');
  setTimeout(() => { f.hidden = true; }, 220);
  if (location.hash === '#marcar') history.replaceState(null, '', location.pathname + location.search);
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

// ---------- Init ----------
function initUi() {
  $('#menuBtn').addEventListener('click', () => { const o = $('#nav').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); });
  $$('#nav a').forEach((a) => a.addEventListener('click', () => $('#nav').classList.remove('open')));
  document.addEventListener('click', (e) => {
    const fo = e.target.closest('[data-funnel-open], a[href="#marcar"]');
    if (fo) { e.preventDefault(); openFunnel(); return; }
    if (e.target.closest('[data-funnel-close]')) { e.preventDefault(); closeFunnel(); return; }
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); $('#' + open.dataset.open).showModal(); }
    if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
    if (e.target.tagName === 'DIALOG') e.target.close();
  });
  $('#backBtn').addEventListener('click', () => goTo(prevStep(state.step)));
  $('#nextBtn').addEventListener('click', () => (state.step === 3 ? submitBooking() : goTo(nextStep(state.step))));
  $('#newBooking').addEventListener('click', () => { Object.assign(state, { time: null, userPicked: false }); goTo(firstStep()); loadSummary(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#funnel').hidden && !document.querySelector('dialog[open]')) closeFunnel(); });
  addEventListener('hashchange', () => { if (location.hash === '#marcar') openFunnel(); });
  const chips = $('#heroChips');
  if (chips && CFG.services.length === 1) {
    const sv = CFG.services[0];
    chips.append(...[sv.name, eur(sv.price), `${sv.minutes} min`, 'Pagamento no local'].map((t) => el('span', {}, t)));
  }
  $('#lookupForm').addEventListener('submit', lookup);
  if (CFG.promoActive) $('#promoBox').hidden = false;
  $('#promoApply').addEventListener('click', applyPromo);
  $('#fPromo').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });
  $('#fPromo').addEventListener('input', () => { if (state.promo) { clearPromo(); promoMsg(''); } });
  const io = new IntersectionObserver((es) => es.forEach((x) => x.isIntersecting && (x.target.classList.add('in'), io.unobserve(x.target))), { threshold: .12 });
  $$('.reveal').forEach((n) => { if (n.getBoundingClientRect().top < innerHeight) n.classList.add('in'); io.observe(n); });
  document.body.classList.add('js-reveal');
  const header = $('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  startDust();
}

(async () => {
  try {
    CFG = await api('/api/config');
    renderShop();
    renderOptions();
    initUi();
    goTo(firstStep());
    await loadSummary();
    if (location.hash === '#marcar') openFunnel();
  } catch (e) {
    document.body.prepend(el('div', { class: 'alert error show', style: 'margin:16px' }, 'Não foi possível carregar o site. Tente recarregar a página.'));
  }
})();
