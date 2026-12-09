/* Marketing event tracking for Google Tag Manager (GTM-TSMDX799).
   Read-only: it only watches the page and pushes events to dataLayer.
   It never changes the form, quotation, PDF or email code. Every part is
   wrapped in try/catch so a tracking problem can never break the site. */
(function () {
  'use strict';
  var dl = window.dataLayer = window.dataLayer || [];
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
          window.fbq('track', 'Lead', lead);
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
