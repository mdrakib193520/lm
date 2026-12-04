(function () {
  const $ = (id) => document.getElementById(id);
  const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let cart, cfg, shipId = 'pac', method = 'pix', sdkReady = false;

  const mask = (el, fn) => el.addEventListener('input', () => { el.value = fn(el.value.replace(/\D/g, '')); });
  mask($('cpf'), (v) => v.slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'));
  mask($('phone'), (v) => v.slice(0, 11).replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2'));
  mask($('cep'), (v) => v.slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'));
  mask($('cn'), (v) => v.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '));
  mask($('cv'), (v) => v.slice(0, 4).replace(/(\d{2})(\d)/, '$1/$2'));
  mask($('cc'), (v) => v.slice(0, 4));

  function err(msg) { const e = $('err'); e.textContent = msg || ''; e.style.display = msg ? 'block' : 'none'; if (msg) window.scrollTo({ top: 0, behavior: 'smooth' }); }

  function render() {
    const s = cfg.shipping.find((x) => x.id === shipId);
    $('items').innerHTML = cart.items.map((i) => `<div class="item"><img src="${i.image}" alt=""><div>${i.title}<br><small>Qtd: ${i.quantity}</small></div><b>${brl(i.line_price)}</b></div>`).join('');
    $('sub').textContent = brl(cart.total_price);
    $('fr').innerHTML = s.price ? brl(s.price) : '<span class="free">Grátis</span>';
    const total = cart.total_price + s.price;
    $('total').textContent = brl(total);
    $('ship').innerHTML = cfg.shipping.map((o) => `<label class="opt ${o.id === shipId ? 'sel' : ''}"><input type="radio" name="sh" value="${o.id}" ${o.id === shipId ? 'checked' : ''}><b>${o.name}<small>${o.days}</small></b><span class="${o.price ? '' : 'free'}">${o.price ? brl(o.price) : 'Grátis'}</span></label>`).join('');
    document.querySelectorAll('input[name=sh]').forEach((r) => r.addEventListener('change', () => { shipId = r.value; render(); }));
    const n = cfg.maxInstallments; let h = '';
    for (let i = 1; i <= n; i++) h += `<option value="${i}">${i}x de ${brl(Math.ceil(total / i))} sem juros</option>`;
    const cur = $('inst').value; $('inst').innerHTML = h; if (cur) $('inst').value = cur;
  }

  $('cep').addEventListener('input', async () => {
    const c = $('cep').value.replace(/\D/g, ''); if (c.length !== 8) return;
    try { const r = await (await fetch(`https://viacep.com.br/ws/${c}/json/`)).json();
      if (!r.erro) { $('street').value = r.logradouro || ''; $('neighborhood').value = r.bairro || ''; $('city').value = r.localidade || ''; $('state').value = r.uf || ''; $('number').focus(); } } catch {}
  });

  document.querySelectorAll('input[name=pm]').forEach((r) => r.addEventListener('change', () => {
    method = r.value; $('o-pix').classList.toggle('sel', method === 'pix'); $('o-card').classList.toggle('sel', method === 'card');
    $('cardbox').classList.toggle('hide', method !== 'card'); if (method === 'card') loadSdk();
  }));

  function loadSdk() {
    if (sdkReady || window.__sdkLoading) return; window.__sdkLoading = true;
    const s = document.createElement('script'); s.src = 'https://js.fastsoftbrasil.com/security.js';
    s.onload = async () => { try { await window.FastSoft.setPublicKey(cfg.publicKey); sdkReady = true; } catch (e) { console.error(e); } };
    document.head.appendChild(s);
  }

  async function pay() {
    err('');
    const btn = $('pay'); btn.disabled = true; btn.textContent = 'Processando...';
    try {
      const body = {
        customer: { name: $('name').value, cpf: $('cpf').value, email: $('email').value, phone: $('phone').value },
        address: { cep: $('cep').value, street: $('street').value, number: $('number').value, complement: $('complement').value, neighborhood: $('neighborhood').value, city: $('city').value, state: $('state').value },
        shipping: shipId, method,
      };
      if (method === 'card') {
        if (!sdkReady) throw new Error('Carregando segurança do cartão, tente novamente em instantes.');
        const [mm, yy] = $('cv').value.split('/');
        if (!mm || !yy || yy.length < 2) throw new Error('Validade do cartão inválida.');
        let token;
        try { token = await window.FastSoft.encrypt({ number: $('cn').value.replace(/\s/g, ''), holderName: $('ch').value.trim().toUpperCase(), expMonth: mm, expYear: yy.length === 2 ? '20' + yy : yy, cvv: $('cc').value }); }
        catch (e) { throw new Error('Cartão inválido: ' + (e.message || 'confira os dados')); }
        body.card = { token, installments: $('inst').value };
      }
      const r = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Erro ao processar.');
      showResult(j);
    } catch (e) { err(e.message); btn.disabled = false; btn.textContent = 'Finalizar pagamento'; }
  }
  $('pay').addEventListener('click', pay);

  function showResult(o) {
    $('form').classList.add('hide'); const box = $('result'); box.classList.remove('hide'); window.scrollTo({ top: 0 });
    $('items').parentElement.parentElement.style.opacity = '.6';
    const done = (title, msg) => { box.innerHTML = `<div class="ok"><h1>${title}</h1><p>${msg}</p><p>Pedido <b>${o.id}</b></p><p><a href="/">Voltar à loja</a></p></div>`; };
    if (o.status === 'PAID' || o.status === 'AUTHORIZED') return done('✅ Pagamento aprovado!', 'Obrigado pela compra! Enviamos os detalhes para o seu e-mail.');
    if (o.status === 'REFUSED') { box.innerHTML = `<div class="ok"><h1 style="color:#a11">Pagamento recusado</h1><p>${o.refusedReason || 'Tente outro cartão ou pague com Pix.'}</p><p><a href="/checkout">Tentar novamente</a></p></div>`; return; }
    if (o.method === 'pix' && o.pix && o.pix.qrcode) {
      box.innerHTML = `<div class="pix"><h2 style="justify-content:center">Pague com Pix</h2><p>Escaneie o QR Code ou copie o código abaixo. Total: <b>${brl(o.total)}</b></p>
        <img src="/api/qr?d=${encodeURIComponent(o.pix.qrcode)}" alt="QR Code Pix"><div class="code" id="pcode">${o.pix.qrcode}</div>
        <button class="btn gold" id="cp">Copiar código Pix</button><p id="st" style="margin-top:14px;color:#666">⏳ Aguardando pagamento...</p><p><small>Pedido ${o.id}</small></p></div>`;
      $('cp').onclick = () => { navigator.clipboard.writeText(o.pix.qrcode); $('cp').textContent = 'Código copiado!'; };
    } else box.innerHTML = `<div class="ok"><h1>Pedido recebido</h1><p>Estamos processando seu pagamento...</p><p id="st">⏳</p><p>Pedido <b>${o.id}</b></p></div>`;
    const iv = setInterval(async () => {
      try { const s = await (await fetch('/api/order/' + o.id)).json();
        if (s.status === 'PAID' || s.status === 'AUTHORIZED') { clearInterval(iv); o.status = s.status; showResult(o); }
        else if (['REFUSED', 'CANCELED'].includes(s.status)) { clearInterval(iv); o.status = 'REFUSED'; o.refusedReason = 'Pagamento não aprovado.'; showResult(o); } } catch {}
    }, 4000);
  }

  Promise.all([fetch('/cart.js').then((r) => r.json()), fetch('/api/config').then((r) => r.json())]).then(([c, g]) => {
    cart = c; cfg = g;
    if (!cart.items.length) { $('main').innerHTML = '<div class="card ok"><h2 style="justify-content:center">Seu carrinho está vazio</h2><p><a href="/">Voltar à loja</a></p></div>'; $('items').innerHTML = ''; $('sub').textContent = $('total').textContent = brl(0); return; }
    render();
  });
})();
