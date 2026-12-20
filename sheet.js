/* Celular: o mapa ocupa a tela e a lista vira uma gaveta que se puxa (recolhida, meia altura, inteira). */
(function(){
const mq=matchMedia('(max-width:860px)');
const m0=mq.matches;let mt;if(mq.addEventListener)mq.addEventListener('change',()=>{clearTimeout(mt);mt=setTimeout(()=>{if(mq.matches!=m0)location.reload()},500)});
if(!mq.matches)return;
document.body.classList.add('m');
const side=document.querySelector('.side'),hd=document.querySelector('.top');
const leg=document.getElementById('leg');if(leg)side.appendChild(leg);
[...document.querySelectorAll('body > section, body > footer')].forEach(s=>side.appendChild(s));
const g=document.createElement('button');g.type='button';g.className='grab';g.innerHTML='<span></span>';side.prepend(g);
const PEEK=212;let H=0,st='peek';
const pos=s=>s=='full'?0:s=='half'?Math.round(H*.5):Math.max(0,H-PEEK);
function set(s,inst){st=s;if(inst)side.style.transition='none';side.style.transform=`translateY(${pos(s)}px)`;
  if(inst){void side.offsetHeight;side.style.transition=''}
  g.setAttribute('aria-label',s=='full'?'Recolher a lista':'Mostrar mais da lista');g.setAttribute('aria-expanded',s!='peek');if(s!='full')side.scrollTop=0}
function measure(){const hh=Math.round(hd.getBoundingClientRect().height);H=innerHeight-hh;side.style.top=hh+'px';
  document.documentElement.style.setProperty('--hh',hh+'px');set(st,true);map.invalidateSize()}
// arrastar pela alça (toque simples alterna recolhida > meia > inteira)
let y0=null,t0=0,moved=false;
g.addEventListener('pointerdown',e=>{y0=e.clientY;t0=pos(st);moved=false;try{g.setPointerCapture(e.pointerId)}catch(_){}side.style.transition='none'});
g.addEventListener('pointermove',e=>{if(y0==null)return;const dy=e.clientY-y0;if(Math.abs(dy)>5)moved=true;side.style.transform=`translateY(${Math.max(0,Math.min(pos('peek'),t0+dy))}px)`});
g.addEventListener('pointerup',e=>{if(y0==null)return;side.style.transition='';const y=Math.max(0,Math.min(pos('peek'),t0+e.clientY-y0));y0=null;
  if(!moved){set(st=='peek'?'half':st=='half'?'full':'peek');return}
  set(['full','half','peek'].map(s=>[s,Math.abs(pos(s)-y)]).sort((a,b)=>a[1]-b[1])[0][0])});
g.addEventListener('pointercancel',()=>{y0=null;side.style.transition='';set(st)});
g.addEventListener('keydown',e=>{if(e.key=='ArrowUp'){e.preventDefault();set(st=='peek'?'half':'full')}if(e.key=='ArrowDown'){e.preventDefault();set(st=='full'?'half':'peek')}});
// o mapa considera a parte coberta pela gaveta e pela busca
const fb=map.fitBounds.bind(map);
map.fitBounds=(b,o)=>fb(b,Object.assign({paddingTopLeft:[16,120],paddingBottomRight:[16,H-pos(st)+16]},o||{}));
function centrar(f){if(!f||f.la==null)return;const z=Math.max(map.getZoom(),14),vy=(120+pos(st))/2;
  map.flyTo(map.unproject(map.project([f.la,f.lo],z).add([0,H/2-vy]),z),z,{duration:.6})}
const pick0=pick;
pick=function(id,fly=true){pick0(id,false);if(st!='half')set('half');side.scrollTop=0;if(fly)centrar(byId(+id))};
side.addEventListener('click',e=>{if(e.target.id=='hjall')set('peek')});
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(measure,150)});
measure();
if(sel){set('half',true);centrar(byId(sel))}else regionView();
})();
