/* Sustiva Foods, shared by home v2, home v3 and the product page.
   Progressive only: every page works without this file.
   1. Nav sits transparent over a hero, solid once scrolled; solid always on
      pages with no hero.
   2. Prev and next buttons for the review slider.
   3. The 10% pop-up opens once per visit after a short delay, and the side
      tab can be dismissed. Both remember the choice for the session only.
   4. Product gallery thumbnails.
   5. The WhatsApp order link carries the chosen size and quantity.
   6. The shop opens on Best sellers when linked as shop-v1.html#best-sellers.
   7. Payment page: steps, copy buttons, the "I have paid" form. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  // 1. nav: transparent over a hero, always solid on pages without one
  var nav = document.querySelector('.nav');
  var hero = document.querySelector('.hero, .hero2');
  function setNav() {
    var limit = hero.offsetHeight - 90;
    nav.classList.toggle('is-solid', window.scrollY > Math.min(limit, 120));
  }
  if (nav && hero) { setNav(); window.addEventListener('scroll', setNav, { passive: true }); }
  else if (nav) { nav.classList.add('is-solid'); }

  // 6. shop: arriving from a "Best sellers" link opens that filter
  var best = document.getElementById('f-best');
  function bestFromHash() { if (best && location.hash === '#best-sellers') best.checked = true; }
  bestFromHash();
  window.addEventListener('hashchange', bestFromHash);

  // 4. product gallery: thumbnails move the swipeable track
  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var track = g.querySelector('.gallery__track');
    var thumbs = g.querySelectorAll('.thumbs button');
    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
      });
    });
    track.addEventListener('scroll', function () {
      var i = Math.round(track.scrollLeft / track.clientWidth);
      thumbs.forEach(function (t, j) { t.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    }, { passive: true });
  });

  // 5. order on WhatsApp: the message carries the product, size and quantity
  document.querySelectorAll('[data-order]').forEach(function (form) {
    var product = form.getAttribute('data-product');
    var number = form.getAttribute('data-wa-number');
    var qty = form.querySelector('[data-qty]');
    function update() {
      var size = form.querySelector('input[name="size"]:checked');
      var n = Math.max(1, Math.min(99, parseInt(qty.value, 10) || 1));
      qty.value = n;
      var text = 'Hello Sustiva Foods, I would like to order ' + n + ' x ' + product +
        (size ? ' (' + size.value + ')' : '') + '. Is it in stock?';
      document.querySelectorAll('[data-wa]').forEach(function (a) {
        a.href = 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
      });
      document.querySelectorAll('[data-size-label]').forEach(function (el) {
        el.textContent = (size ? size.value : '') + (n > 1 ? ', ' + n + ' packs' : '');
      });
    }
    form.addEventListener('change', update);
    qty.addEventListener('input', update);
    form.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () {
        qty.value = (parseInt(qty.value, 10) || 1) + Number(b.getAttribute('data-step'));
        update();
      });
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    update();
  });

  // 2. sliders
  document.querySelectorAll('[data-slider]').forEach(function (box) {
    var track = box.querySelector('.track');
    box.querySelectorAll('[data-dir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = Number(btn.getAttribute('data-dir'));
        var max = track.scrollWidth - track.clientWidth;
        var next = track.scrollLeft + dir * track.clientWidth;
        if (next > max + 4) next = 0;          // wrap to start
        if (next < -4) next = max;             // wrap to end
        track.scrollTo({ left: next, behavior: 'smooth' });
      });
    });
  });

  // 7. payment page: order number and amount from the WhatsApp link, copy
  //    buttons, steps, and the "I have paid" form. The prototype stops at
  //    step 3; in WordPress a Fluent Forms form emails Sustiva, then shows it.
  var pay = document.querySelector('[data-pay]');
  if (pay) {
    var q = new URLSearchParams(location.search);
    var ref = (q.get('ref') || '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 20);
    var amt = (q.get('amount') || '').replace(/[^0-9]/g, '').slice(0, 9);
    var amtText = amt ? '₦' + Number(amt).toLocaleString('en-NG') : '';
    if (ref) {
      pay.querySelectorAll('[data-ref]').forEach(function (el) { el.textContent = ref; });
      pay.querySelectorAll('[data-needs-ref]').forEach(function (el) { el.hidden = false; });
    }
    if (amt) {
      pay.querySelectorAll('[data-amount]').forEach(function (el) { el.textContent = amtText; });
      pay.querySelectorAll('[data-needs-amount]').forEach(function (el) { el.hidden = false; });
    }
    var payform = pay.querySelector('[data-payform]');
    if (ref) payform.elements.ref.value = ref;
    if (amt) payform.elements.amount.value = amt;

    pay.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var text = document.getElementById(b.getAttribute('data-copy')).textContent.replace(/[^\w-]/g, '');
        function done() { b.textContent = 'Copied'; b.classList.add('is-copied');
          setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('is-copied'); }, 1600); }
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done);
      });
    });

    var steps = pay.querySelectorAll('[data-step]');
    var tabs = pay.querySelectorAll('[data-tab]');
    function go(n) {
      steps.forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-step') === String(n)); });
      tabs.forEach(function (t) {
        var i = Number(t.getAttribute('data-tab'));
        if (i === n) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
        t.classList.toggle('is-done', i < n);
      });
      pay.querySelector('.paysteps').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    pay.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { go(Number(b.getAttribute('data-go'))); });
    });

    payform.addEventListener('submit', function (e) {
      e.preventDefault();                     // in WordPress: Fluent Forms emails Sustiva
      go(3);
    });
  }

  // 3. offer pop-up and side tab
  // Only on pages whose <body> has data-offer (home and shop). The tab and the
  // automatic pop-up wait until the visitor scrolls past the element named in
  // data-offer (the home hero), or past half a screen when it is empty.
  // The automatic pop-up shows at most once a visit, OFFER_PER_DAY times in 24
  // hours and OFFER_PER_WEEK times in 7 days, and never again after sign-up.
  // The tab and the Community menu card still open it on request.
  var OFFER_PER_DAY = 2, OFFER_PER_WEEK = 5, OFFER_DELAY = 1500;
  var offer = document.getElementById('offer');
  var tab = document.querySelector('.offertab');
  var host = document.body.hasAttribute('data-offer');
  var session = window.sessionStorage, local = window.localStorage;
  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function set(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  if (tab && (!host || get(session, 'sustiva-tab-closed') || get(local, 'sustiva-offer-joined'))) { tab.remove(); tab = null; }
  var x = document.querySelector('.offertab__x');
  if (x && tab) x.addEventListener('click', function () {
    tab.remove();
    set(session, 'sustiva-tab-closed', '1');
  });
  var form = offer && offer.querySelector('form');
  if (form) form.addEventListener('submit', function () { set(local, 'sustiva-offer-joined', '1'); });

  function mayAutoShow() {
    if (get(local, 'sustiva-offer-joined') || get(session, 'sustiva-offer-seen')) return false;
    var now = Date.now(), shows = [];
    try { shows = JSON.parse(get(local, 'sustiva-offer-shows') || '[]'); } catch (e) {}
    shows = shows.filter(function (t) { return now - t < 7 * 864e5; });
    var today = shows.filter(function (t) { return now - t < 864e5; });
    return today.length < OFFER_PER_DAY && shows.length < OFFER_PER_WEEK;
  }
  function autoShow() {
    if (!offer || typeof offer.showPopover !== 'function' || !mayAutoShow()) return;
    setTimeout(function () {
      if (document.querySelector(':popover-open')) return;
      offer.showPopover();
      set(session, 'sustiva-offer-seen', '1');
      var shows = [];
      try { shows = JSON.parse(get(local, 'sustiva-offer-shows') || '[]'); } catch (e) {}
      shows = shows.filter(function (t) { return Date.now() - t < 7 * 864e5; });
      shows.push(Date.now());
      set(local, 'sustiva-offer-shows', JSON.stringify(shows));
    }, OFFER_DELAY);
  }
  if (host) {
    if (tab) tab.classList.add('is-waiting');
    var fired = false;
    var fire = function () {
      if (fired) return;
      fired = true;
      if (tab) tab.classList.remove('is-waiting');
      autoShow();
    };
    var sel = document.body.getAttribute('data-offer');
    var mark = sel && document.querySelector(sel);
    if (mark && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en, ob) {
        if (!en[0].isIntersecting && en[0].boundingClientRect.bottom <= 0) { ob.disconnect(); fire(); }
      }).observe(mark);
    } else {
      var onScroll = function () {
        if (window.scrollY > window.innerHeight * 0.5) { window.removeEventListener('scroll', onScroll); fire(); }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }
})();
