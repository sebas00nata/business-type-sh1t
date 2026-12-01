/* Dhiman's — site público.
   Desenha tudo a partir dos dados (data/store.js). Com ?editar e sessão do painel,
   carrega também o modo edição (editor.js), que muda os mesmos dados e volta a desenhar. */
(function () {
  var S = window.DhimansStore;
  var $ = function (id) { return document.getElementById(id); };
  var site = window.DhimansSite = {
    S: S, data: S.load(), editar: false, carrinho: [],
    render: render, onRender: null, esc: esc, colunas: colunas, cabeca: cabeca, nomeCompleto: nomeCompleto
  };
  function D() { return site.data; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function caminho(path) {
    var p = path.split(":");
    if (p[0] === "cat") { var c = D().categories.find(function (x) { return x.id === p[1]; }); return c ? c[p[2]] : ""; }
    if (p[0] === "item") { var i = D().items.find(function (x) { return x.id === p[1]; }); return i ? i[p[2]] : ""; }
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, D());
  }
  site.caminho = caminho;

  /* ---------- Aspeto escolhido pelo dono ---------- */
  var LETRAS = {
    sans: '"Schibsted Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif',
    serifa: '"Source Serif 4", Georgia, "Times New Roman", serif'
  };
  // Títulos: letra condensada de letreiro com "sem serifa"; a própria serifa com "com serifa"
  var TITULOS = {
    sans: { letra: '"Big Shoulders Display", "Arial Narrow", sans-serif', peso: 800, escala: 1 },
    serifa: { letra: '"Source Serif 4", Georgia, serif', peso: 600, escala: 0.68 }
  };
  // Luminância relativa (WCAG) de uma cor #RRGGBB
  function luminancia(hex) {
    var h = (hex || "").replace("#", "");
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    return [0, 2, 4].reduce(function (soma, i, k) {
      var v = parseInt(h.substr(i, 2), 16) / 255;
      v = v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      return soma + v * [0.2126, 0.7152, 0.0722][k];
    }, 0) || 0;
  }
  function contraste(a, b) {
    var x = luminancia(a), y = luminancia(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  // Escurece uma cor (mistura com preto) até ter contraste de texto (4,5:1) com o fundo
  function escurecer(hex, fundo) {
    var h = hex.replace("#", ""), f = 1;
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    var rgb = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    var cor = hex;
    while (contraste(cor, fundo) < 4.5 && f > 0.1) {
      f -= 0.05;
      cor = "#" + rgb.map(function (v) { return ("0" + Math.round(v * f).toString(16)).slice(-2); }).join("");
    }
    return cor;
  }

  // Estilos do site (escolhidos no Aspeto): a composição muda em estilos.css via <html data-estilo>
  var ESTILOS = ["montra", "noite", "mesa"];
  // "À mesa" usa outra letra nos títulos: carrega-se só quando o estilo é escolhido
  var TITULO_MESA = { letra: '"Bricolage Grotesque", "Arial Narrow", sans-serif', peso: 800, escala: 0.94 };
  function carregarLetraMesa() {
    if (document.getElementById("letra-mesa")) return;
    var l = document.createElement("link");
    l.id = "letra-mesa";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,600..800&display=swap";
    document.head.appendChild(l);
  }

  function tema() {
    var t = D().theme, r = document.documentElement.style;
    var estilo = ESTILOS.indexOf(t.estilo) >= 0 ? t.estilo : "montra";
    document.documentElement.dataset.estilo = estilo;
    var ti = TITULOS[t.letra] || TITULOS.sans;
    if (estilo === "mesa" && t.letra !== "serifa") { ti = TITULO_MESA; carregarLetraMesa(); }
    r.setProperty("--destaque", t.destaque);
    // Texto por cima do destaque: o que tiver mais contraste (escuro em amarelo, branco em castanho)
    r.setProperty("--destaque-texto", contraste(t.destaque, "#FFFFFF") >= contraste(t.destaque, "#1D1C1A") ? "#FFFFFF" : "#1D1C1A");
    r.setProperty("--destaque-tinta", escurecer(t.destaque, t.fundo));
    // Hover: escurece um pouco as cores claras (amarelo) e clareia as escuras (castanho, preto)
    r.setProperty("--destaque-hover", luminancia(t.destaque) > 0.3 ? "brightness(.94)" : "brightness(1.15)");
    r.setProperty("--fundo", t.fundo);
    r.setProperty("--raio", t.cantos === "suaves" ? "10px" : "2px");
    r.setProperty("--letra", LETRAS[t.letra] || LETRAS.sans);
    r.setProperty("--titulo", ti.letra);
    r.setProperty("--titulo-peso", ti.peso);
    r.setProperty("--titulo-escala", ti.escala);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = estilo === "noite" ? "#16120F" : t.fundo;
  }

  /* ---------- Textos editáveis (data-ed) ---------- */
  function textos() {
    document.querySelectorAll("[data-ed]").forEach(function (el) {
      if (el === document.activeElement) return; // não mexer no texto que o dono está a escrever
      var v = caminho(el.dataset.ed);
      el.textContent = v == null ? "" : v;
    });
    var n = D().notice;
    $("aviso").hidden = !(n && n.on && (n.text || site.editar));
  }

  /* ---------- Cabeçalho, estado, contactos ---------- */
  var DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function horasDoDia(h) {
    return h.closed || !h.slots.length ? "Fechado" : h.slots.map(function (s) { return s[0] + "–" + s[1]; }).join(" e ");
  }
  function cabecalho() {
    var B = D().business, st = S.status(D());
    var e = $("estado");
    e.textContent = st.text;
    e.classList.toggle("aberto", st.open);
    // O mesmo estado, em ponto grande na abertura (só aparece no estilo "Noite")
    $("estado-abertura").textContent = st.text;
    $("estado-abertura").classList.toggle("aberto", st.open);
    $("tel-topo").href = $("tel-abertura").href = "tel:" + B.phone;
    $("tel-topo").textContent = B.phoneDisplay;
    $("tel-abertura").textContent = "Ou liga " + B.phoneDisplay;
    ["pedir-topo", "pedir-abertura"].forEach(function (id) {
      $(id).href = B.ubereats || "#";
      $(id).hidden = !B.ubereats;
    });
    var hoje = new Date().getDay();
    $("facto-dia").textContent = "Hoje, " + DIAS[hoje];
    $("facto-horas").textContent = D().closedToday ? "Fechado hoje" : horasDoDia(D().hours[hoje]);
    $("facto-morada").textContent = B.address;
    $("facto-google").textContent = B.rating + " em " + B.reviews + " avaliações";
    $("maps").href = B.maps;
    $("insta").href = B.instagram;
    $("face").href = B.facebook;
    $("insta").hidden = !B.instagram;
    $("face").hidden = !B.facebook;
    document.title = (B.full || B.name) + " | " + (B.area || "");
  }

  /* ---------- Fotos ---------- */
  function img(src, focus, filtro, alt, cls) {
    return '<img class="' + cls + '" src="' + src + '" alt="' + esc(alt) + '" loading="lazy" decoding="async" style="object-position:' +
      (focus ? focus.x + "% " + focus.y + "%" : "50% 50%") + (filtro ? ";filter:" + filtro : "") + '">';
  }
  // No modo edição cada foto (ou o espaço para ela) é um botão
  function fotoEditavel(alvo, conteudo, rotulo, cls) {
    return '<button type="button" class="ed-foto ' + (cls || "") + '" data-foto="' + alvo + '">' + conteudo +
      '<span class="ed-foto-rotulo">' + rotulo + "</span></button>";
  }

  function logo() {
    var B = D().business, tem = !!B.logo;
    var foto = tem ? '<img class="logo-img" src="' + B.logo + '" alt="" decoding="async">' : "";
    $("logo").hidden = !tem && !site.editar;
    $("logo").innerHTML = site.editar ? fotoEditavel("logo", foto, tem ? "Trocar" : "Logótipo", tem ? "ed-logo" : "vazia ed-logo") : foto;
  }

  function capa() {
    var h = D().hero || {}, tem = !!h.image;
    $("abertura-grid").classList.toggle("sem-capa", !tem && !site.editar);
    $("capa").hidden = !tem && !site.editar;
    // A capa é a primeira coisa que se vê: carrega logo, sem esperar pelo scroll
    var foto = tem ? img(h.image, h.focus, S.filtroCSS(h.filter), "Foto do restaurante", "capa-img")
      .replace('loading="lazy"', 'loading="eager" fetchpriority="high"') : "";
    // Vídeo de fundo: na Montra e na Noite ocupa a abertura toda; no À mesa entra no lugar da foto de capa.
    // Fora do modo edição, ligado em Aspeto e com um vídeo nos dados.
    var estilo = document.documentElement.dataset.estilo;
    var comVideo = !site.editar && D().theme.video !== false && !!h.video;
    var noFundo = comVideo && estilo !== "mesa";
    document.documentElement.classList.toggle("com-video", noFundo);
    $("abertura-video").hidden = !noFundo;
    $("abertura-video").innerHTML = noFundo ? videoTag(h, "fundo-video") + (estilo === "noite" ? talao() : "") : "";
    $("capa").innerHTML = site.editar
      ? fotoEditavel("capa", foto, tem ? "Trocar foto de capa" : "Adicionar foto de capa", tem ? "" : "vazia")
      : (comVideo && estilo === "mesa" ? videoTag(h, "capa-video") : foto + talao());
    tocarVideos();
    mosaico();
  }

  // Sem som e em ciclo; com "reduzir movimento" não arranca e fica a imagem fixa (poster)
  function reduzirMovimento() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function videoTag(h, cls) {
    return '<video class="' + cls + '" src="' + esc(h.video) + '"' + (h.poster ? ' poster="' + esc(h.poster) + '"' : "") +
      " muted loop playsinline preload=\"auto\"" + (reduzirMovimento() ? "" : " autoplay") + "></video>";
  }
  function tocarVideos() {
    if (reduzirMovimento()) return;
    document.querySelectorAll(".fundo-video, .capa-video").forEach(function (v) {
      v.muted = true; // garante o arranque automático nos browsers que o exigem
      var p = v.play();
      if (p && p.catch) p.catch(function () {}); // sem autorização para tocar: fica o poster
    });
  }

  // Preço mais baixo de uma lista de pratos (para "desde 4,50 €")
  function minimo(its) {
    var ps = [];
    its.forEach(function (i) { i.variants.forEach(function (v) { ps.push(v.price); }); });
    return ps.length ? Math.min.apply(null, ps) : null;
  }

  // Estilo "Noite": um talão de papel por cima da capa, com o primeiro kebab da ementa e os seus preços
  function talao() {
    var it = D().items.find(function (i) { return i.cat === "kebabs" && i.available && i.variants.length; }) ||
      D().items.find(function (i) { return i.available && i.variants.length; });
    if (!it) return "";
    var cat = D().categories.find(function (c) { return c.id === it.cat; });
    return '<div class="talao" aria-hidden="true"><span class="talao-cat">' + esc(cat ? cat.name : "") + "</span>" +
      "<strong>" + esc(nomeCompleto(it)) + "</strong>" +
      it.variants.slice(0, 2).map(function (v) {
        return '<span class="talao-linha"><span>' + esc(cabeca(v.label).cabeca || "Preço") + "</span><span>" + S.euro(v.price) + "</span></span>";
      }).join("") + "</div>";
  }

  // Estilo "À mesa": duas fotos de secções da ementa ao lado da capa, com o preço mais baixo de cada uma
  function mosaico() {
    var capaImg = (D().hero || {}).image;
    var cats = D().categories.filter(function (c) {
      return c.photo && c.photo !== capaImg && D().items.some(function (i) { return i.cat === c.id; });
    });
    // De preferência secções que não sejam pizzas: a capa já costuma ser uma pizza
    cats.sort(function (a, b) { return (/pizza|catupiry/i.test(a.name) ? 1 : 0) - (/pizza|catupiry/i.test(b.name) ? 1 : 0); });
    $("mosaico").innerHTML = cats.slice(0, 2).map(function (c) {
      var p = minimo(D().items.filter(function (i) { return i.cat === c.id; }));
      return '<a class="mosaico-item" href="#c-' + c.id + '">' + img(c.photo, c.focus, "", c.name, "mosaico-img") +
        '<span class="mosaico-rotulo">' + esc(c.name) + (p != null ? " desde " + S.euro(p) : "") + "</span></a>";
    }).join("");
  }

  /* ---------- Estilo "À mesa": as pizzas desenhadas à escala ---------- */
  site.sabor = null;
  function tamanhos() {
    var sec = $("tamanhos");
    var mesa = document.documentElement.dataset.estilo === "mesa";
    // A secção cujos tamanhos dizem "cm" (as pizzas)
    var cat = D().categories.find(function (c) {
      var it = D().items.find(function (i) { return i.cat === c.id && i.variants.length > 1; });
      return it && it.variants.every(function (v) { return /\d+\s*cm/i.test(v.label); });
    });
    sec.hidden = !mesa || !cat;
    if (sec.hidden) return;
    var its = D().items.filter(function (i) { return i.cat === cat.id && i.available && i.variants.length > 1; }).slice(0, 4);
    if (!its.length) { sec.hidden = true; return; }
    var atual = its.find(function (i) { return i.id === site.sabor; }) || its[0];
    var cols = colunas(its);
    $("tamanhos-titulo").textContent = "Do " + cols[0].cabeca + " ao " + cols[cols.length - 1].cabeca;
    $("sabores").innerHTML = its.map(function (i) {
      return '<button type="button" data-sabor="' + i.id + '" aria-pressed="' + (i === atual) + '">' + esc(i.name) + "</button>";
    }).join("");
    $("discos").innerHTML = cols.map(function (k) {
      var v = atual.variants.find(function (x) { return cabeca(x.label).cabeca === k.cabeca; });
      var cm = parseFloat((/(\d+(?:[.,]\d+)?)\s*cm/i.exec(k.label) || [])[1]) || 30;
      return '<div class="disco-item"><div class="disco" style="--d:' + cm + '" aria-hidden="true"></div>' +
        '<p><strong>' + esc(k.cabeca) + "</strong><span>" + cm + " cm</span>" +
        (v ? '<span class="disco-preco">' + S.euro(v.price) + "</span>" : "") + "</p></div>";
    }).join("");
  }
  $("sabores").addEventListener("click", function (e) {
    var b = e.target.closest("[data-sabor]");
    if (!b) return;
    site.sabor = b.dataset.sabor;
    tamanhos();
    var nova = $("sabores").querySelector('[data-sabor="' + site.sabor + '"]');
    if (nova) nova.focus();
  });

  /* ---------- Da casa ---------- */
  function nomeCompleto(it) {
    if (it.cat === "pizzas") return "Pizza " + it.name;
    if (it.cat === "cremosas") return "Pizza " + it.name + " com Catupiry";
    return it.name;
  }
  function desde(it) {
    var ps = it.variants.map(function (v) { return v.price; });
    return ps.length ? "desde " + S.euro(Math.min.apply(null, ps)) : "";
  }
  function casa() {
    var its = D().items.filter(function (i) { return i.tag && i.available; }).slice(0, 4);
    $("bloco-casa").hidden = !its.length && !site.editar;
    $("casa").innerHTML = its.map(function (i) {
      var foto = i.photo ? img(i.photo, i.focus, "", nomeCompleto(i), "casa-foto") : "";
      var txt = "<span><strong>" + esc(nomeCompleto(i)) + "</strong>" + (i.desc ? '<span class="casa-desc">' + esc(i.desc) + "</span>" : "") +
        '<span class="casa-preco">' + desde(i) + "</span></span>";
      if (site.editar) {
        return '<div class="casa-item">' + fotoEditavel("item:" + i.id, foto, i.photo ? "Trocar foto" : "Adicionar foto", i.photo ? "" : "vazia casa-vazia") + txt + "</div>";
      }
      return '<a class="casa-item" href="#p-' + i.id + '">' + foto + txt + "</a>";
    }).join("") + (site.editar && !its.length
      ? '<p class="ed-dica">Marca pratos como “Da casa” (em Opções, na ementa) para aparecerem aqui.</p>' : "");
  }

  /* ---------- Ementa ---------- */
  // "Mini 24 cm" -> { cabeca: "Mini", resto: "24 cm" }; "Menu (+ bebida)" -> { "Menu", "+ bebida" }
  function cabeca(label) {
    label = (label || "").trim();
    if (!label) return { cabeca: "", resto: "" };
    var i = label.indexOf(" ");
    if (i < 0) return { cabeca: label, resto: "" };
    return { cabeca: label.slice(0, i), resto: label.slice(i + 1).replace(/^\(|\)$/g, "") };
  }
  // Colunas de preços de uma secção, pela ordem em que aparecem
  function colunas(itens) {
    var cols = [];
    itens.forEach(function (it) {
      it.variants.forEach(function (v) {
        var c = cabeca(v.label);
        if (!cols.some(function (x) { return x.cabeca === c.cabeca; })) cols.push({ cabeca: c.cabeca, resto: c.resto, label: v.label });
      });
    });
    if (!cols.length) cols.push({ cabeca: "", resto: "", label: "" });
    return cols;
  }

  var observador = null;
  function ementa() {
    var cats = D().categories.filter(function (c) {
      return site.editar || D().items.some(function (it) { return it.cat === c.id; });
    });
    var atual = (document.querySelector('.indice a[aria-current="true"]') || {}).hash;

    $("indice").innerHTML = cats.map(function (c, i) {
      var n = D().items.filter(function (it) { return it.cat === c.id; }).length;
      var on = atual ? atual === "#c-" + c.id : i === 0;
      return '<li><a href="#c-' + c.id + '" aria-current="' + on + '">' + esc(c.name) + "<span>" + n + "</span></a></li>";
    }).join("") + (site.editar ? '<li><button type="button" class="ed-add ed-add-sec" data-nova-sec>+ Nova secção</button></li>' : "");

    $("ementa-lista").innerHTML = cats.map(function (c) {
      var its = D().items.filter(function (it) { return it.cat === c.id; });
      var cols = colunas(its);
      var cab = '<div class="t-linha t-cab" role="row"><span class="t-cab-nome" role="columnheader">Prato</span>' +
        cols.map(function (k) {
          return '<span role="columnheader">' + esc(k.cabeca || "Preço") + (k.resto && cols.length > 1 ? "<small>" + esc(k.resto) + "</small>" : "") + "</span>";
        }).join("") + "</div>";
      var foto = c.photo ? img(c.photo, c.focus, "", c.name, "sec-foto") : "";
      if (site.editar) foto = fotoEditavel("cat:" + c.id, foto, c.photo ? "Trocar foto da secção" : "Foto da secção (opcional)", c.photo ? "" : "vazia sec-vazia");
      return '<div class="sec" id="c-' + c.id + '">' +
        '<div class="sec-cab"><h3 data-ed="cat:' + c.id + ':name">' + esc(c.name) + "</h3>" +
        (site.editar ? '<button type="button" class="ed-mini" data-sec="' + c.id + '">Secção…</button>' : "") + "</div>" +
        (c.desc || site.editar ? '<p class="sec-nota" data-ed="cat:' + c.id + ':desc">' + esc(c.desc) + "</p>" : "") +
        foto +
        '<div class="tabela n' + cols.length + '" role="table" aria-label="' + esc(c.name) + '" style="--n:' + cols.length + '">' + cab +
        its.map(function (it) { return linha(it, cols); }).join("") + "</div>" +
        (site.editar ? '<button type="button" class="ed-add" data-novo-prato="' + c.id + '">+ Juntar prato a ' + esc(c.name) + "</button>" : "") +
        "</div>";
    }).join("") + '<p class="ementa-nota" data-ed="texts.notaEmenta">' + esc(D().texts.notaEmenta) + "</p>" +
      (site.editar ? '<p class="ed-dica-preco">Para mudar um preço, escreve por cima dele na tabela.</p>' : "");

    // Categoria ativa enquanto se faz scroll
    if (observador) observador.disconnect();
    if ("IntersectionObserver" in window) {
      observador = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          document.querySelectorAll(".indice a").forEach(function (a) {
            var on = a.getAttribute("href") === "#" + en.target.id;
            a.setAttribute("aria-current", on ? "true" : "false");
            if (on && window.innerWidth < 1100) {
              var ul = a.closest("ul");
              ul.scrollTo({ left: a.parentNode.offsetLeft - 16, behavior: "smooth" });
            }
          });
        });
      }, { rootMargin: "-120px 0px -65% 0px" });
      document.querySelectorAll(".sec").forEach(function (s) { observador.observe(s); });
    }
  }

  function linha(it, cols) {
    var off = !it.available;
    var selos = "";
    if (it.tag) selos += '<span class="selo selo-casa">' + esc(it.tag.toLowerCase()) + "</span>";
    if (it.veg) selos += '<span class="selo selo-veg">vegetariano</span>';
    if (off) selos += '<span class="selo selo-esgotado">esgotado hoje</span>';
    var cels = cols.map(function (k, ci) {
      var vi = it.variants.findIndex(function (v) { return cabeca(v.label).cabeca === k.cabeca; });
      var v = it.variants[vi];
      var resto = v ? cabeca(v.label).resto : "";
      var nota = v && cols.length > 1 && resto !== k.resto && resto ? "<small>" + esc(resto) + "</small>" : "";
      if (site.editar) {
        return '<div class="celula" role="cell"><input class="ed-preco" inputmode="decimal" data-id="' + it.id + '" data-col="' + ci + '" value="' +
          (v ? S.preco(v.price) : "") + '" placeholder="—" aria-label="Preço de ' + esc(it.name) + (k.cabeca ? ", " + esc(k.cabeca) : "") + '">' + nota + "</div>";
      }
      if (!v) return '<div class="celula" role="cell"><span class="vazio-cel" aria-label="Não há">—</span></div>';
      if (!pedidos()) return '<div class="celula" role="cell"><span class="preco-txt">' + S.preco(v.price) + "</span>" + nota + "</div>";
      return '<div class="celula" role="cell"><button type="button" class="preco" data-id="' + it.id + '" data-v="' + vi + '"' + (off ? " disabled" : "") +
        ' aria-label="Juntar ' + esc(it.name) + (v.label ? ", " + esc(v.label) : "") + ", " + S.euro(v.price) + '">' + S.preco(v.price) + "</button>" + nota + "</div>";
    }).join("");
    return '<div class="t-linha prato' + (off ? " esgotado" : "") + '" role="row" id="p-' + it.id + '">' +
      '<div class="prato-nome" role="rowheader"><strong data-ed="item:' + it.id + ':name">' + esc(it.name) + "</strong>" + selos +
      (it.desc || site.editar ? '<span class="prato-desc" data-ed="item:' + it.id + ':desc">' + esc(it.desc) + "</span>" : "") +
      (site.editar ? '<button type="button" class="ed-mini" data-editar-prato="' + it.id + '">Opções</button>' : "") +
      "</div>" + cels + "</div>";
  }

  /* ---------- Horário ---------- */
  function horario() {
    var hoje = new Date().getDay();
    $("horario").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (i) {
      var h = D().hours[i], txt = horasDoDia(h).replace(" e ", ", ");
      var cls = (i === hoje ? "hoje " : "") + (txt === "Fechado" ? "fechado" : "");
      return '<tr class="' + cls + '"><td>' + h.day + (i === hoje ? " (hoje)" : "") + "</td><td>" + txt + "</td></tr>";
    }).join("");
  }

  /* ---------- Pedido ---------- */
  $("ementa-lista").addEventListener("click", function (ev) {
    if (site.editar) return;
    var b = ev.target.closest(".preco");
    if (!b || b.disabled) return;
    var it = D().items.find(function (x) { return x.id === b.dataset.id; });
    adicionar(it, it.variants[+b.dataset.v]);
    b.classList.add("juntou");
    setTimeout(function () { b.classList.remove("juntou"); }, 450);
  });

  function adicionar(it, v) {
    var key = it.id + "|" + v.label;
    var l = site.carrinho.find(function (x) { return x.key === key; });
    if (l) l.qtd++;
    else site.carrinho.push({ key: key, nome: it.name, cat: it.cat, opcao: v.label, preco: v.price, qtd: 1 });
    atualizarPedido();
  }
  function total() { return site.carrinho.reduce(function (s, l) { return s + l.preco * l.qtd; }, 0); }
  function nomeLinha(l) { return nomeCompleto({ name: l.nome, cat: l.cat }); }

  function atualizarPedido() {
    var c = site.carrinho, n = c.reduce(function (s, l) { return s + l.qtd; }, 0);
    var txt = n + (n === 1 ? " item" : " itens");
    $("pedido").classList.toggle("vazio", n === 0);
    $("pedido-vazio").hidden = n > 0;
    $("pedido-qtd").textContent = n ? txt : "";
    $("barra").hidden = n === 0 || site.editar || !pedidos();
    document.body.classList.toggle("com-barra", n > 0 && !site.editar && pedidos());
    $("barra-qtd").textContent = txt;
    $("barra-total").textContent = $("total").textContent = S.euro(total());
    $("linhas").innerHTML = c.map(function (l, i) {
      return '<li><span class="l-txt"><strong>' + esc(nomeLinha(l)) + "</strong><small>" + (l.opcao ? esc(l.opcao) + " · " : "") + S.euro(l.preco * l.qtd) + "</small></span>" +
        '<span class="qtd"><button type="button" data-i="' + i + '" data-d="-1" aria-label="Menos ' + esc(l.nome) + '">−</button><span>' + l.qtd +
        '</span><button type="button" data-i="' + i + '" data-d="1" aria-label="Mais ' + esc(l.nome) + '">+</button></span></li>';
    }).join("");
    if (n === 0) fechar();
  }

  $("linhas").addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    var i = +b.dataset.i, l = site.carrinho[i];
    l.qtd += +b.dataset.d;
    if (l.qtd <= 0) site.carrinho.splice(i, 1);
    atualizarPedido();
  });

  function horasLevantar() {
    var opts = ["<option>Assim que possível</option>"];
    var now = new Date(), d = D().hours[now.getDay()];
    if (!D().closedToday && !d.closed) {
      var m = now.getHours() * 60 + now.getMinutes() + 20;
      d.slots.forEach(function (s) {
        var a = s[0].split(":"), b = s[1].split(":");
        var ini = Math.max(+a[0] * 60 + +a[1], Math.ceil(m / 15) * 15), fim = +b[0] * 60 + +b[1];
        for (var t = ini; t <= fim - 15; t += 15) {
          opts.push("<option>" + ("0" + Math.floor(t / 60)).slice(-2) + ":" + ("0" + (t % 60)).slice(-2) + "</option>");
        }
      });
    }
    var atual = $("hora").value;
    $("hora").innerHTML = opts.join("");
    if (atual) $("hora").value = atual;
  }

  // Telemóvel: o pedido abre como uma folha por cima da página
  var ultimoFoco = null;
  function eFolha() { return window.matchMedia("(max-width: 859px)").matches; }
  function abrir() {
    ultimoFoco = document.activeElement;
    horasLevantar();
    var p = $("pedido");
    p.classList.add("aberto");
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-modal", "true");
    $("folha-fundo").hidden = false;
    $("fechar-pedido").focus();
  }
  function fechar() {
    var p = $("pedido");
    if (!p.classList.contains("aberto")) return;
    p.classList.remove("aberto");
    p.removeAttribute("role");
    p.removeAttribute("aria-modal");
    $("folha-fundo").hidden = true;
    if (ultimoFoco) ultimoFoco.focus();
  }
  $("abrir-pedido").addEventListener("click", abrir);
  $("fechar-pedido").addEventListener("click", fechar);
  $("folha-fundo").addEventListener("click", fechar);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });
  $("form-pedido").addEventListener("focusin", function () { if (!eFolha() && $("hora").options.length < 2) horasLevantar(); });

  $("form-pedido").addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (site.editar) return;
    var f = ev.target;
    var txt = "Olá! Quero fazer um pedido para levantar:\n\n" +
      site.carrinho.map(function (l) {
        return l.qtd + "x " + nomeLinha(l) + (l.opcao ? " (" + l.opcao + ")" : "") + " = " + S.euro(l.preco * l.qtd);
      }).join("\n") +
      "\n\nTotal: " + S.euro(total()) +
      "\nNome: " + f.nome.value.trim() +
      "\nLevantar: " + f.hora.value +
      (f.notas.value.trim() ? "\nNotas: " + f.notas.value.trim() : "");
    window.open("https://wa.me/" + D().business.whatsapp + "?text=" + encodeURIComponent(txt), "_blank");
  });

  /* ---------- Desenhar tudo ---------- */
  // Pedidos no site (carrinho + WhatsApp): desligados por agora; o botão "Pedir já" leva à Uber Eats
  function pedidos() { return !!D().orders; }

  function render() {
    document.documentElement.classList.toggle("sem-pedidos", !pedidos());
    tema();
    textos();
    cabecalho();
    logo();
    capa();
    casa();
    tamanhos();
    ementa();
    horario();
    atualizarPedido();
    if (site.onRender) site.onRender();
  }

  /* ---------- Entrada: o estore sobe e o título entra palavra a palavra ---------- */
  function entrada() {
    var html = document.documentElement;
    var reduzir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var h = $("titulo"), i = 0;
    // Com "reduzir movimento" o CSS faz só um fade curto; o título fica inteiro
    if (!reduzir) {
      h.innerHTML = h.textContent.trim().split(/\s+/).map(function (p) {
        return '<span class="pal"><span style="--i:' + (i++) + '">' + esc(p) + "</span></span>";
      }).join(" ");
    }
    // Espera pela letra dos títulos e pela foto de capa (no máximo 0,6 s),
    // para o título não mudar de forma a meio e o estore não subir sobre um espaço vazio
    html.classList.add("entrada-espera");
    var comecou = false;
    function comecar() {
      if (comecou) return;
      comecou = true;
      html.classList.remove("entrada-espera");
      html.classList.add("entrada");
      setTimeout(function () {
        html.classList.remove("entrada");
        h.textContent = caminho(h.dataset.ed); // volta a texto simples
      }, 3200);
    }
    var foto = document.querySelector(".capa-img");
    var letra = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var imagem = !foto || foto.complete ? Promise.resolve() : new Promise(function (ok) {
      foto.addEventListener("load", ok);
      foto.addEventListener("error", ok);
    });
    Promise.all([letra, imagem]).then(comecar);
    setTimeout(comecar, 600);
  }

  /* ---------- Arranque ---------- */
  var querEditar = /[?&]editar\b/.test(location.search);
  if (querEditar) {
    document.documentElement.classList.add("modo-editar");
    var entrou = false;
    try { entrou = sessionStorage.getItem("dh-painel") === "ok"; } catch (e) {}
    if (!entrou) { location.replace("painel/index.html"); return; }
    site.editar = true;
    var css = document.createElement("link");
    css.rel = "stylesheet"; css.href = "editor.css";
    document.head.appendChild(css);
    var js = document.createElement("script");
    js.src = "editor.js";
    document.body.appendChild(js); // o editor desenha a página quando estiver pronto
  } else {
    render();
    entrada();
    horasLevantar();
    setInterval(function () { cabecalho(); textos(); }, 60000);
    // Quando o dono publica alterações noutro separador, o site atualiza-se sozinho
    window.addEventListener("storage", function (e) {
      if (e.key === S.KEY) location.reload();
    });
  }
})();
