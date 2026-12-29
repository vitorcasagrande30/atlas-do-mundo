/* Atlas do Mundo: grupo Tecnologia. Junta mapas que já existiam (uso de internet, cabos submarinos) e recebe os novos.
   Carros elétricos: participação nas vendas de carros novos, últimos 12 meses (Ember, CC BY 4.0); fora da Ember, ano fechado da IEA (via Our World in Data, CC BY 4.0). Dados em d/ev.js, gerados por tools/ev.py. */
(function(){
  if(typeof MODES==='undefined' || typeof GROUPS==='undefined' || window.TECH_ON) return; window.TECH_ON=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   g:['Tecnologia','Technology','Tecnología','Technologie','Technologie','Tecnologia'],
   evl:['Carros elétricos','Electric cars','Autos eléctricos','Voitures électriques','Elektroautos','Auto elettriche'],
   evt:['Carros elétricos: parte das vendas de carros novos','Electric cars: share of new car sales','Autos eléctricos: parte de las ventas de autos nuevos','Voitures électriques : part des ventes de voitures neuves','Elektroautos: Anteil an den Neuwagenverkäufen','Auto elettriche: quota delle vendite di auto nuove'],
   evd:['Elétricos puros e híbridos plug-in, em % dos carros novos vendidos nos últimos 12 meses informados. A ficha separa os dois tipos. Países sem estatística de vendas ficam sem cor.','Battery-electric and plug-in hybrid cars as % of new cars sold over the latest 12 reported months. The country card splits the two. Countries without sales statistics are left blank.','Eléctricos puros e híbridos enchufables, en % de los autos nuevos vendidos en los últimos 12 meses informados. La ficha separa los dos tipos. Países sin estadística de ventas quedan sin color.','Électriques à batterie et hybrides rechargeables, en % des voitures neuves vendues sur les 12 derniers mois publiés. La fiche distingue les deux. Pays sans statistique de ventes laissés en blanc.','Batterieelektrische und Plug-in-Hybride in % der Neuwagen der letzten 12 gemeldeten Monate. Die Länderkarte trennt beide. Länder ohne Verkaufsstatistik bleiben leer.','Elettriche a batteria e ibride plug-in, in % delle auto nuove vendute negli ultimi 12 mesi disponibili. La scheda distingue i due tipi. Paesi senza statistiche di vendita lasciati vuoti.'],
   evs:['Ember, Monthly EV sales (registros de carros novos, 12 meses móveis; CC BY 4.0). Países fora da Ember: IEA, Global EV Outlook 2026, ano fechado (via Our World in Data; CC BY 4.0).','Ember, Monthly EV sales (new car registrations, rolling 12 months; CC BY 4.0). Countries outside Ember: IEA, Global EV Outlook 2026, calendar year (via Our World in Data; CC BY 4.0).','Ember, Monthly EV sales (matriculaciones de autos nuevos, 12 meses móviles; CC BY 4.0). Países fuera de Ember: IEA, Global EV Outlook 2026, año cerrado (vía Our World in Data; CC BY 4.0).','Ember, Monthly EV sales (immatriculations de voitures neuves, 12 mois glissants ; CC BY 4.0). Pays hors Ember : AIE, Global EV Outlook 2026, année civile (via Our World in Data ; CC BY 4.0).','Ember, Monthly EV sales (Neuzulassungen, gleitende 12 Monate; CC BY 4.0). Länder außerhalb von Ember: IEA, Global EV Outlook 2026, Kalenderjahr (über Our World in Data; CC BY 4.0).','Ember, Monthly EV sales (immatricolazioni di auto nuove, 12 mesi mobili; CC BY 4.0). Paesi fuori da Ember: IEA, Global EV Outlook 2026, anno solare (via Our World in Data; CC BY 4.0).'],
   unit:['% dos carros novos','% of new cars','% de los autos nuevos','% des voitures neuves','% der Neuwagen','% delle auto nuove'],
   bev:['Elétrico puro (bateria)','Battery-electric','Eléctrico puro (batería)','Électrique à batterie','Batterieelektrisch','Elettrica a batteria'],
   phev:['Híbrido plug-in','Plug-in hybrid','Híbrido enchufable','Hybride rechargeable','Plug-in-Hybrid','Ibrida plug-in'],
   n12:['Elétricos vendidos em 12 meses','Electric cars sold in 12 months','Eléctricos vendidos en 12 meses','Électriques vendues sur 12 mois','Elektroautos in 12 Monaten verkauft','Elettriche vendute in 12 mesi'],
   upto:['12 meses até','12 months to','12 meses hasta','12 mois jusqu’à','12 Monate bis','12 mesi fino a'],
   year:['ano de','year','año','année','Jahr','anno'],
   hist:['Fim de cada ano','End of each year','Fin de cada año','Fin de chaque année','Ende jedes Jahres','Fine di ogni anno'],
   vary:['mês ou ano varia por país','month or year varies by country','el mes o año varía por país','le mois ou l’année varie selon le pays','Monat oder Jahr je nach Land','mese o anno variano per paese']};
  const T=k=>D[k][LI];
  const MES=[['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],['Jan.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sept.','Okt.','Nov.','Dez.'],['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic']][LI];
  const when=x=> x.src==='ember'? `${T('upto')} ${MES[+x.m.slice(5,7)-1]} ${x.m.slice(0,4)}` : `${T('year')} ${x.m}`;
  const fmt=v=>nf(v,1)+'%';
  const ev=iso=> (window.EVD&&EVD.c[iso])||null;

  // 1) grupo Tecnologia: logo depois de Energia; leva internet e cabos
  const MOVE=['internet','cabos'];
  for(const g of GROUPS) g[1]=g[1].filter(k=>!MOVE.includes(k));
  const ie=GROUPS.findIndex(g=>g[1].includes('energia')||g[1].includes('matriz'));
  const TG=[T('g'), MOVE.filter(k=>MODE(k))];
  GROUPS.splice(ie>=0? ie+1 : GROUPS.length, 0, TG);

  // 2) carros elétricos
  if(!MODE('ev')){
    MODES.push({k:'ev',label:T('evl'),title:T('evt'),unit:T('unit'),desc:T('evd'),src:T('evs'),type:'num',dom:[0,80],stops:['#1c2029','#24405a','#2f6f8f','#3fa39b','#8fd18a','#e8f59a'],fmt,tick:v=>v+'%'});
    IC.ev='<path d="M5 16l1.5-5A2 2 0 0 1 8.4 9.5h7.2a2 2 0 0 1 1.9 1.5L19 16"/><path d="M4 16h16v3H4z"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/><path d="M12 2l-2 4h3l-2 4"/>';
    NUM_MODES.push('ev'); HKEY.ev='ev';
    HSER.ev=rid=>{ const x=R[rid]&&ev(R[rid].iso); return x? x.s : null; };
    FIXED.add('ev'); DCM.ev=['obs','2025–2026',T('vary')];
    NEED.ev=['ev'];
    window.EVX=Object.assign(window.EVX||{},{ev:(id,e)=>{ const x=ev(e.iso); return x? {v:x.s,y:x.m} : null; }});
    TG[1].unshift('ev');
  }
  const a0=applyChunk; applyChunk=function(n,d){ if(n==='ev'){ window.EVD=d; SIMV++; for(const k in memo) delete memo[k]; try{ render(); legend(); panel(); }catch(e){} return; } return a0.apply(this,arguments); };


  // 3) marcas de carros: participação por país da marca, ano a ano (d/marcas.js, tools/marcas.py)
  const M={
   l:['Marcas de carros','Car brands','Marcas de autos','Marques automobiles','Automarken','Marchi auto'],
   t:['Carros novos: parte das marcas {g}','New cars: share of {g} brands','Autos nuevos: parte de las marcas {g}','Voitures neuves : part des marques {g}','Neuwagen: Anteil {g} Marken','Auto nuove: quota dei marchi {g}'],
   d:['Parte dos carros novos vendidos no país que é de marcas do país escolhido, no ano mais recente. A ficha mostra a divisão inteira, ano a ano, e as maiores marcas. Marcas de origem europeia hoje de grupos chineses (MG, Volvo, Polestar, Lotus, Smart) têm faixa própria. Só países que publicam registros oficiais por marca.','Share of new cars sold in the country that are brands from the chosen country, latest year. The card shows the full split, year by year, and the top brands. Brands of European origin now owned by Chinese groups (MG, Volvo, Polestar, Lotus, Smart) have their own band. Only countries that publish official registrations by brand.','Parte de los autos nuevos vendidos en el país que son de marcas del país elegido, último año. La ficha muestra la división completa, año a año, y las mayores marcas. Las marcas de origen europeo hoy de grupos chinos (MG, Volvo, Polestar, Lotus, Smart) tienen franja propia. Solo países que publican registros oficiales por marca.','Part des voitures neuves vendues dans le pays qui sont de marques du pays choisi, dernière année. La fiche montre la répartition complète, année par année, et les principales marques. Les marques d’origine européenne détenues aujourd’hui par des groupes chinois (MG, Volvo, Polestar, Lotus, Smart) ont leur propre bande. Seuls les pays qui publient des immatriculations officielles par marque.','Anteil der Neuwagen im Land, die Marken aus dem gewählten Land sind, letztes Jahr. Die Karte zeigt die ganze Aufteilung, Jahr für Jahr, und die größten Marken. Marken europäischen Ursprungs, die heute chinesischen Konzernen gehören (MG, Volvo, Polestar, Lotus, Smart), haben ein eigenes Band. Nur Länder mit offiziellen Zulassungen nach Marke.','Quota delle auto nuove vendute nel paese che sono di marchi del paese scelto, ultimo anno. La scheda mostra la ripartizione completa, anno per anno, e i marchi principali. I marchi di origine europea oggi di gruppi cinesi (MG, Volvo, Polestar, Lotus, Smart) hanno una fascia propria. Solo paesi che pubblicano immatricolazioni ufficiali per marca.'],
   s:['Registros oficiais de cada país (dados abertos): Traficom (Finlândia), RDW (Países Baixos), DfT/DVLA (Reino Unido), Danmarks Statistik (Dinamarca), KBA (Alemanha), CSO (Irlanda), ASTRA (Suíça), DGT (Espanha). País da marca: classificação do Atlas.','Each country’s official registrations (open data): Traficom (Finland), RDW (Netherlands), DfT/DVLA (UK), Statistics Denmark, KBA (Germany), CSO (Ireland), ASTRA (Switzerland), DGT (Spain). Brand country: Atlas classification.','Registros oficiales de cada país (datos abiertos): Traficom (Finlandia), RDW (Países Bajos), DfT/DVLA (Reino Unido), Danmarks Statistik (Dinamarca), KBA (Alemania), CSO (Irlanda), ASTRA (Suiza), DGT (España). País de la marca: clasificación del Atlas.','Immatriculations officielles de chaque pays (données ouvertes) : Traficom (Finlande), RDW (Pays-Bas), DfT/DVLA (Royaume-Uni), Danmarks Statistik (Danemark), KBA (Allemagne), CSO (Irlande), ASTRA (Suisse), DGT (Espagne). Pays de la marque : classement de l’Atlas.','Amtliche Zulassungen je Land (offene Daten): Traficom (Finnland), RDW (Niederlande), DfT/DVLA (Vereinigtes Königreich), Danmarks Statistik (Dänemark), KBA (Deutschland), CSO (Irland), ASTRA (Schweiz), DGT (Spanien). Markenland: Einordnung des Atlas.','Immatricolazioni ufficiali di ogni paese (dati aperti): Traficom (Finlandia), RDW (Paesi Bassi), DfT/DVLA (Regno Unito), Danmarks Statistik (Danimarca), KBA (Germania), CSO (Irlanda), ASTRA (Svizzera), DGT (Spagna). Paese del marchio: classificazione dell’Atlas.'],
   pick:['Marcas de','Brands from','Marcas de','Marques de','Marken aus','Marchi da'],
   bars:['Evolução por país da marca (% dos carros novos)','Trend by brand country (% of new cars)','Evolución por país de la marca (% de los autos nuevos)','Évolution par pays de la marque (% des voitures neuves)','Entwicklung nach Markenland (% der Neuwagen)','Andamento per paese del marchio (% delle auto nuove)'],
   top:['Maiores marcas','Top brands','Mayores marcas','Principales marques','Größte Marken','Marchi principali'],
   pie:['Divisão no ano','Split in the year','División en el año','Répartition de l’année','Aufteilung im Jahr','Ripartizione nell’anno'],
   byg:['Por país da marca','By brand country','Por país de la marca','Par pays de la marque','Nach Markenland','Per paese del marchio'],
   byb:['Por marca','By brand','Por marca','Par marque','Nach Marke','Per marchio'],
   upto:['até','to','hasta','jusqu’à','bis','fino a'],
   unit:['% dos carros novos','% of new cars','% de los autos nuevos','% des voitures neuves','% der Neuwagen','% delle auto nuove']};
  const MT=k=>M[k][LI];
  const GR=[ // [chave, cor, nomes(6 línguas), países de origem]
   ['CN','#e0453a',['chinesas','Chinese','chinas','chinoises','chinesische','cinesi']],
   ['CNX','#f08a5d',['europeias de dono chinês','European-born, Chinese-owned','europeas de dueño chino','européennes à capital chinois','europäische in chinesischem Besitz','europee di proprietà cinese']],
   ['JP','#f2c14e',['japonesas','Japanese','japonesas','japonaises','japanische','giapponesi']],
   ['KR','#7fb0d0',['coreanas','Korean','coreanas','coréennes','koreanische','coreane']],
   ['DE','#5b84b1',['alemãs','German','alemanas','allemandes','deutsche','tedesche']],
   ['FR','#3fb6b0',['francesas','French','francesas','françaises','französische','francesi']],
   ['IT','#7fa650',['italianas','Italian','italianas','italiennes','italienische','italiane']],
   ['US','#8a6ad6',['americanas','American','estadounidenses','américaines','amerikanische','americane']],
   ['GB','#c47a8e',['britânicas','British','británicas','britanniques','britische','britanniche']],
   ['EU','#9aa7b5',['outras europeias','other European','otras europeas','autres européennes','andere europäische','altre europee']],
   ['OT','#5c6370',['outras','other','otras','autres','andere','altre']]];
  const EUO=['SE','CZ','ES','RO','NL','HR','PL','TR','RU','AT','BE'];
  const gOf=(b,BB)=>{ const x=BB[b]; if(!x) return 'OT'; const [o,w]=x; if(o==='CN') return 'CN'; if(w==='CN') return 'CNX'; if(['JP','KR','DE','FR','IT','US','GB'].includes(o)) return o; if(EUO.includes(o)) return 'EU'; return 'OT'; };
  const GN=k=>{ const g=GR.find(x=>x[0]===k); return g? g[2][LI] : k; };
  st.mrcG=st.mrcG||'CN';
  const MD=()=>window.MRC||null;
  const ACR=['BMW','BYD','MG','GWM','DS','JAC','GAC','SAIC','NIO','KGM','BAIC','DFSK','SWM','XEV','VW','GMC','RAM','DR','EVO','ORA','AITO','SEAT','DS'];
  const bn=b=>b.split(' ').map(w=>ACR.includes(w)? w : w[0]+w.slice(1).toLowerCase()).join(' ');
  window.ATLAS_MRC={GR,gOf,bn,GN};   // para o Sankey de marcas (skm.js)
  const shares=(iso,y)=>{ const d=MD()&&MD().c[iso]; if(!d) return null; const yy=y||Object.keys(d.y).sort().pop(), v=d.y[yy]; if(!v) return null; let t=0; const g={}; for(const b in v){ t+=v[b]; const k=gOf(b,MD().b); g[k]=(g[k]||0)+v[b]; } if(!t) return null; for(const k in g) g[k]=g[k]/t*100; return {y:yy,g,t,v}; };
  const mval=iso=>{ const s=shares(iso); if(!s) return null; return st.mrcG==='CNALL'? (s.g.CN||0)+(s.g.CNX||0) : (s.g[st.mrcG]||0); };
  if(!MODE('marcas')){
    const mm={k:'marcas',label:MT('l'),unit:MT('unit'),src:MT('s'),type:'num',dom:[0,60],stops:['#1c2029','#3a3550','#6b3f5c','#a8494f','#e07b3c','#f3d36a'],fmt,tick:v=>v+'%'};
    const gname=()=> st.mrcG==='CNALL'? GN('CN')+' + '+GN('CNX') : GN(st.mrcG);
    Object.defineProperty(mm,'title',{configurable:true,get(){ return MT('t').replace('{g}',gname()); }});
    Object.defineProperty(mm,'desc',{configurable:true,get(){ return MT('d'); }});
    MODES.push(mm);
    IC.marcas='<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6 4"/><path d="M5 18l2-2"/>';
    NUM_MODES.push('marcas'); HKEY.marcas='marcas';
    HSER.marcas=rid=>{ const q=R[rid]; return q? mval(q.iso) : null; };
    FIXED.add('marcas'); DCM.marcas=['obs','2015–2026',T('vary')];
    NEED.marcas=['marcas'];
    window.EVX=Object.assign(window.EVX||{},{marcas:(id,e)=>{ const v=mval(e.iso), s=shares(e.iso); return v==null? null : {v,y:s.y}; }});
    TG[1].splice(1,0,'marcas');
  }
  const mredo=()=>{ SIMV++; for(const k in memo) delete memo[k]; if(typeof RKC!=='undefined') for(const k in RKC) delete RKC[k]; if(st.mode!=='marcas') return; try{ legend(); render(); panel(); if(st.rank) rank(); }catch(e){ console.warn('marcas',e); } };
  const a1=applyChunk; applyChunk=function(n,d){ if(n==='marcas'){ window.MRC=d; mredo(); return; } return a1.apply(this,arguments); };
  // seletor na legenda
  const l1=legend; legend=function(){ const r=l1.apply(this,arguments); try{ if(st.mode!=='marcas') return r; const el=document.getElementById('legend'), p0=el&&el.querySelector('h3 + p'); if(!p0||el.querySelector('.mrcsw')) return r;
      const b=document.createElement('div'); b.className='totsw pobsw mrcsw';
      const opts=[['CN',GN('CN')],['CNALL',GN('CN')+' + '+GN('CNX')],['JP',GN('JP')],['KR',GN('KR')],['DE',GN('DE')],['FR',GN('FR')],['IT',GN('IT')],['US',GN('US')],['GB',GN('GB')]];
      b.innerHTML=`<span>${MT('pick')}</span><div class="tchips">${opts.map(o=>`<button data-mg="${o[0]}" class="${st.mrcG===o[0]?'on':''}">${o[1]}</button>`).join('')}</div>`;
      p0.insertAdjacentElement('afterend',b);
      b.querySelectorAll('[data-mg]').forEach(x=>x.onclick=()=>{ st.mrcG=x.dataset.mg; mredo(); });
    }catch(e){ console.warn('marcas legend',e); } return r; };
  // ficha: barras empilhadas por ano + maiores marcas
  const p1=panel; panel=function(){ const r=p1.apply(this,arguments); try{
      if(st.mode!=='marcas'||!MD()) return r; const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||el.querySelector('.mrcc')) return r;
      const d=MD().c[q.iso]; if(!d) return r;
      const ys=Object.keys(d.y).sort(), last=ys[ys.length-1];
      const lab=y=> y===last && d.u && d.u.length>4 && +d.u.slice(5,7)<12 ? `${y}*` : y;
      st.mrcY= ys.includes(st.mrcY)? st.mrcY : last; st.mrcP=st.mrcP||'g';
      const S={}; ys.forEach(y=>S[y]=shares(q.iso,y));
      const used=GR.filter(g=>ys.some(y=>(S[y].g[g[0]]||0)>=1));
      // 1) linhas: evolução por país da marca
      const W=300,H=150,pl=28,pr=14,pt=8,pb=18, mx=Math.max(20,Math.ceil(Math.max(...used.flatMap(g=>ys.map(y=>S[y].g[g[0]]||0)))/20)*20);
      const X=i=> pl+(ys.length<2? (W-pl-pr)/2 : i*(W-pl-pr)/(ys.length-1)), Yv=v=> pt+(H-pt-pb)*(1-v/mx);
      let svg=`<svg viewBox="0 0 ${W} ${H}" class="mline">`;
      for(let v=0;v<=mx;v+=mx/4){ svg+=`<line x1="${pl}" x2="${W-pr}" y1="${Yv(v)}" y2="${Yv(v)}" class="gl"/><text x="${pl-4}" y="${Yv(v)+3}" text-anchor="end">${Math.round(v)}%</text>`; }
      ys.forEach((y,i)=>{ if(ys.length<=8||i%2===0||i===ys.length-1) svg+=`<text x="${X(i)}" y="${H-4}" text-anchor="middle">${lab(y).replace(/^20/,'’')}</text>`; });
      used.forEach(g=>{ const pts=ys.map((y,i)=>`${X(i).toFixed(1)},${Yv(S[y].g[g[0]]||0).toFixed(1)}`); svg+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${g[1]}" stroke-width="${g[0]==='CN'||g[0]==='CNX'?2.6:1.6}"><title>${g[2][LI]}</title></polyline>`; const lv=S[last].g[g[0]]||0; svg+=`<circle cx="${X(ys.length-1)}" cy="${Yv(lv)}" r="2.4" fill="${g[1]}"/>`; });
      svg+='</svg>';
      // 2) pizza do ano escolhido: por país da marca ou por marca
      const sy=S[st.mrcY]; let sl=[];
      if(st.mrcP==='g') sl=GR.filter(g=>(sy.g[g[0]]||0)>0).map(g=>[g[2][LI],sy.g[g[0]],g[1]]);
      else { const e=Object.entries(sy.v).sort((a,b)=>b[1]-a[1]); const t=sy.t; sl=e.slice(0,9).map(([b,n])=>[bn(b), n/t*100, (GR.find(z=>z[0]===gOf(b,MD().b))||GR[10])[1]]); const rest=e.slice(9).reduce((a,x)=>a+x[1],0)/t*100; if(rest>0) sl.push([GN('OT'),rest,'#3a4050']); }
      let ang=-Math.PI/2, pie='<svg viewBox="0 0 120 120" class="mpie">';
      const R1=56,R0=32;
      sl.forEach(([n,v,c],i)=>{ const a2=ang+v/100*2*Math.PI, big=(a2-ang)>Math.PI?1:0, p=(r,a)=>`${(60+r*Math.cos(a)).toFixed(2)},${(60+r*Math.sin(a)).toFixed(2)}`;
        pie+= v>=99.9? `<circle cx="60" cy="60" r="${(R1+R0)/2}" fill="none" stroke="${c}" stroke-width="${R1-R0}"/>` : `<path d="M${p(R1,ang)} A${R1},${R1} 0 ${big} 1 ${p(R1,a2)} L${p(R0,a2)} A${R0},${R0} 0 ${big} 0 ${p(R0,ang)} Z" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width=".6"><title>${n}: ${nf(v,1)}%</title></path>`; ang=a2; });
      pie+=`<text x="60" y="57" text-anchor="middle" class="py">${lab(st.mrcY)}</text><text x="60" y="71" text-anchor="middle" class="pn">${nf(sy.t,0)}</text></svg>`;
      const pleg=sl.map(([n,v,c])=>`<div class="pl"><i style="background:${c}"></i><span>${n}</span><b>${nf(v,1)}%</b></div>`).join('');
      const ychips=ys.slice(-8).map(y=>`<button data-my="${y}" class="${y===st.mrcY?'on':''}">${lab(y)}</button>`).join('');
      const pchips=[['g',MT('byg')],['b',MT('byb')]].map(x=>`<button data-mp="${x[0]}" class="${st.mrcP===x[0]?'on':''}">${x[1]}</button>`).join('');
      const b=document.createElement('div'); b.className='evc mrcc';
      b.innerHTML=`<h4>${MT('bars')}</h4>${svg}<div class="mkey">${used.map(g=>`<span class="mk"><i style="background:${g[1]}"></i>${g[2][LI]}</span>`).join('')}</div>`
        +`<h4 style="margin-top:12px">${MT('pie')}</h4><div class="tchips mch">${pchips}</div><div class="tchips mch">${ychips}</div><div class="mpw">${pie}<div class="mpl">${pleg}</div></div>`
        +`${d.u&&d.u.length>4&&+d.u.slice(5,7)<12? `<p>* ${lab(last).replace('*','')}: ${MT('upto')} ${MES[+d.u.slice(5,7)-1]}</p>` : ''}<p>${d.n||''}</p><p class="evs">${d.s||''}</p>`;
      b.querySelectorAll('[data-my]').forEach(x=>x.onclick=()=>{ st.mrcY=x.dataset.my; b.remove(); panel(); });
      b.querySelectorAll('[data-mp]').forEach(x=>x.onclick=()=>{ st.mrcP=x.dataset.mp; b.remove(); panel(); });
      const at=el.querySelector('.wsh, .big, .rv, .val'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b);
    }catch(e){ console.warn('marcas panel',e); } return r; };
  { const c2=document.createElement('style'); c2.textContent='.mrcc .mrow2{display:grid;grid-template-columns:42px 1fr;gap:8px;align-items:center;font-size:12px;margin:3px 0}.mrcc .stk{display:flex;height:12px;border-radius:3px;overflow:hidden;background:rgba(255,255,255,.06)}.mrcc .stk i{display:block;height:100%}.mrcc .mkey{display:flex;flex-wrap:wrap;gap:4px 10px;margin:8px 0 2px;font-size:11.5px;color:var(--ink2)}.mrcc .mk i,.mrcc .mdot{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px;vertical-align:-1px}.mrcc .hb em{font-style:normal;color:var(--mute);font-size:10.5px}.mrcc svg text{fill:var(--mute);font-size:8px}.mrcc .gl{stroke:rgba(255,255,255,.08)}.mrcc .mline{width:100%;height:auto;display:block}.mrcc .mch{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}.mrcc .mch button{width:auto!important;font-size:11.5px;padding:2px 8px}.mrcc .mpw{display:grid;grid-template-columns:120px 1fr;gap:10px;align-items:center;margin-top:6px}.mrcc .mpie{width:120px;height:120px}.mrcc .mpie .py{fill:var(--ink);font-size:11px;font-weight:600}.mrcc .mpie .pn{fill:var(--mute);font-size:8px}.mrcc .pl{display:grid;grid-template-columns:10px 1fr auto;gap:5px;align-items:center;font-size:11.5px;margin:2px 0}.mrcc .pl i{width:9px;height:9px;border-radius:2px;display:block}.mrcc .pl b{font-variant-numeric:tabular-nums}'; document.head.appendChild(c2); }

  // ficha do país
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      if(st.mode!=='ev') return r; const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||el.querySelector('.evc')) return r;
      const x=ev(q.iso); if(!x) return r;
      const bar=(lab,v)=> v==null? '' : `<div class="hb"><span>${lab}</span><div class="tr"><i style="width:${Math.min(100,v)}%"></i></div><b>${fmt(v)}</b></div>`;
      const hy=Object.keys(x.h||{}).sort().slice(-6);
      const b=document.createElement('div'); b.className='evc';
      const yS=Math.round(st.year), yE=(typeof TLR!=='undefined'&&TLR.ev)? TLR.ev[1] : 9999, old=yS<yE && x.h && x.h[yS]!=null;   // ano antigo na linha do tempo: o bloco mostra aquele ano (sem a divisão por tipo, que só existe para os últimos 12 meses)
      const BOTH=['Puros e plug-in','Battery-electric and plug-in','Puros y enchufables','Électriques et hybrides rechargeables','Elektro und Plug-in','Elettriche e plug-in'][Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)))];
      b.innerHTML= old? `<h4>${T('evl')} · ${yS}</h4>`+bar(BOTH,x.h[yS]) : `<h4>${T('evl')} · ${when(x)}</h4>`+bar(T('bev'),x.b)+bar(T('phev'),x.p)+(x.n? `<p>${T('n12')}: <b>${nf(x.n,0)}</b></p>` : '')
        +(hy.length>1? `<p>${T('hist')}: ${hy.map(y=>`${y} <b>${fmt(x.h[y])}</b>`).join(' · ')}</p>` : '')
        +`<p class="evs">${x.src==='ember'? 'Ember' : 'IEA'}</p>`;
      const at=el.querySelector('.wsh, .big, .rv, .val'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b);
    }catch(e){ console.warn(e); } return r; };
  const css=document.createElement('style'); css.textContent='.evc{margin:10px 0;padding:10px 12px;border:1px solid var(--line2);border-radius:12px;background:rgba(0,0,0,.22)}.evc h4{margin:0 0 6px}.evc p{font-size:12px;color:var(--mute);margin-top:6px;line-height:1.45}.evc .evs{font-size:11px}.evc .tr{height:6px;background:rgba(255,255,255,.08);border-radius:3px;overflow:hidden}.evc .tr i{display:block;height:100%;background:#8fd18a;border-radius:3px}';
  document.head.appendChild(css);

  // enquanto a rotina ainda não gerou o arquivo de dados, o mapa fica fora da lista (não abre vazio)
  for(const [k,fn] of [['ev','ev'],['marcas','marcas']]){ try{ fetch('d/'+fn+'.js',{method:'HEAD',cache:'no-store'}).then(r=>{ if(!r.ok){ const i=TG[1].indexOf(k); if(i>=0){ TG[1].splice(i,1); try{ drawModes(); }catch(e){} } } }).catch(()=>{}); }catch(e){} }
  SIMV++; try{ drawModes(); }catch(e){}
  const h=window.ATLAS_LINK||window.ATLAS_H0||''; if(/^#(ev|marcas)-/.test(h)) setTimeout(()=>{ try{ hashApply(h); }catch(e){} }, 600);
})();
