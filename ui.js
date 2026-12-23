/* ---------- interface da versão de lançamento ---------- */
const IG_DM='https://ig.me/m/forronomapa';
let sel=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fr=a=>a<=30?['ok','Confirmado']:a<=90?['mid','Sem confirmação recente']:['old','Precisa de confirmação'];
const confD=a=>{const d=new Date(Date.now()-a*864e5);return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()};
const conf=f=>f.age>=900?'<span class="conf old">Sem data de confirmação: confira antes de ir</span>':f.age<=30?`<span class="conf">✓ Conferido em ${confD(f.age)}</span>`:f.age<=90?`<span class="conf mid">Conferido em ${confD(f.age)} (há ${f.age} dias)</span>`:`<span class="conf old">Última confirmação em ${confD(f.age)}: confira antes de ir</span>`;
const COL={ok:'#3e8a52',mid:'#d98e04',old:'#8a8580'};
const enc=encodeURIComponent;
const byId=id=>F.find(f=>f.id==id);
const slug=f=>(f.n+' '+f.c+(f.evd?' '+f.evd:'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const linkOf=f=>location.origin+location.pathname+'?f='+slug(f);
async function share(f){const url=linkOf(f),e0=f.ev[0],text=`${f.n} (${f.c}): ${f.ev.map(e=>DL(e.d,e.n).toLowerCase()).join(', ')}. Vi no Forró no Mapa:`;
  if(navigator.share){try{await navigator.share({title:f.n+' · Forró no Mapa',text,url});return}catch(e){if(e&&e.name=='AbortError')return}}
  try{await navigator.clipboard.writeText(text+' '+url);flash('Link copiado! É só colar no WhatsApp ou no Instagram.')}catch(e){prompt('Copie o link:',url)}}
function flash(t){const b=$('#shareok');if(b){b.textContent=t;b.hidden=false;clearTimeout(b._t);b._t=setTimeout(()=>b.hidden=true,3000)}}
const dopt=Object.entries(D).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
const SN=Object.fromEntries(S.map(s=>[s.id,s.n])),cmp=(a,b)=>a.localeCompare(b,'pt-BR');
const opt=(v,t,l,n)=>`<option value="${esc(v)}" data-l="${esc(l)}">${esc(t)} (${n})</option>`;
const uopt=[...new Set(F.map(f=>f.u))].sort((a,b)=>cmp(SN[a]||a,SN[b]||b)).map(u=>{const fs=F.filter(f=>f.u==u);let o='';
  const gs=fs.filter(f=>f.gsp).length,gb=fs.filter(f=>f.gbh).length;
  if(gs)o+=opt('gsp','Grande São Paulo','Grande São Paulo',gs);if(gb)o+=opt('gbh','Grande BH','Grande BH',gb);
  const cs={};fs.filter(f=>!f.gsp&&!f.gbh).forEach(f=>cs[f.c]=(cs[f.c]||0)+1);
  o+=Object.keys(cs).sort(cmp).map(c=>opt('c:'+c,c,c,cs[c])).join('');
  const multi=(gs?1:0)+(gb?1:0)+Object.keys(cs).length>1;
  return `<optgroup label="${esc(SN[u]||u)}">${multi?opt(u,u=='df'?'Todo o DF':'Todo o estado',SN[u]||u,fs.length):''}${o}</optgroup>`}).join('');
const rl=()=>{const o=$('#fu').selectedOptions[0];return o?(o.dataset.l||o.textContent):''};
$('#fd').insertAdjacentHTML('beforeend',dopt);$('#fu').insertAdjacentHTML('beforeend',uopt);


const AG={gsp:[['agendadoforrosp'],['agendadeforro']],sp:[['agendadoforrosp'],['agendadeforro']],gbh:[['forropesadobh']],mg:[['forropesadobh']],rj:[['agendaforronorio']],ba:[['forrodesalvador']],df:[['lelele_godoy'],['esseforroenosso.com.br','https://esseforroenosso.com.br/agenda.html']],pr:[['forro_fiucuritiba']],es:[['forrovilavelhaoficial']],'c:Itacaré':[['forroemitacare']],'c:São Carlos':[['temforroemsaocarlos']],'c:Araraquara':[['temforroemsaocarlos']],'c:Ribeirão Preto':[['temforroemsaocarlos']]};
function renderAgenda(){const r=$('#fu').value;let k=r;
  if(r.startsWith('c:')){const f=F.find(x=>x.c==r.slice(2));k=AG[r]?r:(f?(f.gsp?'gsp':f.gbh?'gbh':f.u):'')}
  const L1=AG[k];const lbl=rl();
  $('#agenda').innerHTML=L1?`Quer a programação completa da semana em ${esc(lbl)}? Siga ${L1.map(([h,url])=>`<a href="${esc(url||'https://www.instagram.com/'+h+'/')}" target="_blank" rel="noopener">${url?esc(h):'@'+esc(h)}</a>`).join(' e ')}, ${L1.length>1?'as agendas':'a agenda'} de forró da cidade.`:''}

/* mapa */
const BR=[[-33.8,-74],[5.3,-34.7]];
const map=L.map('map',{zoomControl:true,attributionControl:false,scrollWheelZoom:false,minZoom:3,maxBounds:[[-40,-85],[12,-25]]}).fitBounds(BR);
L.control.attribution({prefix:'<a href="https://leafletjs.com">Leaflet</a>'}).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
map.on('focus',()=>map.scrollWheelZoom.enable());map.on('blur',()=>map.scrollWheelZoom.disable());
map.zoomControl.setPosition('bottomright');
if(innerWidth>=860)$('#leg').open=true;
const layer=L.layerGroup().addTo(map),MK={};

function evs(f){const d=$('#fd').value;return f.ev.filter(e=>!d||e.d==d)}
function inRegion(f){const r=$('#fu').value;return !(r=='gsp'?!f.gsp:r=='gbh'?!f.gbh:r.startsWith('c:')?f.c!=r.slice(2):(r&&f.u!=r))}
const isE=f=>f.k=='esc';
function kindOk(f){const k=$('#fk').value;return k=='fest'?!!f.fest:k=='all'||(k=='esc'?isE(f):!isE(f))}
const quando=f=>f.ini?fmtD(f.ini).slice(0,5)+' a '+fmtD(f.evd).slice(0,5):fmtD(f.evd).slice(0,5);
const nrm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const qv=()=>nrm($('#fq').value.trim().replace(/^@/,''));
function qOk(f){const q=qv();if(!q)return true;const h=nrm([f.n,f.b,f.c,f.ad,f.ig,SN[f.u],f.ev.map(e=>e.t).join(' ')].join(' '));return q.split(/\s+/).every(w=>h.includes(w))}
function match(f){if(qv()){if(!qOk(f))return false}else if(!inRegion(f)||!kindOk(f))return false;if(isE(f)&&!$('#fd').value)return !$('#fg').checked;if(isE(f)&&f.rec)return false;const e=evs(f);return e.length&&(!$('#fa').checked||e.some(x=>x.a))&&(!$('#fg').checked||e.some(x=>x.g))}
function regionView(){const r=$('#fu').value;
  if(!r){map.fitBounds(BR);return}
  if(r=='gsp'){map.fitBounds([[-23.75,-46.85],[-23.42,-46.42]]);return}
  if(r=='gbh'){map.fitBounds([[-20.0,-44.09],[-19.79,-43.88]]);return}
  const L1=F.filter(f=>f.la!=null&&inRegion(f));
  if(L1.length){const b=L.latLngBounds(L1.map(f=>[f.la,f.lo]));map.fitBounds(b.pad(.25),{maxZoom:14})}else map.fitBounds(BR)}
function drawPins(){layer.clearLayers();
  F.filter(f=>f.la!=null&&match(f)).sort((a,b)=>(a.id==sel)-(b.id==sel)).forEach(f=>{const[k]=fr(f.age),s=f.id==sel;
    const m=isE(f)?L.marker([f.la,f.lo],{icon:L.divIcon({className:'pin-esc'+(s?' s':''),iconSize:s?[20,20]:[14,14]}),keyboard:false}).addTo(layer):L.circleMarker([f.la,f.lo],f.evd?{radius:s?12:9,color:s?'#3b1f0e':'#3b1f0e',weight:s?3:2,fillColor:'#f2b632',fillOpacity:1}:f.vr?{radius:s?11:7,color:s?'#3b1f0e':'#fff',weight:s?3:2.5,dashArray:s?null:'3 2',fillColor:'#8a5cc7',fillOpacity:1}:{radius:s?11:7,color:s?'#3b1f0e':'#fff',weight:s?3:2,fillColor:COL[k],fillOpacity:1}).addTo(layer);
    m.bindTooltip(`${esc(f.n)} · ${esc(f.b||f.c)}`);m.on('click',()=>pick(f.id,false));MK[f.id]=m})}

function links(f){const uf=f.u.toUpperCase(),q=`${f.n} ${f.b} ${f.c}`;
  const vago=x=>/a confirmar|local varia/i.test(x),mq=[...new Set([f.n,f.ad,f.b].filter(x=>x&&!vago(x)))].concat(f.c+' - '+uf).join(', ');
  return `<div class="links"><a href="https://www.google.com/maps/search/?api=1&query=${enc(mq)}" target="_blank" rel="noopener">Como chegar</a>${f.ig?`<a class="ig" href="https://www.instagram.com/${enc(f.ig)}/" target="_blank" rel="noopener">@${esc(f.ig)}</a>`:`<a class="ig" href="https://www.google.com/search?q=${enc(q+' instagram')}" target="_blank" rel="noopener">Procurar Instagram</a>`}${f.su?`<a href="${esc(f.su)}" target="_blank" rel="noopener">Fonte: ${esc(f.sn)}</a>`:''}<button type="button" class="shr" data-share="${f.id}">Compartilhar este forró</button></div><p id="shareok" class="note" hidden></p>`}
function renderHoje(){const td=DK[new Date().getDay()],nst=(td=='sab'||td=='dom')?'neste':'nesta',L1=F.filter(f=>!isE(f)&&inRegion(f)&&f.ev.some(HOJE));
  const lbl=rl(),onde=$('#fu').value?'em '+esc(lbl):'no Brasil';
  $('#hoje').innerHTML=`<div class="hj-top"><h2>Tem forró hoje?</h2><span>${L1.length?`Sim! ${L1.length} forró${L1.length>1?'s':''} ${onde} ${nst} ${D[td].toLowerCase()}`:`Nenhum forró no mapa ${onde} ${nst} ${D[td].toLowerCase()}. Conhece algum? <a href="${IG_DM}" target="_blank" rel="noopener">Conta pra gente!</a>`}</span>${L1.length?'<button id="hjall">Ver todos no mapa</button>':''}</div>
  <div class="hj-row">${L1.sort((a,b)=>a.age-b.age).map(f=>{const e=f.ev.find(x=>x.d==td),[k]=fr(f.age);return `<button class="hj" data-id="${f.id}"><span class="dot ${k}"></span><b>${esc(f.n)}</b><small>${esc(f.b||f.c)}</small><small>${esc(e.h)}${e.a?' · tem aula':''}${e.g?' · grátis':''}</small></button>`}).join('')}</div>`}
function render(){
  $('#fest').setAttribute('aria-pressed',$('#fk').value=='fest');{const d=$('#fd').value;$('#today').setAttribute('aria-pressed',d&&d==DK[new Date().getDay()]);$('#amanha').setAttribute('aria-pressed',d&&d==DK[(new Date().getDay()+1)%7])}
  drawPins();renderHoje();renderAgenda();
  const vis=F.filter(match);if($('#fk').value=='fest')vis.sort((a,b)=>(a.ini||a.evd).localeCompare(b.ini||b.evd)||a.evd.localeCompare(b.evd));const cities=new Set(vis.map(f=>f.c)).size,ne=vis.filter(isE).length,nf=vis.length-ne;
  $('#count').textContent=!vis.length?(qv()?'Nada encontrado com essa busca':'Nada com esses filtros'):[nf?($('#fk').value=='fest'?`${nf} data${nf==1?'':'s'} de festival`:`${nf} forró${nf==1?'':'s'}`):'',ne?`${ne} escola${ne==1?'':'s'}`:''].filter(Boolean).join(' e ')+` em ${cities} cidade${cities==1?'':'s'}`;
  $('#list').innerHTML=vis.map(f=>{const[k]=fr(f.age),e=evs(f);return `<button class="it ${f.id==sel?'sel':''}" data-id="${f.id}"><span><b>${esc(f.n)}</b><small>${f.tip?'💛 ':''}${esc(f.b?f.b+' · '+f.c:f.c+' ('+f.u.toUpperCase()+')')} · ${e.map(x=>(x.d=='var'?'horários a confirmar':(x.n?x.n+'º '+D[x.d].slice(0,3).toLowerCase():DL(x.d).slice(0,3))+(x.h.includes('confirmar')?'':' '+x.h.split('–')[0]))).join(', ')}</small></span>${isE(f)?(f.rec?'<span class="tag old">Em recesso</span>':'<span class="tag esc">Escola</span>'):f.evd?`<span class="tag ev">${f.fest?'🎪 Festival':'Evento'} ${quando(f)}</span>`:f.vr?'<span class="tag vr">Sem dia fixo</span>':`<span class="tag ${k}">${{ok:'Confirmado',mid:'Atenção',old:'Verificar'}[k]}</span>`}</button>`}).join('')||`<div class="detail"><b>Ainda não tem forró nesse filtro.</b><p class="note">Conhece algum? <a href="${IG_DM}" target="_blank" rel="noopener">Manda pra gente no Instagram</a> e ele entra no mapa.</p></div>`;
  const f=byId(sel);
  if(f&&isE(f)){const yn=v=>v=='sim'?'Sim':v=='nao'?'Não':v||'Pergunte à escola';
  $('#detail').innerHTML=`<span class="tag esc">Escola de forró</span><h3>${esc(f.n)}</h3>${conf(f)}${f.rec?`<div class="vrn">📅 <b>${esc(f.rec)}</b></div>`:''}<div class="note">${esc(f.note)}</div>
  <dl class="facts"><dt>Onde</dt><dd>${esc(f.b)}${f.b?', ':''}${esc(f.c)} (${f.u.toUpperCase()})</dd>${f.ad?`<dt>Endereço</dt><dd>${esc(f.ad)}</dd>`:''}<dt>Aula avulsa</dt><dd>${esc(yn(f.av))}</dd><dt>Aula experimental</dt><dd>${esc(yn(f.ex))}</dd><dt>Precisa de par</dt><dd>${esc(yn(f.par))}</dd></dl>
  <div class="prog">${f.ev.map(e=>`<div><b>${e.d=='var'?'Turmas':DL(e.d)}</b><span>${esc(e.h)}${e.t?` · ${esc(e.t)}`:''}</span></div>`).join('')}</div>${f.obs?`<p class="note">${esc(f.obs)}</p>`:''}
  ${links(f).replace('Compartilhar este forró','Compartilhar esta escola')}
  <p class="note fix">É da escola ou faz aula lá? <a href="${IG_DM}" target="_blank" rel="noopener">Mande turmas, preços e se aceita aula avulsa</a> que a gente atualiza.</p>`}
  else if(f){const[k,l]=fr(f.age);
  $('#detail').innerHTML=`${f.evd?(f.fest?`<span class="tag ev">🎪 Festival · ${f.ini?quando(f):DL(f.ev[0].d).toLowerCase()+', '+quando(f)}</span>`:`<span class="tag ev">⭐ Evento · ${DL(f.ev[0].d).toLowerCase()}, ${fmtD(f.evd).slice(0,5)}</span>`):''}${!f.evd&&f.vr?'<span class="tag vr">Sem dia fixo</span>':f.evd?'':`<span class="tag ${k}">${l}</span>`}<h3>${esc(f.n)}</h3>${conf(f)}${f.vr?`<div class="vrn">📅 <b>Esse forró não tem dia fixo.</b> Rola de tempos em tempos, então confira a próxima data no Instagram${f.ig?` <a href="https://www.instagram.com/${enc(f.ig)}/" target="_blank" rel="noopener">@${esc(f.ig)}</a>`:''} antes de ir.<br>Sabe a próxima data? <a href="${IG_DM}" target="_blank" rel="noopener">Manda pra gente</a> que a gente avisa todo mundo.</div>`:''}
  <div class="note">${esc(f.note)}</div>${f.tip?`<div class="tip">💛 Dica de <a href="https://www.instagram.com/${enc(f.tip)}/" target="_blank" rel="noopener">@${esc(f.tip)}</a>. Valeu por ajudar a manter o mapa vivo!</div>`:''}
  <dl class="facts"><dt>Onde</dt><dd>${esc(f.b)}${f.b?', ':''}${esc(f.c)} (${f.u.toUpperCase()})</dd>${f.ad?`<dt>Endereço</dt><dd>${esc(f.ad)}</dd>`:''}</dl>
  <div class="prog">${f.ev.map(e=>`<div><b${e.n?" class=\"mo\"":""}>${DL(e.d,e.n)}</b><span>${esc(e.h)}${e.t?` · ${esc(e.t)}`:''}<br>${e.a?`<span class="mini">${e.a=='sim'?'Tem aula':'Aula '+esc(e.a)}</span>`:''}${e.g?`<span class="mini g">Grátis</span>`:''}</span></div>`).join('')}</div>
  ${links(f)}
  <p class="note fix">Mudou o dia, o horário ou acabou? <a href="${IG_DM}" target="_blank" rel="noopener">Avise a gente no Instagram</a>. Quem dança é quem mantém o mapa vivo.</p>`}
  else $('#detail').innerHTML='<p class="note">Toque num ponto do mapa ou num nome da lista para ver dia, horário, endereço e o Instagram da casa.</p>';
  $('#detail').classList.toggle('vazio',!f);
}
function pick(id,fly=true){sel=+id;const f=byId(sel);render();if(f)try{history.replaceState(null,'',location.pathname+'?f='+slug(f))}catch(e){}
  if(f&&f.la!=null&&fly)map.flyTo([f.la,f.lo],Math.max(map.getZoom(),14),{duration:.6})}
function refilter(){if(sel&&!match(byId(sel)))sel=null;render()}
$('#hoje').addEventListener('click',e=>{if(e.target.id=='hjall'){$('#fd').value=DK[new Date().getDay()];refilter();regionView();return}
  const b=e.target.closest('.hj');if(b){if(!match(byId(b.dataset.id)))$('#fd').value='';pick(b.dataset.id);$('#map').scrollIntoView({behavior:'smooth',block:'center'})}});
$('#detail').addEventListener('click',e=>{const b=e.target.closest('[data-share]');if(b)share(byId(b.dataset.share))});
$('#list').addEventListener('click',e=>{const b=e.target.closest('.it');if(b){pick(b.dataset.id);if(innerWidth<860)$('#map').scrollIntoView({behavior:'smooth',block:'center'})}});
$('#fu').addEventListener('change',()=>{sel=null;regionView();render()});
['#fk','#fd','#fa','#fg'].forEach(s=>$(s).addEventListener('change',refilter));
{let qt;$('#fq').addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(()=>{sel=null;render();if(!qv()){regionView();return}const L1=F.filter(f=>f.la!=null&&match(f));if(L1.length)map.fitBounds(L.latLngBounds(L1.map(f=>[f.la,f.lo])).pad(.25),{maxZoom:14})},250)})}
const dk=o=>DK[(new Date().getDay()+o)%7];
$('#fest').addEventListener('click',()=>{$('#fk').value=$('#fk').value=='fest'?'':'fest';refilter()});
$('#today').addEventListener('click',()=>{$('#fd').value=$('#fd').value==dk(0)?'':dk(0);refilter()});
$('#amanha').addEventListener('click',()=>{$('#fd').value=$('#fd').value==dk(1)?'':dk(1);refilter()});
$('#mb').addEventListener('click',()=>{const n=$('#nav'),on=!n.classList.contains('on');n.classList.toggle('on',on);$('#mb').setAttribute('aria-expanded',on)});
$('#nav').addEventListener('click',e=>{if(e.target.closest('a')){$('#nav').classList.remove('on');$('#mb').setAttribute('aria-expanded',false)}});
$('#near').addEventListener('click',()=>{const b=$('#near');
  if(!navigator.geolocation){b.textContent='📍 Localização indisponível';return}
  b.textContent='📍 Procurando…';
  navigator.geolocation.getCurrentPosition(p=>{const la=p.coords.latitude,lo=p.coords.longitude;
    let best=null,bd=1e9;F.forEach(f=>{if(f.la==null)return;const d=(f.la-la)**2+((f.lo-lo)*Math.cos(la*Math.PI/180))**2;if(d<bd){bd=d;best=f}});
    if(!best){b.textContent='📍 Perto de mim';return}
    const s=$('#fu'),opts=[...s.options].map(o=>o.value);
    s.value=best.gsp?'gsp':best.gbh?'gbh':opts.includes('c:'+best.c)?'c:'+best.c:best.u;
    sel=null;regionView();render();b.textContent='📍 '+(rl()||'Perto de mim');
  },()=>{b.textContent='📍 Não deu para achar você';setTimeout(()=>b.textContent='📍 Perto de mim',3000)},{timeout:8000,maximumAge:600000});
});
{const FF=F.filter(f=>!isE(f));$('#total').textContent=`${FF.length} forrós em ${new Set(FF.map(f=>f.c)).size} cidades`}
render();
// Link direto para um forró, escola ou evento: ?f=nome-cidade (e o formato antigo #f=). Funciona também com o site já aberto.
function abrirLink(){const q=new URLSearchParams(location.search).get('f'),h=(location.hash.match(/^#f=([a-z0-9-]+)/)||[])[1],k=q||h;if(!k)return;
  const f=F.find(x=>slug(x)==k)||F.find(x=>slug(x).startsWith(k));if(!f)return;
  const s=$('#fu'),o=[...s.options].map(x=>x.value);s.value=f.gsp?'gsp':f.gbh?'gbh':o.includes('c:'+f.c)?'c:'+f.c:f.u;regionView();pick(f.id,false);
  if(f.la!=null)map.setView([f.la,f.lo],15);setTimeout(()=>$('#detail').scrollIntoView({block:'start'}),300)}
abrirLink();addEventListener('hashchange',abrirLink);addEventListener('popstate',abrirLink);
