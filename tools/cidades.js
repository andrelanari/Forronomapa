// Gera as páginas por cidade (forro/<cidade>/index.html), a lista de cidades (forro/index.html),
// o sitemap.xml e o robots.txt a partir do data.js.
// Rode depois de mudar o data.js:  node tools/cidades.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SITE = 'https://forronomapa.com.br';
const src = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8');
global.window = {};
const { F, RECESSO, S, DL } = new Function(src + ';return {F,RECESSO,S,DL}')();

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const itemSlug = f => slugify(f.n + ' ' + f.c + (f.evd ? ' ' + f.evd : ''));
const SN = Object.fromEntries(S.map(s => [s.id, s.n]));
const cmp = (a, b) => a.localeCompare(b, 'pt-BR');
const fmtD = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const DAYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom', 'var'];
const DOW = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const isE = f => f.k == 'esc';
const hoje = new Date().toISOString().slice(0, 10);

// Agrupa por cidade
const cities = {};
F.forEach(f => { const k = f.c + '|' + f.u; (cities[k] = cities[k] || { c: f.c, u: f.u, items: [] }).items.push(f); });
Object.values(cities).forEach(C => {
  C.slug = slugify(C.c);
  const pts = C.items.filter(f => f.la != null);
  C.la = pts.reduce((s, f) => s + f.la, 0) / (pts.length || 1);
  C.lo = pts.reduce((s, f) => s + f.lo, 0) / (pts.length || 1);
  C.fixed = C.items.filter(f => !isE(f) && !f.evd);
  C.events = C.items.filter(f => f.evd).sort((a, b) => a.evd.localeCompare(b.evd));
  C.esc = C.items.filter(isE);
});
const list = Object.values(cities);
const seen = {};
list.forEach(C => { if (seen[C.slug]) C.slug += '-' + C.u; seen[C.slug] = 1; });
const urlOf = C => `/forro/${C.slug}/`;

const tags = e => [e.a ? (e.a == 'sim' ? 'Tem aula' : 'Aula ' + e.a) : '', e.g ? (e.g == 'sim' ? 'Grátis' : e.g) : ''].filter(Boolean)
  .map(t => `<span class="tag${/grát|grat/i.test(t) ? ' g' : ''}">${esc(t)}</span>`).join('');
const igLink = f => f.ig ? ` · <a href="https://www.instagram.com/${esc(f.ig)}/">@${esc(f.ig)}</a>` : '';
const fonte = f => `<p class="src">${f.su && /^https?:\/\//.test(f.su) ? `<a href="${esc(f.su)}">${esc(f.note || f.sn)}</a>` : esc(f.note || f.sn || '')}</p>`;
const onde = f => [f.ad, f.b].filter(x => x && !/a confirmar|local varia/i.test(x) && x != f.c).filter((x, i, a) => !(i && a[0].includes(x))).join(', ');
const mapa = f => `<a class="go" href="/?f=${itemSlug(f)}">Ver no mapa</a>`;

function cardFixo(f, e) {
  const ask = e.d == 'var' ? `<p class="ask">Sem data fixa. Sabe a próxima? <a href="https://ig.me/m/forronomapa">Manda pra gente</a>.</p>` : '';
  return `<article class="fc"><h4>${esc(f.n)}</h4>${ask}
<p class="meta"><b>${esc(e.h)}</b>${onde(f) ? ' · ' + esc(onde(f)) : ''}</p>
${e.t ? `<p class="meta">${esc(e.t)}${igLink(f)}</p>` : f.ig ? `<p class="meta">${igLink(f).slice(3)}</p>` : ''}
<div class="row">${tags(e)}${mapa(f)}</div>${fonte(f)}</article>`;
}
function cardEvento(f) {
  const e = f.ev[0], d = new Date(f.evd + 'T12:00:00');
  return `<article class="fc ev" data-evd="${f.evd}"><p class="when">${f.fest ? '🎪 Festival · ' : ''}${f.ini ? fmtD(f.ini).slice(0, 5) + ' a ' + fmtD(f.evd).slice(0, 5) : DOW[d.getDay()] + ', ' + fmtD(f.evd).slice(0, 5)} · ${esc(e.h)}</p><h4>${esc(f.n)}</h4>
${onde(f) ? `<p class="meta">${esc(onde(f))}</p>` : ''}${e.t ? `<p class="meta">${esc(e.t)}${igLink(f)}</p>` : ''}
<div class="row">${tags(e)}${mapa(f)}</div>${fonte(f)}</article>`;
}
function cardEscola(f) {
  const r = RECESSO.find(([p]) => f.n.startsWith(p));
  const yn = v => v == 'sim' ? 'sim' : v == 'nao' ? 'não' : v;
  const extra = [f.av ? 'Aula avulsa: ' + yn(f.av) : '', f.ex ? 'Aula experimental: ' + yn(f.ex) : ''].filter(Boolean).join(' · ');
  return `<article class="fc esc"><h4>${esc(f.n)}</h4>
${r ? `<p class="rec" data-de="${r[1]}" data-ate="${r[2]}" hidden>${esc(r[3])}</p>` : ''}
${onde(f) ? `<p class="meta">${esc(onde(f))}${igLink(f)}</p>` : f.ig ? `<p class="meta">${igLink(f).slice(3)}</p>` : ''}
<ul class="turmas">${f.ev.map(e => `<li><b>${esc(DL(e.d, e.n))}</b> · ${esc(e.h)}${e.t ? ' · ' + esc(e.t) : ''}</li>`).join('')}</ul>
${extra ? `<p class="meta">${esc(extra)}</p>` : ''}${f.obs ? `<p class="meta">${esc(f.obs)}</p>` : ''}
<div class="row">${mapa(f)}</div>${fonte(f)}</article>`;
}

const CSS = `:root{color-scheme:light;--bg:#fdf9f1;--ink:#3b1f0e;--mut:#6b4a33;--red:#c8582e;--red2:#a9461f;--yel:#d9a23b;--line:#ecdfc8;--card:#fffdf7;--leaf:#3e7b5a}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
a{color:var(--red2)}h1,h2,h3,h4{font-family:Fredoka,"Arial Rounded MT Bold",system-ui,sans-serif;line-height:1.1;margin:0;text-wrap:balance}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px max(4vw,16px);background:#f6eedb;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--ink)}.brand img{width:48px;height:48px;flex:none}
.brand b{display:block;font:700 22px/1.1 Fredoka,sans-serif}.brand small{display:block;font:500 13px/1.3 Inter,sans-serif;color:var(--red2)}
.top .map{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:#4a2511;color:#fff;text-decoration:none;font-weight:600;font-size:14px;white-space:nowrap}
main{max-width:860px;margin:0 auto;padding:18px max(4vw,16px) 40px;display:grid;gap:22px}
.crumb{font-size:13px;color:var(--mut)}.crumb a{color:var(--mut)}
h1{font-size:clamp(32px,6vw,48px);color:var(--red)}.lead{margin:8px 0 0;font-size:17px}
#mini{height:260px;border-radius:16px;border:1.5px solid var(--line);background:#efe7d3}
h2{font-size:24px}h3{font:700 13px Inter,sans-serif;color:var(--red2);text-transform:uppercase;letter-spacing:.04em;margin:8px 0 0}
section{display:grid;gap:12px}.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr))}
.fc{display:grid;gap:4px;padding:14px;border:1.5px solid var(--line);border-radius:14px;background:var(--card);box-shadow:4px 4px 0 var(--yel)}
.fc.ev{box-shadow:4px 4px 0 var(--red)}.fc.esc{box-shadow:4px 4px 0 var(--leaf)}
.fc h4{font:700 17px/1.25 Inter,sans-serif}.meta{margin:0;font-size:14px;color:var(--mut)}.meta b{color:var(--ink)}
.when{margin:0;font:700 13px Inter,sans-serif;color:var(--red2);text-transform:uppercase}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:4px}
.tag{padding:2px 9px;border-radius:999px;font:600 12px Inter,sans-serif;background:#e6efe8;color:#2f5f45}.tag.g{background:#fbeccc;color:#7a5410}
.go{margin-left:auto;font:600 13px Inter,sans-serif;min-height:32px;display:inline-flex;align-items:center}
.ask{margin:0;padding:6px 10px;border-radius:10px;background:#f5effc;color:#5b3590;font-size:13px;font-weight:600}.ask a{color:#5b3590}
.src{margin:2px 0 0;font-size:12px;color:#8a6a52}.src a{color:#8a6a52}
.rec{margin:0;padding:6px 10px;border-radius:10px;background:#fbeccc;color:#7a5410;font-size:13px;font-weight:600}
.turmas{margin:0;padding-left:18px;font-size:14px;color:var(--mut)}.turmas b{color:var(--ink)}
.cities{display:flex;flex-wrap:wrap;gap:8px}.cities a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);text-decoration:none;font-weight:600;font-size:14px}
.cta{padding:16px;border-radius:14px;border:1.5px dashed #d9c7a3;background:#fffaf0}
.cta a.b{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:var(--red);color:#fff;text-decoration:none;font-weight:600}
footer{max-width:860px;margin:0 auto;padding:0 max(4vw,16px) 40px;font-size:13px;color:var(--mut)}
@media(max-width:520px){.top .map{padding:0 12px}.brand small{display:none}}`;

function head(title, desc, url, extra = '') {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og.png">
<meta name="theme-color" content="#f6eedb">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
${extra}<style>${CSS}</style>
</head>
<body>
<header class="top"><a class="brand" href="/"><img src="/icon.png" alt=""><span><b>Forró no Mapa</b><small>Todo forró do Brasil num só lugar</small></span></a><a class="map" href="/">Abrir o mapa</a></header>
`;
}
const foot = `<footer><p>Forró no Mapa · <a href="https://www.instagram.com/forronomapa/">@forronomapa</a> · Feito por forrozeiros. Cada forró mostra a fonte e a data da informação: antes de sair de casa, confira no Instagram da casa. Mapa: © colaboradores do OpenStreetMap.</p><p><a href="/forro/">Forró em todas as cidades</a> · <a href="/">Mapa de todos os forrós</a></p></footer>`;

function cityPage(C) {
  const UF = C.u.toUpperCase(), est = SN[C.u] || UF;
  const groups = {};
  C.fixed.forEach(f => f.ev.forEach(e => { const k = e.d + (e.n ? '#' + e.n : ''); (groups[k] = groups[k] || { d: e.d, n: e.n, rows: [] }).rows.push([f, e]); }));
  const nr = n => !n ? 0 : n == 'xu' ? 0.5 : n == 'u' ? 9 : +n;
  const gs = Object.values(groups).sort((a, b) => DAYS.indexOf(a.d) - DAYS.indexOf(b.d) || nr(a.n) - nr(b.n));
  gs.forEach(g => g.rows.sort((a, b) => cmp(a[0].n, b[0].n)));
  const nf = C.fixed.length, ne = C.esc.length, nev = C.events.length;
  const partes = [nf ? `${nf} forró${nf > 1 ? 's' : ''} fixo${nf > 1 ? 's' : ''}` : '', ne ? `${ne} escola${ne > 1 ? 's' : ''} e aula${ne > 1 ? 's' : ''}` : ''].filter(Boolean);
  const resumo = (partes.length ? partes.join(' e ') : 'Eventos de forró') + (nev ? `, além de eventos com data marcada` : '');
  const dias = [...new Set(C.fixed.flatMap(f => f.ev.map(e => e.d)).filter(d => d != 'var'))].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
  const diasTxt = dias.length ? ` Tem forró ${dias.length == 7 ? 'todos os dias da semana' : 'em ' + dias.map(d => DL(d).toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' e $1')}.` : '';
  const near = list.filter(o => o != C).map(o => [o, (o.la - C.la) ** 2 + ((o.lo - C.lo) * Math.cos(C.la * Math.PI / 180)) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, 6).map(x => x[0]);
  const url = urlOf(C);
  const title = `Forró em ${C.c} (${UF}) hoje e toda semana | Forró no Mapa`;
  const desc = `Onde tem forró em ${C.c}: ${resumo.toLowerCase()}. Dia, horário, endereço e Instagram de cada um, com a fonte e a data da informação.`;
  const pins = C.items.filter(f => f.la != null).map(f => ({ la: f.la, lo: f.lo, n: f.n, s: itemSlug(f), e: isE(f) ? 1 : 0, d: f.evd || '' }));
  const ld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Brasil', item: SITE + '/forro/' },
    { '@type': 'ListItem', position: 2, name: est, item: SITE + '/forro/#' + C.u },
    { '@type': 'ListItem', position: 3, name: C.c, item: SITE + url }] }]
    .concat(C.events.map(f => ({ '@context': 'https://schema.org', '@type': 'Event', name: f.n, startDate: f.ini || f.evd, endDate: f.ini ? f.evd : undefined,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
      description: f.ev[0].t || undefined,
      location: { '@type': 'Place', name: (f.ad || f.n).split(',')[0], address: { '@type': 'PostalAddress', streetAddress: f.ad || undefined, addressLocality: C.c, addressRegion: UF, addressCountry: 'BR' } } })));
  return head(title, desc, url, `<link rel="stylesheet" href="/leaflet/leaflet.css">\n<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n`) + `<main>
<nav class="crumb" aria-label="Você está em"><a href="/forro/">Brasil</a> › <a href="/forro/#${C.u}">${esc(est)}</a> › ${esc(C.c)}</nav>
<div><h1>Forró em ${esc(C.c)}</h1><p class="lead">${esc(resumo)} em ${esc(C.c)} (${UF}).${esc(diasTxt)} Cada um com dia, horário, endereço e a fonte da informação.</p></div>
<div id="mini" role="img" aria-label="Mapa dos forrós de ${esc(C.c)}"></div>
${gs.length ? `<section><h2>Forró toda semana</h2>${gs.map(g => `<h3>${esc(DL(g.d, g.n))}</h3><div class="grid">${g.rows.map(([f, e]) => cardFixo(f, e)).join('')}</div>`).join('')}</section>` : ''}
${nev ? `<section id="eventos"><h2>Próximos eventos</h2><div class="grid">${C.events.map(cardEvento).join('')}</div></section>` : ''}
${ne ? `<section><h2>Escolas e aulas de forró</h2><div class="grid">${C.esc.map(cardEscola).join('')}</div></section>` : ''}
<section class="cta"><h2 style="font-size:20px">Conhece um forró em ${esc(C.c)} que não está aqui?</h2><p class="meta">Forró, escola ou baile com data: manda pra gente no Instagram que a gente confere e coloca no mapa.</p><p style="margin:6px 0 0"><a class="b" href="https://ig.me/m/forronomapa">Mandar no Instagram</a></p></section>
<section><h2 style="font-size:20px">Forró perto de ${esc(C.c)}</h2><div class="cities">${near.map(o => `<a href="${urlOf(o)}">${esc(o.c)} (${o.u.toUpperCase()})</a>`).join('')}</div></section>
</main>
${foot}
<script src="/leaflet/leaflet.js"></script>
<script>
{const P=${JSON.stringify(pins).replace(/</g, '\\u003c')};const t=new Date(),h=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
document.querySelectorAll('[data-evd]').forEach(e=>{if(e.dataset.evd<h)e.remove()});const s=document.getElementById('eventos');if(s&&!s.querySelector('[data-evd]'))s.remove();
document.querySelectorAll('.rec').forEach(e=>{e.hidden=!(h>=e.dataset.de&&h<e.dataset.ate)});
try{const m=L.map('mini',{scrollWheelZoom:false,dragging:!L.Browser.mobile,tap:false});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(m);
const V=P.filter(p=>!p.d||p.d>=h);V.forEach(p=>{const k=p.e?L.marker([p.la,p.lo],{icon:L.divIcon({className:'',html:'<span style="display:block;width:14px;height:14px;border-radius:3px;background:#3e7b5a;border:2px solid #fff"></span>',iconSize:[14,14]})}):L.circleMarker([p.la,p.lo],{radius:8,color:'#fff',weight:2,fillColor:p.d?'#f2b632':'#c8582e',fillOpacity:1});
k.bindTooltip(p.n);k.on('click',()=>location.href='/?f='+p.s);k.addTo(m)});
if(V.length)m.fitBounds(L.latLngBounds(V.map(p=>[p.la,p.lo])).pad(.3),{maxZoom:14});else m.setView([${C.la.toFixed(4)},${C.lo.toFixed(4)}],12)}catch(e){document.getElementById('mini').remove()}}
</script>
<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "58b0fab5671d4110896128bfd0654579"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`;
}

function indexPage() {
  const byU = {};
  list.forEach(C => (byU[C.u] = byU[C.u] || []).push(C));
  const us = Object.keys(byU).sort((a, b) => cmp(SN[a] || a, SN[b] || b));
  const title = 'Forró por cidade: onde tem forró no Brasil | Forró no Mapa';
  const desc = `Forró em ${list.length} cidades do Brasil: escolha a sua e veja os forrós fixos, eventos e escolas, com dia, horário, endereço e Instagram.`;
  return head(title, desc, '/forro/') + `<main>
<div><h1>Forró por cidade</h1><p class="lead">Forró em ${list.length} cidades de ${us.length} estados. Escolha a sua cidade.</p></div>
${us.map(u => `<section id="${u}"><h2>${esc(SN[u] || u.toUpperCase())}</h2><div class="cities">${byU[u].sort((a, b) => cmp(a.c, b.c)).map(C => `<a href="${urlOf(C)}">${esc(C.c)} · ${C.items.length}</a>`).join('')}</div></section>`).join('\n')}
</main>
${foot}
<!-- Cloudflare Web Analytics --><script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "58b0fab5671d4110896128bfd0654579"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`;
}

// Escreve tudo (apaga páginas de cidades que saíram do mapa)
const OUT = path.join(ROOT, 'forro');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), indexPage());
list.forEach(C => { const d = path.join(OUT, C.slug); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'index.html'), cityPage(C)); });
const urls = ['/', '/forro/', ...list.map(urlOf).sort()];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${hoje}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`${list.length} cidades geradas em forro/, sitemap com ${urls.length} endereços`);
