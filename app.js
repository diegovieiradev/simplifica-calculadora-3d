// Calculadora de preço para impressão 3D. Tudo roda no navegador: nenhum dado é enviado a servidor.
// Mesmas fórmulas do sistema Double L 3D.
(function () {
  var CHAVE = 'calc3d.simplifica.v1';
  var PADRAO = { nome: '', precoRolo: '120', pesoRolo: '1000', peso: '', purga: '', horas: '', minutos: '', potencia: '350', tarifa: '0.95',
    valorImp: '3000', vidaUtil: '10000', manut: '0.50', maoMin: '10', valorHora: '20', emb: '3', falhas: '5', margem: '100', impostos: '0', taxas: '0', qtd: '1' };
  var campos = Object.keys(PADRAO);
  var $ = function (id) { return document.getElementById(id); };
  var n = function (id) { var v = parseFloat(String($(id).value).replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; };
  var brl = function (v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); };
  var ultimo = null;

  function carregar() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; } catch (e) { /* sem armazenamento */ }
    campos.forEach(function (c) { $(c).value = s[c] !== undefined ? s[c] : PADRAO[c]; });
  }
  function salvar() {
    var s = {}; campos.forEach(function (c) { s[c] = $(c).value; });
    try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (e) { /* ignora */ }
  }

  function calcular() {
    var custoG = n('pesoRolo') > 0 ? n('precoRolo') / n('pesoRolo') : 0;
    var peso = n('peso') + n('purga');
    var tempoMin = n('horas') * 60 + n('minutos');
    var maqHora = n('potencia') / 1000 * n('tarifa') + (n('vidaUtil') > 0 ? n('valorImp') / n('vidaUtil') : 0) + n('manut');
    var material = peso * custoG;
    var maquina = tempoMin / 60 * maqHora;
    var mao = n('maoMin') / 60 * n('valorHora');
    var emb = n('emb');
    var taxa = Math.min(n('falhas') / 100, 0.9);
    var falhas = (material + maquina) * taxa / (1 - taxa);
    var custo = material + maquina + mao + emb + falhas;
    var margem = n('margem') / 100, desc = n('impostos') / 100 + n('taxas') / 100;
    var invalido = desc >= 1;
    var preco = invalido ? null : custo * (1 + margem) / (1 - desc);
    var qtd = Math.max(1, Math.round(n('qtd')) || 1);
    return { material: material, maquina: maquina, mao: mao, emb: emb, falhas: falhas, custo: custo, preco: preco, lucro: preco === null ? null : preco - custo - preco * desc,
      qtd: qtd, maqHora: maqHora, peso: peso, tempoMin: tempoMin, invalido: invalido, pronto: peso > 0 && tempoMin > 0 };
  }

  function mostrar() {
    var r = calcular(); ultimo = r;
    $('rMaterial').textContent = brl(r.material); $('rMaquina').textContent = brl(r.maquina); $('rMao').textContent = brl(r.mao);
    $('rEmb').textContent = brl(r.emb); $('rFalhas').textContent = brl(r.falhas); $('rCusto').textContent = brl(r.custo);
    $('rMaqHora').textContent = brl(r.maqHora) + '/h';
    $('rPreco').textContent = r.preco === null ? '—' : brl(r.preco);
    $('rLucro').textContent = r.lucro === null ? '—' : brl(r.lucro);
    $('rTotal').textContent = r.preco === null ? '—' : brl(r.preco * r.qtd);
    $('rQtd').textContent = r.qtd;
    $('aviso').hidden = !(r.invalido || !r.pronto);
    $('aviso').textContent = r.invalido ? 'Impostos + taxas somam 100% ou mais. Revise esses percentuais.' : 'Informe o peso da peça e o tempo de impressão que o fatiador mostra para ver o preço.';
    salvar();
  }

  function resumo() {
    var r = ultimo, nome = $('nome').value.trim();
    return 'Orçamento' + (nome ? ' - ' + nome : '') + '\n' +
      'Custo por peça: ' + brl(r.custo) + '\nPreço sugerido: ' + (r.preco === null ? '—' : brl(r.preco)) +
      (r.qtd > 1 && r.preco !== null ? '\n' + r.qtd + ' peças: ' + brl(r.preco * r.qtd) : '') +
      '\n\nCalculado em ' + location.origin + location.pathname;
  }

  document.addEventListener('DOMContentLoaded', function () {
    carregar(); mostrar();
    campos.forEach(function (c) { $(c).addEventListener('input', mostrar); });
    $('btnZap').addEventListener('click', function () { window.open('https://wa.me/?text=' + encodeURIComponent(resumo()), '_blank', 'noopener'); });
    $('btnCopiar').addEventListener('click', function () {
      var t = resumo(), ok = function () { $('btnCopiar').textContent = 'Copiado!'; setTimeout(function () { $('btnCopiar').textContent = 'Copiar resumo'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { window.prompt('Copie o resumo:', t); }); else window.prompt('Copie o resumo:', t);
    });
    $('btnLimpar').addEventListener('click', function () { campos.forEach(function (c) { $(c).value = PADRAO[c]; }); mostrar(); });
  });
})();
