/* Sustiva Foods: the order (add to order, drawer, checkout).
   The order lives in the visitor's browser (localStorage), so it needs no
   server and no WooCommerce. Without JavaScript every "Add to order" button is
   still a working WhatsApp link.
   1. Store: load, save, add, change quantity, remove.
   2. Drawer and bag count, rendered on every page.
   3. Add to order buttons (cards) and the product page form.
   4. Checkout page (order-v1.html): first a choice, continue here (details,
      transfer, "I have paid" form) or continue on WhatsApp (QR code and the order to copy).
   In WordPress: product data comes from ACF fields printed into the same data-
   attributes; delivery fees and bank details become theme options. */
(function () {
  var KEY = 'sustiva-order';
  var WA_NUMBER = '2340000000000';                 // placeholder, see PLAN.md
  var IMG = '../images/stock/';

  // ---------- 1. store ----------
  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function save(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    render();
    document.dispatchEvent(new CustomEvent('order:change'));
  }
  function naira(n) { return '₦' + Number(n || 0).toLocaleString('en-NG'); }
  function subtotal(items) { return items.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }
  function count(items) { return items.reduce(function (s, i) { return s + i.qty; }, 0); }
  function add(item) {
    var items = load();
    var key = item.id + '|' + item.size;
    var found = items.filter(function (i) { return i.key === key; })[0];
    if (found) found.qty = Math.min(99, found.qty + item.qty);
    else { item.key = key; items.push(item); }
    save(items);
    document.dispatchEvent(new CustomEvent('order:added'));
  }
  function setQty(key, qty) {
    var items = load().map(function (i) { if (i.key === key) i.qty = qty; return i; })
      .filter(function (i) { return i.qty > 0; });
    save(items);
  }

  // ---------- 2. drawer, lists and bag count ----------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function itemRow(i) {
    var li = el('li', 'oitem');
    var pic = el('div', 'oitem__img');
    if (i.img) { var im = el('img'); im.src = IMG + i.img; im.alt = ''; pic.appendChild(im); }
    li.appendChild(pic);
    var info = el('div', 'oitem__info');
    info.appendChild(el('b', null, i.name));
    if (i.size) info.appendChild(el('span', null, i.size));
    info.appendChild(el('span', 'oitem__price', naira(i.price * i.qty)));
    li.appendChild(info);
    var q = el('div', 'oitem__qty');
    var minus = el('button', null, '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'One fewer ' + i.name);
    var n = el('span', null, String(i.qty));
    var plus = el('button', null, '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'One more ' + i.name);
    minus.addEventListener('click', function () { setQty(i.key, i.qty - 1); });
    plus.addEventListener('click', function () { setQty(i.key, Math.min(99, i.qty + 1)); });
    q.appendChild(minus); q.appendChild(n); q.appendChild(plus);
    li.appendChild(q);
    var x = el('button', 'oitem__x', 'Remove'); x.type = 'button';
    x.addEventListener('click', function () { setQty(i.key, 0); });
    li.appendChild(x);
    return li;
  }
  function render() {
    var items = load();
    var c = count(items);
    document.querySelectorAll('[data-bag-count]').forEach(function (b) { b.textContent = c; b.hidden = c === 0; });
    document.querySelectorAll('[data-order-list]').forEach(function (list) {
      list.textContent = '';
      items.forEach(function (i) { list.appendChild(itemRow(i)); });
    });
    document.querySelectorAll('[data-order-empty]').forEach(function (e) { e.hidden = c > 0; });
    document.querySelectorAll('[data-order-filled]').forEach(function (e) { e.hidden = c === 0; });
    document.querySelectorAll('[data-subtotal]').forEach(function (e) { e.textContent = naira(subtotal(items)); });
    if (checkout) checkout.update();
  }

  // ---------- 3. add to order ----------
  var bag = document.getElementById('bag');
  function openBag() { if (bag && bag.showPopover && !bag.matches(':popover-open')) bag.showPopover(); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (!b) return;
    e.preventDefault();                       // the WhatsApp href is the no-JS fallback
    add({ id: b.dataset.id, name: b.dataset.name, size: b.dataset.size || '',
          price: Number(b.dataset.price) || 0, img: b.dataset.img || '', qty: 1 });
    openBag();
  });

  var pform = document.querySelector('form[data-order]');
  if (pform) {
    var priceOut = document.querySelectorAll('[data-price-out]');
    function chosen() { return pform.querySelector('input[name="size"]:checked'); }
    function showPrice() {
      var s = chosen();
      if (s && s.dataset.price) priceOut.forEach(function (o) { o.textContent = naira(s.dataset.price); });
    }
    pform.addEventListener('change', showPrice);
    showPrice();
    document.querySelectorAll('[data-add-product]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = chosen();
        var qty = Math.max(1, Math.min(99, parseInt(pform.querySelector('[data-qty]').value, 10) || 1));
        add({ id: pform.dataset.id, name: pform.dataset.product, size: s ? s.value : '',
              price: s ? Number(s.dataset.price) || 0 : 0, img: pform.dataset.img || '', qty: qty });
        openBag();
      });
    });
  }

  // ---------- 4. checkout ----------
  // Step 1 is the choice. "here": details (2), transfer and receipt (3), done.
  // "wa": QR code, number, and the order as text to copy into WhatsApp.
  var checkout = null;
  var co = document.querySelector('[data-checkout]');
  if (co) checkout = (function () {
    var form = co.querySelector('[data-details]');
    var upform = co.querySelector('[data-upload]');
    var steps = co.querySelectorAll('[data-step]');
    var tabs = co.querySelectorAll('[data-tab]');
    var at = '1';
    function delivery() { return form.querySelector('input[name="delivery"]:checked'); }
    function fee() { var d = delivery(); return d && d.dataset.fee !== '' ? Number(d.dataset.fee) : null; }

    function orderText() {
      var items = load();
      var lines = ['Hello Sustiva Foods, I would like to order:'];
      items.forEach(function (i) {
        lines.push(i.qty + ' x ' + i.name + (i.size ? ', ' + i.size : '') + ' (' + naira(i.price * i.qty) + ')');
      });
      lines.push('', 'Items: ' + naira(subtotal(items)));
      return lines.join('\n');
    }

    function update() {
      var items = load();
      co.classList.toggle('is-empty', items.length === 0 && (at === '1' || at === 'wa'));
      var showFee = at === '2' || at === '3';
      var f = fee();
      co.querySelectorAll('[data-fee-out]').forEach(function (e) {
        e.textContent = !showFee ? (at === 'wa' ? 'We confirm on WhatsApp' : 'Chosen next')
          : f === null ? 'We confirm on WhatsApp' : f === 0 ? 'Free' : naira(f);
      });
      var t = subtotal(items) + (showFee && f ? f : 0);
      co.querySelectorAll('[data-total]').forEach(function (e) {
        e.textContent = naira(t) + (showFee && f !== null ? '' : ' + delivery');
      });
      var d = delivery();
      var collect = d && d.value === 'collect';
      var addr = co.querySelector('[data-address]');
      addr.hidden = collect;
      addr.querySelector('textarea').required = !collect;
      // outside Lagos: the fee is not known, so those orders go to WhatsApp
      var outside = f === null;
      co.querySelector('[data-outside-note]').hidden = !outside;
      co.querySelector('[data-details-fields]').hidden = outside;
      co.querySelector('[data-details-go]').hidden = outside;
      co.querySelectorAll('[data-details-fields] [required]').forEach(function (i) { i.disabled = outside; });
      var txt = co.querySelector('[data-wa-text]');
      txt.value = orderText();
      co.querySelector('[data-wa-order]').href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(txt.value);
      co.querySelectorAll('[data-pay-amount]').forEach(function (e) { e.textContent = naira(t); });
    }

    function go(n) {
      at = String(n);
      co.setAttribute('data-at', at);
      steps.forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-step') === at); });
      var num = at === 'done' ? 4 : Number(at) || 0;
      tabs.forEach(function (t) {
        var i = Number(t.getAttribute('data-tab'));
        if (i === num) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
        t.classList.toggle('is-done', i < num);
      });
      update();
      co.querySelector('.shop__head').scrollIntoView({ behavior: 'smooth', block: 'start' });
      document.dispatchEvent(new CustomEvent('order:step'));
    }

    co.querySelectorAll('[data-choose]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!load().length) return;
        go(b.getAttribute('data-choose') === 'wa' ? 'wa' : 2);
      });
    });
    co.querySelectorAll('[data-back]').forEach(function (b) {
      b.addEventListener('click', function () { go(b.getAttribute('data-back')); });
    });
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (fee() === null) return;
      go(3);
    });

    // copy the whole order for WhatsApp
    var copyOrder = co.querySelector('[data-copy-order]');
    copyOrder.addEventListener('click', function () {
      var txt = co.querySelector('[data-wa-text]');
      var label = copyOrder.querySelector('span');
      function done() {
        label.textContent = 'Copied. Now send it on WhatsApp';
        copyOrder.classList.add('is-copied');
        setTimeout(function () { label.textContent = 'Copy your order'; copyOrder.classList.remove('is-copied'); }, 2600);
      }
      if (navigator.clipboard) navigator.clipboard.writeText(txt.value).then(done, function () { txt.select(); });
      else { txt.select(); document.execCommand('copy'); done(); }
    });

    // "I have paid" (top and bottom of the transfer step) opens the receipt upload
    co.querySelectorAll('[data-paid]').forEach(function (b) {
      b.addEventListener('click', function () {
        var up = co.querySelector('[data-upload-box]');
        up.hidden = false;
        co.querySelectorAll('[data-paid]').forEach(function (x) { x.hidden = true; });
        up.scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.dispatchEvent(new CustomEvent('order:paid'));
      });
    });

    // copy buttons on the bank details
    co.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var text = document.getElementById(b.getAttribute('data-copy')).textContent.replace(/[^\w-]/g, '');
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(text).then(function () {
          b.textContent = 'Copied'; b.classList.add('is-copied');
          setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('is-copied'); }, 1600);
        });
      });
    });

    // "I have paid" form: name and number carried over from step 2, the amount
    // filled in, the order itself in a hidden field. In WordPress this is a
    // Fluent Forms form that emails Sustiva; this runs on its success event.
    co.querySelectorAll('[data-paid]').forEach(function (b) {
      b.addEventListener('click', function () {
        upform.querySelectorAll('[data-from]').forEach(function (i) {
          if (!i.value) i.value = form.elements[i.getAttribute('data-from')].value.trim();
        });
        var f = fee() || 0;
        upform.querySelector('[data-amount-in]').value = String(subtotal(load()) + f);
        var d = delivery();
        upform.querySelector('[data-order-in]').value = orderText() + '\nDelivery: ' + d.dataset.label +
          (d.value !== 'collect' ? '\nAddress: ' + form.elements.address.value.trim() : '');
      });
    });
    upform.addEventListener('submit', function (e) {
      e.preventDefault();
      co.querySelectorAll('[data-phone-out]').forEach(function (o) { o.textContent = upform.elements.phone.value.trim(); });
      try { localStorage.removeItem(KEY); } catch (err) {}
      go('done');
      render();
    });

    return { update: update };
  })();

  render();
})();
