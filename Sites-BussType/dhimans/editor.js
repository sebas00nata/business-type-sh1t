/* Dhiman's — modo edição.
   O dono abre o próprio site (index.html?editar) e muda textos, fotos, preços e aspeto ali mesmo.
   As alterações ficam num rascunho até carregar em Publicar. */
(function () {
  var site = window.DhimansSite, S = site.S, esc = site.esc;
  var $ = function (id) { return document.getElementById(id); };
  function D() { return site.data; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var rasc = S.loadDraft();
  if (rasc) site.data = rasc;
  var mudancas = rasc ? 1 : 0;
  var historico = [];
  var aPreVer = false;

  document.documentElement.classList.add("modo-editar");

  /* ---------- Barra, folha e aviso ---------- */
  var LAPIS = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  var chrome = document.createElement("div");
  chrome.innerHTML =
    '<div class="ed-barra" role="toolbar" aria-label="Modo edição">' +
      '<span class="ed-titulo">' + LAPIS + '<span id="ed-titulo-txt">A editar o site</span></span>' +
      '<span class="ed-estado" id="ed-estado" role="status"></span>' +
      '<div class="ed-ferr" id="ed-ferr">' +
        '<button type="button" data-acao="aspeto">Aspeto</button>' +
        '<button type="button" data-acao="hoje">Hoje</button>' +
        '<button type="button" data-acao="horario">Horário</button>' +
        '<button type="button" data-acao="mais">Mais</button>' +
      "</div>" +
      '<button type="button" class="ed-txt-btn" data-acao="desfazer" id="ed-desfazer">Desfazer</button>' +
      '<button type="button" class="ed-txt-btn" data-acao="prever" id="ed-prever">Pré-ver</button>' +
      '<button type="button" class="ed-publicar" data-acao="publicar" id="ed-publicar">Publicar</button>' +
    "</div>" +
    '<div class="ed-fundo" id="ed-fundo" hidden></div>' +
    '<section class="ed-folha" id="ed-folha" role="dialog" aria-modal="true" aria-labelledby="ed-folha-t" hidden>' +
      '<div class="ed-folha-cab"><h2 id="ed-folha-t"></h2><button type="button" class="ed-x" id="ed-x" aria-label="Fechar">×</button></div>' +
      '<div class="ed-folha-corpo" id="ed-corpo"></div>' +
    "</section>" +
    '<div class="ed-toast" id="ed-toast" role="status" hidden></div>';
  while (chrome.firstChild) document.body.appendChild(chrome.firstChild);

  var tt;
  function toast(t, ms) {
    $("ed-toast").textContent = t;
    $("ed-toast").hidden = false;
    clearTimeout(tt);
    tt = setTimeout(function () { $("ed-toast").hidden = true; }, ms || 2800);
  }

  function estado() {
    $("ed-estado").textContent = mudancas
      ? (mudancas === 1 ? "1 alteração por publicar" : mudancas + " alterações por publicar")
      : "Tudo publicado";
    $("ed-publicar").disabled = !mudancas;
    $("ed-desfazer").disabled = !historico.length || aPreVer;
  }

  /* ---------- Guardar alterações no rascunho ---------- */
  function guardarHistorico() {
    historico.push(JSON.stringify(D()));
    if (historico.length > 15) historico.shift();
  }
  function registar() {
    mudancas++;
    if (!S.saveDraft(D())) toast("Atenção: o rascunho é grande demais para guardar. Publica para não perderes as alterações.", 4000);
    estado();
  }
  // Muda os dados, guarda o rascunho e volta a desenhar o site
  function alterar(fn, semDesenhar) {
    guardarHistorico();
    fn();
    registar();
    if (!semDesenhar) desenhar();
  }
  // Volta a desenhar sem perder o campo onde o dono estava
  function desenhar() {
    var a = document.activeElement, sel = null;
    if (a && a.dataset) {
      if (a.dataset.ed) sel = '[data-ed="' + a.dataset.ed + '"]';
      else if (a.classList.contains("ed-preco")) sel = '.ed-preco[data-id="' + a.dataset.id + '"][data-col="' + a.dataset.col + '"]';
    }
    site.render();
    if (sel && !$("ed-folha").contains(a)) {
      var n = document.querySelector(sel);
      if (n) n.focus();
    }
  }

  /* ---------- Marcar o que se pode editar ---------- */
  var plano = (function () {
    var d = document.createElement("div");
    d.setAttribute("contenteditable", "plaintext-only");
    return d.contentEditable === "plaintext-only" ? "plaintext-only" : "true";
  })();
  function marcar() {
    document.querySelectorAll("[data-ed]").forEach(function (el) {
      if (aPreVer) { el.removeAttribute("contenteditable"); return; }
      el.setAttribute("contenteditable", plano);
      el.setAttribute("spellcheck", "true");
      el.dataset.vazio = el.dataset.ed === "notice.text" ? "Escreve o aviso do dia" : "Escreve aqui";
    });
    var hb = $("horario-bloco"), es = $("estado");
    [hb, es].forEach(function (el) {
      if (aPreVer) { el.removeAttribute("tabindex"); el.removeAttribute("role"); return; }
      el.tabIndex = 0;
      el.setAttribute("role", "button");
    });
    hb.setAttribute("aria-label", aPreVer ? "" : "Mudar o horário");
    es.setAttribute("aria-label", aPreVer ? "" : "Mudar o estado de hoje");
  }
  site.onRender = marcar;

  /* ---------- Textos: escrever por cima ---------- */
  var OBRIGATORIOS = /^(business\.name|cat:.*:name|item:.*:name)$/;
  var emEdicao = null;
  function setCaminho(path, val) {
    var p = path.split(":");
    if (p[0] === "cat") { var c = D().categories.find(function (x) { return x.id === p[1]; }); if (c) c[p[2]] = val; return; }
    if (p[0] === "item") { var i = D().items.find(function (x) { return x.id === p[1]; }); if (i) i[p[2]] = val; return; }
    var ks = path.split("."), o = D();
    for (var k = 0; k < ks.length - 1; k++) o = o[ks[k]];
    o[ks[ks.length - 1]] = val;
  }

  document.addEventListener("focusin", function (e) {
    var el = e.target.closest && e.target.closest("[data-ed]");
    if (!el || aPreVer) return;
    emEdicao = { el: el, original: site.caminho(el.dataset.ed) || "", mudou: false };
  });
  document.addEventListener("input", function (e) {
    var el = e.target.closest && e.target.closest("[data-ed]");
    if (!el || !emEdicao || emEdicao.el !== el) return;
    if (!emEdicao.mudou) { guardarHistorico(); emEdicao.mudou = true; mudancas++; }
    setCaminho(el.dataset.ed, el.textContent.replace(/\s+/g, " ").trim());
    if (!S.saveDraft(D())) toast("Atenção: o rascunho é grande demais para guardar.");
    estado();
  });
  document.addEventListener("focusout", function (e) {
    var el = e.target.closest && e.target.closest("[data-ed]");
    if (!el || !emEdicao || emEdicao.el !== el) return;
    var path = el.dataset.ed, val = el.textContent.replace(/\s+/g, " ").trim();
    if (!val && OBRIGATORIOS.test(path)) {
      val = emEdicao.original;
      setCaminho(path, val);
      toast("Este texto não pode ficar vazio.");
    }
    el.textContent = val;
    // atualiza as outras partes da página que mostram o mesmo texto
    document.querySelectorAll('[data-ed="' + path + '"]').forEach(function (o) { if (o !== el) o.textContent = val; });
    if (path === "business.address") $("facto-morada").textContent = val;
    if (path === "notice.text") $("aviso").hidden = !D().notice.on;
    if (emEdicao.mudou) S.saveDraft(D());
    emEdicao = null;
  });
  document.addEventListener("keydown", function (e) {
    var el = e.target.closest && e.target.closest("[data-ed]");
    if (el && e.key === "Enter") { e.preventDefault(); el.blur(); }
    if (el && e.key === "Escape" && emEdicao) {
      el.textContent = emEdicao.original;
      setCaminho(el.dataset.ed, emEdicao.original);
      el.blur();
    }
    if (e.key === "Escape" && !$("ed-folha").hidden) fecharFolha();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !el && !e.target.closest("input,textarea")) { e.preventDefault(); desfazer(); }
  });
  document.addEventListener("paste", function (e) {
    var el = e.target.closest && e.target.closest("[data-ed]");
    if (!el || plano === "plaintext-only") return;
    e.preventDefault();
    document.execCommand("insertText", false, (e.clipboardData || window.clipboardData).getData("text"));
  });

  /* ---------- Preços na tabela ---------- */
  function lerPreco(t) {
    t = String(t).replace("€", "").replace(",", ".").trim();
    if (!t) return null;
    var n = parseFloat(t);
    return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
  }
  document.addEventListener("change", function (e) {
    var inp = e.target.closest && e.target.closest(".ed-preco");
    if (!inp) return;
    var it = D().items.find(function (x) { return x.id === inp.dataset.id; });
    var cols = site.colunas(D().items.filter(function (x) { return x.cat === it.cat; }));
    var col = cols[+inp.dataset.col];
    var vi = it.variants.findIndex(function (v) { return site.cabeca(v.label).cabeca === col.cabeca; });
    var p = lerPreco(inp.value);
    if (isNaN(p)) {
      toast("Escreve o preço assim: 7,50");
      inp.value = vi > -1 ? S.preco(it.variants[vi].price) : "";
      return;
    }
    if (p === null && vi > -1 && it.variants.length === 1) {
      toast("Cada prato precisa de pelo menos um preço.");
      inp.value = S.preco(it.variants[vi].price);
      return;
    }
    var estrutura = (p === null) !== (vi === -1);
    alterar(function () {
      if (p === null) it.variants.splice(vi, 1);
      else if (vi === -1) it.variants.push({ label: col.label, price: p });
      else it.variants[vi].price = p;
    }, !estrutura);
    if (!estrutura && p !== null) inp.value = S.preco(p);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.classList && e.target.classList.contains("ed-preco")) e.target.blur();
  });

  /* ---------- Cliques no site ---------- */
  document.addEventListener("click", function (e) {
    if (aPreVer) return;
    var t = e.target;
    if ($("ed-folha").contains(t) || t.closest(".ed-barra")) return;
    var b;
    if ((b = t.closest("[data-foto]"))) { e.preventDefault(); return folhaFoto(b.dataset.foto); }
    if ((b = t.closest("[data-editar-prato]"))) return folhaPrato(b.dataset.editarPrato);
    if ((b = t.closest("[data-novo-prato]"))) return folhaPrato(null, b.dataset.novoPrato);
    if ((b = t.closest("[data-sec]"))) return folhaSecao(b.dataset.sec);
    if (t.closest("[data-nova-sec]")) return novaSecao();
    if (t.closest("#horario-bloco")) return folhaHorario();
    if (t.closest("#estado")) return folhaHoje();
    // dentro de ligações: escrever no texto em vez de navegar
    if (t.closest("[data-ed]") && t.closest("a")) e.preventDefault();
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Enter" || e.key === " ") && (e.target.id === "horario-bloco" || e.target.id === "estado") && !aPreVer) {
      e.preventDefault();
      e.target.click();
    }
  });

  /* ---------- Barra de ferramentas ---------- */
  document.querySelector(".ed-barra").addEventListener("click", function (e) {
    var b = e.target.closest("[data-acao]");
    if (!b) return;
    ({
      aspeto: folhaAspeto, hoje: folhaHoje, horario: folhaHorario, mais: folhaMais,
      desfazer: desfazer, prever: preVer, publicar: publicar
    })[b.dataset.acao]();
  });

  function desfazer() {
    if (!historico.length || aPreVer) return;
    site.data = JSON.parse(historico.pop());
    mudancas = Math.max(historico.length ? 1 : 0, mudancas - 1);
    S.saveDraft(D());
    fecharFolha();
    desenhar();
    estado();
    toast("Alteração desfeita.");
  }

  function preVer() {
    aPreVer = !aPreVer;
    fecharFolha();
    site.editar = !aPreVer;
    document.documentElement.classList.toggle("pre-ver", aPreVer);
    $("ed-prever").textContent = aPreVer ? "Voltar a editar" : "Pré-ver";
    $("ed-titulo-txt").textContent = aPreVer ? "Assim veem os clientes" : "A editar o site";
    site.carrinho.length = 0;
    site.render();
    estado();
    window.scrollTo(0, 0);
  }

  function publicar() {
    if (!mudancas) return;
    if (!S.save(D())) {
      toast("Não foi possível publicar: as fotos ocupam demasiado espaço nesta demo. Usa fotos mais pequenas.", 4500);
      return;
    }
    S.clearDraft();
    mudancas = 0;
    historico = [];
    estado();
    toast("Publicado. Os clientes já veem as alterações.");
  }

  window.addEventListener("beforeunload", function (e) {
    if (mudancas) { e.preventDefault(); e.returnValue = ""; }
  });

  /* ---------- Folha (lateral no computador, de baixo no telemóvel) ---------- */
  var ultimoFoco = null, aoFechar = null;
  function abrirFolha(titulo, html, ligar, fechar) {
    if (!$("ed-folha").hidden) fecharFolha(true);
    ultimoFoco = document.activeElement;
    $("ed-folha-t").textContent = titulo;
    $("ed-corpo").innerHTML = html;
    $("ed-folha").hidden = false;
    $("ed-fundo").hidden = false;
    $("ed-corpo").scrollTop = 0;
    aoFechar = fechar || null;
    if (ligar) ligar($("ed-corpo"));
    $("ed-x").focus();
  }
  function fecharFolha(semFoco) {
    if ($("ed-folha").hidden) return;
    if (aoFechar) { var f = aoFechar; aoFechar = null; f(); }
    $("ed-folha").hidden = true;
    $("ed-fundo").hidden = true;
    $("ed-corpo").innerHTML = "";
    if (!semFoco && ultimoFoco && document.contains(ultimoFoco)) ultimoFoco.focus();
  }
  $("ed-x").addEventListener("click", function () { fecharFolha(); });
  $("ed-fundo").addEventListener("click", function () { fecharFolha(); });

  function interruptor(id, on, rotulo, sub) {
    return '<button type="button" role="switch" class="ed-linha-sw" id="' + id + '" aria-checked="' + !!on + '">' +
      "<span>" + rotulo + (sub ? "<small>" + sub + "</small>" : "") + '</span><span class="ed-sw" aria-hidden="true"></span></button>';
  }
  function ligarInterruptor(raiz, id, fn) {
    var b = raiz.querySelector("#" + id);
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-checked") !== "true";
      b.setAttribute("aria-checked", on);
      fn(on);
    });
  }

  /* ---------- Aspeto ---------- */
  var CORES = [["Amarelo do logótipo", "#F2C41B"], ["Castanho", "#6B4A36"], ["Verde", "#3F5A4C"], ["Azul", "#3B4C6B"], ["Vinho", "#7A2E36"], ["Preto", "#1D1C1A"]];
  var FUNDOS = [["Papel", "#F5F4F1"], ["Branco", "#FFFFFF"], ["Pedra", "#EEEDE9"], ["Areia", "#F3EFE7"]];
  // Os três estilos do site. Escolher um também põe a cor e o fundo que lhe ficam bem (o dono pode mudar a seguir)
  var ESTILOS_SITE = [
    { id: "montra", nome: "Montra", desc: "Quadro de preços amarelo e estore sobre a foto.", destaque: "#F2C41B", fundo: "#F5F4F1", amostra: ["#F2C41B", "#1D1C1A", "#F5F4F1"] },
    { id: "noite", nome: "Noite", desc: "Fundo escuro, foto em grande e talão de preço.", destaque: "#F2C41B", fundo: "#F5F4F1", amostra: ["#16120F", "#F2C41B", "#F7F3EC"] },
    { id: "mesa", nome: "À mesa", desc: "Claro, mosaico de fotos e pizzas à escala.", destaque: "#B8321C", fundo: "#FFFFFF", amostra: ["#FFFFFF", "#B8321C", "#F3F1EC"] }
  ];
  function folhaAspeto() {
    var t = D().theme;
    var estiloAtual = t.estilo || "montra";
    var estilos = '<div class="ed-site-estilos" role="group" aria-label="Estilo do site">' + ESTILOS_SITE.map(function (e) {
      return '<button type="button" class="ed-site-estilo" data-estilo="' + e.id + '" aria-pressed="' + (estiloAtual === e.id) + '">' +
        '<span class="ed-site-amostra" aria-hidden="true">' + e.amostra.map(function (c) { return '<span style="background:' + c + '"></span>'; }).join("") + "</span>" +
        "<strong>" + e.nome + '</strong><span class="ed-site-desc">' + e.desc + "</span></button>";
    }).join("") + "</div>";
    var bolas = function (lista, chave) {
      return lista.map(function (c) {
        return '<button type="button" class="ed-bola" data-k="' + chave + '" data-v="' + c[1] + '" aria-pressed="' + (t[chave].toLowerCase() === c[1].toLowerCase()) +
          '" aria-label="' + c[0] + '" title="' + c[0] + '" style="background:' + c[1] + '"></button>';
      }).join("");
    };
    var seg = function (chave, ops) {
      return '<div class="ed-seg">' + ops.map(function (o) {
        return '<button type="button" data-k="' + chave + '" data-v="' + o[0] + '" aria-pressed="' + (t[chave] === o[0]) + '"' + (o[2] ? ' style="font-family:' + o[2] + '"' : "") + ">" + o[1] + "</button>";
      }).join("") + "</div>";
    };
    abrirFolha("Aspeto",
      '<p class="ed-nota">Muda já no site, por trás desta janela.</p>' +
      '<p class="ed-rotulo">Estilo do site</p>' + estilos +
      interruptor("ed-video", t.video !== false, "Vídeo na abertura", "Pratos em movimento atrás do título. Aparece no site publicado e no Pré-ver; aqui mostra a foto de capa.") +
      '<p class="ed-rotulo">Cor de destaque</p><div class="ed-bolas">' + bolas(CORES, "destaque") +
        '<label class="ed-bola ed-bola-outra" title="Outra cor"><span class="ed-oculto">Outra cor</span><input type="color" id="ed-cor-outra" value="' + t.destaque + '"></label></div>' +
      '<p class="ed-rotulo">Fundo</p><div class="ed-bolas">' + bolas(FUNDOS, "fundo") + "</div>" +
      '<p class="ed-rotulo">Cantos das fotos e botões</p>' + seg("cantos", [["retos", "Retos"], ["suaves", "Suaves"]]) +
      '<p class="ed-rotulo">Tipo de letra</p>' + seg("letra", [["sans", "Sem serifa", '"Schibsted Grotesk",sans-serif'], ["serifa", "Com serifa", '"Source Serif 4",serif']]),
      function (raiz) {
        ligarInterruptor(raiz, "ed-video", function (on) { alterar(function () { D().theme.video = on; }); });
        raiz.addEventListener("click", function (e) {
          var est = e.target.closest("[data-estilo]");
          if (est) {
            var escolhido = ESTILOS_SITE.find(function (x) { return x.id === est.dataset.estilo; });
            alterar(function () {
              D().theme.estilo = escolhido.id;
              D().theme.destaque = escolhido.destaque;
              D().theme.fundo = escolhido.fundo;
            });
            // Marca o estilo escolhido e as cores que ele pôs, sem fechar a janela
            raiz.querySelectorAll("[data-estilo]").forEach(function (x) { x.setAttribute("aria-pressed", x === est); });
            ["destaque", "fundo"].forEach(function (k) {
              raiz.querySelectorAll('[data-k="' + k + '"]').forEach(function (x) {
                x.setAttribute("aria-pressed", x.dataset.v.toLowerCase() === escolhido[k].toLowerCase());
              });
            });
            raiz.querySelector("#ed-cor-outra").value = escolhido.destaque;
            return;
          }
          var b = e.target.closest("[data-k]");
          if (!b) return;
          alterar(function () { D().theme[b.dataset.k] = b.dataset.v; });
          raiz.querySelectorAll('[data-k="' + b.dataset.k + '"]').forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        });
        raiz.querySelector("#ed-cor-outra").addEventListener("change", function (e) {
          var v = e.target.value;
          alterar(function () { D().theme.destaque = v; });
          raiz.querySelectorAll('[data-k="destaque"]').forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        });
      });
  }

  /* ---------- Hoje ---------- */
  function folhaHoje() {
    var esg = D().items.filter(function (i) { return !i.available; });
    abrirFolha("Hoje",
      interruptor("ed-fechado", D().closedToday, "Fechado hoje", "O site mostra “Fechado hoje” no topo.") +
      interruptor("ed-aviso", D().notice.on, "Aviso no topo do site", "Ex.: “Hoje fechamos às 21h”. Escreve o texto na barra do aviso.") +
      '<p class="ed-rotulo">Esgotado hoje</p>' +
      (esg.length
        ? '<p class="ed-nota">' + esg.map(function (i) { return esc(i.name); }).join(", ") + '</p><button type="button" class="ed-btn ed-btn-linha" id="ed-repor-esg">Voltar a ter tudo disponível</button>'
        : '<p class="ed-nota">Nada esgotado. Marca um prato como esgotado em “Opções”, ao lado do nome, na ementa.</p>'),
      function (raiz) {
        ligarInterruptor(raiz, "ed-fechado", function (on) { alterar(function () { D().closedToday = on; }); });
        ligarInterruptor(raiz, "ed-aviso", function (on) {
          alterar(function () { D().notice.on = on; });
          if (on) {
            fecharFolha(true);
            window.scrollTo(0, 0);
            var a = $("aviso");
            a.focus();
          }
        });
        var r = raiz.querySelector("#ed-repor-esg");
        if (r) r.addEventListener("click", function () {
          alterar(function () { D().items.forEach(function (i) { i.available = true; }); });
          folhaHoje();
        });
      });
  }

  /* ---------- Horário ---------- */
  function folhaHorario() {
    var html = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var h = D().hours[d];
      var turnos = [0, 1].map(function (t) {
        var s = h.slots[t] || ["", ""];
        return '<div class="ed-turno"><input type="time" data-d="' + d + '" data-p="' + (t * 2) + '" value="' + s[0] + '" aria-label="' + h.day + ", turno " + (t + 1) + ', abre"' + (h.closed ? " disabled" : "") + ">" +
          '<span>às</span><input type="time" data-d="' + d + '" data-p="' + (t * 2 + 1) + '" value="' + s[1] + '" aria-label="' + h.day + ", turno " + (t + 1) + ', fecha"' + (h.closed ? " disabled" : "") + "></div>";
      }).join("");
      return '<div class="ed-dia">' + interruptor("ed-dia-" + d, !h.closed, h.day) + turnos + "</div>";
    }).join("");
    abrirFolha("Horário", html + '<p class="ed-nota">Deixa o segundo turno vazio se nesse dia só abrem uma vez.</p>', function (raiz) {
      [0, 1, 2, 3, 4, 5, 6].forEach(function (d) {
        ligarInterruptor(raiz, "ed-dia-" + d, function (on) {
          alterar(function () {
            var h = D().hours[d];
            h.closed = !on;
            if (on && !h.slots.length) h.slots = [["11:00", "15:00"], ["18:00", "22:30"]];
          });
          folhaHorario();
        });
      });
      raiz.addEventListener("change", function (e) {
        var d = e.target.dataset.d;
        if (d == null) return;
        var v = [].map.call(raiz.querySelectorAll('input[type=time][data-d="' + d + '"]'), function (i) { return i.value; });
        alterar(function () {
          D().hours[+d].slots = [[v[0], v[1]], [v[2], v[3]]].filter(function (s) { return s[0] && s[1]; });
        });
      });
    });
  }

  /* ---------- Mais: contactos e dados ---------- */
  function folhaMais() {
    var B = D().business;
    var campo = function (k, rotulo, extra) {
      return '<label class="ed-campo">' + rotulo + '<input name="' + k + '" value="' + esc(B[k] || "") + '"' + (extra || "") + "></label>";
    };
    abrirFolha("Mais",
      '<form id="ed-contactos">' +
        '<p class="ed-rotulo">Contactos</p>' +
        campo("phoneDisplay", "Telefone (como aparece)", ' inputmode="tel"') +
        campo("ubereats", "Ligação da Uber Eats (botão “Pedir já”)") +
        campo("whatsapp", "WhatsApp (com 351)", ' inputmode="tel"') +
        campo("maps", "Ligação do Google Maps") +
        campo("instagram", "Instagram (ligação)") +
        campo("facebook", "Facebook (ligação)") +
        '<div class="ed-2col">' + campo("rating", "Nota no Google") + campo("reviews", "Nº de avaliações", ' inputmode="numeric"') + "</div>" +
        '<button type="submit" class="ed-btn">Guardar contactos</button>' +
      "</form>" +
      '<p class="ed-rotulo">Dados</p>' +
      '<div class="ed-acoes"><button type="button" class="ed-btn ed-btn-linha" id="ed-exportar">Exportar cópia</button>' +
      '<button type="button" class="ed-btn ed-btn-perigo" id="ed-repor">Repor o original</button></div>' +
      '<p class="ed-rotulo">Sessão</p>' +
      '<div class="ed-acoes"><a class="ed-btn ed-btn-linha" href="index.html">Sair do modo edição</a>' +
      '<button type="button" class="ed-btn ed-btn-linha" id="ed-sair">Terminar sessão</button></div>' +
      '<p class="ed-nota">A morada e os outros textos mudam-se tocando neles no site.</p>',
      function (raiz) {
        raiz.querySelector("#ed-contactos").addEventListener("submit", function (e) {
          e.preventDefault();
          var f = e.target;
          alterar(function () {
            var digitos = f.phoneDisplay.value.replace(/\D/g, "");
            B.phoneDisplay = f.phoneDisplay.value.trim();
            B.phone = digitos.length === 9 ? "+351" + digitos : "+" + digitos;
            B.whatsapp = f.whatsapp.value.replace(/\D/g, "");
            B.ubereats = f.ubereats.value.trim();
            B.maps = f.maps.value.trim();
            B.instagram = f.instagram.value.trim();
            B.facebook = f.facebook.value.trim();
            B.rating = f.rating.value.trim();
            B.reviews = f.reviews.value.trim();
          });
          toast("Contactos guardados no rascunho.");
        });
        raiz.querySelector("#ed-exportar").addEventListener("click", function () {
          var blob = new Blob(["window.DHIMANS_DEFAULT = " + JSON.stringify(D(), null, 1) + ";\n"], { type: "text/javascript" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "menu-data.js";
          a.click();
        });
        raiz.querySelector("#ed-repor").addEventListener("click", function () {
          if (!confirm("Repor o site original? Perdes todas as alterações, publicadas ou não.")) return;
          site.data = S.reset();
          mudancas = 0;
          historico = [];
          fecharFolha();
          desenhar();
          estado();
          toast("Site original reposto.");
        });
        raiz.querySelector("#ed-sair").addEventListener("click", function () {
          try { sessionStorage.removeItem("dh-painel"); } catch (e) {}
          location.href = "painel/index.html";
        });
      });
  }

  /* ---------- Secções ---------- */
  function novaSecao() {
    var id = "sec-" + Date.now();
    alterar(function () {
      D().categories.push({ id: id, name: "Nova secção", desc: "", photo: "", focus: { x: 50, y: 50 } });
    });
    var h = document.querySelector('[data-ed="cat:' + id + ':name"]');
    if (h) {
      h.scrollIntoView({ block: "center" });
      h.focus();
      document.getSelection().selectAllChildren(h);
    }
    toast("Secção criada. Escreve o nome por cima.");
  }
  function folhaSecao(id) {
    var cats = D().categories, i = cats.findIndex(function (c) { return c.id === id; }), c = cats[i];
    var n = D().items.filter(function (x) { return x.cat === id; }).length;
    abrirFolha("Secção: " + c.name,
      '<p class="ed-nota">O nome e a descrição mudam-se escrevendo por cima, no site.</p>' +
      '<div class="ed-acoes">' +
        '<button type="button" class="ed-btn ed-btn-linha" id="ed-sobe"' + (i === 0 ? " disabled" : "") + ">Mover para cima</button>" +
        '<button type="button" class="ed-btn ed-btn-linha" id="ed-desce"' + (i === cats.length - 1 ? " disabled" : "") + ">Mover para baixo</button>" +
      "</div>" +
      '<button type="button" class="ed-btn ed-btn-linha" id="ed-sec-foto">' + (c.photo ? "Trocar foto da secção" : "Adicionar foto da secção") + "</button>" +
      '<button type="button" class="ed-btn ed-btn-perigo" id="ed-sec-apagar">Apagar secção' + (n ? " e os seus " + n + " pratos" : "") + "</button>",
      function (raiz) {
        var mover = function (d) {
          alterar(function () { var x = cats.splice(i, 1)[0]; cats.splice(i + d, 0, x); });
          folhaSecao(id);
          var s = $("c-" + id);
          if (s) s.scrollIntoView({ block: "start" });
        };
        raiz.querySelector("#ed-sobe").addEventListener("click", function () { mover(-1); });
        raiz.querySelector("#ed-desce").addEventListener("click", function () { mover(1); });
        raiz.querySelector("#ed-sec-foto").addEventListener("click", function () { folhaFoto("cat:" + id); });
        raiz.querySelector("#ed-sec-apagar").addEventListener("click", function () {
          if (!confirm("Apagar a secção “" + c.name + "”" + (n ? " e os seus " + n + " pratos" : "") + "?")) return;
          alterar(function () {
            D().categories = cats.filter(function (x) { return x.id !== id; });
            D().items = D().items.filter(function (x) { return x.cat !== id; });
          });
          fecharFolha(true);
          toast("Secção apagada. Podes desfazer.");
        });
      });
  }

  /* ---------- Prato ---------- */
  function folhaPrato(id, catNova) {
    var it = id ? D().items.find(function (x) { return x.id === id; }) : null;
    var cat = it ? it.cat : catNova;
    var irmaos = D().items.filter(function (x) { return x.cat === cat; });
    var base = it ? clone(it) : {
      name: "", desc: "", cat: cat, tag: "", veg: false, available: true, photo: "",
      variants: site.colunas(irmaos).map(function (k) { return { label: k.label, price: 0 }; })
    };
    var linhaVar = function (v) {
      return '<div class="ed-var"><input aria-label="Tamanho ou opção" placeholder="Ex.: Média 30 cm" value="' + esc(v.label) + '">' +
        '<input aria-label="Preço em euros" inputmode="decimal" placeholder="0,00" value="' + (v.price ? S.preco(v.price) : "") + '">' +
        '<button type="button" class="ed-rm" aria-label="Tirar esta opção">−</button></div>';
    };
    var thumb = base.photo ? '<img src="' + base.photo + '" alt="">' : "";
    abrirFolha(it ? it.name : "Prato novo",
      '<form id="ed-prato">' +
        (it ? '<div class="ed-foto-linha"><span class="ed-thumb">' + thumb + "</span>" +
          '<button type="button" class="ed-btn ed-btn-linha" id="ed-prato-foto">' + (base.photo ? "Trocar ou ajustar foto" : "Adicionar foto") + "</button></div>" : "") +
        '<label class="ed-campo">Nome<input name="name" required value="' + esc(base.name) + '"></label>' +
        '<label class="ed-campo">Ingredientes ou descrição<textarea name="desc" rows="2">' + esc(base.desc) + "</textarea></label>" +
        '<label class="ed-campo">Secção<select name="cat">' + D().categories.map(function (c) {
          return '<option value="' + c.id + '"' + (c.id === base.cat ? " selected" : "") + ">" + esc(c.name) + "</option>";
        }).join("") + "</select></label>" +
        '<p class="ed-rotulo">Tamanhos e preços</p><div id="ed-vars">' + base.variants.map(linhaVar).join("") + "</div>" +
        '<button type="button" class="ed-btn ed-btn-linha" id="ed-add-var">+ Tamanho ou opção</button>' +
        '<label class="ed-campo">Etiqueta (opcional)<input name="tag" id="ed-tag" value="' + esc(base.tag || "") + '" placeholder="Ex.: Da casa"></label>' +
        '<div class="ed-chips">' + ["Da casa", "Novo", "Picante q.b."].map(function (t) { return '<button type="button" data-tag="' + t + '">' + t + "</button>"; }).join("") + "</div>" +
        '<p class="ed-nota">Os pratos com etiqueta aparecem em “' + esc(D().texts.casaTitulo) + '”, no topo (até 4).</p>' +
        interruptor("ed-veg", base.veg, "Vegetariano") +
        interruptor("ed-esg", !base.available, "Esgotado hoje") +
        '<div class="ed-acoes">' + (it ? '<button type="button" class="ed-btn ed-btn-perigo" id="ed-apagar">Apagar</button>' : "") +
        '<button type="submit" class="ed-btn">' + (it ? "Feito" : "Juntar à ementa") + "</button></div>" +
      "</form>",
      function (raiz) {
        var veg = base.veg, esg = !base.available;
        ligarInterruptor(raiz, "ed-veg", function (on) { veg = on; });
        ligarInterruptor(raiz, "ed-esg", function (on) { esg = on; });
        raiz.querySelector("#ed-add-var").addEventListener("click", function () {
          raiz.querySelector("#ed-vars").insertAdjacentHTML("beforeend", linhaVar({ label: "", price: 0 }));
        });
        raiz.querySelector("#ed-vars").addEventListener("click", function (e) {
          if (e.target.classList.contains("ed-rm")) e.target.parentNode.remove();
        });
        raiz.querySelector(".ed-chips").addEventListener("click", function (e) {
          var b = e.target.closest("[data-tag]");
          if (b) raiz.querySelector("#ed-tag").value = b.dataset.tag;
        });
        var bf = raiz.querySelector("#ed-prato-foto");
        if (bf) bf.addEventListener("click", function () { folhaFoto("item:" + id); });
        var ba = raiz.querySelector("#ed-apagar");
        if (ba) ba.addEventListener("click", function () {
          if (!confirm("Apagar “" + it.name + "” da ementa?")) return;
          alterar(function () { D().items = D().items.filter(function (x) { return x.id !== id; }); });
          fecharFolha(true);
          toast("Prato apagado. Podes desfazer.");
        });
        raiz.querySelector("#ed-prato").addEventListener("submit", function (e) {
          e.preventDefault();
          var f = e.target, erro = "";
          var vars = [].map.call(raiz.querySelectorAll(".ed-var"), function (r) {
            var i = r.querySelectorAll("input"), p = lerPreco(i[1].value);
            if (p === null || isNaN(p)) erro = "Falta um preço válido (ex.: 7,50).";
            return { label: i[0].value.trim(), price: p };
          });
          if (!vars.length) erro = "Junta pelo menos um preço.";
          if (erro) { toast(erro); return; }
          alterar(function () {
            var alvo = it ? D().items.find(function (x) { return x.id === id; }) : null;
            if (!alvo) {
              alvo = { id: f.cat.value + "-" + Date.now(), photo: "", focus: { x: 50, y: 50 } };
              D().items.push(alvo);
            }
            alvo.name = f.name.value.trim();
            alvo.desc = f.desc.value.trim();
            alvo.cat = f.cat.value;
            alvo.tag = f.tag.value.trim();
            alvo.veg = veg;
            alvo.available = !esg;
            alvo.variants = vars;
          });
          fecharFolha(true);
          toast(it ? "Prato atualizado." : "Prato juntado à ementa.");
        });
      });
  }

  /* ---------- Fotos ---------- */
  function fotoDe(alvo) {
    var p = alvo.split(":");
    if (p[0] === "logo") {
      var B = D().business;
      return {
        nome: "Logótipo", max: 500, filtros: false, semFoco: true,
        get src() { return B.logo || ""; }, set src(v) { B.logo = v; },
        get focus() { return { x: 50, y: 50 }; }, set focus(v) {}
      };
    }
    if (p[0] === "capa") {
      var h = D().hero = D().hero || {};
      return {
        nome: "Foto de capa", max: 1800, filtros: true,
        get src() { return h.image || ""; }, set src(v) { h.image = v; },
        get focus() { return h.focus || { x: 50, y: 45 }; }, set focus(v) { h.focus = v; },
        get filtro() { return h.filter || { brilho: 100, contraste: 100, saturacao: 100, calor: 0 }; }, set filtro(v) { h.filter = v; }
      };
    }
    var o = p[0] === "cat"
      ? D().categories.find(function (x) { return x.id === p[1]; })
      : D().items.find(function (x) { return x.id === p[1]; });
    return {
      nome: (p[0] === "cat" ? "Foto da secção " : "Foto de ") + o.name, max: 1000, filtros: false,
      get src() { return o.photo || ""; }, set src(v) { o.photo = v; },
      get focus() { return o.focus || { x: 50, y: 50 }; }, set focus(v) { o.focus = v; }
    };
  }

  var ESTILOS = [
    { nome: "Original", f: { brilho: 100, contraste: 100, saturacao: 100, calor: 0 } },
    { nome: "Quente", f: { brilho: 103, contraste: 104, saturacao: 110, calor: 14 } },
    { nome: "Suave", f: { brilho: 106, contraste: 94, saturacao: 92, calor: 4 } },
    { nome: "Viva", f: { brilho: 102, contraste: 110, saturacao: 125, calor: 0 } },
    { nome: "Preto e branco", f: { brilho: 100, contraste: 115, saturacao: 0, calor: 0 } }
  ];
  var REGS = [
    { k: "brilho", nome: "Brilho", min: 70, max: 130 },
    { k: "contraste", nome: "Contraste", min: 80, max: 130 },
    { k: "saturacao", nome: "Cor", min: 0, max: 150 },
    { k: "calor", nome: "Tom quente", min: 0, max: 40 }
  ];

  function folhaFoto(alvo) {
    var F = fotoDe(alvo), tem = !!F.src;
    var escolher = '<label class="ed-btn' + (tem ? " ed-btn-linha" : "") + '">' + (tem ? "Trocar foto" : "Escolher foto") +
      '<input type="file" accept="image/*" id="ed-ficheiro" hidden></label>';
    var corpo = !tem
      ? '<label class="ed-foto-vazia"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.2"/></svg>' +
        "<strong>Tirar foto ou escolher da galeria</strong><span>No computador, escolhe um ficheiro.</span>" +
        '<input type="file" accept="image/*" id="ed-ficheiro" hidden></label>'
      : (F.semFoco
          ? '<div class="ed-foco ed-foco-simples"><img src="' + F.src + '" alt="Logótipo atual"></div>'
          : '<div class="ed-foco" id="ed-foco"><img alt="Foto completa"><span class="ed-alvo"></span></div>' +
            '<p class="ed-nota">Toca no que é mais importante na foto. Fica sempre visível no site.</p>') +
        (F.filtros
          ? '<p class="ed-rotulo">Estilo</p><div class="ed-estilos">' + ESTILOS.map(function (e, i) {
              return '<button type="button" data-e="' + i + '"><span><img src="' + F.src + '" alt="" style="filter:' + S.filtroCSS(e.f) + '"></span>' + e.nome + "</button>";
            }).join("") + "</div>" +
            '<p class="ed-rotulo">Ajustes</p>' + REGS.map(function (r) {
              var v = F.filtro[r.k] == null ? (r.k === "saturacao" ? 100 : 0) : F.filtro[r.k];
              return '<label class="ed-reg"><span>' + r.nome + '</span><input type="range" min="' + r.min + '" max="' + r.max + '" value="' + v + '" data-k="' + r.k + '"><output>' + v + "</output></label>";
            }).join("")
          : "") +
        '<div class="ed-acoes">' + escolher + '<button type="button" class="ed-btn ed-btn-perigo" id="ed-remover">Remover</button></div>' +
        '<button type="button" class="ed-btn" id="ed-feito">Feito</button>';

    var guardou = false;
    function umaVez() { if (!guardou) { guardarHistorico(); guardou = true; } }
    var agendado = false;
    function desenharDepois() {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(function () { agendado = false; site.render(); });
    }

    abrirFolha(F.nome, corpo, function (raiz) {
      var inp = raiz.querySelector("#ed-ficheiro");
      inp.addEventListener("change", function (e) {
        var file = e.target.files[0];
        if (!file) return;
        toast("A preparar a foto…");
        lerFoto(file, F.max, function (url, an) {
          alterar(function () {
            F.src = url;
            F.focus = { x: an.x, y: an.y };
            if (F.filtros) F.filtro = autoFiltro(an.lum);
          });
          toast("Foto enquadrada automaticamente. Ajusta se quiseres.");
          folhaFoto(alvo);
        });
      });
      if (!tem) return;
      if (!F.semFoco) ligarFoco(raiz.querySelector("#ed-foco"), F.src, function () { return F.focus; }, function (f) {
        umaVez();
        F.focus = f;
        desenharDepois();
      });
      raiz.querySelectorAll(".ed-estilos img, .ed-foco img").forEach(function (i) {
        if (i.closest(".ed-estilos")) i.style.objectPosition = F.focus.x + "% " + F.focus.y + "%";
      });
      var est = raiz.querySelector(".ed-estilos");
      if (est) est.addEventListener("click", function (e) {
        var b = e.target.closest("[data-e]");
        if (!b) return;
        umaVez();
        F.filtro = clone(ESTILOS[+b.dataset.e].f);
        raiz.querySelectorAll(".ed-reg input").forEach(function (r) { r.value = F.filtro[r.dataset.k]; r.nextElementSibling.value = r.value; });
        site.render();
      });
      raiz.querySelectorAll(".ed-reg input").forEach(function (r) {
        r.addEventListener("input", function () {
          umaVez();
          var f = clone(F.filtro);
          f[r.dataset.k] = +r.value;
          F.filtro = f;
          r.nextElementSibling.value = r.value;
          desenharDepois();
        });
      });
      raiz.querySelector("#ed-remover").addEventListener("click", function () {
        if (!confirm("Remover esta foto?")) return;
        alterar(function () { F.src = ""; });
        fecharFolha(true);
      });
      raiz.querySelector("#ed-feito").addEventListener("click", function () { fecharFolha(); });
    }, function () {
      if (guardou) registar();
    });
  }

  function autoFiltro(lum) {
    return { brilho: lum < .3 ? 112 : lum > .72 ? 94 : 100, contraste: 106, saturacao: 105, calor: 6 };
  }

  // Reduz a foto e calcula onde está o assunto (zona com mais cor e detalhe) e a luminosidade média
  function lerFoto(file, maxLado, cb) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var k = Math.min(1, maxLado / Math.max(im.width, im.height));
      var c = document.createElement("canvas");
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      var dataUrl = c.toDataURL("image/jpeg", 0.82);
      URL.revokeObjectURL(url);
      cb(dataUrl, analisar(c));
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast("Não foi possível abrir esta imagem. Experimenta outra."); };
    im.src = url;
  }
  function analisar(src) {
    var N = 48, c = document.createElement("canvas");
    c.width = N; c.height = N;
    var g = c.getContext("2d");
    g.drawImage(src, 0, 0, N, N);
    var d = g.getImageData(0, 0, N, N).data, L = new Float32Array(N * N), Sa = new Float32Array(N * N), soma = 0;
    for (var i = 0; i < N * N; i++) {
      var r = d[i * 4] / 255, gg = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      L[i] = .2126 * r + .7152 * gg + .0722 * b;
      Sa[i] = mx ? (mx - mn) / mx : 0;
      soma += L[i];
    }
    var wx = 0, wy = 0, wt = 0;
    for (var y = 1; y < N - 1; y++) for (var x = 1; x < N - 1; x++) {
      var j = y * N + x;
      var borda = Math.abs(L[j + 1] - L[j - 1]) + Math.abs(L[j + N] - L[j - N]);
      var w = Math.pow(Sa[j] * .6 + borda * 1.4, 2);
      wx += w * x; wy += w * y; wt += w;
    }
    var fx = wt ? wx / wt / N * 100 : 50, fy = wt ? wy / wt / N * 100 : 45;
    return { x: Math.round(fx * .75 + 50 * .25), y: Math.round(fy * .75 + 45 * .25), lum: soma / (N * N) };
  }
  // Área onde se toca para escolher o ponto principal da foto
  function ligarFoco(caixa, url, get, set) {
    var im = caixa.querySelector("img"), alvo = caixa.querySelector(".ed-alvo");
    im.src = url;
    function caixaImg() {
      var r = im.getBoundingClientRect(), ir = im.naturalWidth / im.naturalHeight, er = r.width / r.height;
      var w = ir > er ? r.width : r.height * ir, h = ir > er ? r.width / ir : r.height;
      return { l: r.left + (r.width - w) / 2, t: r.top + (r.height - h) / 2, w: w, h: h, ox: (r.width - w) / 2, oy: (r.height - h) / 2 };
    }
    function pintar() {
      if (!im.naturalWidth) return;
      var b = caixaImg(), f = get();
      alvo.style.left = (b.ox + b.w * f.x / 100) + "px";
      alvo.style.top = (b.oy + b.h * f.y / 100) + "px";
    }
    function mover(ev) {
      var b = caixaImg();
      var x = Math.max(0, Math.min(100, (ev.clientX - b.l) / b.w * 100));
      var y = Math.max(0, Math.min(100, (ev.clientY - b.t) / b.h * 100));
      set({ x: Math.round(x), y: Math.round(y) });
      pintar();
    }
    im.onload = pintar;
    pintar();
    caixa.onpointerdown = function (ev) { caixa.setPointerCapture(ev.pointerId); mover(ev); caixa.onpointermove = mover; };
    caixa.onpointerup = caixa.onpointercancel = function () { caixa.onpointermove = null; };
  }

  /* ---------- Arranque ---------- */
  site.render();
  estado();
  if (rasc) toast("Recuperámos alterações que ainda não publicaste.", 3500);
  else {
    var visto = false;
    try { visto = sessionStorage.getItem("dh-dica") === "1"; sessionStorage.setItem("dh-dica", "1"); } catch (e) {}
    if (!visto) toast("Toca em qualquer texto, foto ou preço para o mudar. Nada fica público até carregares em Publicar.", 5000);
  }
})();
