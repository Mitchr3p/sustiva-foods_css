/* Sustiva Foods: motion, with GSAP and ScrollTrigger (js/vendor, GSAP 3.13,
   free for commercial use under GreenSock's standard licence).
   Rules:
   - Only runs when the visitor has not asked for reduced motion.
   - Never splits text into spans: Pencil edits headings in place, so whole
     elements move, not letters.
   - Leaves alone what CSS already animates (.reveal, the Discover timeline).
   - In WordPress, skip this file while Pencil's editor is open (see PLAN.md). */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', function () {
    var ease = 'power3.out';
    function skip(el) { return el.closest('.reveal, .tl, [popover]'); }
    function list(sel) { return gsap.utils.toArray(sel).filter(function (el) { return !skip(el); }); }

    // 1. page openings: hero copy, or the heading block on pages with no hero
    var heroCopy = document.querySelector('.hero__copy, .hero2__copy');
    if (heroCopy) {
      gsap.from(heroCopy.children, { y: 46, autoAlpha: 0, duration: 1.2, ease: ease, stagger: 0.14, delay: 0.1 });
      if (document.querySelector('.hero .slides')) {
        gsap.from('.hero .slides', { scale: 1.08, duration: 2.4, ease: 'power2.out' });
        gsap.to('.hero .slides', { yPercent: 10, ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      }
      if (document.querySelector('.hero2__img')) gsap.from('.hero2__img img', { scale: 1.08, duration: 2.4, ease: 'power2.out' });
    }
    gsap.from(list('.page-top .crumbs, .shop__head > *, .hi__head > *, .post__head > *, .paysteps'),
      { y: 32, autoAlpha: 0, duration: 0.9, ease: ease, stagger: 0.08 });

    // 2. section headings rise as they come into view
    list('main h2, section h2').forEach(function (h) {
      if (h.closest('.hero, .paystep, .co__form')) return;
      gsap.from(h, { y: 38, autoAlpha: 0, duration: 1, ease: ease,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });

    // 3. groups of cards and rows come in one after another
    // the shop grid is left still: it is filtered, and moving every card was too much
    var groups = list('.hcard, .rcard, .way, .steps3 li, .faq__in .acc details, ' +
      '.impact__facts li, .about__values li, .sourcing__strip figure, .hi__ways .way, .hubfeat__facts li, ' +
      '.why__list li');
    gsap.set(groups, { y: 44, autoAlpha: 0 });
    ScrollTrigger.batch(groups, {
      start: 'top 92%', once: true,
      onEnter: function (b) { gsap.to(b, { y: 0, autoAlpha: 1, duration: 0.85, ease: ease, stagger: 0.09, overwrite: true }); }
    });

    // a filter tab (community hub) shows its cards at once, never left hidden
    document.querySelectorAll('.filters input').forEach(function (r) {
      r.addEventListener('change', function () {
        gsap.set(groups, { y: 0, autoAlpha: 1, overwrite: true });
        ScrollTrigger.refresh();
      });
    });

    // 4. photographs open from a slightly cropped frame and settle
    list('.about__img, .bulkhome__img, .hubfeat__img, .share__img, .reviews__img, .post__img').forEach(function (w) {
      var tl = gsap.timeline({ scrollTrigger: { trigger: w, start: 'top 85%', once: true } });
      tl.fromTo(w, { clipPath: 'inset(10% 8% 10% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power2.out', clearProps: 'clipPath' });
      var img = w.querySelector('img');
      if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.6, ease: 'power2.out' }, 0);
    });

    // 5. the impact statement brightens as it scrolls into place
    if (document.querySelector('.impact__quote')) {
      gsap.fromTo('.impact__quote', { autoAlpha: 0.2, y: 40 }, { autoAlpha: 1, y: 0, ease: 'none',
        scrollTrigger: { trigger: '.impact', start: 'top 85%', end: 'top 35%', scrub: true } });
    }

    // 6. order: the bag count pops, drawer items slide in, checkout steps fade
    document.addEventListener('order:added', function () {
      gsap.fromTo('.bag__count', { scale: 1.8 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' });
      gsap.fromTo('.nav__bag', { rotate: -12 }, { rotate: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    });
    var bag = document.getElementById('bag');
    if (bag) bag.addEventListener('toggle', function (e) {
      if (e.newState !== 'open') return;
      gsap.from(bag.querySelectorAll('.oitem, .bag__empty, .bag__foot'),
        { x: 40, autoAlpha: 0, duration: 0.55, ease: ease, stagger: 0.06, delay: 0.08 });
    });
    document.addEventListener('order:step', function () {
      var on = document.querySelector('.paystep.is-on');
      if (on) gsap.from(on, { y: 26, autoAlpha: 0, duration: 0.6, ease: ease });
      var done = on && on.querySelector('.paydone');
      if (done) gsap.from(done, { scale: 0, rotate: -90, duration: 0.8, ease: 'back.out(2)', delay: 0.2 });
    });
    document.addEventListener('order:paid', function () {
      gsap.from('[data-upload-box]', { y: 30, autoAlpha: 0, duration: 0.7, ease: ease });
    });

    // 7. buttons with a WhatsApp icon nudge on hover
    document.querySelectorAll('.btn-wa').forEach(function (b) {
      var icon = b.querySelector('svg');
      if (!icon) return;
      b.addEventListener('mouseenter', function () { gsap.fromTo(icon, { rotate: 0 }, { rotate: 14, yoyo: true, repeat: 1, duration: 0.18, ease: 'power1.inOut' }); });
    });
  });
})();
