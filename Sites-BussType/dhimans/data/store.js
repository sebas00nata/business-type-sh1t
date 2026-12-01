/*
  Camada de dados partilhada entre o site e o modo edição.
  Hoje: guarda no localStorage deste browser (serve para a demo).
  Amanhã: trocar só estas funções por chamadas à base de dados (ver PLANO.md),
  sem mexer no resto do site.
*/
(function () {
  var KEY = "dhimans:data:v2";
  var KEY_RASCUNHO = "dhimans:rascunho:v2";

  // Textos e aspeto que o dono pode mudar no modo edição
  var TEXTOS = {
    titulo: "Kebab, pizza e tandoori, feitos na hora.",
    sub: "Kebab & Pizza Café em Porto Alto. Come cá, leva para casa ou pede pela Uber Eats.",
    pedidos: "Na Uber Eats ou por telefone",
    notaEmenta: "Preços ao balcão, em euros, com IVA incluído. Para encomendar, usa a Uber Eats ou liga-nos.",
    casaTitulo: "Da casa",
    casaSub: "Os que mais saem e os que não encontras noutro sítio.",
    ementaTitulo: "Ementa",
    ondeTitulo: "Onde estamos",
    rodape: "Dhiman's Kebab & Pizza Café, Samora Correia"
  };
  // estilo: a composição do site ("montra", "noite" ou "mesa"), escolhida no Aspeto do painel
  // video: o vídeo de fundo da abertura (ligado por defeito; desliga-se em Aspeto)
  var TEMA = { estilo: "montra", video: true, destaque: "#F2C41B", fundo: "#F5F4F1", cantos: "retos", letra: "sans" };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // Junta os valores por defeito a dados gravados por versões anteriores
  function completar(d) {
    if (!d.hero) d.hero = clone(window.DHIMANS_DEFAULT.hero || {});
    var H = window.DHIMANS_DEFAULT.hero || {};
    if (d.hero.video == null) { d.hero.video = H.video || ""; d.hero.poster = H.poster || ""; }
    if (!d.notice) d.notice = { on: false, text: "" };
    d.texts = Object.assign(clone(TEXTOS), d.texts || {});
    d.theme = Object.assign(clone(TEMA), d.theme || {});
    if (d.orders == null) d.orders = false; // pedidos no site: desligados por agora
    var B = window.DHIMANS_DEFAULT.business || {};
    if (d.business.ubereats == null) d.business.ubereats = B.ubereats || "";
    if (d.business.logo == null) d.business.logo = B.logo || "";
    d.categories.forEach(function (c) {
      var o = (window.DHIMANS_DEFAULT.categories || []).find(function (x) { return x.id === c.id; }) || {};
      if (c.desc == null) c.desc = o.desc || "";
      if (c.photo == null) c.photo = "";
      if (!c.focus) c.focus = { x: 50, y: 50 };
    });
    return d;
  }

  function ler(chave) {
    try {
      var s = localStorage.getItem(chave);
      return s ? completar(JSON.parse(s)) : null;
    } catch (e) { return null; }
  }

  function load() {
    return ler(KEY) || completar(clone(window.DHIMANS_DEFAULT));
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false; // normalmente: fotos demasiado grandes para o localStorage
    }
  }

  // Rascunho do modo edição: alterações ainda não publicadas
  function loadDraft() { return ler(KEY_RASCUNHO); }
  function saveDraft(data) {
    try { localStorage.setItem(KEY_RASCUNHO, JSON.stringify(data)); return true; } catch (e) { return false; }
  }
  function clearDraft() { try { localStorage.removeItem(KEY_RASCUNHO); } catch (e) {} }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    clearDraft();
    return completar(clone(window.DHIMANS_DEFAULT));
  }

  function euro(n) {
    return n.toFixed(2).replace(".", ",") + " €";
  }
  function preco(n) {
    return n.toFixed(2).replace(".", ",");
  }

  function toMin(t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; }

  // Estado de abertura: { open, text }
  function status(data, now) {
    now = now || new Date();
    var d = now.getDay(), m = now.getHours() * 60 + now.getMinutes();
    var today = data.hours[d];
    if (data.closedToday) {
      return { open: false, text: "Fechado hoje" };
    }
    if (!today.closed) {
      for (var i = 0; i < today.slots.length; i++) {
        var s = today.slots[i];
        if (m >= toMin(s[0]) && m < toMin(s[1])) return { open: true, text: "Aberto, fecha às " + s[1] };
      }
      for (var j = 0; j < today.slots.length; j++) {
        if (m < toMin(today.slots[j][0])) return { open: false, text: "Fechado, abre hoje às " + today.slots[j][0] };
      }
    }
    for (var k = 1; k <= 7; k++) {
      var nd = data.hours[(d + k) % 7];
      if (!nd.closed && nd.slots.length) {
        var when = k === 1 ? "amanhã" : nd.day.toLowerCase();
        return { open: false, text: "Fechado, abre " + when + " às " + nd.slots[0][0] };
      }
    }
    return { open: false, text: "Fechado" };
  }

  // Converte os ajustes da foto em CSS (usado no site e no modo edição)
  function filtroCSS(f) {
    f = f || {};
    return "brightness(" + (f.brilho || 100) / 100 + ") contrast(" + (f.contraste || 100) / 100 +
      ") saturate(" + (f.saturacao == null ? 1 : f.saturacao / 100) + ") sepia(" + (f.calor || 0) / 100 + ")";
  }

  window.DhimansStore = {
    KEY: KEY, load: load, save: save, reset: reset,
    loadDraft: loadDraft, saveDraft: saveDraft, clearDraft: clearDraft,
    euro: euro, preco: preco, status: status, filtroCSS: filtroCSS, completar: completar
  };
})();
