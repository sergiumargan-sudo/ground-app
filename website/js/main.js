// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const mainNav = document.getElementById('mainNav');

if (navToggle && mainNav) {
  navToggle.addEventListener('click', function (e) {
    e.stopPropagation();
    mainNav.classList.toggle('open');
    const isOpen = mainNav.classList.contains('open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });
}

// Close nav on outside click
document.addEventListener('click', function (e) {
  if (mainNav && mainNav.classList.contains('open')) {
    if (!mainNav.contains(e.target) && e.target !== navToggle) {
      mainNav.classList.remove('open');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
    }
  }
});

// Hero Slideshow
(function () {
  const slides = document.querySelectorAll('.hero-slide');
  if (!slides.length) return;

  const INTERVAL = 6000;
  const kbAnims = ['kb1', 'kb2', 'kb3', 'kb4', 'kb5'];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('[data-hero-pause]');
  let current = 0;
  let timer;
  let paused = false;
  let pending = false;

  function canPlay() { return !paused && !motion.matches && !document.hidden; }

  function schedule() {
    clearTimeout(timer);
    if (canPlay()) timer = setTimeout(advance, INTERVAL);
  }

  function showSlide(idx) {
    slides[current].classList.remove('is-active');
    const slide = slides[idx];
    slide.style.animation = 'none';
    if (!motion.matches) {
      void slide.getBoundingClientRect();
      slide.style.animation = kbAnims[idx % kbAnims.length] + ' 8s ease-in-out forwards';
    }
    slide.classList.add('is-active');
    current = idx;
  }

  function advance() {
    if (!canPlay() || pending) return;
    const next = (current + 1) % slides.length;
    const slide = slides[next];
    const source = slide.getAttribute('data-background');
    if (!source) {
      showSlide(next);
      schedule();
      return;
    }
    // Keep the visible image until the next one is ready. Only request it when due.
    pending = true;
    const image = new Image();
    image.onload = function () {
      slide.style.backgroundImage = 'url("' + source + '")';
      slide.removeAttribute('data-background');
      pending = false;
      if (canPlay()) showSlide(next);
      schedule();
    };
    image.onerror = function () { pending = false; schedule(); };
    image.src = source;
  }

  showSlide(0);
  schedule();
  if (toggle) {
    toggle.hidden = motion.matches;
    toggle.addEventListener('click', function () {
      paused = !paused;
      toggle.textContent = paused ? 'Play slideshow' : 'Pause slideshow';
      slides[current].style.animationPlayState = paused ? 'paused' : 'running';
      schedule();
    });
  }

  document.addEventListener('visibilitychange', function () {
    slides[current].style.animationPlayState = canPlay() ? 'running' : 'paused';
    schedule();
  });
  motion.addEventListener('change', function () {
    if (toggle) toggle.hidden = motion.matches;
    if (motion.matches) slides[current].style.animation = 'none';
    schedule();
  });
})();

// Reviews carousel
(function () {
  const track = document.querySelector('.rc-track');
  if (!track) return;

  let slides = Array.from(track.querySelectorAll('.rc-slide'));
  const dots   = Array.from(document.querySelectorAll('.rc-dot'));
  const prevBtn = document.querySelector('.rc-prev');
  const nextBtn = document.querySelector('.rc-next');
  const outer   = document.querySelector('.rc-outer');
  const INTERVAL = 5500;

  // Shuffle order randomly on each page load
  for (let i = slides.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    track.appendChild(slides[j]);
    [slides[i], slides[j]] = [slides[j], slides[i]];
  }
  slides = Array.from(track.querySelectorAll('.rc-slide'));

  let current = 0;
  let timer;

  function show(idx) {
    slides.forEach((s, i) => s.classList.toggle('rc-active', i === idx));
    dots.forEach((d, i)  => d.classList.toggle('active',    i === idx));
    track.style.height = slides[idx].scrollHeight + 'px';
    current = idx;
  }

  function advance() { show((current + 1) % slides.length); }
  function retreat() { show((current - 1 + slides.length) % slides.length); }

  function startTimer() { timer = setInterval(advance, INTERVAL); }
  function stopTimer()  { clearInterval(timer); }

  show(0);
  startTimer();

  if (nextBtn) nextBtn.addEventListener('click', () => { stopTimer(); advance(); startTimer(); });
  if (prevBtn) prevBtn.addEventListener('click', () => { stopTimer(); retreat(); startTimer(); });

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => { stopTimer(); show(i); startTimer(); });
  });

  if (outer) {
    outer.addEventListener('mouseenter', stopTimer);
    outer.addEventListener('mouseleave', startTimer);
  }

  window.addEventListener('resize', () => {
    track.style.height = slides[current].scrollHeight + 'px';
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTimer(); else startTimer();
  });
})();

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      // Close mobile nav if open
      if (mainNav) mainNav.classList.remove('open');
    }
  });
});

// External video loads only after an explicit request, independently of analytics.
document.querySelectorAll('[data-load-video]').forEach(function (button) {
  button.addEventListener('click', function () {
    const container = button.closest('[data-video-id]');
    if (!container) return;
    const id = container.getAttribute('data-video-id');
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    const iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + id;
    iframe.title = container.getAttribute('data-video-title') || 'YouTube video';
    iframe.allow = 'encrypted-media; picture-in-picture';
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('tabindex', '0');
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    container.replaceChildren(iframe);
    container.classList.remove('video-facade');
    iframe.focus();
  });
});

// Keep mobile contact actions above privacy choices, with space to reach page content.
(function () {
  const bar = document.createElement('nav');
  bar.className = 'mobile-contact-bar';
  bar.setAttribute('aria-label', 'Quick contact');
  const call = document.createElement('a');
  call.href = 'tel:07580085430';
  call.textContent = 'Call 07580 085 430';
  const quote = document.createElement('a');
  quote.href = '/contact.html#request-quote';
  quote.textContent = 'Request a quote';
  bar.appendChild(call);
  bar.appendChild(quote);
  document.body.appendChild(bar);
  document.body.classList.add('has-mobile-contact');

  let observedBanner;
  function syncSpace() {
    const banner = document.querySelector('.cookie-banner');
    if (banner && banner !== observedBanner) {
      observedBanner = banner;
      if (resizeObserver) resizeObserver.observe(banner);
    }
    const height = banner && !banner.hidden ? Math.ceil(banner.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty('--cookie-banner-height', height + 'px');
    document.documentElement.style.setProperty('--mobile-contact-height', Math.ceil(bar.getBoundingClientRect().height) + 'px');
  }
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(syncSpace) : null;
  if (resizeObserver) resizeObserver.observe(bar);
  new MutationObserver(syncSpace).observe(document.body, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['hidden']
  });
  window.addEventListener('resize', syncSpace);
  syncSpace();
})();
