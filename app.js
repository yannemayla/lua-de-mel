(function () {
  'use strict';

  var KEY = 'lua-de-mel-v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function brl(v) { return 'R$ ' + Math.round(v || 0).toLocaleString('pt-BR'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v, def) {
    var n = parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : (def || 0);
  }

  /* ---------- estado e armazenamento (só neste aparelho) ---------- */
  var S = {
    ini: { pessoas: 2, ida: '2027-11-05', volta: '2027-11-15', partida: 'Rio de Janeiro', orcamento: 0 },
    favoritos: [], comparar: [], custom: [], ajustes: {}, sel: {},
    aba: 'destinos', aberto: null, filtro: 'todos',
    fotoAberta: null, termoFoto: '', resultados: null, buscando: false, erroBusca: null, fotoTentada: false
  };

  function carregar() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (d.ini) S.ini = Object.assign(S.ini, d.ini);
        if (Array.isArray(d.favoritos)) S.favoritos = d.favoritos;
        if (Array.isArray(d.comparar)) S.comparar = d.comparar.slice(0, 3);
        if (Array.isArray(d.custom)) S.custom = d.custom;
        if (d.ajustes && typeof d.ajustes === 'object') S.ajustes = d.ajustes;
        if (d.sel && typeof d.sel === 'object') S.sel = d.sel;
      }
    } catch (e) { /* sem armazenamento: segue só na memória */ }
  }

  function salvar() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        ini: S.ini, favoritos: S.favoritos, comparar: S.comparar,
        custom: S.custom, ajustes: S.ajustes, sel: S.sel
      }));
    } catch (e) { /* ignora */ }
  }

  /* ---------- destinos e cálculos ---------- */
  function destinos() {
    return (window.DESTINOS || []).concat(S.custom).map(function (b) {
      return Object.assign({}, b, S.ajustes[b.id] || {});
    });
  }
  function achar(id) {
    var lista = destinos();
    for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i];
    return null;
  }
  function setCampo(id, campo, valor) {
    S.ajustes[id] = S.ajustes[id] || {};
    S.ajustes[id][campo] = valor;
    salvar();
  }

  function noites() {
    var a = new Date(S.ini.ida + 'T12:00:00');
    var b = new Date(S.ini.volta + 'T12:00:00');
    var n = Math.round((b - a) / 864e5);
    return isFinite(n) && n > 0 ? n : 1;
  }

  function custo(d) {
    var p = S.ini.pessoas, n = noites(), dias = n + 1;
    var marcados = S.sel[d.id] || [];
    var passeiosPessoa = (d.passeios || []).reduce(function (s, x, i) {
      return s + (marcados.indexOf(i) >= 0 ? x[1] : 0);
    }, 0);
    var c = {
      voo: d.voo * p,
      hotel: d.hotel * n,
      transfer: d.transfer,
      passeios: passeiosPessoa * p,
      comida: d.comidaDia * p * dias
    };
    c.total = c.voo + c.hotel + c.transfer + c.passeios + c.comida;
    return c;
  }

  var CODIGO_ORIGEM = {
    'rio de janeiro': 'GIG', 'são paulo': 'GRU', 'sao paulo': 'GRU', 'belo horizonte': 'CNF',
    'brasília': 'BSB', 'brasilia': 'BSB', 'salvador': 'SSA', 'recife': 'REC', 'fortaleza': 'FOR',
    'porto alegre': 'POA', 'curitiba': 'CWB'
  };
  function codigoOrigem() {
    var p = String(S.ini.partida || '').trim();
    return CODIGO_ORIGEM[p.toLowerCase()] || p;
  }

  function linkVoos(d) {
    var destino = d.aero || d.busca || d.nome;
    var q = 'Flights to ' + destino + ' from ' + codigoOrigem() +
      ' on ' + S.ini.ida + ' through ' + S.ini.volta;
    return 'https://www.google.com/travel/flights?q=' + encodeURIComponent(q);
  }
  function linkHotel(d) {
    return 'https://www.booking.com/searchresults.html?ss=' +
      encodeURIComponent(d.hotelBusca || d.nome) +
      '&checkin=' + S.ini.ida + '&checkout=' + S.ini.volta +
      '&group_adults=' + S.ini.pessoas + '&no_rooms=1';
  }

  /* ---------- fotos e mapa ---------- */
  function termoFotoDe(d) { return d.termoFoto || d.nome; }
  function mapaTermo(d) { return d.nome + ', ' + d.pais; }
  function linkMapa(d) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapaTermo(d)); }
  function srcMapa(d) { return 'https://www.google.com/maps?q=' + encodeURIComponent(mapaTermo(d)) + '&output=embed'; }

  function semTags(t) { return String(t || '').replace(/<[^>]*>/g, '').trim(); }

  function buscarOpenverse(termo) {
    var url = 'https://api.openverse.org/v1/images/?page_size=12&license=cc0,pdm,by,by-sa&mature=false&q=' + encodeURIComponent(termo);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('openverse');
      return r.json();
    }).then(function (j) {
      return (j.results || []).filter(function (x) { return x.url; }).map(function (x) {
        var lic = ((x.license || '').toUpperCase() + (x.license_version ? ' ' + x.license_version : '')).trim();
        return {
          url: x.url, thumb: x.thumbnail || x.url,
          credito: x.creator || '', licenca: lic ? 'Licença ' + lic : '',
          link: x.foreign_landing_url || x.url
        };
      });
    });
  }

  function buscarWikimedia(termo) {
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search' +
      '&gsrnamespace=6&gsrlimit=15&gsrsearch=' + encodeURIComponent(termo) +
      '&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800';
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('wikimedia');
      return r.json();
    }).then(function (j) {
      var paginas = (j.query && j.query.pages) ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
      paginas.sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
      return paginas.filter(function (p) {
        return p.imageinfo && p.imageinfo[0] && /\.(jpe?g|png|webp)$/i.test(p.title || '');
      }).map(function (p) {
        var ii = p.imageinfo[0];
        var em = ii.extmetadata || {};
        var lic = em.LicenseShortName ? em.LicenseShortName.value : '';
        return {
          url: ii.thumburl || ii.url, thumb: ii.thumburl || ii.url,
          credito: em.Artist ? semTags(em.Artist.value) : '',
          licenca: lic ? 'Licença ' + semTags(lic) : '',
          link: ii.descriptionurl || ii.url
        };
      });
    });
  }

  /* tenta o Openverse; se falhar ou vier vazio, usa o Wikimedia Commons */
  function buscarFotos(termo) {
    return buscarOpenverse(termo).then(function (lista) {
      return lista.length ? lista : buscarWikimedia(termo);
    }, function () {
      return buscarWikimedia(termo);
    });
  }

  function fotoValida(d) {
    return d.foto && d.foto.url ? d.foto : null;
  }

  /* foto principal do artigo da Wikipédia: é a imagem do próprio lugar */
  function buscarWikipedia(titulo) {
    var url = 'https://pt.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titulo.replace(/ /g, '_'));
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('wiki');
      return r.json();
    }).then(function (j) {
      var grande = j.originalimage || j.thumbnail;
      if (!grande || !grande.source) throw new Error('sem foto');
      var pequena = j.thumbnail && j.thumbnail.source ? j.thumbnail.source : grande.source;
      var pagina = j.content_urls && j.content_urls.desktop ? j.content_urls.desktop.page : 'https://pt.wikipedia.org/wiki/' + encodeURIComponent(titulo);
      return { url: grande.source, thumb: pequena, credito: 'Wikipédia', licenca: 'licença na página da foto', link: pagina, fonte: 'wiki' };
    });
  }

  /* preenche a foto de cada destino (automática, só quando não foi escolhida por você) */
  function completarFotos() {
    if (S.fotoTentada) return;
    S.fotoTentada = true;
    var pendentes = destinos().filter(function (d) {
      var f = d.foto;
      if (f && f.manual) return false;
      if (f && f.fonte === 'wiki' && f.url) return false;
      return true;
    });
    var i = 0;
    (function proximo() {
      if (i >= pendentes.length) return;
      var d = pendentes[i++];
      buscarWikipedia(d.wiki || d.nome).then(function (foto) {
        setCampo(d.id, 'foto', foto);
      }).catch(function () { /* sem foto: fica o fundo colorido */ }).then(function () {
        if (S.aba === 'destinos') render();
        setTimeout(proximo, 500);
      });
    })();
  }

  function blocoFoto(d) {
    var f = fotoValida(d);
    var out = '<section class="bloco"><h3>Foto</h3>';
    if (f) {
      out += '<img class="foto-grande" src="' + esc(f.url) + '" alt="' + esc(d.nome) + '" loading="lazy">' +
        '<p class="creditos">' + (f.credito ? 'Foto: ' + esc(f.credito) + ' · ' : '') + esc(f.licenca || '') +
        (f.link ? ' · <a href="' + esc(f.link) + '" target="_blank" rel="noopener">origem</a>' : '') + '</p>';
    } else {
      out += '<p class="aviso">Sem foto ainda. Busque uma ou cole o endereço de uma imagem.</p>';
    }
    out += '<div class="links">' +
      '<button class="btn pequeno" data-acao="abrir-foto" data-id="' + d.id + '">' + (S.fotoAberta === d.id ? 'Fechar busca' : 'Trocar foto') + '</button>' +
      (f ? '<button class="btn fantasma pequeno" data-acao="tirar-foto" data-id="' + d.id + '">Tirar foto</button>' : '') +
      '</div>';
    if (S.fotoAberta === d.id) out += pickerFoto(d);
    return out + '</section>';
  }

  function pickerFoto(d) {
    var termo = S.termoFoto || termoFotoDe(d);
    var h = '<div class="buscar-foto"><label>Buscar imagem<input type="text" id="termo-foto" value="' + esc(termo) + '"></label>' +
      '<div class="links"><button class="btn primario pequeno" data-acao="buscar-foto" data-id="' + d.id + '">Buscar</button></div>';
    if (S.buscando) h += '<p class="resumo">Buscando...</p>';
    if (S.erroBusca) h += '<p class="aviso">' + esc(S.erroBusca) + '</p>';
    if (S.resultados && S.resultados.length) {
      h += '<div class="grade-fotos">';
      S.resultados.forEach(function (x, i) {
        h += '<button data-acao="escolher-foto" data-id="' + d.id + '" data-i="' + i + '" title="' + esc(x.credito) + '"><img src="' + esc(x.thumb) + '" alt=""></button>';
      });
      h += '</div>';
    } else if (S.resultados) {
      h += '<p class="resumo">Nenhuma imagem encontrada. Tente outro termo.</p>';
    }
    h += '<label>Ou cole o endereço de uma imagem<input type="url" id="url-foto" placeholder="https://..."></label>' +
      '<div class="links"><button class="btn pequeno" data-acao="usar-url" data-id="' + d.id + '">Usar esse endereço</button></div></div>';
    return h;
  }

  function mapaHtml(d) {
    return '<section class="bloco"><h3>Onde fica</h3>' +
      '<iframe class="mapa" src="' + esc(srcMapa(d)) + '" title="Mapa de ' + esc(d.nome) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>' +
      '<div class="links"><a href="' + esc(linkMapa(d)) + '" target="_blank" rel="noopener">Abrir no Google Maps</a></div></section>';
  }

  /* ---------- telas ---------- */
  function topo() {
    return '' +
      '<header class="topo"><img class="monograma" src="assets/img/monograma-oval.svg" alt=""><h1>Lua de mel</h1>' +
      '<p>Compare destinos com estimativas e confira o preço real nos sites de busca.</p></header>' +
      '<section class="config">' +
        '<label>Pessoas<input type="number" min="1" max="6" data-campo="pessoas" value="' + S.ini.pessoas + '"></label>' +
        '<label>Partida<input type="text" data-campo="partida" value="' + esc(S.ini.partida) + '"></label>' +
        '<label>Ida<input type="date" data-campo="ida" value="' + S.ini.ida + '"></label>' +
        '<label>Volta<input type="date" data-campo="volta" value="' + S.ini.volta + '"></label>' +
        '<label>Orçamento (R$)<input type="number" min="0" step="100" data-campo="orcamento" value="' + (S.ini.orcamento || '') + '" placeholder="opcional"></label>' +
        '<div class="noites">' + noites() + ' noites</div>' +
      '</section>';
  }

  function abas() {
    var nComp = S.comparar.length;
    return '<nav class="abas">' +
      '<button class="chip' + (S.aba === 'destinos' || S.aba === 'detalhe' ? ' ativo' : '') + '" data-acao="aba" data-aba="destinos">Destinos</button>' +
      '<button class="chip' + (S.aba === 'comparar' ? ' ativo' : '') + '" data-acao="aba" data-aba="comparar">Comparar (' + nComp + ')</button>' +
      '<button class="chip" data-acao="novo">+ Novo destino</button>' +
      '</nav>';
  }

  function telaDestinos() {
    var lista = destinos();
    if (S.filtro === 'favoritos') {
      lista = lista.filter(function (d) { return S.favoritos.indexOf(d.id) >= 0; });
    }
    var html = '<div class="abas">' +
      '<button class="chip' + (S.filtro === 'todos' ? ' ativo' : '') + '" data-acao="filtro" data-f="todos">Todos</button>' +
      '<button class="chip' + (S.filtro === 'favoritos' ? ' ativo' : '') + '" data-acao="filtro" data-f="favoritos">Favoritos (' + S.favoritos.length + ')</button>' +
      '</div>';
    if (!lista.length) {
      html += '<p class="aviso">Nenhum destino aqui ainda. Marque uma estrela em algum destino para vê-lo nesta lista.</p>';
    }
    html += '<div class="grade">';
    lista.forEach(function (d) {
      var c = custo(d);
      var fav = S.favoritos.indexOf(d.id) >= 0;
      var cmp = S.comparar.indexOf(d.id) >= 0;
      html += '<article class="card' + (fav ? ' favorito' : '') + '">' +
        (fotoValida(d) ? '<div class="card-foto" style="background-image:url(&quot;' + esc(fotoValida(d).thumb || fotoValida(d).url) + '&quot;)"></div>' : '<div class="card-foto"></div>') +
        '<div class="card-topo"><div><h2>' + esc(d.nome) + '</h2>' +
        '<div class="sub">' + esc(d.pais) + ' · melhor época: ' + esc(d.melhorEpoca) + '</div></div>' +
        '<button class="estrela" data-acao="fav" data-id="' + d.id + '" title="Favoritar">' + (fav ? '★' : '☆') + '</button></div>' +
        '<p class="resumo">' + esc(d.resumo) + '</p>' +
        '<div class="total">' + brl(c.total) + '<small>estimado para ' + S.ini.pessoas + ' pessoa(s), ' + noites() + ' noites</small></div>' +
        '<div class="acoes">' +
          '<label><input type="checkbox" data-acao="cmp" data-id="' + d.id + '"' + (cmp ? ' checked' : '') + '> Comparar</label>' +
          '<button class="btn pequeno" data-acao="detalhe" data-id="' + d.id + '">Detalhes</button>' +
        '</div></article>';
    });
    html += '</div>';
    return html;
  }

  function telaDetalhe() {
    var d = achar(S.aberto);
    if (!d) { S.aba = 'destinos'; return telaDestinos(); }
    var c = custo(d);
    var marcados = S.sel[d.id] || [];
    var fav = S.favoritos.indexOf(d.id) >= 0;
    var cmp = S.comparar.indexOf(d.id) >= 0;
    var html = '<button class="btn fantasma voltar" data-acao="voltar">← Voltar</button>' +
      '<div class="detalhe-topo"><h2>' + esc(d.nome) + '</h2>' +
      '<div class="sub">' + esc(d.pais) + ' · melhor época: ' + esc(d.melhorEpoca) + '</div></div>' +
      '<p class="resumo">' + esc(d.resumo) + '</p>' +
      '<div class="abas">' +
        '<button class="chip' + (fav ? ' ativo' : '') + '" data-acao="fav" data-id="' + d.id + '">' + (fav ? '★ Favorito' : '☆ Favoritar') + '</button>' +
        '<button class="chip' + (cmp ? ' ativo' : '') + '" data-acao="cmp-btn" data-id="' + d.id + '">' + (cmp ? 'Na comparação' : 'Incluir na comparação') + '</button>' +
      '</div>' +

      blocoFoto(d) + mapaHtml(d) +
      '<section class="bloco"><h3>Preços de referência</h3>' +
        '<p class="aviso">Estimativas para comparar destinos. Antes de decidir, confira o preço real na data escolhida pelos links abaixo.</p>' +
        '<div class="campos">' +
          '<label>Voo ida e volta (por pessoa)<input type="number" min="0" step="50" data-campo="voo" data-id="' + d.id + '" value="' + d.voo + '"></label>' +
          '<label>Hotel por noite (quarto casal)<input type="number" min="0" step="50" data-campo="hotel" data-id="' + d.id + '" value="' + d.hotel + '"></label>' +
          '<label>Transporte local (total)<input type="number" min="0" step="50" data-campo="transfer" data-id="' + d.id + '" value="' + d.transfer + '"></label>' +
          '<label>Comida por dia (por pessoa)<input type="number" min="0" step="10" data-campo="comidaDia" data-id="' + d.id + '" value="' + d.comidaDia + '"></label>' +
        '</div></section>' +

      '<section class="bloco"><h3>Passeios</h3><p class="resumo">Marque os que vocês querem fazer. O valor é por pessoa.</p>';
    (d.passeios || []).forEach(function (x, i) {
      html += '<div class="linha-item">' +
        '<input type="checkbox" data-acao="sel" data-id="' + d.id + '" data-i="' + i + '"' + (marcados.indexOf(i) >= 0 ? ' checked' : '') + '>' +
        '<span class="nome">' + esc(x[0]) + '</span>' +
        '<input type="number" min="0" step="10" data-campo="passeio" data-id="' + d.id + '" data-i="' + i + '" value="' + x[1] + '"></div>';
    });
    html += '</section>' +

      '<section class="bloco"><h3>Refeições (referência por pessoa)</h3>';
    (d.refeicoes || []).forEach(function (x) {
      html += '<div class="linha-item so-leitura"><span class="nome">' + esc(x[0]) + '</span>' +
        '<span class="valor-ref">' + brl(x[1]) + '</span></div>';
    });
    html += '</section>' +

      '<section class="bloco"><h3>Quanto custa para vocês</h3>' +
        '<table class="resumo-custo">' +
          '<tr><td>Voos (' + S.ini.pessoas + ' pessoa(s))</td><td>' + brl(c.voo) + '</td></tr>' +
          '<tr><td>Hotel (' + noites() + ' noites)</td><td>' + brl(c.hotel) + '</td></tr>' +
          '<tr><td>Transporte local</td><td>' + brl(c.transfer) + '</td></tr>' +
          '<tr><td>Passeios marcados</td><td>' + brl(c.passeios) + '</td></tr>' +
          '<tr><td>Comida (' + (noites() + 1) + ' dias)</td><td>' + brl(c.comida) + '</td></tr>' +
          '<tr class="total-linha"><td>Total estimado</td><td>' + brl(c.total) + '</td></tr>' +
        '</table>' + sobraOrcamento(c.total) +
      '</section>' +

      '<section class="bloco"><h3>Conferir preço real</h3>' +
        '<div class="links">' +
          '<a class="primario" href="' + linkVoos(d) + '" target="_blank" rel="noopener">Buscar voos</a>' +
          '<a href="' + linkHotel(d) + '" target="_blank" rel="noopener">Buscar hotel</a>' +
        '</div>' +
        '<p class="resumo">Os links já levam a partida, as datas e o número de pessoas.</p></section>';

    if (d.custom) {
      html += '<div class="abas"><button class="btn fantasma" data-acao="remover" data-id="' + d.id + '">Remover este destino</button></div>';
    }
    return html;
  }

  function sobraOrcamento(total) {
    var o = S.ini.orcamento;
    if (!o) return '';
    var diff = o - total;
    return diff >= 0
      ? '<p class="sobra ok">Dentro do orçamento: sobram ' + brl(diff) + '.</p>'
      : '<p class="sobra nok">Acima do orçamento em ' + brl(-diff) + '.</p>';
  }

  function telaComparar() {
    var ids = S.comparar.filter(function (id) { return achar(id); });
    if (ids.length < 2) {
      return '<p class="aviso">Escolha de 2 a 3 destinos marcando “Comparar” na lista. Assim você vê as diferenças lado a lado.</p>';
    }
    var ds = ids.map(achar);
    var cs = ds.map(custo);
    var menor = Math.min.apply(null, cs.map(function (c) { return c.total; }));
    var maior = Math.max.apply(null, cs.map(function (c) { return c.total; }));
    function celula(valor, isMelhor) { return '<td' + (isMelhor ? ' class="melhor"' : '') + '>' + valor + '</td>'; }

    var html = '<div class="comp-wrap"><table class="comp"><thead><tr><th></th>';
    ds.forEach(function (d) {
      html += '<th>' + esc(d.nome) + '<br><button class="remover" data-acao="tirar-comp" data-id="' + d.id + '">remover</button></th>';
    });
    html += '</tr></thead><tbody>';

    html += '<tr><td>Voos (' + S.ini.pessoas + ' pessoa(s))</td>' + cs.map(function (c) { return celula(brl(c.voo)); }).join('') + '</tr>';
    html += '<tr><td>Hotel (' + noites() + ' noites)</td>' + cs.map(function (c) { return celula(brl(c.hotel)); }).join('') + '</tr>';
    html += '<tr><td>Transporte local</td>' + cs.map(function (c) { return celula(brl(c.transfer)); }).join('') + '</tr>';
    html += '<tr><td>Passeios marcados</td>' + cs.map(function (c) { return celula(brl(c.passeios)); }).join('') + '</tr>';
    html += '<tr><td>Comida (' + (noites() + 1) + ' dias)</td>' + cs.map(function (c) { return celula(brl(c.comida)); }).join('') + '</tr>';
    html += '<tr><td><strong>Total estimado</strong></td>' + cs.map(function (c) {
      return celula('<strong>' + brl(c.total) + '</strong>', c.total === menor);
    }).join('') + '</tr>';
    html += '<tr><td>Barra de custo</td>' + cs.map(function (c) {
      var pct = maior ? Math.round(c.total / maior * 100) : 0;
      return '<td><div class="barra"><span style="width:' + pct + '%"></span></div></td>';
    }).join('') + '</tr>';
    html += '<tr><td>Melhor época</td>' + ds.map(function (d) { return '<td>' + esc(d.melhorEpoca) + '</td>'; }).join('') + '</tr>';
    html += '<tr><td>Buscar</td>' + ds.map(function (d) {
      return '<td><div class="links"><a href="' + linkVoos(d) + '" target="_blank" rel="noopener">Voos</a> ' +
        '<a href="' + linkHotel(d) + '" target="_blank" rel="noopener">Hotel</a></div></td>';
    }).join('') + '</tr>';
    html += '</tbody></table></div>';
    if (S.ini.orcamento) {
      html += '<p class="resumo" style="margin-top:10px">Orçamento: ' + brl(S.ini.orcamento) + '. O menor total está marcado em verde.</p>';
    } else {
      html += '<p class="resumo" style="margin-top:10px">O menor total está marcado em verde.</p>';
    }
    return html;
  }

  function telaNovo() {
    return '<section class="bloco novo"><button class="btn fantasma voltar" data-acao="voltar">← Voltar</button>' +
      '<h3>Novo destino</h3>' +
      '<form data-form="novo">' +
        '<div class="campos">' +
          '<label>Nome<input name="nome" required></label>' +
          '<label>País ou região<input name="pais"></label>' +
          '<label>Melhor época<input name="melhorEpoca" placeholder="ex.: maio a outubro"></label>' +
          '<label>Voo ida e volta (por pessoa)<input name="voo" type="number" min="0" step="50" value="0"></label>' +
          '<label>Hotel por noite (quarto casal)<input name="hotel" type="number" min="0" step="50" value="0"></label>' +
          '<label>Transporte local (total)<input name="transfer" type="number" min="0" step="50" value="0"></label>' +
          '<label>Comida por dia (por pessoa)<input name="comidaDia" type="number" min="0" step="10" value="0"></label>' +
        '</div>' +
        '<label>Descrição curta<input name="resumo"></label>' +
        '<div class="abas"><button class="btn primario" type="submit">Salvar destino</button></div>' +
      '</form></section>';
  }

  function render() {
    var corpo;
    if (S.aba === 'novo') corpo = telaNovo();
    else if (S.aba === 'detalhe') corpo = telaDetalhe();
    else if (S.aba === 'comparar') corpo = telaComparar();
    else corpo = telaDestinos();
    var mostraTopo = S.aba !== 'novo';
    $('#app').innerHTML = '<div class="app">' +
      (mostraTopo ? topo() + (S.aba === 'detalhe' ? '' : abas()) : '') +
      corpo +
      '<p class="rodape">Estimativas de referência, em reais, para comparar destinos. Confira os preços reais nos links antes de comprar.</p>' +
      '</div>';
  }

  /* ---------- eventos ---------- */
  function alternarLista(arr, id) {
    var i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1); else arr.push(id);
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-acao]');
    if (!el) return;
    var acao = el.getAttribute('data-acao');
    var id = el.getAttribute('data-id');

    if (acao === 'aba') { S.aba = el.getAttribute('data-aba'); S.aberto = null; }
    else if (acao === 'filtro') { S.filtro = el.getAttribute('data-f'); }
    else if (acao === 'novo') { S.aba = 'novo'; }
    else if (acao === 'voltar') { S.aba = 'destinos'; S.aberto = null; }
    else if (acao === 'detalhe') { S.aba = 'detalhe'; S.aberto = id; }
    else if (acao === 'fav') { alternarLista(S.favoritos, id); }
    else if (acao === 'cmp') {
      var jaEsta = S.comparar.indexOf(id) >= 0;
      if (!el.checked) {
        if (jaEsta) S.comparar.splice(S.comparar.indexOf(id), 1);
      } else if (!jaEsta) {
        if (S.comparar.length >= 3) {
          el.checked = false;
          alert('Você pode comparar até 3 destinos. Tire um da lista para incluir outro.');
          return;
        }
        S.comparar.push(id);
      }
    }
    else if (acao === 'cmp-btn') {
      if (S.comparar.indexOf(id) < 0 && S.comparar.length >= 3) {
        alert('Você pode comparar até 3 destinos. Tire um da lista para incluir outro.');
        return;
      }
      alternarLista(S.comparar, id);
    }
    else if (acao === 'tirar-comp') { alternarLista(S.comparar, id); }
    else if (acao === 'sel') { return; }
    else if (acao === 'abrir-foto') {
      var dd = achar(id);
      S.fotoAberta = S.fotoAberta === id ? null : id;
      S.termoFoto = dd ? termoFotoDe(dd) : '';
      S.resultados = null; S.erroBusca = null;
    }
    else if (acao === 'buscar-foto') {
      var campoTermo = document.getElementById('termo-foto');
      var termo = campoTermo ? campoTermo.value.trim() : '';
      if (!termo) return;
      S.termoFoto = termo; S.buscando = true; S.erroBusca = null; S.resultados = null;
      render();
      buscarFotos(termo).then(function (lista) {
        S.resultados = lista;
      }).catch(function () {
        S.erroBusca = 'Não consegui buscar agora. Tente de novo ou cole o endereço de uma imagem.';
      }).then(function () {
        S.buscando = false;
        render();
      });
      return;
    }
    else if (acao === 'escolher-foto') {
      var escolhida = (S.resultados || [])[parseInt(el.getAttribute('data-i'), 10)];
      if (escolhida) setCampo(id, 'foto', Object.assign({ manual: true }, escolhida));
      S.fotoAberta = null; S.resultados = null; S.erroBusca = null;
    }
    else if (acao === 'usar-url') {
      var campoUrl = document.getElementById('url-foto');
      var endereco = campoUrl ? campoUrl.value.trim() : '';
      if (!/^https:\/\//i.test(endereco)) { alert('Cole um endereço que comece com https://'); return; }
      setCampo(id, 'foto', { manual: true, url: endereco, thumb: endereco, credito: '', licenca: '', link: endereco });
      S.fotoAberta = null; S.resultados = null; S.erroBusca = null;
    }
    else if (acao === 'tirar-foto') {
      setCampo(id, 'foto', { manual: true, url: '' });
    }
    else if (acao === 'remover') {
      if (confirm('Remover este destino da lista?')) {
        S.custom = S.custom.filter(function (d) { return d.id !== id; });
        S.comparar = S.comparar.filter(function (x) { return x !== id; });
        S.favoritos = S.favoritos.filter(function (x) { return x !== id; });
        delete S.sel[id];
        S.aba = 'destinos'; S.aberto = null;
      } else { return; }
    }
    else { return; }

    salvar();
    render();
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target;

    if (el.matches('[data-acao="sel"]')) {
      var id = el.getAttribute('data-id');
      var i = parseInt(el.getAttribute('data-i'), 10);
      S.sel[id] = S.sel[id] || [];
      alternarLista(S.sel[id], i);
      salvar(); setTimeout(render, 0);
      return;
    }

    if (el.matches('[data-form="novo"]') || el.closest('[data-form="novo"]')) return;

    var campo = el.getAttribute('data-campo');
    if (campo) {
      if (campo === 'pessoas') S.ini.pessoas = Math.max(1, Math.min(6, Math.round(num(el.value, 2))));
      else if (campo === 'partida') S.ini.partida = el.value.trim() || 'Rio de Janeiro';
      else if (campo === 'ida' || campo === 'volta') { if (el.value) S.ini[campo] = el.value; }
      else if (campo === 'orcamento') S.ini.orcamento = Math.max(0, num(el.value, 0));
      else if (campo === 'passeio') {
        var did = el.getAttribute('data-id');
        var idx = parseInt(el.getAttribute('data-i'), 10);
        var d0 = achar(did);
        var lista = (d0 && d0.passeios ? d0.passeios.slice() : []);
        if (lista[idx]) {
          lista[idx] = [lista[idx][0], num(el.value, 0)];
          setCampo(did, 'passeios', lista);
        }
      }
      else if (['voo', 'hotel', 'transfer', 'comidaDia'].indexOf(campo) >= 0) {
        setCampo(el.getAttribute('data-id'), campo, num(el.value, 0));
      }
      salvar(); setTimeout(render, 0);
    }
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    if (form.getAttribute('data-form') !== 'novo') return;
    ev.preventDefault();
    var f = new FormData(form);
    var nome = String(f.get('nome') || '').trim();
    if (!nome) return;
    var novo = {
      id: 'custom-' + Date.now(),
      nome: nome,
      pais: String(f.get('pais') || '').trim(),
      busca: nome,
      melhorEpoca: String(f.get('melhorEpoca') || '').trim() || 'a definir',
      resumo: String(f.get('resumo') || '').trim(),
      voo: num(f.get('voo'), 0),
      hotel: num(f.get('hotel'), 0),
      transfer: num(f.get('transfer'), 0),
      comidaDia: num(f.get('comidaDia'), 0),
      passeios: [],
      refeicoes: [],
      custom: true
    };
    S.custom.push(novo);
    S.aba = 'detalhe';
    S.aberto = novo.id;
    salvar();
    render();
  });

  carregar();
  render();
  completarFotos();
})();
