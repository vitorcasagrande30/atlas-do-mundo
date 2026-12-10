/* Atlas do Mundo: interface. Tooltip ao lado do cursor, barra de botões com cara de menu, abas no topo. Corre depois de h1.js */
(function(){
  const ic=p=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'>${p}</svg>`)}")`;
  const IC={srBtn:"<circle cx='11' cy='11' r='7'/><path d='M20 20l-4-4'/>", cmpBtn:"<path d='M5 20V9M12 20V4M19 20v-7'/>", tlBtn:"<path d='M4 7h16M4 12h16M4 17h16'/>", lgBtn:"<path d='M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'/>", blocBtn:"<path d='M5 21V4h11l-2 4 2 4H5'/>"};
  let css=Object.keys(IC).map(k=>`#${k}::before{-webkit-mask-image:${ic(IC[k])};mask-image:${ic(IC[k])}}`).join('');
  css+=`
#decktip{zoom:1!important}
#chips>.chip>i{display:none}
#chips>.chip::before{content:'';width:22px;height:22px;flex:none;background:currentColor;-webkit-mask-position:center;mask-position:center;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat}
#langBtn::before{display:none}#langBtn svg{width:22px;height:22px;opacity:1}
#chips>.chip{background:rgba(255,240,210,.05);border:1px solid rgba(255,240,210,.14);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;color:var(--ink);transition:.15s}
#chips>.chip:hover{background:rgba(255,240,210,.12);border-color:rgba(227,183,90,.5)}
#chips>.chip.on,#chips:has(#tools.open) #tlBtn,#chips:has(#langMenu.open) #langBtn,#chips:has(#blocMenu.open) #blocBtn{background:linear-gradient(180deg,rgba(227,183,90,.3),rgba(227,183,90,.1));border-color:rgba(227,183,90,.7);color:var(--gold2)}
#tools .mh{display:flex;align-items:center;justify-content:space-between;padding:2px 4px 6px 10px;margin-bottom:4px;border-bottom:1px solid var(--line2);font-family:Cinzel,serif;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:12.5px;color:var(--gold2)}
#tools .mh button{all:unset;cursor:pointer;width:32px;height:32px;display:grid;place-items:center;border-radius:8px;font-size:20px;color:var(--ink2)}#tools .mh button:hover{background:rgba(255,240,210,.1);color:var(--ink)}
#tools,#langMenu,#blocMenu{background:#15110b;border:1px solid rgba(227,183,90,.45);box-shadow:0 12px 40px rgba(0,0,0,.6)}
body.rail #chips{top:0!important;left:0;bottom:0;width:74px;flex-direction:column!important;align-items:stretch;justify-content:flex-start;gap:6px;padding:14px 6px;background:#120f0a;border-right:1px solid rgba(227,183,90,.3);box-shadow:4px 0 22px rgba(0,0,0,.45);z-index:13!important}
body.rail #chips>.chip{flex-direction:column;gap:4px;padding:9px 2px 7px;font-size:10.5px;font-weight:600;letter-spacing:.01em;text-align:center;line-height:1.15;border-radius:11px;white-space:normal;min-height:58px;justify-content:center;box-sizing:border-box;width:100%;overflow-wrap:anywhere}
body.rail #langBtn{margin-top:auto}
body.rail #tools,body.rail #langMenu,body.rail #blocMenu{left:calc(100% + 8px);right:auto;top:8px;bottom:auto;max-height:calc(100vh / var(--fz) - 24px);overflow-y:auto}
body.rail #top{left:88px}body.rail #legend{left:88px}body.rail #cards{left:390px}body.rail.mw900 #cards{left:88px}body.rail #dvbar{left:88px}body.rail #whatif{left:88px}
body.rail #timeline{left:calc(50% + 37px);width:min(880px,calc(100% - 102px))}
body.rail.lgopen #legend{left:88px!important}
body:not(.rail) #chips{left:0!important;right:0!important;bottom:86px!important;padding:6px 8px;background:#120f0a;border-top:1px solid rgba(227,183,90,.3);border-bottom:1px solid rgba(227,183,90,.3);gap:6px!important;justify-content:space-between}
body.narrow #brand small{display:none}body.narrow #brand{min-width:0;padding:8px 12px}body.narrow #brand h1{font-size:17px;white-space:nowrap}body.narrow #proto{font-size:10px;max-width:190px;white-space:normal;line-height:1.25}body.narrow .grp{padding:5px 8px 4px!important;font-size:11px;letter-spacing:.05em}
body:not(.rail) #chips>.chip{white-space:normal!important;line-height:1.1;flex:1 1 0!important;flex-direction:column;gap:3px;padding:7px 4px 6px!important;font-size:11px;border-radius:10px;justify-content:center;text-align:center;min-width:56px}
body:not(.rail) #tools,body:not(.rail) #langMenu,body:not(.rail) #blocMenu{position:fixed;left:8px;right:8px;bottom:160px;top:auto;max-height:60vh;overflow-y:auto}
.grps{gap:3px!important;border-bottom:1px solid rgba(227,183,90,.28);padding-bottom:0;margin-bottom:2px}
.grp{color:var(--ink2)!important;padding:6px 11px 5px!important;border-radius:8px 8px 0 0!important;border:1px solid transparent;border-bottom:2px solid transparent!important;background:rgba(255,240,210,.045)}
.grp:hover{color:var(--ink)!important;background:rgba(255,240,210,.11)}
.grp.on{color:var(--gold2)!important;background:linear-gradient(180deg,rgba(227,183,90,.3),rgba(227,183,90,.08));border-color:rgba(227,183,90,.55);border-bottom-color:var(--gold)!important}
.mode{border-color:rgba(255,240,210,.12)!important}.mode.on{border-color:rgba(227,183,90,.6)!important}
`;
  const s=document.createElement('style'); s.textContent=css; document.head.appendChild(s);
  // barra lateral no computador e no tablet; barra embaixo no celular
  const rail=()=>{ const w=innerWidth/(typeof FZ==='number'? FZ : 1); document.body.classList.toggle('rail', w>760); document.body.classList.toggle('narrow', w>760 && w<1320); };
  rail(); addEventListener('resize', rail); if(typeof applyFz==='function'){ const a0=applyFz; applyFz=function(){ const r=a0.apply(this,arguments); rail(); return r; }; }
  // cabeçalho do painel Opções, com botão de fechar
  const tools=document.getElementById('tools'), tl=document.getElementById('tlBtn'), chips=document.getElementById('chips');
  if(tools && tl && !tools.querySelector('.mh')){ const h=document.createElement('div'); h.className='mh'; h.innerHTML=`<span></span><button aria-label="×">×</button>`; h.firstChild.textContent=tl.textContent.trim(); h.lastChild.onclick=e=>{ e.stopPropagation(); if(tools.classList.contains('open')) tl.click(); }; tools.insertBefore(h, tools.firstChild); }
  // cada painel abre na altura do seu botão
  const PAIR=[['tlBtn','tools'],['langBtn','langMenu'],['blocBtn','blocMenu']];
  if(chips) chips.addEventListener('click', ()=>setTimeout(()=>{ if(!document.body.classList.contains('rail')){ PAIR.forEach(p=>{ const m=document.getElementById(p[1]); if(m) m.style.top=''; }); return; }
    PAIR.forEach(([b,m])=>{ const B=document.getElementById(b), M=document.getElementById(m); if(!B||!M||!M.classList.contains('open')) return; const H=chips.clientHeight; M.style.top=Math.max(8, Math.min(B.offsetTop, H-M.offsetHeight-10))+'px'; }); }, 0));
  // tooltip: ao lado do cursor (direita; esquerda quando não cabe), sem cobrir o ponto e sem sair da tela
  const place=el=>{ if(el.style.display==='none') return; const t=el.style.transform; if(t===el._t) return; const m=/translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(t); if(!m) return;
    const X=+m[1], Y=+m[2], w=el.offsetWidth, h=el.offsetHeight, W=innerWidth, H=innerHeight, g=22, L=document.body.classList.contains('rail')? 74*(typeof FZ==='number'? FZ : 1)+8 : 8;
    let x, y;
    if(X+g+w<=W-8) x=X+g; else if(X-g-w>=L) x=X-g-w; else x=null;
    if(x!=null) y=Math.max(8, Math.min(H-h-8, Y-h*.4));
    else { x=Math.max(L, Math.min(W-w-8, X-w/2)); y= Y-g-h>=8? Y-g-h : Math.min(H-h-8, Y+g+8); }
    el._t=`translate(${Math.round(x)}px, ${Math.round(y)}px)`; el.style.transform=el._t; };
  const hook=()=>{ const el=document.getElementById('decktip')||document.querySelector('#map .deck-tooltip, #map .tt'); if(!el || el._ui) return !!el; el._ui=1; new MutationObserver(()=>place(el)).observe(el,{attributes:true,attributeFilter:['style'],childList:true}); return true; };
  if(!hook()){ let n=0; const iv=setInterval(()=>{ if(hook() || ++n>40) clearInterval(iv); }, 250); } setTimeout(hook, 2500);
  try{ if(typeof tlDraw==='function') tlDraw(); }catch(e){}
})();

// linhas (ferrovias, hidrovias, rios, rotas, cabos, dutos): pegam mesmo com o cursor a alguns pixels
(function(){ if(typeof deckgl==='undefined' || typeof tooltip!=='function') return;
  const LN=new Set(['PathLayer','ArcLayer','LineLayer','TripsLayer','GreatCircleLayer']);
  const ids=()=>{ try{ return deckgl.layerManager.getLayers().filter(l=>!l.parent && l.props.pickable && l.props.visible!==false && LN.has(l.constructor.layerName) && !/^(regions|countries|est|sel|border|coast)/.test(l.id)).map(l=>l.id); }catch(e){ return []; } };
  const near=info=>{ if(info.x==null) return null; const o=info.object, id=info.layer&&info.layer.id||''; if(o && !(/^(regions|countries|estlayer|globetex)/.test(id))) return null; const L=ids(); if(!L.length) return null; try{ const p=deckgl.pickObject({x:info.x,y:info.y,radius:Math.round(26*(typeof FZ==='number'?Math.max(1,FZ):1)),layerIds:L}); return p&&p.object? p : null; }catch(e){ return null; } };
  const t0=tooltip; tooltip=function(info){ const p=near(info); return t0(p||info); };
  // o clique no mapa que cairia no país vai para a linha vizinha, quando há uma
  let P=null; const mp=document.getElementById('map'); if(mp) mp.addEventListener('pointerdown', e=>{ const r=mp.getBoundingClientRect(); P={x:e.clientX-r.left, y:e.clientY-r.top, t:Date.now()}; }, true);
  if(typeof select==='function'){ const s0=select; select=function(id, fromMap){ if(fromMap && P && Date.now()-P.t<1500){ const p=near({x:P.x,y:P.y,object:{},layer:{id:'regions'}}); P=null; const f=p&&p.layer.props.onClick; if(typeof f==='function'){ try{ f(p); return; }catch(e){} } } return s0.apply(this, arguments); }; }
  const c0=deckgl.props.onClick; deckgl.setProps({onClick:(info,ev)=>{ const p=near(info); if(p){ const f=p.layer.props.onClick; if(typeof f==='function'){ try{ if(f(p,ev)!==false) return; }catch(e){} } return c0&&c0(p,ev); } return c0&&c0(info,ev); }});
})();
