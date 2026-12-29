/* Atlas do Mundo: Sankey de energia (SK1). Na ficha do país, nos mapas do grupo Energia: de onde vem a energia que o país usa,
   em que forma ela chega (combustível direto ou eletricidade e calor) e quem a usa. Segue o ano da linha do tempo.
   Dados: d/enb.js (índice) e d/enb_N.js (16 países por arquivo, buscados quando o país é aberto); gerador tools/energia_balanco.py.
   Fonte: ONU (UNSD), Energy Balances, em terajoules; aqui em TWh (1 TWh = 3.600 TJ). Corre depois de sk.js (usa window.ATLAS_SK). */
(function(){
  if(typeof MODES==='undefined' || typeof panel!=='function' || !window.ATLAS_SK || window.ATLAS_SKE) return; window.ATLAS_SKE=1;
  const SK=window.ATLAS_SK, LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const OPEN=new Set(['depen','matriz','energia','extra']), SHUT=new Set(['carbel','co2_pc','kwh','dutos']);   // aberto ou recolhido, conforme o mapa
  const D={
   h:['De onde vem e para onde vai a energia','Where energy comes from and where it goes','De dónde viene y adónde va la energía','D’où vient l’énergie et où elle va','Woher die Energie kommt und wohin sie geht','Da dove viene e dove va l’energia'],
   heads:[['Fonte','Forma','Uso'],['Source','Form','Use'],['Fuente','Forma','Uso'],['Source','Forme','Usage'],['Quelle','Form','Verbrauch'],['Fonte','Forma','Uso']],
   tot:['Energia usada no país','Energy used in the country','Energía usada en el país','Énergie utilisée dans le pays','Im Land genutzte Energie','Energia usata nel paese'],
   lost:['Perdas e consumo do setor de energia','Losses and energy-sector use','Pérdidas y consumo del sector energético','Pertes et consommation du secteur de l’énergie','Verluste und Eigenverbrauch des Energiesektors','Perdite e consumi del settore energetico'],
   hint:['Toque numa faixa ou num nome para ver o valor.','Tap a band or a name to see the figure.','Toca una franja o un nombre para ver la cifra.','Touchez une bande ou un nom pour voir le chiffre.','Band oder Namen antippen, um den Wert zu sehen.','Tocca una fascia o un nome per vedere il valore.'],
   note:['Perdas: calor que se perde nas usinas, nas refinarias e na rede, mais o que o próprio setor de energia consome. O combustível de navios e aviões em rota internacional fica fora.',
         'Losses: heat lost in power plants, refineries and the grid, plus what the energy sector itself consumes. Fuel for international ships and aircraft is left out.',
         'Pérdidas: calor que se pierde en las centrales, las refinerías y la red, más lo que consume el propio sector energético. El combustible de barcos y aviones en ruta internacional queda fuera.',
         'Pertes : chaleur perdue dans les centrales, les raffineries et le réseau, plus ce que le secteur de l’énergie consomme lui-même. Le carburant des navires et avions internationaux n’est pas compté.',
         'Verluste: Wärme, die in Kraftwerken, Raffinerien und im Netz verloren geht, plus der Eigenverbrauch des Energiesektors. Treibstoff für internationale Schiffe und Flugzeuge bleibt außen vor.',
         'Perdite: calore disperso nelle centrali, nelle raffinerie e nella rete, più ciò che consuma il settore energetico stesso. Il carburante di navi e aerei internazionali resta fuori.'],
   src:['Fonte: ONU (Divisão de Estatística), balanços de energia','Source: UN (Statistics Division), energy balances','Fuente: ONU (División de Estadística), balances de energía','Source : ONU (Division de statistique), bilans énergétiques','Quelle: UN (Statistikabteilung), Energiebilanzen','Fonte: ONU (Divisione statistica), bilanci energetici'],
   est:['deste balanço é estimativa da ONU, não número informado pelo país','of this balance is a UN estimate, not a figure reported by the country','de este balance es una estimación de la ONU, no una cifra informada por el país','de ce bilan est une estimation de l’ONU, non un chiffre déclaré par le pays','dieser Bilanz sind UN-Schätzungen, keine vom Land gemeldeten Zahlen','di questo bilancio è una stima dell’ONU, non un dato comunicato dal paese'],
   none:['A ONU não tem balanço de energia informado por este país.','The UN has no energy balance reported by this country.','La ONU no tiene un balance de energía informado por este país.','L’ONU n’a pas de bilan énergétique déclaré par ce pays.','Die UN haben keine von diesem Land gemeldete Energiebilanz.','L’ONU non ha un bilancio energetico comunicato da questo paese.'],
   old:['Sem balanço para {y}. O mais recente é de {z}.','No balance for {y}. The latest is from {z}.','Sin balance para {y}. El más reciente es de {z}.','Pas de bilan pour {y}. Le plus récent date de {z}.','Keine Bilanz für {y}. Die jüngste ist von {z}.','Nessun bilancio per {y}. Il più recente è del {z}.'],
   see:['Ver {z}','See {z}','Ver {z}','Voir {z}','{z} ansehen','Vedi {z}'],
   load:['Carregando…','Loading…','Cargando…','Chargement…','Lädt…','Caricamento…'],
   // nós
   pet:['Petróleo','Oil','Petróleo','Pétrole','Erdöl','Petrolio'], gas:['Gás natural','Natural gas','Gas natural','Gaz naturel','Erdgas','Gas naturale'], car:['Carvão','Coal','Carbón','Charbon','Kohle','Carbone'],
   bio:['Biomassa e lixo','Biofuels & waste','Biomasa y residuos','Biomasse, déchets','Biomasse, Abfall','Biomasse e rifiuti'],
   nuc:['Nuclear','Nuclear','Nuclear','Nucléaire','Kernenergie','Nucleare'], hid:['Hidrelétrica','Hydropower','Hidroeléctrica','Hydraulique','Wasserkraft','Idroelettrica'],
   eol:['Eólica e solar','Wind & solar','Eólica y solar','Éolien et solaire','Wind und Solar','Eolica e solare'],
   cal:['Calor solar e geotérmico','Solar & geothermal heat','Calor solar y geotérmico','Chaleur solaire, géothermie','Solar- und Erdwärme','Calore solare e geotermico'],
   imp:['Eletr. importada','Imported power','Electr. importada','Électr. importée','Stromimport','Elettr. importata'],
   mpet:['Derivados','Oil products','Derivados','Carburants','Ölprodukte','Derivati'], mgas:['Gás','Gas','Gas','Gaz','Gas','Gas'], mcar:['Carvão','Coal','Carbón','Charbon','Kohle','Carbone'],
   mbio:['Biomassa','Biofuels','Biomasa','Biomasse','Biomasse','Biomasse'],
   mel:['Eletricidade','Electricity','Electricidad','Électricité','Strom','Elettricità'], melh:['Eletr. e calor','Power & heat','Electr., calor','Élec., chaleur','Strom, Wärme','Elettr./calore'],
   ind:['Indústria','Industry','Industria','Industrie','Industrie','Industria'], tra:['Transportes','Transport','Transporte','Transports','Verkehr','Trasporti'],
   res:['Residências','Homes','Hogares','Logements','Haushalte','Abitazioni'], com:['Comércio/serviços','Shops & services','Comercio/servic.','Commerce/services','Handel, Dienstl.','Commercio/servizi'],
   agr:['Agro e outros','Farming & other','Agro y otros','Agric. et autres','Landw., Sonstige','Agricolt. e altri'], nen:['Matéria-prima','Feedstock','Materia prima','Matière première','Rohstoffeinsatz','Materia prima'],
   per:['Perdas','Losses','Pérdidas','Pertes','Verluste','Perdite'], exp:['Eletr. exportada','Exported power','Electr. exportada','Électr. exportée','Stromexport','Elettr. esportata']
  }, T=k=>D[k][LI];
  const COL={pet:'#b0643a',gas:'#e0913a',car:'#9aa0aa',bio:'#86c070',nuc:'#b58ae0',hid:'#4a96dc',eol:'#f2d04a',cal:'#d9777a',imp:'#9db4e8',el:'#f6e3a0',use:'#cdbf9a',per:'#5c6370'};
  const E={ix:null, c:{}}, S={open:false, pin:null};   // dados; estado do bloco: aberto (nos mapas em que nasce recolhido) e ano escolhido à mão {iso,y,at}, que vale enquanto a linha do tempo não muda
  const a0=applyChunk; applyChunk=function(n,d){ if(n==='enb'){ E.ix=d; return; } if(/^enb_\d+$/.test(n)){ for(const k in d) E.c[k]=d[k]; return; } return a0.apply(this,arguments); };
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  // terajoules -> TWh (ou GWh quando é pouco)
  const twh=v=>{ const x=v/3600; return x>=100? nf(x,0)+' TWh' : x>=1? nf(x,1)+' TWh' : x>=0.1? nf(x,2)+' TWh' : nf(x*1000, x*1000<10? 1 : 0)+' GWh'; };
  const pct=p=> nf(p, p<10? 1 : 0)+'%';
  const rec=(iso,y)=>{ const c=E.c[iso], a=c&&c.a[y-E.ix.y0]; if(!a) return null; const u=c.u, v=a.map((x,i)=> i? x*u : x), o={est:v[0]};
    ['pet','gas','car','bio'].forEach((p,i)=>{ const b=1+i*9; o[p]={sup:v[b], pw:v[b+1], ls:v[b+2], fin:v.slice(b+3,b+9)}; });
    return Object.assign(o,{nuc:v[37],hid:v[38],eol:v[39],imp:v[40],exp:v[41],cal:v[42],els:v[43],efin:v.slice(44,49),heat:v[49]||0}); };
  // ano com balanço: o pedido ou, se faltar, o mais recente até 5 anos antes
  const pick=(iso,y)=>{ const c=E.c[iso]; if(!c) return null; const y0=E.ix.y0, yN=E.ix.yN, yy=Math.max(y0,Math.min(yN,y)); for(let i=yy; i>=y0 && i>=yy-5; i--) if(c.a[i-y0]) return i; return null; };
  const near=(iso,y)=>{ const c=E.c[iso]; if(!c) return null; const y0=E.ix.y0, yN=E.ix.yN; for(let i=Math.min(yN,y); i>=y0; i--) if(c.a[i-y0]) return i; for(let i=Math.max(y0,y); i<=yN; i++) if(c.a[i-y0]) return i; return null; };
  function diagram(r){
    const F=['pet','gas','car','bio'], US=['ind','tra','res','com','agr','nen'], L=[];
    F.forEach(p=>{ const d=r[p]; L.push({s:'s_'+p,t:'m_'+p,v:Math.max(0,d.sup-d.pw)}, {s:'s_'+p,t:'m_el',v:d.pw}); US.forEach((u,i)=>L.push({s:'m_'+p,t:'u_'+u,v:d.fin[i]})); L.push({s:'m_'+p,t:'u_per',v:d.ls}); });
    [['nuc',r.nuc],['hid',r.hid],['eol',r.eol],['cal',r.cal],['imp',r.imp]].forEach(x=>L.push({s:'s_'+x[0],t:'m_el',v:x[1]}));
    US.slice(0,5).forEach((u,i)=>L.push({s:'m_el',t:'u_'+u,v:r.efin[i]})); L.push({s:'m_el',t:'u_per',v:r.els},{s:'m_el',t:'u_exp',v:r.exp});
    const heat=r.heat>0.05*(r.efin.reduce((a,b)=>a+b,0)||1);       // calor distribuído pesa mais de 5% do que é entregue: o nó do meio diz "eletricidade e calor"
    return SK.flow({heads:D.heads[LI], f:twh, pct:true, hint:T('hint'), x:[88,150,228], h:165, links:L.filter(l=>l.v>0), cols:[
      ['pet','gas','car','bio','nuc','hid','eol','cal','imp'].map(k=>({k:'s_'+k,l:T(k),c:COL[k]})),
      F.map(k=>({k:'m_'+k,l:T('m'+k),c:COL[k]})).concat([{k:'m_el',l:T(heat? 'melh' : 'mel'),c:COL.el}]),
      US.map(k=>({k:'u_'+k,l:T(k),c:COL.use})).concat([{k:'u_per',l:T('per'),c:COL.per},{k:'u_exp',l:T('exp'),c:COL.imp}]) ]}); }
  function fill(b){ const iso=b.dataset.iso, shut=SHUT.has(st.mode), wrap=(y,inner)=> shut? `<details class="fxd"${S.open? ' open' : ''}><summary>${T('h')}${y? ' · '+y : ''}</summary>${inner}</details>` : `<h4>${T('h')}${y? ' · '+y : ''}</h4>${inner}`;
    const done=h=>{ b.innerHTML=h; const d=b.querySelector('details.fxd'); if(d) d.addEventListener('toggle',()=>{ S.open=d.open; }); SK.bind(b);
      b.querySelectorAll('[data-skey]').forEach(x=>x.onclick=()=>{ S.pin={iso, y:+x.dataset.skey, at:Math.round(st.year)}; fill(b); }); };
    const wait=names=>{ b.innerHTML=wrap('',`<p class="ski">${T('load')}</p>`); let p=null; try{ p=loadChunks(names); }catch(e){} if(p) p.then(()=>{ const cur=document.querySelector('#region .ske'); if(cur) fill(cur); }).catch(()=>{ b.remove(); }); else b.remove(); };
    if(!E.ix) return wait(['enb']);
    const g=E.ix.g[iso]; if(g==null) return done(wrap('',`<p>${T('none')}</p>`));
    if(!E.c[iso]) return wait(['enb_'+g]);
    const want=Math.round(st.year), pin= S.pin && S.pin.iso===iso && S.pin.at===want && E.c[iso].a[S.pin.y-E.ix.y0]? S.pin.y : null, y= pin!=null? pin : pick(iso,want);
    if(pin==null && want<E.ix.y0){ const z=near(iso,E.ix.y0); const PRE=['A ONU só tem balanço de energia desde {z}.','The UN only has energy balances from {z}.','La ONU solo tiene balances de energía desde {z}.','L’ONU n’a de bilans énergétiques que depuis {z}.','Die UN hat Energiebilanzen erst ab {z}.','L’ONU ha bilanci energetici solo dal {z}.'][LI];
      return done(wrap('', z==null? `<p>${T('none')}</p>` : `<p>${PRE.replace('{z}',z)} <button class="lnk" type="button" data-skey="${z}">${T('see').replace('{z}',z)} →</button></p>`)); }   // antes de 1990 não mostra o balanço de 1990 como se fosse do ano escolhido
    if(y==null){ const z=near(iso,want); return done(wrap('', z==null? `<p>${T('none')}</p>` : `<p>${T('old').replace('{y}',Math.max(E.ix.y0,Math.min(E.ix.yN,want))).replace('{z}',z)} <button class="lnk" type="button" data-skey="${z}">${T('see').replace('{z}',z)} →</button></p>`)); }
    const r=rec(iso,y), F=['pet','gas','car','bio'], sup=F.reduce((s,p)=>s+r[p].sup,0)+r.nuc+r.hid+r.eol+r.cal+r.imp, used=Math.max(0,sup-r.exp), lost=F.reduce((s,p)=>s+r[p].ls,0)+r.els;   // usada no país = oferta interna (tira a eletricidade exportada)
    const svg=diagram(r); if(!svg || !(sup>0)) return done(wrap('',`<p>${T('none')}</p>`));
    done(wrap(y, `<div class="fxk"><span>${T('tot')} (${y})</span><b>${twh(used)}</b>${used>0? `<span>${T('lost')}</span><b>${pct(Math.min(100,lost/used*100))}</b>` : ''}</div>`
      +svg+`<p class="sken">${T('note')}</p><p class="evs">${T('src')}, ${y}.${r.est>=1? ` ${pct(r.est)} ${T('est')}.` : ''}</p>`)); }
  { const c=document.createElement('style'); c.textContent='.ske .sken{font-size:11.5px;line-height:1.4;color:var(--mute);margin:2px 0 6px}.ske .fxd summary{font-size:12.5px}.ske h4{margin-bottom:2px}'; document.head.appendChild(c); }
  const place=(el,b)=>{ const at=el.querySelector('.wsh, .big, .rv, .val'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b); };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      const k=st.mode; if(!OPEN.has(k) && !SHUT.has(k)) return r; const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||st.esel) return r;
      const iso=q.iso; if(!iso || !DATA.names[iso]) return r; if(q.sub && !(st.selC && st.lvl==='c')) return r;   // estado ou região aberta: o balanço é do país inteiro, não entra
      const key=iso+'|'+k+'|'+Math.round(st.year); let b=el.querySelector('.ske'); if(b && b.dataset.key===key) return r; if(b) b.remove();
      b=document.createElement('div'); b.className='evc fxc ske'; b.dataset.iso=iso; b.dataset.key=key; place(el,b); fill(b);
    }catch(e){ console.warn('ske',e); } return r; };
})();
