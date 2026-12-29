// Janelas do mapa: posição sem sobreposição, arrastar, recolher; modo limpo (?limpo=1) para mapas embutidos.
(function(){
  const $=id=>document.getElementById(id), html=document.documentElement;
  const fz=()=>parseFloat(getComputedStyle(html).getPropertyValue('--fz'))||1;
  const LANG=(html.lang||'pt').slice(0,2);
  const TX={pt:['Arraste para mover · dois toques para voltar ao lugar','Recolher','Abrir','Abrir no mapa completo'],
    en:['Drag to move · double-tap to reset','Collapse','Expand','Open the full map'],
    es:['Arrastra para mover · doble toque para volver','Recoger','Abrir','Abrir el mapa completo'],
    fr:['Glisser pour déplacer · double appui pour revenir','Réduire','Ouvrir','Ouvrir la carte complète'],
    de:['Ziehen zum Verschieben · Doppeltippen zum Zurücksetzen','Einklappen','Öffnen','Ganze Karte öffnen'],
    it:['Trascina per spostare · doppio tocco per tornare','Riduci','Apri','Apri la mappa completa']}[LANG]||[];
  const LIMPO=/[?&](limpo|embed)=1/.test(location.search);
  const small=()=>innerWidth<761;
  const sty=document.createElement('style');
  sty.textContent=`.wh{display:flex;align-items:center;gap:6px;margin:-6px -6px 6px;padding:2px 2px 4px;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.wh i{flex:1;height:14px;background:radial-gradient(circle,rgba(227,195,90,.55) 1.2px,transparent 1.6px) 0 50%/7px 7px repeat-x;opacity:.8}
.wh button{font:inherit;font-size:15px;line-height:1;width:26px;height:22px;border-radius:7px;border:1px solid rgba(255,240,210,.18);background:rgba(0,0,0,.25);color:var(--gold2,#e3c35a);cursor:pointer;padding:0}
.wdrag .wh{cursor:grabbing}.wdrag{transition:none!important}
#legend.wmin>:not(.wh):not(h3){display:none!important}#legend.wmin{max-height:none!important}
#region.wmin>:not(.wh):not(:nth-child(2)){display:none!important}#region.wmin{overflow:hidden}
#region.wmin>.wh{margin-bottom:0}
@media (max-width:760px){.wh{cursor:default}.wh i{visibility:hidden}}
html.limpo #top,html.limpo #chips,html.limpo #statsBtn,html.limpo #aboutBtn,html.limpo #fzc,html.limpo #fzv{display:none!important}
html.limpo #side{top:56px!important;bottom:14px!important}html.limpo #timeline{display:none!important}html.limpo #legend>.dcl,html.limpo #legend>h3+p,html.limpo #legend>.idx,html.limpo #legend>.src{display:none!important}html.limpo #legend>h3{font-size:13px}
html.limpo #legend{display:block!important;bottom:14px!important;top:auto!important;max-height:calc(100vh / var(--fz) - 80px)!important}
#limpoBar{position:fixed;top:12px;left:12px;z-index:7;display:flex;gap:8px;align-items:center;padding:7px 10px;border-radius:12px;background:rgba(22,19,15,.88);border:1px solid rgba(255,240,210,.14);backdrop-filter:blur(6px);font-size:13px}
#limpoBar b{font-family:Cinzel,serif;letter-spacing:.06em;color:var(--gold2,#e3c35a);font-size:13px}
#limpoBar a{color:var(--ink,#f3ead7);text-decoration:none;border:1px solid rgba(227,195,90,.5);border-radius:8px;padding:4px 8px;white-space:nowrap}`;
  document.head.appendChild(sty);
  if(LIMPO) html.classList.add('limpo');

  // 1) o cartão do lugar e a coluna da esquerda começam abaixo do menu de cima (que muda de altura)
  function place(){
    const top=$('top'), side=$('side'), chips=$('chips');
    if(!top||LIMPO) return;
    const b=top.offsetTop+top.offsetHeight+10;
    if(side) side.style.top=b+'px';
    if(chips) chips.style.top=b+'px';
  }
  if(window.ResizeObserver && $('top')) new ResizeObserver(place).observe($('top'));
  addEventListener('resize',place); setTimeout(place,300); setTimeout(place,1500);

  // 2) arrastar e recolher
  const WIN=[{id:'legend', mover:()=>$('legend')},{id:'region', mover:()=>$('side')}];
  const key=id=>'atlas.win.'+id;
  const load=id=>{ try{ return JSON.parse(localStorage.getItem(key(id))||'null'); }catch(e){ return null; } };
  const save=(id,v)=>{ try{ v? localStorage.setItem(key(id),JSON.stringify(v)) : localStorage.removeItem(key(id)); }catch(e){} };
  const pos={};
  function applyPos(w){ const m=w.mover(); if(!m) return; const p=pos[w.id];
    if(small()||!p){ m.style.translate=''; return; }
    m.style.translate=p.x+'px '+p.y+'px'; clampIn(w); }
  function clampIn(w){ const m=w.mover(), p=pos[w.id]; if(!m||!p) return; const r=m.getBoundingClientRect(), f=fz(), M=40;
    let dx=0, dy=0;
    if(r.right<M) dx=(M-r.right); if(r.left>innerWidth-M) dx=(innerWidth-M-r.left);
    if(r.top<0) dy=-r.top; if(r.top>innerHeight-M) dy=(innerHeight-M-r.top);
    if(dx||dy){ p.x+=dx/f; p.y+=dy/f; m.style.translate=p.x+'px '+p.y+'px'; } }
  function handle(w){
    const el=$(w.id); if(!el || el.querySelector(':scope>.wh')) return;
    const h=document.createElement('div'); h.className='wh'; h.title=TX[0]||'';
    const g=document.createElement('i'), b=document.createElement('button');
    b.type='button'; const setB=()=>{ const mn=el.classList.contains('wmin'); b.textContent=mn?'+':'–'; b.title=mn?TX[2]:TX[1]; b.setAttribute('aria-label',b.title); };
    setB(); h.append(g,b); el.prepend(h);
    b.addEventListener('click',e=>{ e.stopPropagation(); el.classList.toggle('wmin'); try{ sessionStorage.setItem(key(w.id)+'.min', el.classList.contains('wmin')?'1':''); }catch(_){} setB(); });
    let s=null, lastTap=0;
    h.addEventListener('pointerdown',e=>{ if(e.target===b||small()) return; const now=Date.now();
      if(now-lastTap<350){ pos[w.id]=null; save(w.id,null); applyPos(w); lastTap=0; return; } lastTap=now;
      const p=pos[w.id]||{x:0,y:0}; s={x:e.clientX,y:e.clientY,px:p.x,py:p.y}; h.setPointerCapture(e.pointerId); w.mover().classList.add('wdrag'); e.preventDefault(); });
    h.addEventListener('pointermove',e=>{ if(!s) return; const f=fz(); pos[w.id]={x:s.px+(e.clientX-s.x)/f, y:s.py+(e.clientY-s.y)/f}; w.mover().style.translate=pos[w.id].x+'px '+pos[w.id].y+'px'; });
    const end=()=>{ if(!s) return; s=null; w.mover().classList.remove('wdrag'); clampIn(w); save(w.id,pos[w.id]); };
    h.addEventListener('pointerup',end); h.addEventListener('pointercancel',end);
    h.addEventListener('dblclick',()=>{ pos[w.id]=null; save(w.id,null); applyPos(w); });
  }
  function init(){
    for(const w of WIN){ const el=$(w.id); if(!el) continue;
      pos[w.id]=load(w.id); handle(w); applyPos(w);
      try{ if(sessionStorage.getItem(key(w.id)+'.min')) el.classList.add('wmin'); }catch(_){}
      new MutationObserver(()=>{ if(!el.querySelector(':scope>.wh')) handle(w); }).observe(el,{childList:true}); }
    addEventListener('resize',()=>WIN.forEach(applyPos));
    if(LIMPO) limpo();
  }

  // 3) modo limpo: só o mapa escolhido, legenda, cartão e linha do tempo
  function limpo(){
    const bar=document.createElement('div'); bar.id='limpoBar';
    const t=document.createElement('b'), a=document.createElement('a');
    a.textContent=(TX[3]||'')+' ↗'; a.target='_top';
    const upd=()=>{ const h3=document.querySelector('#legend h3'); t.textContent=h3? h3.textContent : '';
      a.href=location.pathname+location.hash; };
    bar.append(a); document.body.appendChild(bar); upd(); setInterval(upd,1000);
    const lg=$('legend'); if(lg && small() && !lg.classList.contains('wmin')) lg.querySelector('.wh button')?.click();
    // links do mapa abrem na página de cima, não dentro do quadro
    document.addEventListener('click',e=>{ const l=e.target.closest&&e.target.closest('a[href]'); if(!l||l===a) return;
      const h=l.getAttribute('href'); if(!h||h[0]==='#'||l.target==='_blank') return;
      if(window.top!==window){ e.preventDefault(); window.top.location.href=l.href; } },true);
  }

  // 4) mapas de comércio: com a ficha de um país aberta, clicar em outro país mostra o comércio entre os dois
  function tradePair(){
    if(typeof select!=='function' || typeof selectTp!=='function' || typeof GROUPS==='undefined') return;
    const TM={has:k=>{ const g=GROUPS.find(x=>x[1].includes('rel')); return !!g&&g[1].includes(k); }};
    const s1=select;
    select=function(id,fromMap){
      try{
        // só em Fluxos de comércio: com a ficha de UM país aberta, tocar noutro país abre o que os dois trocam.
        // Com um par já aberto, o toque começa de novo pelo país tocado (não prende no primeiro país).
        if(fromMap && st.mode==='fluxo' && R[id]){
          const b=R[id].iso;
          const a= st.sel&&R[st.sel]&&!st.tp? R[st.sel].iso : null;
          if(a && b && a!==b && $('region') && $('region').classList.contains('open')){ selectTp('rel',{a,b}); return; }
        }
      }catch(e){ console.warn('tradePair',e); }
      return s1.apply(this,arguments);
    };
    // lista "Maiores fluxos" da legenda: abre o comércio entre os dois países em vez de trocar de país
    document.addEventListener('click',e=>{
      const r=e.target.closest&&e.target.closest('#legend .fxr'); if(!r || st.mode!=='fluxo') return;
      let a=null, b=null;
      if(st.sel&&R[st.sel]){ a=R[st.sel].iso; b=r.dataset.iso; }
      else if(typeof EGF!=='undefined'){ const rows=[...document.querySelectorAll('#legend .fxr')], i=rows.indexOf(r);
        const w=EGF.slice().sort((p,q)=>q.v-p.v)[i]; if(w && w.o===r.dataset.iso){ a=w.o; b=w.d; } }
      if(a&&b&&a!==b){ e.stopPropagation(); e.preventDefault(); selectTp('rel',{a,b}); }
    },true);
  }
  // ao trocar de aba com um par A ↔ B aberto (vindo de Fluxos), a ficha volta para o país A, no indicador novo
  function pairOnMode(){
    if(typeof setMode!=='function') return; const s0=setMode;
    setMode=function(k){ const tp=st.tp, r=s0.apply(this,arguments);
      try{ if(tp && tp.k==='rel' && tp.o && tp.o.a && k!=='rel' && k!=='fluxo' && typeof CREG!=='undefined' && CREG[tp.o.a]){
        const reg=CREG[tp.o.a].find(x=>x.id!=='crimea')||CREG[tp.o.a][0]; if(typeof CL!=='undefined') CL.nextC=true; select(reg.id); } }catch(e){ console.warn('pairOnMode',e); }
      return r; };
  }
  // Fluxos de comércio com um par A ↔ B aberto: o mapa mostra só os dois arcos entre eles (valores do ano escolhido na ficha)
  function pairArcs(){
    if(typeof egFlowVis!=='function') return; const v0=egFlowVis;
    egFlowVis=function(){ try{ if(st.mode==='fluxo' && st.tp && st.tp.k==='rel' && st.tp.o){ const {a,b}=st.tp.o, pv=window.ATLAS_PAIRV&&ATLAS_PAIRV(a,b); let L;
          if(pv){ L=[]; if(pv[0]>0) L.push({o:a,d:b,v:pv[0]/1000}); if(pv[1]>0) L.push({o:b,d:a,v:pv[1]/1000}); }
          else L=EGF.filter(f=>(f.o===a&&f.d===b)||(f.o===b&&f.d===a));
          return L.filter(f=>EG_LL[f.o]&&EG_LL[f.d]); } }catch(e){ console.warn('pairArcs',e); }
      return v0.apply(this,arguments); };
    // legenda: com o par aberto, em vez da lista do mundo mostra só A → B, B → A, o saldo e um botão para voltar a todos os fluxos
    const LGI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((document.documentElement.lang||'pt').slice(0,2)));
    const PT={h:['Comércio entre os dois','Trade between the two','Comercio entre los dos','Commerce entre les deux','Handel zwischen beiden','Commercio tra i due'],
      bal:['Saldo','Balance','Saldo','Solde','Saldo','Saldo'], all:['Ver todos os fluxos do mundo','Show all world flows','Ver todos los flujos del mundo','Voir tous les flux du monde','Alle Ströme der Welt zeigen','Vedi tutti i flussi del mondo'],
      n:['Só bens. Detalhe por produto na ficha à direita.','Goods only. Product detail in the panel on the right.','Solo bienes. Detalle por producto en la ficha de la derecha.','Biens seulement. Détail par produit dans la fiche à droite.','Nur Waren. Details je Produkt im Feld rechts.','Solo beni. Dettaglio per prodotto nella scheda a destra.']};
    const lg0=legend; legend=function(){ const r=lg0.apply(this,arguments);
      try{ const el=document.getElementById('legend'); if(!el) return r;
        if(st.mode!=='fluxo' || !st.tp || st.tp.k!=='rel' || !st.tp.o){ const o=el.querySelector('.fxt .pxall'); if(o){ o.closest('.fxt').remove(); lg0.apply(this,arguments); } return r; }
        const {a,b}=st.tp.o, pv=window.ATLAS_PAIRV&&ATLAS_PAIRV(a,b), nm=i=>(DATA.names&&DATA.names[i])||i, fx=el.querySelector('.fxt'); if(!fx) return r;
        const U=v=>{ try{ return egUsd(v); }catch(e){ return (v).toFixed(1); } };
        let h=`<h4>${PT.h[LGI]}</h4>`;
        if(pv){ const x=pv[0]/1000, m=pv[1]/1000, bl=x-m;
          h+=`<div class="bkr"><span>${nm(a)} → ${nm(b)}</span><b>${U(x)}</b></div><div class="bkr"><span>${nm(b)} → ${nm(a)}</span><b>${U(m)}</b></div>`
            +`<div class="bkr"><span>${PT.bal[LGI]} (${nm(a)})</span><b style="color:${bl>=0?'#8fcf7a':'#e0653f'}">${bl>0?'+':bl<0?'−':''}${U(Math.abs(bl))}</b></div>`; }
        else h+=`<div class="bkr"><span>${nm(a)} ↔ ${nm(b)}</span><b>…</b></div>`;
        h+=`<button class="lnk pxall" style="margin-top:8px">✕ ${PT.all[LGI]}</button><div class="sub2">${PT.n[LGI]}</div>`;
        fx.innerHTML=h; const bt=fx.querySelector('.pxall'); if(bt) bt.onclick=()=>{ st.tp=null; select(null); try{ render(); legend(); }catch(e){} };
      }catch(e){ console.warn('pairLegend',e); } return r; };
    // quando os dados do par chegam (ou muda o ano na ficha), redesenha os arcos
    let last=''; const p0=panel; panel=function(){ const r=p0.apply(this,arguments);
      try{ let k=''; if(st.mode==='fluxo' && st.tp && st.tp.k==='rel'){ const {a,b}=st.tp.o, pv=window.ATLAS_PAIRV&&ATLAS_PAIRV(a,b); k=a+b+(st.relY||'')+JSON.stringify(pv); } if(k!==last){ last=k; render(); try{ legend(); }catch(e){} } }catch(e){}
      return r; };
  }
  // Produtos (quem exporta / importa / produz): ranking de países do produto escolhido na legenda, acima dos maiores fluxos
  function pxRank(){
    if(typeof legend!=='function' || typeof PXSIDE==='undefined' || typeof rankList!=='function') return; const l0=legend;
    const LGI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((document.documentElement.lang||'pt').slice(0,2)));
    const TT={pxexp:['Maiores exportadores','Largest exporters','Mayores exportadores','Plus grands exportateurs','Größte Exporteure','Maggiori esportatori'],
      pximp:['Maiores importadores','Largest importers','Mayores importadores','Plus grands importateurs','Größte Importeure','Maggiori importatori'],
      pxprod:['Maiores produtores','Largest producers','Mayores productores','Plus grands producteurs','Größte Produzenten','Maggiori produttori']};
    const MORE=['Ranking completo →','Full ranking →','Ranking completo →','Classement complet →','Vollständige Rangliste →','Classifica completa →'];
    const n=10;
    // com o painel Ranking aberto, a lista curta da legenda some (não repete); ao fechar, volta
    if(typeof rank==='function'){ const rk0=rank; let was=st.rank; rank=function(){ const r=rk0.apply(this,arguments); try{ if(!!st.rank!==!!was){ was=st.rank; if(PXSIDE[st.mode]) legend(); } }catch(e){} return r; }; }
    legend=function(){ const r=l0.apply(this,arguments);
      try{ if(!PXSIDE[st.mode] || !TT[st.mode]) return r; const el=document.getElementById('legend'); if(!el) return r; const old=el.querySelector('.pxrk'); if(st.rank){ if(old) old.remove(); return r; } if(old) return r;
        const L=rankList(st.mode,'c',st.scen,st.year).filter(x=>x.v!=null&&isFinite(x.v)&&x.v>0); if(!L.length) return r;
        const tot=L.reduce((a,x)=>a+x.v,0), m=MODE(st.mode), fm=v=>{ try{ return m.fmt(v); }catch(e){ return String(v); } };
        const h=`<div class="fxt pxrk"><h4>${TT[st.mode][LGI]}</h4>${L.slice(0,n).map((x,i)=>`<div class="bkr pxrr" data-id="${x.id}" style="cursor:pointer"><span>${i+1}. ${x.name}</span><b>${fm(x.v)}</b><em>${(100*x.v/tot).toFixed(tot&&x.v/tot<0.1?1:0).replace('.',LGI===1?'.':',')}%</em></div>`).join('')}${L.length>n? `<button class="lnk pxmore">${MORE[LGI]}</button>` : ''}</div>`;
        const at=el.querySelector('.fxt:not(.pxrk)'); if(at) at.insertAdjacentHTML('beforebegin',h); else { const sr=el.querySelector('.src'); if(sr) sr.insertAdjacentHTML('beforebegin',h); else el.insertAdjacentHTML('beforeend',h); }
        el.querySelectorAll('.pxrr').forEach(b=>b.onclick=()=>{ const id=b.dataset.id; if(id&&R[id]){ if(typeof CL!=='undefined') CL.nextC=true; select(id); } });
        const mb=el.querySelector('.pxmore'); if(mb) mb.onclick=()=>{ st.rank=true; try{ rank(); }catch(e){} legend(); };
      }catch(e){ console.warn('pxRank',e); }
      return r; };
  }
  // C5: ao abrir o par A ↔ B, o mapa enquadra os dois países
  function pairFrame(){
    if(typeof selectTp!=='function') return; const s0=selectTp;
    selectTp=function(layer,o){ const r=s0.apply(this,arguments);
      try{ if(layer==='rel' && o && o.a && o.b && typeof EG_LL!=='undefined' && EG_LL[o.a] && EG_LL[o.b]){
          const A=EG_LL[o.a], B=EG_LL[o.b]; let dx=B[0]-A[0]; if(dx>180) dx-=360; if(dx<-180) dx+=360;
          let lng=A[0]+dx/2; if(lng>180) lng-=360; if(lng<-180) lng+=360; const lat=(A[1]+B[1])/2, span=Math.max(Math.abs(dx), Math.abs(B[1]-A[1])*1.6, 8);
          const z=Math.max(st.view==='globo'? 1.2 : 0.9, Math.min(4.2, Math.log2(360/(span*1.5))));
          vs={...vs, longitude:lng, latitude:Math.max(-60,Math.min(70,lat)), zoom:z}; deckgl.setProps({initialViewState:{...vs, transitionDuration:900}}); } }catch(e){ console.warn('pairFrame',e); }
      return r; };
  }
  const init0=init; init=function(){ init0(); tradePair(); pairOnMode(); pairArcs(); pairFrame(); pxRank(); try{ legend(); }catch(e){} };
  if(document.readyState==='complete') init(); else addEventListener('load',init);
})();
