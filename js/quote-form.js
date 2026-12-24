/* =========================================================
   QUOTATION BUILDER: form behaviour, popups, email
   No price is ever written to the page. Prices exist only in the PDF.
   ========================================================= */
(function () {
  const CFG = window.QUOTE_CONFIG, Pricing = window.QuotePricing, PDF = window.QuotePDF;
  const BASE = (document.currentScript && document.currentScript.src) || new URL('js/quote-form.js', location.href).href;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const saveStatus = $('#saveStatus');
  const F = $('#enqForm'), evBox = $('#evBox'), panelsBox = $('#panels'), sendBtn = $('#send'), errBox = $('#err');
  let last = null, blobUrl = null, building = false;

  /* ---------- render the event chips and option panels from the config ---------- */
  evBox.innerHTML =
    `<label>Which events should we cover?<i class="req" aria-hidden="true">*</i></label>` +
    `<div class="opts">${CFG.EVENTS.filter(ev => ev.key !== 'albums').map(ev =>
      `<label class="opt"><input type="checkbox" data-ev="${ev.key}"><span>${esc(ev.label)}</span></label>`).join('')}</div>` +
    `<input type="checkbox" data-ev="albums" hidden tabindex="-1" aria-hidden="true">`;   // Albums has its own card in step 2

  const radio = (name, value, label, extra = '') =>
    `<label class="opt${extra}"><input type="radio" name="${name}" value="${value}"${extra ? ' checked tabindex="-1"' : ''}><span>${esc(label)}</span></label>`;

  /* bullet points under an event or option: { tag?, points: [...], hint? } or a plain list */
  const ptsHtml = (mv) => { if (!mv) return ''; if (typeof mv === 'string') return esc(mv); if (Array.isArray(mv)) mv = { points: mv };
    /* first 2 points shown; the rest slide open with "See everything included" */
    const li = a => a.map(x => `<li>${esc(x)}</li>`).join(''), top = mv.points.slice(0, 2), more = mv.points.slice(2);
    const rest = more.length ? `<div class="cov-more" aria-hidden="true"><div><ul class="cov-pts">${li(more)}</ul></div></div><button type="button" class="cov-tog" aria-expanded="false"><span>See everything included</span><i aria-hidden="true">▾</i></button>` : '';
    return `${mv.tag ? `<span class="cov-tag">${esc(mv.tag)}</span>` : ''}<ul class="cov-pts">${li(top)}</ul>${rest}${mv.hint ? `<p class="cov-hint">${esc(mv.hint)}</p>` : ''}`; };
  const OPEN = new Set();                              // events whose full list is open (kept when the card redraws)
  function showMore(p, open, animate) {
    p.querySelectorAll('.cov-more').forEach(m => { if (!animate) m.classList.add('now'); m.classList.toggle('open', open); m.setAttribute('aria-hidden', open ? 'false' : 'true'); if (!animate) requestAnimationFrame(() => m.classList.remove('now')); });
    p.querySelectorAll('.cov-tog').forEach(b => { b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.querySelector('span').textContent = open ? 'Show less' : 'See everything included'; });
  }

  panelsBox.innerHTML = CFG.EVENTS.map(ev => {
    let body = '', title = ev.label;
    if (ev.kind === 'choice') {
      title = ev.key === 'albums' ? 'Albums' : `${ev.label} coverage`;
      body = `<div class="opts"${ev.stepper ? ' hidden' : ''}>${ev.options.map(o => radio(ev.key + '_opt', o.value, o.label)).join('')}</div>`;
      /* Albums: a − / + counter (1 to 4) that sets the hidden choice above */
      if (ev.stepper) body += `<div class="alb-step"><button type="button" class="alb-btn" data-alb="-1" aria-label="One album less">−</button><span class="alb-n" data-alb-n aria-live="polite"></span><button type="button" class="alb-btn" data-alb="1" aria-label="One album more">+</button></div>`;
      if (ev.messages) body += `<div class="note msg" data-msg hidden></div>`;
      if (ev.compare) body += `<button type="button" class="linkbtn" data-compare>${esc(CFG.COMPARE.link)}</button>`;
      if (ev.key === 'albums') body += `<p class="note">${esc(CFG.COPY.albumsNote)}</p>`;
    } else if (ev.kind === 'fixed') {
      title = `${ev.label} coverage`;
      body = `<div class="opts">${radio(ev.key + '_opt', 'fixed', ev.fixed, ' locked')}</div>` + (ev.points ? `<div class="note msg">${ptsHtml(ev.points)}</div>` : ev.note ? `<p class="note">${esc(ev.note)}</p>` : '');
    } else if (ev.kind === 'multi') {
      title = 'Pre-Wedding shoot';
      // One choice, like the CRM: Photos, Cinematic Video, or both. Tapping another simply switches; nothing is ever disabled.
      const picks = [...ev.options.map(o => ({ v: o.id, label: o.label })), { v: 'both', label: ev.options.map(o => o.label).join(' + ') }];
      body = `<div class="opts">${picks.map(c => `<label class="opt"><input type="radio" name="${ev.key}_pick" value="${c.v}" data-pick><span>${esc(c.label)}</span></label>`).join('')}</div>` +
        (ev.points ? `<div class="note msg" data-msg hidden></div>` : '') + `<p class="note">${esc(CFG.COPY.preweddingNote)}</p>`;
    } else if (ev.kind === 'haldi') {
      body = `<div class="opts">${ev.options.map(o => `<label class="opt"><input type="checkbox" data-opt="${o.id}"><span>${esc(o.label)}</span></label>`).join('')}</div>` +
        `<div data-haldi-notes></div>`;
    }
    const rm = ev.key === 'albums' ? '' : `<button type="button" class="event-remove" data-remove-event="${ev.key}" aria-label="Remove ${esc(ev.label)}" title="Remove event">&times;</button>`;
    return `<div class="panel" data-ev="${ev.key}" hidden><div class="panel-head"><h4>${esc(title)}</h4>${rm}</div>${body}</div>`;
  }).join('');

  const chip = k => evBox.querySelector(`input[data-ev="${k}"]`);
  /* Albums: 0 = No album, 1 to 4. The hidden albums box is on when 1 or more. */
  const albumRadios = () => [...panelsBox.querySelectorAll('.panel[data-ev="albums"] input[type=radio]')];
  const albumCount = () => (chip('albums').checked ? albumRadios().findIndex(r => r.checked) + 1 : 0);
  function setAlbums(n) {
    const rs = albumRadios(); n = Math.max(0, Math.min(rs.length, n));
    rs.forEach((r, i) => { r.checked = i === n - 1; });
    chip('albums').checked = n > 0;
    F.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const panel = k => panelsBox.querySelector(`.panel[data-ev="${k}"]`);
  const evOf = k => CFG.EVENTS.find(e => e.key === k);

  /* ---------- planned budget (asked only when the chosen events come to 1 lakh or more) ----------
     The amount is never shown on the page; it only decides whether the question appears. */
  const budgetBox = $('#budget'), BUDGET_FROM = 100000;
  function runningTotal(sel) {                     // events still being filled in are skipped, not an error
    let t = 0;
    for (const k of Object.keys(sel)) { try { t += Pricing.buildLines({ [k]: sel[k] }).reduce((a, l) => a + l.amount, 0); } catch (_) {} }
    return t;
  }
  const budgetShown = () => !!budgetBox && !budgetBox.hidden;
  const getBudget = () => { if (!budgetShown()) return null; const r = budgetBox.querySelector('input[name=budget]:checked'); return r ? r.value : null; };

  // Each expanded event panel can be removed directly; the source chip at the
  // top is the single source of truth, so unchecking it also hides this panel.
  panelsBox.addEventListener('click', e => {
    const tog = e.target.closest('.cov-tog');      // slide the full list open / closed
    if (tog) { const p = tog.closest('.panel'), k = p.dataset.ev, open = !OPEN.has(k); if (open) OPEN.add(k); else OPEN.delete(k); showMore(p, open, true); return; }
    const step = e.target.closest('[data-alb]');   // Albums − / +
    if (step) { setAlbums(albumCount() + +step.dataset.alb); return; }
    const remove = e.target.closest('[data-remove-event]');
    if (!remove) return;
    const key = remove.dataset.removeEvent;
    const checkbox = chip(key);
    if (!checkbox) return;
    checkbox.checked = false;
    sync();
    clearErrors();
  });

  /* ---------- read the current selection ---------- */
  function getSelection() {
    const sel = {};
    for (const ev of CFG.EVENTS) {
      if (!chip(ev.key).checked) continue;
      const p = panel(ev.key);
      if (ev.kind === 'choice') {
        const r = p.querySelector('input[type=radio]:checked');
        sel[ev.key] = ev.key === 'albums' ? { sheets: r ? +r.value : undefined } : { coverage: r ? +r.value : undefined };
      } else if (ev.kind === 'multi') {                 // same shape as before: { photos, video }, so pricing, PDF and CRM are unchanged
        const r = p.querySelector('input[data-pick]:checked'), v = r ? r.value : '';
        sel[ev.key] = { photos: v === 'photos' || v === 'both', video: v === 'video' || v === 'both' };
      } else if (ev.kind === 'haldi') {
        const o = {}; p.querySelectorAll('input[data-opt]').forEach(i => { o[i.dataset.opt] = i.checked; });
        sel[ev.key] = o;
      } else sel[ev.key] = {};
    }
    return sel;
  }
  /* "raghavi reddy" -> "Raghavi Reddy" (first letter of each word; the rest is left as typed) */
  const titleCase = s => s.trim().replace(/\s+/g, ' ').replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase());
  const getClient = () => ({ name: titleCase($('#name').value), phone: Pricing.normalizeMobile($('#phone').value), email: $('#email').value.trim().toLowerCase(), city: titleCase($('#city').value) });
  // Restrict personal details at input time, and validate again before building.
  const nameInput = $('#name'), cityInput = $('#city'), phoneInput = $('#phone'), emailInput = $('#email');
  const cleanName = value => value.replace(/[^\p{L}\p{M} .’'-]/gu, '').replace(/\s{2,}/g, ' ');
  nameInput.addEventListener('input', () => { const v=cleanName(nameInput.value); if(v!==nameInput.value) nameInput.value=v; });
  cityInput.addEventListener('input', () => { const v=cleanName(cityInput.value).replace(/[^\p{L}\p{M} .,’'-]/gu, ''); if(v!==cityInput.value) cityInput.value=v; });
  /* Typing / autofill like +91 98765 43210 or 0 98765 43210 is allowed; it becomes the 10-digit number when they leave the box. Other countries: + and the code (up to 15 digits). */
  phoneInput.addEventListener('input', () => { let v = phoneInput.value.replace(/[^\d+ ()-]/g, ''); while (v.replace(/\D/g, '').length > 15) v = v.slice(0, -1); phoneInput.value = v; });
  phoneInput.addEventListener('blur', () => { const n = Pricing.normalizeMobile(phoneInput.value); if (Pricing.isMobile(n)) phoneInput.value = n; });
  emailInput.addEventListener('input', () => { emailInput.value=emailInput.value.trim().toLowerCase(); });
  // Expand the Instagram QR in a matching site modal.
  const qrModal=$('#qrModal'), qrOpen=$('#qrOpen'), qrClose=$('#qrClose');
  const openQr=()=>{ qrModal.hidden=false; qrModal.classList.add('open'); document.documentElement.style.overflow='hidden'; qrModal.querySelector('.qbox').focus(); };
  const closeQr=()=>{ qrModal.classList.remove('open'); qrModal.hidden=true; document.documentElement.style.overflow=''; qrOpen.focus(); };
  qrOpen.addEventListener('click',openQr); qrClose.addEventListener('click',closeQr);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&qrModal.classList.contains('open'))closeQr();});

  let savedQuote = null, leadEmailSent = false;

  // One rolling 24-hour session reference across multiple quotations and form resets.
  const SESSION_STORAGE_KEY = 'kp_quote_session_v1';
  function getSessionId() {
    const now = Date.now();
    try {
      const saved = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || 'null');
      if (saved && typeof saved.id === 'string' && saved.expiresAt > now) {
        saved.expiresAt = now + 24 * 60 * 60 * 1000;
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(saved));
        return saved.id;
      }
      const id = 'SES-' + (crypto.randomUUID ? crypto.randomUUID() : `${now}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ id, expiresAt: now + 24 * 60 * 60 * 1000 }));
      return id;
    } catch (_) {
      // Storage-disabled browsers still retain one ID for this page lifetime.
      if (!window.__kpQuoteSessionId) window.__kpQuoteSessionId = 'SES-' + (crypto.randomUUID ? crypto.randomUUID() : `${now}-${Math.random().toString(36).slice(2)}`);
      return window.__kpQuoteSessionId;
    }
  }
  const qcount = $('#qcount'), qcountTime = $('#qcountTime');
  const formCountdown = $('#formCountdown'), formCountdownTime = $('#formCountdownTime'), formCountdownLabel = $('#formCountdownLabel');
  let countdownDeadline = 0, countdownInterval = null;
  function stopCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = null; countdownDeadline = 0;
    qcount.hidden = true; qcount.classList.remove('expired');
    formCountdown.hidden = true; formCountdown.classList.remove('expired');
  }
  function startCountdown(deadline) {
    stopCountdown();
    countdownDeadline = Number(deadline) || (Date.now() + 10 * 60 * 1000);
    qcount.hidden = false; qcount.classList.remove('expired');
    formCountdown.hidden = false; formCountdown.classList.remove('expired');
    const tick = () => {
      const left = Math.max(0, countdownDeadline - Date.now());
      const seconds = Math.ceil(left / 1000);
      const display = `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`;
      qcountTime.textContent = display; formCountdownTime.textContent = display;
      if (!left) {
        clearInterval(countdownInterval); countdownInterval = null;
        // The server-side scheduled Worker will still send the inactivity email.
        // Close the preview and clear the local form when the customer's 10-minute
        // window ends; do not cancel or delete the saved quotation in D1/R2.
        closeQuote(false);
        resetQuotationForm();
      }
    };
    qcount.querySelector('.qcount-label').textContent = 'Quotation saved · inactivity reminder in';
    formCountdownLabel.textContent = 'Quotation saved · inactivity reminder in';
    tick();
    countdownInterval = setInterval(tick, 1000);
  }
  async function uploadLatestPdf(job) {
    const response = await fetch('/api/quote-pdf', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/pdf',
        'X-Quote-ID': savedQuote.id,
        'X-Quote-Token': savedQuote.token
      },
      body: new Blob([job.bytes], { type: 'application/pdf' })
    });
    const data = await response.json().catch(() => ({ success: false, code: 'bad_response' }));
    if (!response.ok || !data.success) {
      const err = new Error(data.message || 'Could not save the latest PDF');
      err.status = response.status; err.code = data.code; throw err;
    }
  }
  async function persistQuote(job, action) {
    const payload = {
      action, sessionId: getSessionId(), id: savedQuote && savedQuote.id, token: savedQuote && savedQuote.token,
      client: job.client, eventDate: $('#date').value, comments: $('#comments').value.trim(),
      selection: job.selection, quote: {
        total: job.quote.total, installments: job.quote.installments,
        lines: job.quote.lines.map(l => ({ name: l.name, services: l.services, amount: l.amount })),
        ...(job.budget ? { budget: job.budget } : {})
      }
    };
    /* first save: which ad brought the couple (read-only, never stops the quote if it fails) */
    if (action === 'create') { try { if (window.KPAttr) payload.attr = window.KPAttr.forLead(); } catch (_) {} }
    const response = await fetch('/api/quote', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({ success: false, code: 'bad_response' }));
    if (!response.ok || !data.success) {
      const err = new Error(data.message || 'Could not save quotation'); err.status = response.status; err.code = data.code; throw err;
    }
    if (action === 'create') savedQuote = { id: data.id, token: data.token, revision: data.revision };
    /* Same couple from another browser: the quote joined their existing lead. Keep using that lead from now on,
       and don't count them as a new lead for Meta. */
    if (data.sessionId && data.sessionId !== getSessionId()) {
      try { localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ id: data.sessionId, expiresAt: Date.now() + 24 * 60 * 60 * 1000 })); } catch (_) { window.__kpQuoteSessionId = data.sessionId; }
    }
    if (data.returning) { window.__kpRepeatLead = true; try { localStorage.setItem('kp_meta_lead', '1'); } catch (_) {} }
    else savedQuote = { ...savedQuote, revision: data.revision, status: data.status };
    job.quoteId = savedQuote.id; job.revision = savedQuote.revision; job.sessionId = data.sessionId || getSessionId();
    return data;
  }

  /* ---------- live behaviour ---------- */
  function sync() {
    for (const ev of CFG.EVENTS) {
      const on = chip(ev.key).checked, p = panel(ev.key);
      p.hidden = !on && !ev.stepper;               // the Albums card is always shown in step 2
      if (!on && !ev.stepper) continue;
      if (ev.messages && on) {                    // message under the chosen coverage (form only)
        const r = p.querySelector('input[type=radio]:checked'), m = p.querySelector('[data-msg]');
        m.hidden = !r; const mv = r ? ev.messages[r.value] : null;   // the points for the chosen option (Essential / Signature, album size)
        m.innerHTML = ptsHtml(mv);
      }
      if (ev.stepper) {                           // Albums: No album, then 1 to 4
        const n = albumCount();
        p.querySelector('[data-alb-n]').textContent = n ? ev.options[n - 1].label : 'No album';
        p.querySelector('[data-alb="-1"]').disabled = n === 0; p.querySelector('[data-alb="1"]').disabled = n === ev.options.length;
      }
      if (ev.kind === 'multi' && ev.points) {     // Pre-Wedding: points for Photos, Video, or both
        const r = p.querySelector('input[data-pick]:checked'), m = p.querySelector('[data-msg]');
        m.hidden = !r; m.innerHTML = !r ? '' : ptsHtml(r.value === 'both' ? Object.values(ev.points).flat() : ev.points[r.value]);
      }
      if (ev.kind === 'haldi') {                  // notes only: options are never disabled, a tap switches instead (see 'change' below)
        p.querySelectorAll('input[data-opt]').forEach(i => { i.disabled = false; });
        const on = ev.options.filter(o => p.querySelector(`[data-opt=${o.id}]`).checked), pts = [...new Set(on.flatMap(o => o.points || []))];
        p.querySelector('[data-haldi-notes]').innerHTML = pts.length ? `<div class="note msg">${ptsHtml(pts)}</div>` : on.filter(o => o.note).map(o => `<p class="note">${esc(o.note)}</p>`).join('');
      }
    }
    panelsBox.querySelectorAll('.panel').forEach(p => { if (p.querySelector('.cov-more')) showMore(p, OPEN.has(p.dataset.ev), false); });
    if (budgetBox) budgetBox.hidden = runningTotal(getSelection()) < BUDGET_FROM;   // the choice is kept if it hides and shows again
  }

  /* ---------- errors ---------- */
  function clearErrors() {
    errBox.innerHTML = '';
    F.querySelectorAll('.field-error').forEach(e => e.remove());
    F.querySelectorAll('.bad').forEach(e => e.classList.remove('bad'));
    F.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
  }
  function errorAnchor(field) {
    if (field === 'events') return evBox;
    if (field === 'dateBtn' || field === 'consent') {
      const control = F.querySelector(`#${field}`);
      return control ? control.closest('.q') || control : null;
    }
    const control = F.querySelector(`#${field}`);
    if (control) return control.closest('.q') || control;
    return panel(field);
  }
  function showErrors(errs) {
    errBox.innerHTML = '';
    for (const e of errs) {
      const anchor = errorAnchor(e.field);
      if (!anchor) continue;
      anchor.classList.add('bad');
      const message = document.createElement('p');
      message.className = 'field-error';
      message.setAttribute('role', 'alert');
      message.textContent = e.msg;
      // Keep the message inside its own form-field wrapper. Inserting after
      // the wrapper makes CSS grid place it in the neighbouring column.
      anchor.appendChild(message);
      const control = e.field === 'events' ? evBox.querySelector('input')
        : e.field === 'dateBtn' ? $('#dateBtn')
        : e.field === 'consent' ? $('#consent')
        : F.querySelector(`#${e.field}`) || (panel(e.field) && panel(e.field).querySelector('input'));
      if (control) control.setAttribute('aria-invalid', 'true');
    }
    const first = F.querySelector('.bad');
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const control = first.matches('input,button,textarea,select') ? first : first.querySelector('input,button,textarea,select');
      if (control && control.focus) control.focus({ preventScroll: true });
    }
  }

  F.addEventListener('input', () => { sync(); clearErrors(); });
  /* The usual choice is picked when an event is ticked; the couple can change it. */
  const USUAL = { engagement: '4', reception: '4', haldi: 'couple', prewedding: 'both' };
  function presetUsual(k) {
    const p = panel(k), u = USUAL[k]; if (!u || !p) return;
    if (k === 'haldi') { if (!p.querySelector('input[data-opt]:checked')) p.querySelector('[data-opt=couple]').checked = true; return; }
    if (p.querySelector('input[type=radio]:checked')) return;
    const r = p.querySelector(`input[type=radio][value="${u}"]`); if (r) r.checked = true;
  }
  F.addEventListener('change', e => {
    if (e.target.matches('#evBox input[data-ev]') && e.target.checked) presetUsual(e.target.dataset.ev);
    // Haldi smart switching: Bride and Groom can be chosen together; Couple replaces them, and either of them replaces Couple.
    if (e.target.matches('[data-opt=couple]') && e.target.checked) {
      panel('haldi').querySelectorAll('[data-opt=bride],[data-opt=groom]').forEach(i => { i.checked = false; });
    }
    if (e.target.matches('[data-opt=bride],[data-opt=groom]') && e.target.checked) {
      panel('haldi').querySelector('[data-opt=couple]').checked = false;
    }
    sync(); clearErrors();
  });
  sync();

  /* ---------- 3 steps: Events → Your choices → Your details ---------- */
  const STEP_OF = { dateBtn: 1, events: 1, budget: 2, name: 3, city: 3, phone: 3, email: 3, consent: 3 };
  const stepOf = field => STEP_OF[field] || 2;            // every event and albums: step 2
  let step = 1, albumAsked = false;
  function goStep(n, scroll = true) {
    step = n;
    F.querySelectorAll('.qstep').forEach(el => { el.hidden = +el.dataset.step !== n; });
    const intro = F.querySelector('.build-form > .sub'); if (intro) intro.hidden = n !== 1;   // "Choose the events…" belongs to step 1 only
    $('#qsteps').querySelectorAll(':scope > div').forEach((d, i) => {
      d.classList.toggle('dn', i < n - 1); d.classList.toggle('on', i === n - 1);
      if (i === n - 1) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    if (scroll) { const top = $('#qsteps').getBoundingClientRect().top + scrollY - 96; scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
  }
  const realEvents = sel => Object.keys(sel).filter(k => k !== 'albums');
  function allErrors() {
    const client = getClient(), sel = getSelection();
    const errs = Pricing.validate(client, sel).filter(e => e.field !== 'events');
    if (!realEvents(sel).length) errs.push({ field: 'events', msg: 'Please include at least one event to build your quotation.' });
    if (!$('#date').value) errs.push({ field: 'dateBtn', msg: 'Please select your wedding or event date.' });
    if (budgetShown() && !getBudget()) errs.push({ field: 'budget', msg: 'Please choose your planned budget, or "Not decided yet".' });
    if (!$('#consent').checked) errs.push({ field: 'consent', msg: 'Please tick the box so we can contact you about your quotation.' });
    return errs;
  }
  /* Checks this step and the ones before it. On a problem, opens that step and shows the message. */
  function checkUpTo(n) {
    clearErrors();
    const errs = allErrors().filter(e => stepOf(e.field) <= n);
    if (!errs.length) return true;
    const first = Math.min(...errs.map(e => stepOf(e.field)));
    if (first !== step) goStep(first, false);
    showErrors(errs.filter(e => stepOf(e.field) === first));
    return false;
  }
  const albAsk = $('#albAsk');
  const openAlbAsk = () => { albAsk.classList.add('open'); document.documentElement.style.overflow = 'hidden'; $('#albYes').focus(); };
  const closeAlbAsk = () => { albAsk.classList.remove('open'); document.documentElement.style.overflow = ''; albumAsked = true; };
  $('#albYes').onclick = () => { closeAlbAsk(); setAlbums(1); if (checkUpTo(2)) goStep(3); };   // the album can bring the total to 1 lakh: then the budget is asked first
  $('#albNo').onclick = () => { closeAlbAsk(); goStep(3); };
  F.addEventListener('click', e => {
    const nx = e.target.closest('[data-next]'), bk = e.target.closest('[data-back]');
    if (bk) { clearErrors(); goStep(+bk.dataset.back); return; }
    if (!nx) return;
    const to = +nx.dataset.next;
    if (!checkUpTo(to - 1)) return;
    const only = realEvents(getSelection());
    if (to === 3 && !albumCount() && !albumAsked && !(only.length === 1 && only[0] === 'prewedding')) { openAlbAsk(); return; }   // no album question for a Pre-Wedding shoot alone
    goStep(to);
  });

  /* ---------- Compare popup (closes by X or Escape; tapping outside does nothing) ---------- */
  const cb = $('#cb');
  $('#cbody').innerHTML = `<table class="ctab"><thead><tr>${CFG.COMPARE.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>` +
    CFG.COMPARE.rows.map(r => `<tr>${r.map((c, i) => i ? `<td class="${c.startsWith('✗') ? 'no' : 'yes'}">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('') + '</tbody></table>';
  let cbOpener = null;
  const openCompare = opener => { cbOpener = opener; cb.classList.add('open'); cb.querySelector('.qbox').focus(); };
  const closeCompare = () => { cb.classList.remove('open'); if (cbOpener) cbOpener.focus(); };
  panelsBox.addEventListener('click', e => { const b = e.target.closest('[data-compare]'); if (b) openCompare(b); });
  $('#cbclose').onclick = closeCompare;
  addEventListener('keydown', e => { if (e.key === 'Escape' && cb.classList.contains('open')) closeCompare(); });

  /* ---------- Quotation popup (closes only via Edit or successful Submit) ---------- */
  const qb = $('#qb'), qview = $('#qview'), qstatus = $('#qstatus');
  const qsuccess = $('#qsuccess'), qsuccessName = $('#qsuccessName');
  function openQuoteSuccess(clientName) {
    qsuccessName.textContent = clientName ? `, ${clientName}` : '';
    qsuccess.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    qsuccess.querySelector('.qbox').focus();
  }
  function closeQuoteSuccess() {
    qsuccess.classList.remove('open');
    document.documentElement.style.overflow = '';
    sendBtn.focus({ preventScroll: true });
  }
  $('#qsuccessClose').onclick = closeQuoteSuccess;

  let renderToken = 0;

  async function renderViewer(bytes, url) {
    const token = ++renderToken;
    qview.innerHTML = '<p class="qwait">Preparing your quotation…</p>';
    try {
      const pdfjs = await import(new URL('vendor/pdf.min.mjs', BASE).href);
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', BASE).href;
      const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
      const frag = document.createDocumentFragment();
      const cssW = Math.max(240, Math.min(qview.clientWidth - 24, 720));
      for (let n = 1; n <= doc.numPages; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const scale = (cssW / base.width) * Math.min(window.devicePixelRatio || 1, 2.5);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Quotation page ${n} of ${doc.numPages}`);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        frag.appendChild(canvas);
      }
      if (token !== renderToken) return;
      qview.innerHTML = ''; qview.appendChild(frag); qview.scrollTop = 0;
    } catch (err) {
      console.error('PDF preview failed, using the browser viewer', err);
      if (token !== renderToken) return;
      qview.innerHTML = `<iframe class="qframe" title="Quotation PDF" src="${url}"></iframe>`;
    }
  }

  function openQuote() {
    qb.classList.add('open'); document.documentElement.style.overflow = 'hidden';
    qb.querySelector('.qbox').focus();
  }
  function closeQuote(toForm) {
    qb.classList.remove('open'); document.documentElement.style.overflow = '';
    renderToken++;
    if (toForm) { goStep(2, false); $('#enquire').scrollIntoView({ block: 'start' }); const t = panelsBox.querySelector('.panel:not([hidden]) input'); if (t) t.focus({ preventScroll: true }); }
    else sendBtn.focus({ preventScroll: true });
  }
  $('#qedit').onclick = () => closeQuote(true);
  $('#qdl').onclick = async () => {
    if (!last || !blobUrl || building) return;

    const b = $('#qdl');
    const originalLabel = b.textContent;
    const submittedName = last.client && last.client.name ? last.client.name : '';
    b.disabled = true;
    b.textContent = 'Submitting & preparing…';

    try {
      // One action now performs the complete final submission and PDF download.
      await persistQuote(last, 'submit');
      await uploadLatestPdf(last);
      await sendEmail(last, 'final');
      stopCountdown();

      // Download from a separate URL because the preview URL is revoked on reset.
      const downloadUrl = URL.createObjectURL(new Blob([last.bytes], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = last.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000);

      closeQuote(false);
      resetQuotationForm();
      openQuoteSuccess(submittedName);
    } catch (err) {
      console.error('Final submission/download failed', err);
      qstatus.className = 'qstatus bad';
      qstatus.textContent = 'We could not submit your quotation just yet. Please try again.';
      b.disabled = false;
      b.textContent = originalLabel || 'Submit & Download';
    }
  };

  function resetQuotationForm() {
    stopCountdown();
    F.reset();
    F.querySelectorAll('input[type=checkbox]').forEach(i => { i.checked = false; });
    F.querySelectorAll('input[type=radio]').forEach(i => { i.disabled = false; });
    $('#date').value = '';
    if (window.QuoteDatePickerReset) window.QuoteDatePickerReset();
    OPEN.clear(); clearErrors(); sync(); albumAsked = false; goStep(1, false);
    savedQuote = null; leadEmailSent = false; last = null;
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    qview.innerHTML = '';
    qstatus.className = 'qstatus'; qstatus.textContent = '';
    saveStatus.textContent = '';
    sendBtn.disabled = false; sendBtn.textContent = 'Build Quotation';
    $('#qdl').disabled = false; $('#qdl').textContent = 'Submit & Download';   // was left on "Preparing…" after a download
  }


  qb.addEventListener('keydown', e => {                             // keep Tab inside the popup; Escape is ignored on purpose
    if (e.key !== 'Tab') return;
    const f = [...qb.querySelectorAll('button')].filter(b => !b.disabled);
    if (!f.length) return;
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === qb.querySelector('.qbox'))) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  });

  /* ---------- studio notification email ---------- */
  const two = n => String(n).padStart(2, '0');
  async function sendEmail(job, emailType = 'first') {
    const fd = new FormData();
    fd.append('email_type', emailType);
    fd.append('name', job.client.name); fd.append('phone', job.client.phone); fd.append('email', job.client.email); fd.append('city', job.client.city);
    if ($('#date').value) fd.append('date', $('#date').value);
    if ($('#comments').value.trim()) fd.append('comments', $('#comments').value.trim());
    fd.append('consent', $('#consent').checked ? 'Agreed' : '');
    if (job.sessionId) fd.append('session_id', job.sessionId);
    if (job.quoteId) fd.append('quote_id', job.quoteId);
    if (job.revision) fd.append('revision', String(job.revision));
    fd.append('bot-field', F.elements['bot-field'].value);
    fd.append('quote', JSON.stringify({
      total: job.quote.total, installments: job.quote.installments, created: job.createdLabel,
      lines: job.quote.lines.map(l => ({ name: l.name, services: l.services, amount: l.amount }))
    }));
    fd.append('quotation', new Blob([job.bytes], { type: 'application/pdf' }), job.fileName);
    const res = await fetch('/api/enquiry', { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({ success: false, code: 'bad_response' }));
    if (!res.ok || !data.success) {
      const e = new Error(data.message || 'send failed'); e.status = res.status; e.code = data.code; throw e;
    }
  }

  /* ---------- Build Quotation ----------
     The popup opens after the quote is saved and the studio notification succeeds. */
  F.addEventListener('submit', async e => {
    e.preventDefault();
    if (building) return;
    if (step < 3) { const nx = F.querySelector(`.qstep[data-step="${step}"] [data-next]`); if (nx) nx.click(); return; }
    if (!checkUpTo(3)) return;
    const client = getClient(), sel = getSelection();

    building = true; sendBtn.disabled = true; sendBtn.textContent = CFG.COPY.building;
    let job;
    try {
      const quote = Pricing.priceQuote(sel), date = new Date();
      const bytes = PDF.build({ client, quote, date });
      const safeName = client.name.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '') || 'Client';
      const fileName = CFG.FILE_NAME.replace('{name}', safeName).replace('{date}', `${two(date.getDate())}-${two(date.getMonth() + 1)}-${date.getFullYear()}`);
      job = { client, selection: sel, quote, bytes, fileName, createdLabel: PDF.fmtDate(date, '.'), budget: quote.total >= BUDGET_FROM ? getBudget() : null };
    } catch (err) {
      console.error('Quotation build failed', err);
      errBox.textContent = CFG.COPY.buildFailed;
      building = false; sendBtn.disabled = false; sendBtn.textContent = 'Build Quotation';
      return;
    }
    job.selection = sel; job.sessionId = getSessionId();
    try {
      const firstBuild = !savedQuote;
      const saved = await persistQuote(job, firstBuild ? 'create' : 'save');
      await uploadLatestPdf(job);
      if (!leadEmailSent) { await sendEmail(job, 'first'); leadEmailSent = true; } // retry first email if delivery previously failed
      job.inactivityDeadline = saved.inactivityDeadline;
    } catch (err) {
      console.error('Quotation save/email failed', err.status, err.code, err);
      errBox.textContent = (err.code === 'd1_not_configured'
        ? 'Quotation storage is not connected yet. Please try again shortly.'
        : CFG.COPY.sendFailed) + (err.status ? ` (Error ${err.status}${err.code ? ': ' + err.code : ''})` : '');
      errBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      building = false; sendBtn.disabled = false; sendBtn.textContent = 'Build Quotation';
      return;
    }
    last = job;
    window.__kpBudget = job.budget || '';             // read by track.js for the Meta Lead
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = URL.createObjectURL(new Blob([job.bytes], { type: 'application/pdf' }));
    qstatus.className = 'qstatus ok';
    qstatus.textContent = CFG.COPY.sentOk.replace(/^✓\\s*/, '');
    saveStatus.textContent = 'Quotation saved';
    startCountdown(job.inactivityDeadline);
    openQuote();
    renderViewer(job.bytes, blobUrl);
    building = false; sendBtn.disabled = false; sendBtn.textContent = 'Build Quotation';
  });

  window.QuoteForm = { getSelection, getClient, goStep: n => goStep(n, false) };   // exposed for tests
})();
