/* Marketing event tracking for Google Tag Manager (GTM-TSMDX799).
   Read-only: it only watches the page and pushes events to dataLayer.
   It never changes the form, quotation, PDF or email code. Every part is
   wrapped in try/catch so a tracking problem can never break the site. */
(function () {
  'use strict';
  var dl = window.dataLayer = window.dataLayer || [];

  /* Ad click details (Meta fbclid, Google gclid, utm tags) kept for 30 days, so when the couple builds a quote
     (now or on a later visit) the server can tell Meta which ad brought them. Nothing personal is stored here. */
  var ATTR_KEY = 'kp_attr', KEYS = ['fbclid', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'src'];
  try {
    var q = new URLSearchParams(window.location.search), got = {}, any = false;
    KEYS.forEach(function (k) { var v = q.get(k); if (v) { got[k] = v.slice(0, 200); any = true; } });
    /* where the visitor came from: the page that linked here (Google, Instagram, Facebook, WhatsApp app...) */
    var ref = '';
    try { ref = String(document.referrer || ''); var rh = ref.indexOf('android-app://') === 0 ? ref : new URL(ref).hostname; if (rh && rh.indexOf('kartheekphotography.com') < 0) { got.ref = rh.slice(0, 120); any = true; } } catch (e) {}
    /* opened inside the Instagram or Facebook app's own browser */
    var ua = navigator.userAgent || '';
    if (/Instagram/i.test(ua)) { got.app = 'instagram'; any = true; } else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) { got.app = 'facebook'; any = true; }
    /* the latest visit that came from somewhere wins; a typed-in visit keeps the earlier source */
    var strong = KEYS.some(function (k) { return got[k]; }) || got.ref, old = null;
    try { old = JSON.parse(window.localStorage.getItem(ATTR_KEY) || 'null'); } catch (e) {}
    if (!strong && old && old.clickTs && Date.now() - old.clickTs < 30 * 864e5) any = false;   // in-app reload: keep the real source
    if (any) {
      got.clickTs = Date.now(); got.landing = (window.location.origin + window.location.pathname + window.location.search).slice(0, 500);
      window.localStorage.setItem(ATTR_KEY, JSON.stringify(got));
    }
  } catch (e) {}
  function cookie(n) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  /* Read by quote-form.js when a quote is saved for the first time. */
  window.KPAttr = {
    forLead: function () {
      var a = {};
      try { a = JSON.parse(window.localStorage.getItem(ATTR_KEY) || '{}') || {}; if (a.clickTs && Date.now() - a.clickTs > 30 * 864e5) a = {}; } catch (e) { a = {}; }
      a.fbc = cookie('_fbc'); a.fbp = cookie('_fbp'); a.url = window.location.href.split('#')[0].slice(0, 500);
      var seen = false;
      try { seen = window.localStorage.getItem('kp_meta_lead') === '1'; } catch (e) {}
      a.metaLead = !seen && !window.__kpRepeatLead;
      if (!window.__kpLeadEventId) window.__kpLeadEventId = 'lead-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      a.eventId = window.__kpLeadEventId;
      return a;
    }
  };

  var sent = {};
  function push(event, data, once) {
    try {
      if (once && sent[event]) return;
      sent[event] = true;
      var o = { event: event };
      if (data) for (var k in data) o[k] = data[k];
      dl.push(o);
    } catch (e) {}
    // Meta Pixel "Lead" (the Meta ad optimises for this): fired once, when a
    // visitor with name, phone and email has built a quotation.
    try {
      // Once per browser: a couple who comes back to edit or rebuild the same quote is
      // not a new lead, so Meta should not count (or optimise for) them twice.
      if (event === 'generate_lead' && typeof window.fbq === 'function') {
        var seen = false;
        try { seen = window.localStorage.getItem('kp_meta_lead') === '1'; } catch (e) {}
        if (window.__kpRepeatLead) seen = true;   // a couple we already have (same phone / email): not a new lead
        if (!seen) {
          var lead = { content_name: 'Quote builder' };
          if (window.__kpBudget) lead.budget_range = window.__kpBudget;   // e.g. "1.5-2" (no personal details)
          if (window.__kpLeadEventId) window.fbq('track', 'Lead', lead, { eventID: window.__kpLeadEventId });   // same id the server sends: Meta counts it once
          else window.fbq('track', 'Lead', lead);
          try { window.localStorage.setItem('kp_meta_lead', '1'); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  // 1. quote_start: first time a visitor fills or ticks anything in the quote form
  try {
    var form = document.getElementById('enqForm');
    if (form) {
      var start = function () { push('quote_start', null, true); };
      form.addEventListener('input', start, { passive: true });
      form.addEventListener('change', start, { passive: true });
    }
  } catch (e) {}

  // 2. generate_lead: quotation built, saved and shown (the popup opens)
  // 3. quote_submit: visitor pressed Submit & Download (the thank-you box opens)
  function watchOpen(id, event) {
    try {
      var el = document.getElementById(id);
      if (!el || !window.MutationObserver) return;
      new MutationObserver(function () {
        if (el.classList.contains('open')) push(event, event === 'generate_lead' && window.__kpBudget ? { budget_range: window.__kpBudget } : null, true);
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }
  watchOpen('qb', 'generate_lead');
  watchOpen('qsuccess', 'quote_submit');

  // 4. whatsapp_click / call_click / 5. gallery_view
  try {
    document.addEventListener('click', function (e) {
      try {
        var t = e.target;
        var a = t && t.closest ? t.closest('a[href]') : null;
        if (a) {
          var href = a.getAttribute('href') || '';
          if (/wa\.me|api\.whatsapp\.com|whatsapp:/i.test(href)) push('whatsapp_click', { link_url: href.split('?')[0] });
          else if (/^tel:/i.test(href)) push('call_click', { link_url: href });
        }
        var chip = t && t.closest ? t.closest('#tabs .chip') : null;
        if (chip) push('gallery_view', { gallery_category: (chip.textContent || '').trim() });
      } catch (err) {}
    }, true);
  } catch (e) {}
})();
