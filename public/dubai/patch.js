(function () {
  var GTM_ID = 'GTM-NBL7L63X';
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { window.dataLayer.push(arguments); };
  }
  if (!document.querySelector('script[src*="googletagmanager.com/gtm.js?id=' + GTM_ID + '"]')) {
    var gs = document.createElement('script');
    gs.async = true;
    gs.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    var head = document.head || document.documentElement;
    head.insertBefore(gs, head.firstChild);
    window.gtag('js', new Date());
  }
  if (!window.__deAwConfigured) {
    window.__deAwConfigured = true;
    window.gtag('config', 'AW-18604700483');
  }
  if (/\/products\//i.test(location.pathname)) {
    window.gtag('event', 'view_item', { page_path: location.pathname });
  }

  var KEY = 'de_cart_v1';
  var catalogPromise = null;
  var catalogCache = null;

  var st = document.createElement('style');
  st.textContent = '.yampi-loader,#yampi-loader{display:none!important}';
  document.head.appendChild(st);
  var el = document.querySelector('.yampi-loader');
  if (el) el.style.display = 'none';

  document.querySelectorAll('img').forEach(function (im) {
    var s = (im.getAttribute('src') || '') + ' ' + (im.getAttribute('srcset') || '');
    if (im.classList.contains('header__logo-image') || s.indexOf('048b8a20-c720-4015') >= 0) {
      im.removeAttribute('srcset');
      im.src = '/dubai/logo_header.png?v=dubai2';
      im.alt = 'Dubai Essence';
    } else if (s.indexOf('evocencia_logo_branca') >= 0) {
      im.removeAttribute('srcset');
      im.src = '/dubai/logo_footer.png?v=dubai2';
      im.alt = 'Dubai Essence';
    }
  });
  document.querySelectorAll('.text-with-icons__content p').forEach(function (p) {
    if (/boleto/i.test(p.textContent)) p.textContent = 'Aceitamos Pix e Cartão de Crédito.';
  });

  function loadCatalog() {
    if (catalogCache) return Promise.resolve(catalogCache);
    if (!catalogPromise) {
      catalogPromise = origFetch('/dubai/catalog.json')
        .then(function (r) { return r.json(); })
        .then(function (j) { catalogCache = j; return j; })
        .catch(function () { return {}; });
    }
    return catalogPromise;
  }

  function readRaw() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { return []; }
  }
  function saveRaw(arr) {
    try { localStorage.setItem(KEY, JSON.stringify(arr)); } catch (e) {}
    updateBadges(arr);
  }
  function updateBadges(arr) {
    var count = (arr || readRaw()).reduce(function (s, x) { return s + (x.quantity || 0); }, 0);
    document.querySelectorAll('.header__cart-count,.cart-count').forEach(function (n) { n.textContent = count; });
    if (catalogCache) renderMiniCart(catalogCache);
  }

  var brlFmt = function (c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  function renderMiniCart(cat) {
    var drawer = document.querySelector('#mini-cart, .mini-cart');
    if (!drawer) return;
    var cart = buildCartNoBadge(cat);
    var hdrSpan = drawer.querySelector('.drawer__header span, .drawer__title span');
    if (hdrSpan) hdrSpan.textContent = cart.item_count === 1 ? '1 item' : (cart.item_count + ' itens');
    var content = drawer.querySelector('.mini-cart__content');
    if (!content) return;
    if (!cart.items.length) {
      content.classList.add('mini-cart__content--empty');
      content.innerHTML = '<div class="mini-cart__empty-state" style="text-align:center;padding:36px 16px"><p class="heading h4">Seu carrinho está vazio</p><a href="/" class="button button--primary button--full" style="margin-top:16px">Veja nossos produtos</a></div>';
      return;
    }
    content.classList.remove('mini-cart__content--empty');
    content.innerHTML =
      '<div style="padding:12px 16px;flex:1;overflow-y:auto">' +
        cart.items.map(function (it, idx) {
          return '<div style="display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #eee">' +
            '<img src="' + it.image + '" style="width:54px;height:54px;object-fit:contain;border:1px solid #eee;border-radius:6px;background:#fff">' +
            '<div style="flex:1;min-width:0"><div style="font-size:13px;font-weight:600;line-height:1.25">' + it.title + '</div>' +
            '<div style="font-size:12px;color:#555;margin-top:4px">' + brlFmt(it.price) + '</div>' +
            '<div style="display:flex;align-items:center;gap:6px;margin-top:6px">' +
              '<button type="button" data-mc-q="' + (idx + 1) + '" data-v="' + (it.quantity - 1) + '" style="width:24px;height:24px;border:1px solid #ccc;background:#fff;border-radius:4px;cursor:pointer">-</button>' +
              '<span style="font-size:13px;min-width:18px;text-align:center">' + it.quantity + '</span>' +
              '<button type="button" data-mc-q="' + (idx + 1) + '" data-v="' + (it.quantity + 1) + '" style="width:24px;height:24px;border:1px solid #ccc;background:#fff;border-radius:4px;cursor:pointer">+</button>' +
              '<b style="margin-left:auto;font-size:13px">' + brlFmt(it.line_price) + '</b>' +
            '</div></div></div>';
        }).join('') +
      '</div>' +
      '<div style="padding:14px 16px;border-top:1px solid #e6e2d8;background:#fff">' +
        '<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:700;margin-bottom:12px"><span>Subtotal</span><span>' + brlFmt(cart.total_price) + '</span></div>' +
        '<a href="/checkout" style="display:block;text-align:center;background:#1cad6a;color:#fff;padding:13px;border-radius:8px;font-weight:600;text-decoration:none;font-size:15px">Finalizar compra</a>' +
        '<a href="/cart.html" style="display:block;text-align:center;color:#555;margin-top:8px;font-size:13px;text-decoration:underline">Ver carrinho completo</a>' +
      '</div>';
    content.querySelectorAll('[data-mc-q]').forEach(function (b) {
      b.onclick = function () {
        handleCartApi('/cart/change.js', { line: +b.dataset.mcQ, quantity: +b.dataset.v });
      };
    });
  }

  function buildCartNoBadge(cat) {
    var raw = readRaw();
    var items = [];
    raw.forEach(function (l) {
      var b = cat[String(l.variant_id)];
      if (!b) return;
      items.push({
        id: b.id, variant_id: b.id, product_id: b.product_id, sku: b.sku || '',
        title: b.title, product_title: b.title, variant_title: null,
        price: b.price, original_price: b.price, final_price: b.price,
        quantity: l.quantity,
        line_price: b.price * l.quantity, original_line_price: b.price * l.quantity, final_line_price: b.price * l.quantity,
        url: b.url, image: b.image, featured_image: { url: b.image, alt: b.title },
        key: String(b.id) + ':de', properties: {}, discounts: [], total_discount: 0,
        requires_shipping: true, vendor: 'Dubai Essence'
      });
    });
    var total = items.reduce(function (s, i) { return s + i.line_price; }, 0);
    var count = items.reduce(function (s, i) { return s + i.quantity; }, 0);
    return {
      token: 'dubai-essence', note: '', attributes: {},
      original_total_price: total, total_price: total, total_discount: 0,
      item_count: count, items: items, requires_shipping: true, currency: 'BRL',
      items_subtotal_price: total, cart_level_discount_applications: []
    };
  }

  function buildCart(cat) {
    updateBadges(readRaw());
    return buildCartNoBadge(cat);
  }

  function parsePayload(body) {
    if (!body) return {};
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      var o = {};
      body.forEach(function (v, k) { o[k] = v; });
      return o;
    }
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
      var u = {};
      body.forEach(function (v, k) { u[k] = v; });
      return u;
    }
    if (typeof body === 'string') {
      try { return JSON.parse(body); } catch (e) {}
      var p = new URLSearchParams(body);
      var out = {};
      p.forEach(function (v, k) { out[k] = v; });
      return out;
    }
    return body;
  }

  function handleCartApi(pathname, body) {
    return loadCatalog().then(function (cat) {
      if (pathname === '/cart.js' || pathname === '/cart.json') {
        return { status: 200, data: buildCart(cat) };
      }
      var b = parsePayload(body);
      if (pathname === '/cart/clear.js') {
        saveRaw([]);
        return { status: 200, data: buildCart(cat) };
      }
      if (pathname === '/cart/add.js') {
        var list = Array.isArray(b.items) ? b.items : [b];
        var raw = readRaw();
        var lastId = null;
        list.forEach(function (it) {
          var id = Number(it.id || it.variant_id);
          var qty = Math.max(1, parseInt(it.quantity, 10) || 1);
          if (!cat[String(id)]) return;
          var ex = raw.find(function (x) { return Number(x.variant_id) === id; });
          if (ex) ex.quantity += qty; else raw.push({ variant_id: id, quantity: qty });
          lastId = id;
        });
        if (!lastId) {
          return { status: 422, data: { status: 422, message: 'Cannot find variant', description: 'Produto não encontrado' } };
        }
        saveRaw(raw);
        var cart = buildCart(cat);
        var item = cart.items.find(function (i) { return i.variant_id === lastId; }) || cart.items[0];
        if (typeof window.gtag === 'function' && item) {
          window.gtag('event', 'add_to_cart', {
            currency: 'BRL',
            value: item.price / 100,
            items: [{ item_id: String(item.variant_id), item_name: item.title, price: item.price / 100, quantity: 1 }]
          });
        }
        return { status: 200, data: item };
      }
      if (pathname === '/cart/change.js' || pathname === '/cart/update.js') {
        var raw2 = readRaw();
        if (pathname === '/cart/change.js') {
          var idx = b.line ? Number(b.line) - 1 : raw2.findIndex(function (x) {
            return String(x.variant_id) === String(b.id) || (String(x.variant_id) + ':de') === String(b.id);
          });
          var q = parseInt(b.quantity, 10) || 0;
          if (idx >= 0 && raw2[idx]) {
            if (q <= 0) raw2.splice(idx, 1); else raw2[idx].quantity = q;
          }
        } else if (b.updates) {
          if (Array.isArray(b.updates)) {
            b.updates.forEach(function (q, i) { if (raw2[i]) raw2[i].quantity = Number(q) || 0; });
            raw2 = raw2.filter(function (x) { return x.quantity > 0; });
          } else {
            Object.keys(b.updates).forEach(function (id) {
              var i2 = raw2.findIndex(function (x) { return String(x.variant_id) === String(id); });
              var q2 = Number(b.updates[id]) || 0;
              if (i2 >= 0) { if (q2 <= 0) raw2.splice(i2, 1); else raw2[i2].quantity = q2; }
            });
          }
        }
        saveRaw(raw2);
        return { status: 200, data: buildCart(cat) };
      }
      return null;
    });
  }

  function normPath(url) {
    try { return new URL(url, location.origin).pathname; } catch (e) { return ''; }
  }
  function isCartRoute(p) {
    return /^\/cart(\.js|\.json|\/add\.js|\/change\.js|\/update\.js|\/clear\.js)$/.test(p);
  }

  // Intercept fetch
  var origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var p = normPath(url);
    if (isCartRoute(p)) {
      return handleCartApi(p, init && init.body).then(function (r) {
        return new Response(JSON.stringify(r.data), {
          status: r.status,
          headers: { 'Content-Type': 'application/json' }
        });
      });
    }
    return origFetch(input, init);
  };

  // Intercept XMLHttpRequest
  var origOpen = XMLHttpRequest.prototype.open;
  var origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) {
    if (typeof m === 'string') m = m.replace(/\.html$/i, '');
    if (typeof u === 'string' && /api\.dooki\.com\.br|api\.yampi\.io/i.test(u)) u = '/cart.json';
    this.__deUrl = u;
    return origOpen.apply(this, [m, u].concat([].slice.call(arguments, 2)));
  };
  XMLHttpRequest.prototype.send = function (body) {
    var p = normPath(this.__deUrl || '');
    if (isCartRoute(p)) {
      var xhr = this;
      handleCartApi(p, body).then(function (r) {
        var txt = JSON.stringify(r.data);
        Object.defineProperty(xhr, 'readyState', { configurable: true, value: 4 });
        Object.defineProperty(xhr, 'status', { configurable: true, value: r.status });
        Object.defineProperty(xhr, 'responseText', { configurable: true, value: txt });
        Object.defineProperty(xhr, 'response', { configurable: true, value: txt });
        if (typeof xhr.onreadystatechange === 'function') xhr.onreadystatechange();
        if (typeof xhr.onload === 'function') xhr.onload();
      });
      return;
    }
    return origSend.apply(this, arguments);
  };

  // Intercept regular form submit to /cart/add
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f && f.tagName === 'FORM' && /\/cart\/add\b/.test(f.getAttribute('action') || '')) {
      e.preventDefault();
      handleCartApi('/cart/add.js', new FormData(f)).then(function () { location.href = '/checkout'; });
    }
  }, true);

  var go = function () { location.href = '/checkout'; };
  window.getNewCheckoutURL = go; window.yampiClick = go;
  window.showYampiLoader = function () {}; window.hideYampiLoader = function () {};

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a) {
      var href = a.getAttribute('href') || '';
      if (/(^|\/)(a\/)?checkout\/?(\?|#|$)/.test(href)) { e.preventDefault(); go(); return; }
      if (/evocencia\.com/i.test(href)) {
        e.preventDefault();
        try { var u = new URL(href); location.href = u.pathname + u.search + u.hash; } catch (ex) { location.href = '/'; }
        return;
      }
      if (a.classList.contains('pagination__nav-item') || a.classList.contains('pagination__next') || a.classList.contains('pagination__prev') || /[?&]page=\d+/.test(href)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        location.href = a.href;
        return;
      }
    }
    var btn = e.target.closest && e.target.closest('button[name="checkout"],.yampi_purchase_confirmation_btn');
    if (btn) { e.preventDefault(); go(); }
  }, true);
  document.querySelectorAll('a[href*="evocencia.com"]').forEach(function (a) {
    try { var u = new URL(a.href); a.href = u.pathname + u.search + u.hash; } catch (ex) {}
  });
  document.querySelectorAll('form[action*="evocencia.com"]').forEach(function (f) {
    try { var u = new URL(f.action); f.action = u.pathname + u.search; } catch (ex) {}
  });

  updateBadges();
  loadCatalog().then(function (cat) { renderMiniCart(cat); });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-action="toggle-mini-cart"],.header__cart-toggle,.ev-card__btn')) {
      setTimeout(function () { loadCatalog().then(function (cat) { renderMiniCart(cat); }); }, 150);
    }
  }, true);
  // Evita que o tema sobrescreva o mini-cart apos rerenderizacao
  var mcEl = document.querySelector('#mini-cart, .mini-cart');
  if (mcEl && typeof MutationObserver !== 'undefined') {
    new MutationObserver(function () {
      if (mcEl.querySelector('.mini-cart__empty-state') && readRaw().length && catalogCache) {
        renderMiniCart(catalogCache);
      }
    }).observe(mcEl, { childList: true, subtree: true });
  }

  // Intercept search form submit
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f && f.tagName === 'FORM' && /\/search\b/.test(f.getAttribute('action') || '')) {
      e.preventDefault();
      var qInput = f.querySelector('input[name="q"],input[type="search"],input[type="text"]');
      var q = qInput ? qInput.value.trim() : '';
      location.href = '/search?q=' + encodeURIComponent(q);
    }
  }, true);

  if (/\/search(\.html)?$/i.test(location.pathname)) {
    var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    var renderSearch = function () {
      var params = new URLSearchParams(location.search);
      var q = (params.get('q') || '').trim();
      var qn = norm(q);
      loadCatalog().then(function (cat) {
        var seen = {};
        var list = [];
        Object.keys(cat).forEach(function (k) {
          var p = cat[k];
          if (!p || seen[p.product_id]) return;
          seen[p.product_id] = true;
          if (!qn || norm(p.title + ' ' + (p.sku || '')).indexOf(qn) >= 0) list.push(p);
        });
        var host = document.querySelector('main') || document.querySelector('#main') || document.body;
        host.innerHTML =
          '<div style="max-width:1200px;margin:28px auto;padding:0 16px;font-family:Poppins,Arial,sans-serif">' +
            '<h1 style="font-size:22px;margin:0 0 8px">' + (q ? ('Resultados para "' + q.replace(/</g, '&lt;') + '"') : 'Todos os Perfumes') + '</h1>' +
            '<p style="color:#666;margin:0 0 20px">' + list.length + ' produto(s) encontrado(s)</p>' +
            (list.length ? ('<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:16px">' +
              list.slice(0, 60).map(function (p) {
                var pix = Math.round(p.price * 0.9);
                return '<div style="background:#fff;border:1px solid #e6e2d8;border-radius:10px;padding:12px;display:flex;flex-direction:column">' +
                  '<a href="' + p.url + '" style="text-decoration:none;color:inherit;flex:1">' +
                    '<img src="' + p.image + '" alt="" style="width:100%;height:190px;object-fit:contain;margin-bottom:10px">' +
                    '<div style="font-size:14px;font-weight:600;line-height:1.3;margin-bottom:8px">' + p.title + '</div>' +
                  '</a>' +
                  '<div style="font-size:16px;font-weight:700;color:#111">' + brlFmt(pix) + ' <span style="font-size:12px;font-weight:400;color:#1a8a4a">no PIX</span></div>' +
                  '<div style="font-size:12px;color:#666;margin-bottom:10px">ou ' + brlFmt(p.price) + ' no cartão</div>' +
                  '<a href="' + p.url + '" style="display:block;text-align:center;background:#1c1b1b;color:#fff;padding:9px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600">Ver produto</a>' +
                '</div>';
              }).join('') + '</div>') : '<p>Nenhum perfume encontrado. Tente outro termo.</p>') +
          '</div>';
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderSearch);
    else renderSearch();
  }

  if (/\/cart(\.html)?$/i.test(location.pathname)) {
    var brl = function (c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
    var renderCart = function () {
      loadCatalog().then(function (cat) {
        var cart = buildCart(cat);
        var host = document.querySelector('main') || document.querySelector('#main') || document.body;
        if (!cart.items.length) return;
        var box = document.getElementById('de-cart-box');
        if (!box) {
          box = document.createElement('div');
          box.id = 'de-cart-box';
          box.style.cssText = 'max-width:900px;margin:32px auto;padding:24px;background:#fff;border:1px solid #e6e2d8;border-radius:12px;font-family:Poppins,Arial,sans-serif';
          host.innerHTML = '';
          host.appendChild(box);
        }
        box.innerHTML = '<h1 style="font-size:22px;margin:0 0 18px">Seu Carrinho de Compras</h1>' +
          cart.items.map(function (it, idx) {
            return '<div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid #eee">' +
              '<img src="' + it.image + '" style="width:64px;height:64px;object-fit:contain;border:1px solid #eee;border-radius:8px">' +
              '<div style="flex:1"><b>' + it.title + '</b><div style="color:#666;font-size:13px">' + brl(it.price) + ' cada</div></div>' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<button data-de-q="' + (idx + 1) + '" data-v="' + (it.quantity - 1) + '" style="width:28px;height:28px;border:1px solid #ccc;background:#fff;border-radius:6px;cursor:pointer">-</button>' +
                '<span>' + it.quantity + '</span>' +
                '<button data-de-q="' + (idx + 1) + '" data-v="' + (it.quantity + 1) + '" style="width:28px;height:28px;border:1px solid #ccc;background:#fff;border-radius:6px;cursor:pointer">+</button>' +
              '</div>' +
              '<b style="min-width:90px;text-align:right">' + brl(it.line_price) + '</b></div>';
          }).join('') +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px">' +
            '<a href="/" style="color:#555">← Continuar comprando</a>' +
            '<div style="text-align:right"><div style="font-size:18px;font-weight:700;margin-bottom:10px">Total: ' + brl(cart.total_price) + '</div>' +
            '<a href="/checkout" style="display:inline-block;background:#b8962e;color:#fff;padding:14px 28px;border-radius:10px;font-weight:600;text-decoration:none">Finalizar compra</a></div></div>';
        box.querySelectorAll('[data-de-q]').forEach(function (b) {
          b.onclick = function () {
            handleCartApi('/cart/change.js', { line: +b.dataset.deQ, quantity: +b.dataset.v })
              .then(function () { location.reload(); });
          };
        });
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderCart);
    else renderCart();
  }
})();
