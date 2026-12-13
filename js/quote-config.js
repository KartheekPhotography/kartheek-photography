/* =========================================================
   QUOTATION CONFIG
   Every price, label, description, message, note and term lives here.
   Edit this file to change the quotation; no logic changes needed.
   Amounts are in INR. Prices are only ever shown in the PDF.
   ========================================================= */
(function (root) {
  const HYBRID_NOTE =
    "Our hybrid style blends traditional and candid shooting, so Essential Coverage still captures the unscripted, heartfelt moments. You are in safe hands.";

  /* Bullet points: shown under each event on the website AND used as the SERVICES text in the quotation PDF / CRM (one point per line) */
  const PTS = {
    essential: ['A team of 2 professionals, in our signature hybrid style', 'Traditional photography and videography, with candid moments in our hybrid style', 'Every key moment of your event, beautifully covered'],
    signature: ['Covered by 4 professionals', 'Complete candid and traditional photography and videography, with a dedicated team for each', 'Complimentary aerial drone coverage', 'A cinematic highlights video', 'Wider coverage of your guests and every moment'],
    haldi2:    ['A team of 2 professionals, in our signature hybrid style', 'Traditional and candid photography and videography', 'Cinematic video coverage'],
    haldi4:    ['Covered by 4 professionals', 'Complete candid and traditional photography and videography, with a dedicated team for each', 'Cinematic video coverage'],
    mehandi:   ['A team of 2 professionals', 'Candid photography and videography', 'Cinematic video coverage'],
    sangeeth:  ['Covered by 4 professionals', 'Complete candid and traditional photography and videography, with a dedicated team for each', 'Cinematic video coverage', 'Every performance and celebration, captured from every angle'],
    wedding:   ['Covered by 4 professionals', 'Complete coverage of every wedding ritual', 'Complete candid and traditional photography and videography, with a dedicated team for each', 'Complimentary aerial drone coverage', 'A cinematic wedding highlights video', 'A full-length video of your entire wedding'],
    preP:      ['Unlimited, professionally edited photographs', 'A curated photo slideshow video', 'A personalised Pre-Wedding magazine', 'A personalised wedding invitation design'],
    preV:      ['A cinematic video song, with aerial drone shots', 'A save-the-date video']
  };

  /* Points shown under Engagement / Reception once Essential or Signature is picked */
  const COVERAGE_MESSAGES = {
    2: { points: PTS.essential, hint: 'Expecting 200+ guests? Signature is the better fit.' },
    4: { tag: 'Best for 200+ guests', points: PTS.signature }
  };

  const CFG = {
    /* ---------- PRICES (INR) ---------- */
    PRICES: {
      engagement:   { 2: 20000, 4: 35000 },
      reception:    { 2: 20000, 4: 35000 },
      pellikuthuru: { 2: 15000 },
      pellikoduku:  { 2: 15000 },
      vratham:      { 2: 15000 },
      haldi_bride:  { 2: 20000 },
      haldi_groom:  { 2: 20000 },
      haldi_couple: { 4: 30000 },
      sangeeth:     { 4: 30000 },
      mehandi:      { 2: 15000 },
      wedding:      { 4: 70000 },
      prewedding:   { photos: 30000, video: 30000, both: 50000 },
      albums:       { 50: 20000, 100: 35000, 150: 50000, 200: 60000 }
    },

    /* ---------- EVENTS (form order = PDF order) ----------
       kind: choice  = pick one option (nothing preselected)
             fixed   = one fixed option, preselected and locked
             multi   = pick one: each option, or all of them together (pre-wedding)
             haldi   = tick Bride / Groom (together allowed) or Couple; a tap switches, nothing is disabled   */
    EVENTS: [
      { key: 'engagement', label: 'Engagement', kind: 'choice',
        options: [{ value: 2, label: 'Essential' }, { value: 4, label: 'Signature' }],
        messages: COVERAGE_MESSAGES },
      { key: 'prewedding', label: 'Pre-Wedding', kind: 'multi',
        points: { photos: PTS.preP, video: PTS.preV },
        options: [{ id: 'photos', label: 'Photos' }, { id: 'video', label: 'Cinematic Video' }] },
      { key: 'pellikuthuru', label: 'Pellikuthuru', kind: 'fixed', fixed: 'Essential Coverage', points: PTS.essential },
      { key: 'pellikoduku',  label: 'Pellikoduku',  kind: 'fixed', fixed: 'Essential Coverage', points: PTS.essential },
      { key: 'haldi', label: 'Haldi', kind: 'haldi',
        options: [
          { id: 'bride',  label: 'Bride Haldi',  points: PTS.haldi2 },
          { id: 'groom',  label: 'Groom Haldi',  points: PTS.haldi2 },
          { id: 'couple', label: 'Couple Haldi', points: PTS.haldi4 }
        ] },
      { key: 'mehandi',  label: 'Mehandi',  kind: 'fixed', fixed: 'Essential Coverage',
        points: PTS.mehandi },
      { key: 'sangeeth', label: 'Sangeeth', kind: 'fixed', fixed: 'Full Coverage · 4-member team',
        points: PTS.sangeeth },
      { key: 'wedding', label: 'Wedding', kind: 'fixed', fixed: 'Signature Coverage',
        points: PTS.wedding },
      { key: 'reception', label: 'Reception', kind: 'choice',
        options: [{ value: 2, label: 'Essential' }, { value: 4, label: 'Signature' }],
        messages: COVERAGE_MESSAGES },
      { key: 'vratham',      label: 'Vratham',      kind: 'fixed', fixed: 'Essential Coverage', points: PTS.essential },
      { key: 'albums', label: 'Albums', kind: 'choice', stepper: true,
        options: [{ value: 50, label: '1 album' }, { value: 100, label: '2 albums' }, { value: 150, label: '3 albums' }, { value: 200, label: '4 albums' }] }
    ],

    /* ---------- COMPARE POPUP (Engagement and Reception) ---------- */
    COMPARE: {
      title: 'Essential vs Signature',
      link: 'See the difference',
      head: ['', 'Essential', 'Signature'],
      rows: [
        ['Traditional', '✓', '✓'],
        ['Team', '2 members', '4 members'],
        ['Candid', '✓ (hybrid style)', '✓ (a dedicated candid photographer)'],
        ['Drone', '✗', '✓ (added by default, complimentary)'],
        ['Wide coverage', '✗', '✓'],
        ['Highlights Video', '✗', '✓']
      ]
    },

    /* ---------- PDF ROW TEXT ---------- */
    PDF_NAMES: {
      engagement: { 2: 'Engagement - Essential', 4: 'Engagement - Signature' },
      reception:  { 2: 'Reception - Essential',  4: 'Reception - Signature' },
      prewedding: 'Pre-Wedding',
      pellikuthuru: 'Pellikuthuru', pellikoduku: 'Pellikoduku', vratham: 'Vratham',
      haldi_bride: 'Bride Haldi', haldi_groom: 'Groom Haldi', haldi_couple: 'Couple Haldi',
      sangeeth: 'Sangeeth', mehandi: 'Mehandi', wedding: 'Wedding', albums: 'Albums'
    },
    // Each value is an array: one entry per line inside the SERVICES cell
    SERVICES: {
      engagement: { 2: PTS.essential, 4: PTS.signature },
      reception:  { 2: PTS.essential, 4: PTS.signature },
      prewedding: { photos: PTS.preP, video: PTS.preV },
      pellikuthuru: PTS.essential, pellikoduku: PTS.essential, vratham: PTS.essential,
      haldi_bride: PTS.haldi2, haldi_groom: PTS.haldi2, haldi_couple: PTS.haldi4,
      sangeeth: PTS.sangeeth, mehandi: PTS.mehandi, wedding: PTS.wedding,
      albums: {
        50:  ['One Premium Album (50 Sheets)'],
        100: ['Two Premium Albums (50 Sheets each)'],
        150: ['Three Premium Albums (50 Sheets each)'],
        200: ['Four Premium Albums (50 Sheets each)']
      }
    },

    /* ---------- INSTALLMENTS (Wedding only) ----------
       base count when Wedding is selected, plus one for each extra listed */
    INSTALLMENTS: { base: 4, extras: ['engagement', 'prewedding'] },

    /* ---------- TERMS & CONDITIONS ----------
       when: always | wedding | prewedding | prewedding_both   ({n} = installments) */
    TERMS: [
      { when: 'always',   text: 'Your date is reserved only once a non-refundable advance of 10% of the total is received. Until then, the date remains open to other clients.' },
      { when: 'wedding',  text: 'For your convenience, the total amount is divided into {n} comfortable installments, as outlined in this quotation.' },
      { when: 'always',   text: 'Travel is included for all events except the pre-wedding shoot. For the pre-wedding shoot, travel and stay arrangements are taken care of by the client.' },
      { when: 'prewedding_both', text: 'When both photography and videography are selected, a minimum of 2 days is required to cover the pre-wedding shoot.' },
      { when: 'always',   text: 'Every photograph is professionally colour-graded and retouched, and every video is delivered in 4K, with all edited photos and videos on a pen drive at the time of album delivery.' }
    ],

    /* ---------- PDF DESIGN ---------- */
    PDF: {
      title: 'WEDDING QUOTATION',
      tagline: 'Redefine Capturing!',
      studio: 'Kartheek Photography',
      instagram: 'kartheek__photography',
      thanks: 'Thank you!',
      colors: {               // hex; tweak to match the sample exactly
        accent: '#FBA677', peach: '#FEE9DD', ink: '#2B2622', grey: '#7A7570',
        line: '#E6E1DB', box: '#F8F7F6', white: '#FFFFFF'
      }
    },

    /* ---------- EMAIL ---------- */
    /* ---------- FORM COPY ---------- */
    COPY: {
      eventsNote: "Select every event you'd like us to cover. Options for each event will appear below.",
      preweddingNote: 'Choose Photos + Cinematic Video for the complete story. Covering both needs a minimum of 2 days.',
      albumsNote: 'Each album: 50 premium sheets, designed and handcrafted for your story.',
      building: 'Building…',
      sendFailed: "We couldn't send your quotation just now, so it hasn't been created. Please check your connection and try again, or message us on WhatsApp and we'll help right away.",
      buildFailed: "Something went wrong while building your quotation. Please try again, or message us on WhatsApp and we'll help right away.",
      sentOk: 'Your quotation has been shared with Kartheek Photography. We will be in touch shortly.'
    },

    FILE_NAME: 'Quotation_{name}_{date}.pdf'   // {date} = DD-MM-YYYY
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CFG;
  root.QUOTE_CONFIG = CFG;
})(typeof window !== 'undefined' ? window : globalThis);
