/* Atlas do Mundo: Sankey de comércio (SK1). Na ficha do país inteiro, nos mapas de Comércio mundial e de Produtos:
   Exporta = grupos de produto → destinos; Importa = origens → grupos de produto. Só bens, milhões de US$.
   Dados: d/skc_<n>.js (tools/comercio_sankey.py, CEPII BACI), pedidos só ao abrir a ficha; <n> é o mesmo dos d/tr_<n>.js.
   Cada país traz os 8 maiores parceiros em cada sentido e uma linha com o resto: "Outros destinos"/"Outras origens" é o total menos os oito.
   Os 16 grupos de produto, os nomes, as cores e o formato de dinheiro são os de r.js (window.ATLAS_TR). Corre depois de r.js e de sk.js, antes de pf.js. */
(function(){
  if(typeof MODES==='undefined' || !window.ATLAS_SK || !window.ATLAS_TR || window.ATLAS_SKC) return; window.ATLAS_SKC=1;
  const SK=window.ATLAS_SK, TR=window.ATLAS_TR, LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   hx:['O que vende e para quem','What it sells and to whom','Qué vende y a quién','Ce qu’il vend et à qui','Was es verkauft und an wen','Cosa vende e a chi'],
   hm:['De quem compra e o quê','Who it buys from and what','A quién compra y qué','À qui il achète et quoi','Von wem es kauft und was','Da chi compra e cosa'],
   bx:['Exporta','Exports','Exporta','Exporte','Export','Esporta'], bm:['Importa','Imports','Importa','Importe','Import','Importa'],
   hp:['Produtos','Products','Productos','Produits','Produkte','Prodotti'], hd:['Destinos','Destinations','Destinos','Destinations','Ziele','Destinazioni'], ho:['Origens','Origins','Orígenes','Origines','Herkunft','Origini'],
   od:['Outros destinos','Other destinations','Otros destinos','Autres destinations','Andere Ziele','Altre destinazioni'], oo:['Outras origens','Other origins','Otros orígenes','Autres origines','Andere Herkunft','Altre origini'],
   op:['Outros produtos','Other products','Otros productos','Autres produits','Andere Produkte','Altri prodotti'],
   tx:['Bens vendidos ao exterior','Goods sold abroad','Bienes vendidos al exterior','Biens vendus à l’étranger','Ins Ausland verkaufte Waren','Beni venduti all’estero'],
   tm:['Bens comprados do exterior','Goods bought from abroad','Bienes comprados al exterior','Biens achetés à l’étranger','Im Ausland gekaufte Waren','Beni acquistati dall’estero'],
   hint:['Toque numa faixa ou num nome para ver o número.','Tap a band or a name to see the figure.','Toca una franja o un nombre para ver la cifra.','Touchez une bande ou un nom pour voir le chiffre.','Band oder Namen antippen, um die Zahl zu sehen.','Tocca una fascia o un nome per vedere il numero.'],
   pair:['ver o que os dois trocam','see what the two trade','ver qué intercambian los dos','voir ce que les deux échangent','ansehen, was beide handeln','vedi cosa scambiano i due'],
   none:['Sem comércio registrado neste sentido.','No trade recorded in this direction.','Sin comercio registrado en este sentido.','Aucun commerce enregistré dans ce sens.','Kein Handel in dieser Richtung erfasst.','Nessun commercio registrato in questa direzione.'],
   src:['Fonte: CEPII BACI, sobre dados da ONU. Só bens, sem serviços.','Source: CEPII BACI, on UN data. Goods only, no services.','Fuente: CEPII BACI, sobre datos de la ONU. Solo bienes, sin servicios.','Source : CEPII BACI, d’après les données de l’ONU. Biens seulement, sans services.','Quelle: CEPII BACI auf Basis von UN-Daten. Nur Waren, keine Dienstleistungen.','Fonte: CEPII BACI, su dati ONU. Solo beni, senza servizi.']
  }, t=k=>D[k][LI];
  const RAW={PSX:'PSE',SDS:'SSD',TWN:'S19',SAH:'ESH'};       // código do site -> código da BACI (o dos d/tr_*.js)
  const KS=8, MINP=0.01;                                     // até 8 grupos de produto com nome, cada um com pelo menos 1% do total
  const SKD={}, asked={};
  const chunkOf=iso=>{ const c=TR.CH(RAW[iso]||iso); return c? c.replace('tr_','skc_') : null; };
  const a0=applyChunk; applyChunk=function(n,d){ if(typeof n==='string' && n.slice(0,4)==='skc_'){ for(const k in d) if(k[0]!=='_') SKD[k]=d[k]; return; } return a0.apply(this,arguments); };
  const need=(n,cb)=>{ if(asked[n]) return; asked[n]=1; loadChunk(n).then(()=>{ try{ cb&&cb(); }catch(e){} }).catch(()=>{ asked[n]=2; }); };

  // lado: [total, [parceiros], [[16 grupos] por parceiro..., [16 grupos do resto]]]
  function build(e,imp){ if(!e || !(e[0]>0) || !e[2] || !e[2].length) return '';
    const P=e[1], M=e[2], np=P.length, gt=new Array(16).fill(0); let tot=0; M.forEach(r=>r.forEach((x,g)=>{ gt[g]+=x; tot+=x; })); if(!(tot>0)) return '';
    // grupos com nome: os maiores entre os 15 primeiros; os pequenos e o grupo "Outros" (capítulos 90 a 99) somam em "Outros produtos"
    const keep=[]; [...Array(15).keys()].filter(g=>gt[g]>0).sort((a,b)=>gt[b]-gt[a]).forEach((g,i)=>{ if(keep.length<KS && (i<3 || gt[g]>=tot*MINP)) keep.push(g); });
    const gk=g=> keep.includes(g)? 's'+g : 's_o', pk=i=> i<np? 'c'+P[i] : 'c_o';
    // ordem: parceiros por valor (o resto por último); grupos pela posição média dos parceiros a que se ligam, para as faixas cruzarem menos
    const bc={}, bw={}; M.forEach((r,i)=>r.forEach((x,g)=>{ const k=gk(g); bc[k]=(bc[k]||0)+x*i; bw[k]=(bw[k]||0)+x; }));
    const S=keep.slice().sort((a,b)=>bc['s'+a]/bw['s'+a]-bc['s'+b]/bw['s'+b] || gt[b]-gt[a]).map(g=>({k:'s'+g, l:TR.FN(g), c:TR.FC[g]})); if(bw.s_o>0) S.push({k:'s_o', l:t('op'), c:TR.FC[15]});
    const C=P.map(p=>({k:'c'+p, l:String(TR.NM(p)), c:'#8a96a8'})); if(M[np] && M[np].some(x=>x>0)) C.push({k:'c_o', l:t(imp? 'oo' : 'od'), c:'#5c6370'});
    const links=[]; M.forEach((r,i)=>r.forEach((x,g)=>{ if(x>0) links.push(imp? {s:pk(i), t:gk(g), v:x} : {s:gk(g), t:pk(i), v:x}); }));
    return SK.flow(imp? {cols:[C,S], links, heads:[t('ho'),t('hp')], f:TR.money, pct:true, by:'t', hint:t('hint'), x:[98,194]}
                      : {cols:[S,C], links, heads:[t('hp'),t('hd')], f:TR.money, pct:true, by:'s', hint:t('hint'), x:[120,216]}); }

  function fill(b,iso){ const c=SKD[iso], ys=Object.keys(c).sort().reverse(), y= ys.includes(String(st.skcY))? String(st.skcY) : ys[0];
    const imp= st.skcV? st.skcV==='m' : (st.mode==='pximp' || (st.mode==='rel' && st.relV==='m')), e=c[y][imp? 1 : 0], svg=build(e,imp);
    b.innerHTML=`<h4>${t(imp? 'hm' : 'hx')} · ${y}</h4>`
      +`<div class="totsw relsw" style="margin:6px 0 4px"><button data-sv="x" class="${imp? '' : 'on'}">${t('bx')}</button><button data-sv="m" class="${imp? 'on' : ''}">${t('bm')}</button></div>`
      +(ys.length>1? `<div class="totsw relsw" style="margin:0 0 4px">${ys.map(q=>`<button data-sy="${q}" class="${q===y? 'on' : ''}">${q}</button>`).join('')}</div>` : '')
      +(e && e[0]>0? `<p>${t(imp? 'tm' : 'tx')}: <b style="color:var(--ink)">${TR.money(e[0])}</b></p>` : '')
      +(svg || `<p>${t('none')}</p>`)+`<p class="evs">${t('src')}</p>`;
    b.querySelectorAll('[data-sv]').forEach(x=>x.onclick=()=>{ st.skcV=x.dataset.sv; fill(b,iso); });
    b.querySelectorAll('[data-sy]').forEach(x=>x.onclick=()=>{ st.skcY=+x.dataset.sy; fill(b,iso); });
    SK.bind(b);
    // toque num país do diagrama: além do número, oferece abrir o que os dois trocam (a ficha do par, de r.js)
    if(window.ATLAS_RELOPEN && !RAW[iso]) b.querySelectorAll('.skn').forEach(n=>{ const k=n.dataset.k; if(k[0]!=='c' || k==='c_o' || RAW[k.slice(1)]) return; const p=k.slice(1);
        n.addEventListener('click',()=>{ const info=b.querySelector('.ski'); if(!info || !n.classList.contains('hi') || info.querySelector('.skcp')) return;
          const a=document.createElement('button'); a.className='lnk skcp'; a.type='button'; a.textContent=t('pair')+' →'; a.onclick=ev=>{ ev.stopPropagation(); st.relY=+y; window.ATLAS_RELOPEN(iso,p); };
          info.appendChild(document.createTextNode(' ')); info.appendChild(a); }); }); }

  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      const q=st.sel&&R[st.sel]; if(!q || st.tp || st.city || st.esel) return r; const g=GROUPS.find(G=>G[1].includes(st.mode)); if(!g || !(g[1].includes('rel') || g[1].includes('pxexp'))) return r;
      if(typeof clMulti==='function' && clMulti(q.iso) && !st.selC && q.sub) return r;       // estado ou região: o comércio é do país inteiro
      const el=document.getElementById('region'); if(!el || el.querySelector('.skcc')) return r; const iso=q.iso;
      if(!SKD[iso]){ const n=chunkOf(iso); if(n) need(n,()=>{ if(SKD[iso] && st.sel && R[st.sel] && R[st.sel].iso===iso && !st.tp) panel(); }); return r; }
      const b=document.createElement('div'); b.className='evc fxc skcc'; fill(b,iso);
      const rb=el.querySelector(':scope > .relb'), at=el.querySelector('.wsh, .big, .rv, .val'); if(rb) rb.insertAdjacentElement('beforebegin',b); else if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b);
    }catch(e){ console.warn('skc',e); } return r; };
})();
