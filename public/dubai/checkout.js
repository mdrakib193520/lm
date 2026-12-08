(function () {
  var KEY = 'de_cart_v1';
  var $ = function (id) { return document.getElementById(id); };
  var brl = function (c) { return (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var cart = { items: [], total_price: 0 }, cfg, shipId = 'pac', method = 'pix';

  var mask = function (el, fn) { if (el) el.addEventListener('input', function () { el.value = fn(el.value.replace(/\D/g, '')); }); };
  mask($('cpf'), function (v) { return v.slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'); });
  mask($('phone'), function (v) { return v.slice(0, 11).replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2'); });
  mask($('cep'), function (v) { return v.slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'); });

  function err(msg) {
    var e = $('err'); e.textContent = msg || ''; e.style.display = msg ? 'block' : 'none';
    if (msg) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function render() {
    var s = cfg.shipping.find(function (x) { return x.id === shipId; });
    $('items').innerHTML = cart.items.map(function (i) {
      return '<div class="item"><img src="' + i.image + '" alt=""><div>' + i.title + '<br><small>Qtd: ' + i.quantity + '</small></div><b>' + brl(i.line_price) + '</b></div>';
    }).join('');
    $('sub').textContent = brl(cart.total_price);
    $('fr').innerHTML = s.price ? brl(s.price) : '<span class="free">Grátis</span>';
    var total = cart.total_price + s.price;
    $('total').textContent = brl(total);
    $('ship').innerHTML = cfg.shipping.map(function (o) {
      return '<label class="opt ' + (o.id === shipId ? 'sel' : '') + '"><input type="radio" name="sh" value="' + o.id + '" ' + (o.id === shipId ? 'checked' : '') + '><b>' + o.name + '<small>' + o.days + '</small></b><span class="' + (o.price ? '' : 'free') + '">' + (o.price ? brl(o.price) : 'Grátis') + '</span></label>';
    }).join('');
    document.querySelectorAll('input[name=sh]').forEach(function (r) {
      r.addEventListener('change', function () { shipId = r.value; render(); });
    });
  }

  $('cep').addEventListener('input', async function () {
    var c = $('cep').value.replace(/\D/g, ''); if (c.length !== 8) return;
    try {
      var r = await (await fetch('https://viacep.com.br/ws/' + c + '/json/')).json();
      if (!r.erro) {
        $('street').value = r.logradouro || '';
        $('neighborhood').value = r.bairro || '';
        $('city').value = r.localidade || '';
        $('state').value = r.uf || '';
        $('number').focus();
      }
    } catch (e) {}
  });

  function setMethod(m) {
    method = m;
    var r = document.querySelector('input[name=pm][value="' + m + '"]');
    if (r) r.checked = true;
    $('o-pix').classList.toggle('sel', m === 'pix');
    $('o-card').classList.toggle('sel', m === 'card');
    $('cardbox').classList.toggle('hide', m !== 'card');
    $('pay').disabled = m === 'card';
    if (m === 'pix') err('');
  }

  document.querySelectorAll('input[name=pm]').forEach(function (r) {
    r.addEventListener('change', function () { setMethod(r.value); });
  });
  if ($('use-pix')) $('use-pix').addEventListener('click', function () { setMethod('pix'); });

  async function pay() {
    err('');
    if (method === 'card') {
      err('Pagamento por cartão de crédito indisponível no momento. Por favor, finalize via Pix.');
      return;
    }
    var btn = $('pay'); btn.disabled = true; btn.textContent = 'Gerando Pix...';
    try {
      var body = {
        items: cart.items.map(function (i) { return { variant_id: i.variant_id, quantity: i.quantity }; }),
        customer: { name: $('name').value, cpf: $('cpf').value, email: $('email').value, phone: $('phone').value },
        address: { cep: $('cep').value, street: $('street').value, number: $('number').value, complement: $('complement').value, neighborhood: $('neighborhood').value, city: $('city').value, state: $('state').value },
        shipping: shipId, method: 'pix'
      };
      var r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      var j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Erro ao processar.');
      if (j.status !== 'REFUSED') { try { localStorage.setItem(KEY, '[]'); } catch (e) {} }
      showResult(j);
    } catch (e) { err(e.message); btn.disabled = false; btn.textContent = 'Finalizar pagamento via Pix'; }
  }
  $('pay').addEventListener('click', pay);

  function showResult(o) {
    $('form').classList.add('hide'); var box = $('result'); box.classList.remove('hide'); window.scrollTo({ top: 0 });
    $('items').parentElement.parentElement.style.opacity = '.6';
    var done = function (title, msg) {
      box.innerHTML = '<div class="ok"><h1>' + title + '</h1><p>' + msg + '</p><p>Pedido <b>' + o.id + '</b></p><p><a href="/">Voltar à loja</a></p></div>';
    };
    if (o.status === 'PAID' || o.status === 'AUTHORIZED') {
      if (typeof window.gtag === 'function' && !o.__trackedPurchase) {
        o.__trackedPurchase = true;
        window.gtag('event', 'conversion', {
          'send_to': 'AW-18604700483/Y7GfCLebwsIdEMPmtKdF',
          'value': o.total / 100,
          'currency': 'BRL',
          'transaction_id': String(o.id)
        });
        window.gtag('event', 'purchase', {
          transaction_id: String(o.id),
          currency: 'BRL',
          value: o.total / 100
        });
      }
      return done('✅ Pagamento aprovado!', 'Obrigado pela compra! Enviamos os detalhes para o seu e-mail.');
    }
    if (o.status === 'REFUSED') {
      box.innerHTML = '<div class="ok"><h1 style="color:#a11">Pagamento recusado</h1><p>' + (o.refusedReason || 'Tente novamente via Pix.') + '</p><p><a href="/checkout">Tentar novamente</a></p></div>';
      return;
    }
    if (o.pix && o.pix.qrcode) {
      if (typeof window.gtag === 'function' && !o.__trackedPay) {
        o.__trackedPay = true;
        window.gtag('event', 'add_payment_info', {
          currency: 'BRL',
          value: o.total / 100,
          payment_type: 'pix'
        });
      }
      box.innerHTML = '<div class="pix"><h2 style="justify-content:center">Pague com Pix</h2><p>Escaneie o QR Code ou copie o código abaixo. Total: <b>' + brl(o.total) + '</b></p>' +
        '<img src="/api/qr?d=' + encodeURIComponent(o.pix.qrcode) + '" alt="QR Code Pix"><div class="code" id="pcode">' + o.pix.qrcode + '</div>' +
        '<button class="btn gold" id="cp">Copiar código Pix</button><p id="st" style="margin-top:14px;color:#666">⏳ Aguardando pagamento...</p><p><small>Pedido ' + o.id + '</small></p></div>';
      $('cp').onclick = function () { navigator.clipboard.writeText(o.pix.qrcode); $('cp').textContent = 'Código copiado!'; };
    } else {
      box.innerHTML = '<div class="ok"><h1>Pedido recebido</h1><p>Estamos processando seu pagamento...</p><p id="st">⏳</p><p>Pedido <b>' + o.id + '</b></p></div>';
    }
    if (o.txId) {
      var iv = setInterval(async function () {
        try {
          var s = await (await fetch('/api/order/' + encodeURIComponent(o.txId))).json();
          if (s.status === 'PAID' || s.status === 'AUTHORIZED') { clearInterval(iv); o.status = s.status; showResult(o); }
          else if (['REFUSED', 'CANCELED'].indexOf(s.status) >= 0) { clearInterval(iv); o.status = 'REFUSED'; o.refusedReason = s.refusedReason || 'Pagamento não aprovado.'; showResult(o); }
        } catch (e) {}
      }, 4000);
    }
  }

  Promise.all([
    fetch('/dubai/catalog.json').then(function (r) { return r.json(); }),
    fetch('/api/config').then(function (r) { return r.json(); })
  ]).then(function (arr) {
    var cat = arr[0]; cfg = arr[1];
    var raw = [];
    try { raw = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) {}
    cart.items = raw.map(function (l) {
      var b = cat[String(l.variant_id)];
      if (!b) return null;
      return { variant_id: b.id, title: b.title, image: b.image, price: b.price, quantity: l.quantity, line_price: b.price * l.quantity };
    }).filter(Boolean);
    cart.total_price = cart.items.reduce(function (s, i) { return s + i.line_price; }, 0);
    if (!cart.items.length) {
      $('main').innerHTML = '<div class="card ok"><h2 style="justify-content:center">Seu carrinho está vazio</h2><p><a href="/">Voltar à loja</a></p></div>';
      $('items').innerHTML = ''; $('sub').textContent = $('total').textContent = brl(0);
      return;
    }
    render();
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'begin_checkout', {
        currency: 'BRL',
        value: cart.total_price / 100,
        items: cart.items.map(function (i) {
          return { item_id: String(i.variant_id), item_name: i.title, price: i.price / 100, quantity: i.quantity };
        })
      });
    }
  });
})();
