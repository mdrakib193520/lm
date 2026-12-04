(function () {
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

  var origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    if (typeof m === 'string') m = m.replace(/\.html$/i, '');
    if (typeof u === 'string' && /api\.dooki\.com\.br|api\.yampi\.io/i.test(u)) u = '/cart.json';
    return origOpen.apply(this, [m, u].concat([].slice.call(arguments, 2)));
  };

  var go = function () { location.href = '/checkout'; };
  window.getNewCheckoutURL = go; window.yampiClick = go;
  window.showYampiLoader = function () {}; window.hideYampiLoader = function () {};
  fetch('/cart.js').then(function (r) { return r.json(); }).then(function (c) {
    document.querySelectorAll('.header__cart-count,.cart-count').forEach(function (n) { n.textContent = c.item_count || 0; });
  }).catch(function () {});
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && /(^|\/)(a\/)?checkout\/?(\?|#|$)/.test(a.getAttribute('href'))) { e.preventDefault(); go(); }
    var btn = e.target.closest && e.target.closest('button[name="checkout"],.yampi_purchase_confirmation_btn');
    if (btn) { e.preventDefault(); go(); }
  }, true);

  if (/\/cart(\.html)?$/i.test(location.pathname)) {
    var brl = function (c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
    var renderCart = function () {
      fetch('/cart.js').then(function (r) { return r.json(); }).then(function (cart) {
        var host = document.querySelector('main') || document.querySelector('#main') || document.body;
        if (!cart.items || !cart.items.length) return;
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
            fetch('/cart/change.js', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ line: +b.dataset.deQ, quantity: +b.dataset.v }) })
              .then(function () { location.reload(); });
          };
        });
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderCart);
    else renderCart();
  }
})();
