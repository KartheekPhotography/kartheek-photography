
/* True while a popup (quotation, compare, QR…) covers the page: the slideshow and the headline light pause behind it, so nothing hidden keeps redrawing the screen. */
const popupOpen = () => !!document.querySelector('.qmodal.open, #lb.open');
const $ = s => document.querySelector(s);

/* =========================================================
   IMAGEKIT CONFIGURATION
   ========================================================= */

const R2_IMAGE_BASE = 'https://images.kartheekphotography.com';

const imageUrl = path =>
  `${R2_IMAGE_BASE}/${String(path).replace(/^\/+/, '')}`;


/* =========================================================
   GALLERY CATEGORIES
   ========================================================= */

const CATS = [
  {
    id: 'weddings',
    title: 'Weddings',
    subs: [
      'Ajay & Leela',
      'Santhosh & Yanvita',
      'Ajay & Madhuri',
      'Vikram & Sri Lekha',
      'Harsha & Harika',
      'Sravan & Renuka',
      'Nagendra & Pavani',
      'Nagasai & Geetha',
      'Lakshman & Dhanalakshmi',
      'Raja & Mahitha',
      'Charan & Priyanka',
    ]
  },
    {
    id: 'pre-weddings',
    title: 'Pre-weddings',
    subs: [
      'Manoj & Likhitha',
      'Jaikanth & Manasa',
      'Sravan & Mounika',
      'Santhosh & Yanvita',
      'Vikram & Sri Lekha',
      'Kushal & Indu Priya',
      'Siva & Likitha',
      'Mahender Reddy & Swathi',
      'Nagendra & Pavani',
      'Madhan & Hari Priya',
      'Ajay & Madhuri',
    ]
  },
  {
    id: 'engagement',
    title: 'Engagement',
    subs: [
      'Mahender Reddy & Swathi',
      'Sai & Geetha',
      'Santhosh & Yanvita',
      'Ajay & Leela',
      'Lakshman & Dhanalakshmi',
      'Yeshwanth & Bhavana',
    ]
  },
  {
    id: 'haldi',
    title: 'Haldi',
    subs: [
      'Nagendra & Pavani',
      'Santhosh & Yanvita',
      'Manasa',
      'Sri Lekha',
      'Sai & Geetha',
      'Lakshmi',
    ]
  },
];


/* =========================================================
   IMAGE LOADING
   ========================================================= */

// Photography assets in R2 are standardised to WebP. Probe only that
// format, and check a small batch in parallel to avoid serial network waits.
const probe = url => new Promise(resolve => {
  const img = new Image();

  img.onload = () => resolve(true);
  img.onerror = () => resolve(false);

  img.src = url;
});

async function findImages(folder) {
  const out = [];
  const batchSize = 6;

  for (let start = 1; start <= 60; start += batchSize) {
    const batch = Array.from(
      { length: Math.min(batchSize, 61 - start) },
      (_, offset) => start + offset
    );

    const results = await Promise.all(batch.map(async number => {
      const nn = String(number).padStart(2, '0');
      const url = imageUrl(`${folder}/${nn}.webp`);
      return { number, url, exists: await probe(url) };
    }));

    // Preserve the existing numbered, gap-terminated gallery convention.
    for (const result of results) {
      if (!result.exists) return out;
      out.push(result.url);
    }
  }

  return out;
}


/* Progressive discovery (speed fix, Dec 2026): instead of downloading every photo in a
   folder just to learn how many there are, find a few now and the next few only when the
   carousel is about to need them. Same numbering convention (01.webp, 02.webp ... until a gap). */
function imageSource(folder, firstBatch = 4, batch = 6) {
  let nextNumber = 1, done = false, busy = null;
  const step = size => {
    if (done) return Promise.resolve([]);
    if (busy) return busy;
    const numbers = Array.from({ length: Math.min(size, 61 - nextNumber) }, (_, k) => nextNumber + k);
    if (!numbers.length) { done = true; return Promise.resolve([]); }
    busy = Promise.all(numbers.map(async number => {
      const url = imageUrl(`${folder}/${String(number).padStart(2, '0')}.webp`);
      return { url, exists: await probe(url) };
    })).then(results => {
      busy = null;
      const found = [];
      for (const r of results) { if (!r.exists) { done = true; break; } found.push(r.url); }
      nextNumber += numbers.length;
      if (nextNumber > 60) done = true;
      return found;
    });
    return busy;
  };
  let first = true;
  return { next: () => { const size = first ? firstBatch : batch; first = false; return step(size); } };
}

/* Wait for the first screen to finish loading before starting background photo work. */
const afterLoad = fn => {
  const run = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));
  if (document.readyState === 'complete') run(); else window.addEventListener('load', run, { once: true });
};


/* =========================================================
   CAROUSEL
   ========================================================= */

function carousel(root, urls, options = {}) {
  urls = [...urls];
  let N = urls.length;
  let exhausted = !options.more, fetching = false;

  let current = 0;
  let timer;
  let startX = null;
  let hovering = false;
  let destroyed = false;
  let visible = false;
  let started = false;
  let observer;

  root.innerHTML = `
    <div class="car">
      <div class="sls"></div>
      <button class="ar l" aria-label="Previous photo">‹</button>
      <button class="ar r" aria-label="Next photo">›</button>
    </div>
    <div class="dots"></div>
  `;

  const car = root.querySelector('.car');
  const box = root.querySelector('.sls');
  const dots = root.querySelector('.dots');
  const slides = [];

  const addSlide = (url, i) => {
    const slide = document.createElement('div');
    slide.className = 'slide';

    box.appendChild(slide);
    slides.push(slide);

    const button = document.createElement('button');
    button.setAttribute('aria-label', `Show photo ${i + 1}`);
    button.onclick = () => go(i);

    dots.appendChild(button);
  };

  urls.forEach(addSlide);

  // Find the rest of the album quietly in the background, once the page has loaded.
  // The dots stay hidden until every photo is found, so visitors see the full set exactly as before.
  if (options.more) dots.style.visibility = 'hidden';
  const finish = () => { exhausted = true; dots.style.visibility = ''; };
  const topUp = () => {
    if (exhausted || fetching || destroyed) return;
    fetching = true;
    options.more().then(list => {
      fetching = false;
      if (destroyed) return;
      if (!list.length) { finish(); return; }
      list.forEach(url => { urls.push(url); addSlide(url, N); N++; });
      dots.children[current]?.classList.add('on');
      if (N > 1 && !timer) play();
      topUp();
    }).catch(() => { fetching = false; finish(); });
  };
  if (options.more) afterLoad(topUp);

  const load = i => {
    const slide = slides[i];

    if (slide && !slide.style.backgroundImage) {
      slide.style.backgroundImage = `url("${urls[i]}")`;
    }
  };

  function play() {
    clearInterval(timer);

    if (
      !destroyed &&
      N > 1 &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      timer = setInterval(() => {
        if (!document.hidden && !hovering && visible && !popupOpen()) {
          go(current + 1);
        }
      }, options.interval || 5000);
    }
  }

  function go(n, quiet = false) {
    current = (n + N) % N;

    load(current);
    load((current + 1) % N);
    topUp();

    [...box.children].forEach((slide, i) => {
      slide.classList.toggle('on', i === current);
    });

    [...dots.children].forEach((dot, i) => {
      dot.classList.toggle('on', i === current);
    });

    if (!quiet) play();
  }

  root.querySelector('.l').onclick = () => go(current - 1);
  root.querySelector('.r').onclick = () => go(current + 1);

  car.addEventListener('pointerenter', e => {
    if (e.pointerType === 'mouse') hovering = true;
  });

  car.addEventListener('pointerleave', () => {
    hovering = false;
  });

  car.addEventListener('pointerdown', e => {
    startX = e.clientX;
  });

  car.addEventListener('pointercancel', () => {
    startX = null;
  });

  car.addEventListener('pointerup', e => {
    if (startX === null) return;

    const dx = e.clientX - startX;
    startX = null;

    if (Math.abs(dx) > 50) {
      go(current + (dx < 0 ? 1 : -1));
    } else if (options.open && !e.target.closest('button')) {
      options.open(urls, current);
    }
  });

  const start = () => {
    if (started || destroyed) return;

    started = true;

    const img = new Image();

    img.onload = img.onerror = () => {
      load(0);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (destroyed) return;

          go(0, true);
          play();
        });
      });
    };

    img.src = urls[0];
  };

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;

      if (visible) start();
    }, {
      rootMargin: '200px'
    });

    observer.observe(root);
  } else {
    visible = true;
    start();
  }

  return () => {
    destroyed = true;
    clearInterval(timer);

    if (observer) observer.disconnect();
  };
}


/* =========================================================
   MAIN HERO CAROUSEL
   ========================================================= */

const heroSource = imageSource('src/carousel', 3);
heroSource.next().then(urls => {
  if (urls.length) {
    carousel($('#heroCar'), urls, {
      interval: 3500,
      more: () => heroSource.next()
    });
  } else {
    $('#heroCar').innerHTML =
      '<p class="empty">No carousel images found.</p>';
  }
});


/* =========================================================
   HEADLINE FOCUS LENS
   ========================================================= */

const hl = $('#hl');
const cur = $('#cur');

let moved = false;

function lens(x, y) {
  const rect = hl.getBoundingClientRect();

  hl.style.setProperty('--x', (x - rect.left) + 'px');
  hl.style.setProperty('--y', (y - rect.top) + 'px');
}

addEventListener('pointermove', e => {
  cur.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;

  const rect = hl.getBoundingClientRect();
  const padding = 70;

  const inHeadline =
    e.clientX >= rect.left - padding &&
    e.clientX <= rect.right + padding &&
    e.clientY >= rect.top - padding &&
    e.clientY <= rect.bottom + padding;

  const mouse = e.pointerType === 'mouse';

  const show = mouse && (
    inHeadline || !!e.target.closest('.car')
  );

  cur.classList.toggle('show', show);
  document.body.classList.toggle('nc', show);

  cur.classList.toggle('lens', inHeadline && mouse);

  if (inHeadline) {
    moved = true;
    lens(e.clientX, e.clientY);
  }
}, {
  passive: true
});

document.documentElement.addEventListener('mouseleave', () => {
  cur.classList.remove('show');
  document.body.classList.remove('nc');
});

hl.addEventListener('pointerdown', e => {
  moved = true;
  lens(e.clientX, e.clientY);
});

if (matchMedia('(pointer: coarse)').matches) {
  $('#hint').textContent =
    'Beyond what is seen, lies everything worth remembering.The quiet emotions, the fleeting moments and the beautiful imperfections that make every story extraordinary. Captured with intention, preserved with meaning.';
}

/* cached size + paused when the headline is off-screen / tab hidden
   (same animation, but no forced layout every frame) */
let hlW = 0, hlH = 0, hlVisible = true;
const measureHl = () => {
  const r = hl.getBoundingClientRect();
  hlW = r.width; hlH = r.height;
};
measureHl();
addEventListener('resize', measureHl);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureHl);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(es => { hlVisible = es[0].isIntersecting; }).observe(hl);
}

(function loop(t) {
  if (!moved && hlVisible && !document.hidden && !popupOpen()) {
    hl.style.setProperty('--x', (hlW * 0.5 + Math.sin(t / 1100) * hlW * 0.4) + 'px');
    hl.style.setProperty('--y', (hlH * 0.5 + Math.cos(t / 800) * hlH * 0.15) + 'px');
  }

  requestAnimationFrame(loop);
})(0);

document.addEventListener('pointerover', e => {
  cur.classList.toggle(
    'big',
    !!e.target.closest(
      'a,button,.card,.chip,.dots button,.opt,select,.consent'
    )
  );
});


/* =========================================================
   HORIZONTAL RAIL
   ========================================================= */

function rail(root) {
  const track = root.querySelector('.track');
  const left = root.querySelector('.rarr.l');
  const right = root.querySelector('.rarr.r');

  const update = () => {
    left.hidden = track.scrollLeft < 6;

    right.hidden =
      track.scrollLeft + track.clientWidth >= track.scrollWidth - 6;
  };

  const step = () => {
    const child = track.children[0];

    const width = child
      ? child.getBoundingClientRect().width
      : 300;

    return Math.max(
      1,
      Math.floor(track.clientWidth / (width + 18))
    ) * (width + 18);
  };

  left.onclick = () => {
    track.scrollBy({
      left: -step(),
      behavior: 'smooth'
    });
  };

  right.onclick = () => {
    track.scrollBy({
      left: step(),
      behavior: 'smooth'
    });
  };

  track.addEventListener('scroll', update, {
    passive: true
  });

  addEventListener('resize', update);

  new MutationObserver(() => {
    track.scrollLeft = 0;
    update();
  }).observe(track, {
    childList: true
  });

  if (window.ResizeObserver) {
    new ResizeObserver(update).observe(track);
  }

  update();
}


/* =========================================================
   GALLERY CATEGORIES
   ========================================================= */

let stops = [];
let albumObservers = [];

$('#tabs').innerHTML = CATS.map((category, i) => `
  <button class="chip${i ? '' : ' on'}" data-i="${i}">
    ${category.title}
  </button>
`).join('');

function showCat(i) {
  stops.forEach(stop => stop());
  stops = [];
  albumObservers.forEach(observer => observer.disconnect());
  albumObservers = [];

  const category = CATS[i];

  $('#subs').innerHTML = category.subs.map((title, k) => `
    <div class="sub">
      <h3>${title}</h3>
      <div class="carousel" id="sc${k}">
        <p class="empty">Loading…</p>
      </div>
    </div>
  `).join('');

  category.subs.forEach((title, k) => {
    const folder =
      `src/gallery/${category.id}/carousel-${k + 1}`;

    const element = $('#sc' + k);
    let requested = false;
    let albumObserver;

    const loadAlbum = () => {
      if (requested || !document.body.contains(element)) return;
      requested = true;
      if (albumObserver) albumObserver.disconnect();

      const source = imageSource(folder);
      source.next().then(urls => {
        if (!document.body.contains(element)) return;

        if (!urls.length) {
          element.innerHTML =
            '<p class="empty">No images available.</p>';
          return;
        }

        stops.push(
          carousel(element, urls, {
            interval: 4200,
            open: openLB,
            more: () => source.next()
          })
        );
      });
    };

    // Discover images only for albums approaching the viewport. This avoids
    // probing every album in a category as soon as its tab is selected.
    if ('IntersectionObserver' in window) {
      albumObserver = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) afterLoad(loadAlbum);
      }, { rootMargin: '350px 0px' });
      albumObserver.observe(element);
      albumObservers.push(albumObserver);
    } else {
      loadAlbum();
    }
  });
}

$('#tabs').onclick = e => {
  const button = e.target.closest('.chip');

  if (!button) return;

  document.querySelectorAll('#tabs .chip').forEach(item => {
    item.classList.toggle('on', item === button);
  });

  showCat(+button.dataset.i);
};

showCat(0);
rail($('#subsRail'));


/* =========================================================
   FILMS
   ========================================================= */

const FILMS = [
  {
    title: 'Wedding films',
    folder: 'wedding-films',
    videos: [
      {
        id: 'https://youtu.be/vuz5U2bhEFE',
        n: 0,   // no picture of our own yet: the YouTube picture is used
        title: 'Nagendra & Pavani',
        tag: 'Hyderabad'
      },
      {
        id: 'https://youtu.be/Ec_4JnoCcRI',
        n: 1,
        title: 'Santosh & Yanvita',
        tag: 'Visakhapatnam'
      },
      {
        id: 'https://youtu.be/RRbdhcJasiA',
        n: 2,
        title: 'Vikram & Sri Lekha',
        tag: 'Hyderabad'
      },
      {
        id: 'https://youtu.be/Ra5dnigt2kQ',
        n: 3,
        title: 'Jaikanth & Manasa',
        tag: 'Rajahmundry'
      },
      {
        id: 'https://youtu.be/oUmAgI-SpA4',
        n: 4,
        title: 'Sravan & Renuka',
        tag: 'Annavaram'
      },
      {
        id: 'https://youtu.be/NWULlW78itM',
        n: 5,
        title: 'Sai & Geetha',
        tag: 'Khammam'
      },
      {
        id: 'https://youtu.be/PqKYrMFVWmY',
        n: 6,
        title: 'Charan & Priyanka',
        tag: 'Hyderabad'
      },
      {
        id: 'https://youtu.be/J1ZaP93LsHI',
        n: 7,
        title: 'Harsha & Harika',
        tag: 'Hyderabad'
      }
    ]
  },
  {
    title: 'Pre-wedding films',
    folder: 'pre-wedding-films',
    videos: [
      {
        id: 'https://youtu.be/8P40y-0E0ow',
        title: 'Vikram & Srilekha',
        tag: 'Vishakapatnam'
      },
      {
        id: 'https://youtu.be/bHG22aGzQL4',
        title: 'Kushal & Indu Priya',
        tag: 'Honnavar'
      },
      {
        id: 'https://youtu.be/8CtwwPF7jU0',
        title: 'Gyanadeep & Grayathri',
        tag: 'Hyderabad'
      },
      {
        id: 'https://youtu.be/JF0uOamiEqc',
        title: 'Srikanth & Neha',
        tag: 'Ooty'
      },
      {
        id: 'https://youtu.be/fv6gI9W_B1k',
        title: 'Manoj & Likitha',
        tag: 'Mumbai'
      },
      {
        id: 'https://youtu.be/VdXFoYAH_kY',
        title: 'Nagendra & Pavani',
        tag: 'Hyderabad'
      },
      {
        id: 'https://youtu.be/7eQJ8v5bbp0',
        title: 'Lakshman & Dhanalakshmi',
        tag: 'Vishakapatnam'
      },
       {
        id: 'https://youtu.be/8L4Z5xoqiK4',
        title: 'Vikram & Sri Lekha',
        tag: 'Hyderabad'
      },
      {
        id: 'https://youtu.be/LqieRmqoVaY',
        title: 'Santhosh & Yanvitha',
        tag: 'Visakhapatnam'
      },
      {
        id: 'https://youtu.be/gQJ0bX8ODME',
        title: 'Nagasai & Geethavani',
        tag: 'Goa'
      }
    ]
  }
];


/* Extract YouTube video ID safely */

const ytId = value => {
  const input = String(value).trim();

  const match = input.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([\w-]{11})/
  );

  return match ? match[1] : input;
};


function thumbList(category, video, i) {
  const id = ytId(video.id);
  /* Jan 2027: a film's own picture is pinned with `n` (its file number), so adding a film at the start doesn't shift the pictures.
     n: 0 = no picture of our own yet, the YouTube one is used. Films without `n` use their place in the list, as before. */
  const n = video.n === undefined ? i + 1 : video.n;
  const number = String(n).padStart(2, '0');

  return [
    ...(video.thumb ? [video.thumb] : []),

    ...(n ? [imageUrl(`src/films/${category.folder}/${number}.webp`)] : []),

    `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
  ];
}


$('#filmSections').innerHTML = FILMS.map((category, ci) => `
  <div class="fcat">
    <h2>${category.title}</h2>

    ${ci === 0
      ? '<p class="sub">Tap a film to watch it right here.</p>'
      : ''
    }

    <div class="rail">
      <button
        type="button"
        class="rarr l"
        aria-label="Previous films"
        hidden
      >‹</button>

      <div class="films track">
        ${category.videos.map((video, i) => `
          <button
            class="vid"
            data-c="${ci}"
            data-i="${i}"
            aria-label="Play ${video.title}"
          >
            <img
              loading="lazy"
              alt=""
              data-n="0"
              data-s='${JSON.stringify(thumbList(category, video, i))}'
            >

            <span class="pl"></span>

            <span class="meta">
              <h3>${video.title}</h3>
              <small>${video.tag || ''}</small>
            </span>
          </button>
        `).join('')}
      </div>

      <button
        type="button"
        class="rarr r"
        aria-label="Next films"
        hidden
      >›</button>
    </div>
  </div>
`).join('');


$('#filmSections').querySelectorAll('.rail').forEach(rail);

$('#filmSections').querySelectorAll('img').forEach(img => {
  const sources = JSON.parse(img.dataset.s);

  const next = () => {
    const n = +img.dataset.n;

    if (n < sources.length) {
      img.dataset.n = n + 1;
      img.src = sources[n];
    } else {
      img.style.display = 'none';
    }
  };

  img.addEventListener('error', next);
  next();
});


/* =========================================================
   VIDEO POPUP
   ========================================================= */

function openVB(categoryIndex, videoIndex) {
  const video = FILMS[categoryIndex].videos[videoIndex];

  $('#vt').textContent = video.title;

  const id = ytId(video.id);

  $('#vframe').innerHTML = `
    <iframe
      src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1"
      title="${video.title}"
      frameborder="0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  `;

  $('#vyt').href =
    `https://www.youtube.com/watch?v=${id}`;

  $('#vb').classList.add('open');
}

function closeVB() {
  $('#vb').classList.remove('open');
  $('#vframe').innerHTML = '';
}

$('#filmSections').onclick = e => {
  const button = e.target.closest('.vid');

  if (button) {
    openVB(+button.dataset.c, +button.dataset.i);
  }
};

$('#vclose').onclick = closeVB;

// Video modal closes only via its explicit Close button; backdrop and Escape do not dismiss it.


/* =========================================================
   LIGHTBOX
   ========================================================= */

let LB = {
  urls: [],
  i: 0
};

function showLB(direction = 'next') {
  LB.i = (LB.i + LB.urls.length) % LB.urls.length;
  const image = $('#lbart');
  image.classList.remove('lb-image-enter-next', 'lb-image-enter-prev');
  // Restart the short transition even when users navigate quickly.
  void image.offsetWidth;
  image.src = LB.urls[LB.i];
  image.classList.add(direction === 'prev' ? 'lb-image-enter-prev' : 'lb-image-enter-next');
}

function openLB(urls, i) {
  LB = {
    urls,
    i
  };

  showLB();
  $('#lb').classList.add('open');
}

$('#close').onclick = () => {
  $('#lb').classList.remove('open');
};

$('#prev').onclick = () => {
  LB.i--;
  showLB('prev');
};

$('#next').onclick = () => {
  LB.i++;
  showLB('next');
};

// Touch swipe navigation for mobile gallery lightbox.
(() => {
  const image = $('#lbart');
  let startX = 0, startY = 0, active = false;

  image.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !$('#lb').classList.contains('open')) return;
    startX = e.clientX;
    startY = e.clientY;
    active = true;
  }, { passive: true });

  image.addEventListener('pointerup', e => {
    if (!active || e.pointerType !== 'touch') return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    active = false;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    if (dx < 0) $('#next').click();
    else $('#prev').click();
  }, { passive: true });

  image.addEventListener('pointercancel', () => { active = false; });
  image.addEventListener('dragstart', e => e.preventDefault());
})();

addEventListener('keydown', e => {
  if (!$('#lb').classList.contains('open')) return;

  if (e.key === 'Escape') $('#close').click();
  if (e.key === 'ArrowRight') $('#next').click();
  if (e.key === 'ArrowLeft') $('#prev').click();
});


/* Blurred header bar after scrolling */
(()=>{const n=document.querySelector('nav'),f=()=>n.classList.toggle('scrolled',scrollY>30);addEventListener('scroll',f,{passive:true});f()})();



/* Back to Top: hide while any page dialog/popup is open. This covers
   quotation + compare modals, photo/video lightboxes, and the date picker. */
(()=>{
  const button=document.getElementById('backToTop');
  if(!button) return;
  let scheduled=false;

  const hasVisiblePopup=()=>{
    const popups=document.querySelectorAll('dialog[open], [role="dialog"], [aria-modal="true"]');
    return Array.from(popups).some(popup=>{
      if(popup.hidden || popup.getAttribute('aria-hidden')==='true') return false;
      const style=window.getComputedStyle(popup);
      return style.display!=='none' && style.visibility!=='hidden' && popup.getClientRects().length>0;
    });
  };

  const update=()=>{
    if(scheduled) return;
    scheduled=true;
    requestAnimationFrame(()=>{
      const popupOpen=hasVisiblePopup();
      button.classList.toggle('is-visible',window.scrollY>420 && !popupOpen);
      scheduled=false;
    });
  };

  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('pageshow',update);
  button.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));

  // Observe popup state changes, including class-based modals and [hidden]
  // popovers, so the control updates immediately when any popup opens/closes.
  const popupObserver=new MutationObserver(update);
  popupObserver.observe(document.documentElement,{
    subtree:true,
    childList:true,
    attributes:true,
    attributeFilter:['class','hidden','open','aria-hidden','style']
  });

  update();
})();

/* Good to know: each answer slides open and closed instead of jumping.
   Without JavaScript, or with reduced motion turned on, the questions still open and close normally. */
(function () {
  try {
    if (!window.Element || !Element.prototype.animate) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.tbox.faq details').forEach(function (d) {
      var s = d.querySelector('summary'), body = d.querySelector('p');
      if (!s || !body) return;
      var anim = null, closing = false;
      s.addEventListener('click', function (e) {
        if (reduce) return;
        e.preventDefault();
        var from = d.open ? body.getBoundingClientRect().height : 0;
        if (anim) { anim.cancel(); anim = null; }
        body.style.overflow = 'hidden';
        var pb = getComputedStyle(body).paddingBottom;   // animated too, so nothing jumps at either end
        var done = function () { body.style.overflow = ''; anim = null; };
        if (!d.open || closing) {                       // open (or reverse a close that is still running)
          closing = false; d.classList.remove('is-closing'); d.open = true;
          var to = body.scrollHeight;
          anim = body.animate([{ height: from + 'px', paddingBottom: from ? pb : '0px', opacity: from ? 1 : 0 }, { height: to + 'px', paddingBottom: pb, opacity: 1 }],
            { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
          anim.onfinish = done;
        } else {                                        // close
          closing = true; d.classList.add('is-closing');
          anim = body.animate([{ height: from + 'px', paddingBottom: pb, opacity: 1 }, { height: '0px', paddingBottom: '0px', opacity: 0 }],
            { duration: 280, easing: 'cubic-bezier(.4,0,.2,1)' });
          anim.onfinish = function () { d.open = false; closing = false; d.classList.remove('is-closing'); done(); };
        }
      });
    });
  } catch (e) {}
})();
