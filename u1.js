/* Atlas do Mundo: U1, o passado fora do mapa. Corre por último.
   1) pirâmide etária desde 1950 no painel de estatísticas (d/pyrh.js, ONU WPP 2024);
   2) a ficha do país acompanha o ano da linha do tempo também antes de 2025;
   3) Comparar > Evolução vai até 1950 e ganha idade mediana e 65 anos ou mais */
(function(){
  if(typeof demoAt!=='function' || typeof pyramid!=='function' || window.ATLAS_U1) return; window.ATLAS_U1=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const T={
    wait:['Carregando as pirâmides de 1950 a 2020…','Loading the 1950–2020 pyramids…','Cargando las pirámides de 1950 a 2020…','Chargement des pyramides de 1950 à 2020…','Pyramiden 1950–2020 werden geladen…','Caricamento delle piramidi dal 1950 al 2020…'],
    none:['Sem pirâmide da ONU para este país neste ano.','No UN pyramid for this country in this year.','Sin pirámide de la ONU para este país en este año.','Pas de pyramide de l’ONU pour ce pays cette année-là.','Keine UN-Pyramide für dieses Land in diesem Jahr.','Nessuna piramide ONU per questo paese in quest’anno.'],
    un:['projeção da ONU','UN projection','proyección de la ONU','projection de l’ONU','UN-Projektion','proiezione ONU'],
    evf:['População, idade mediana, 65 anos ou mais, filhos por mulher e expectativa de vida antes de 1990: estimativas da ONU (World Population Prospects 2024), nas fronteiras de hoje. Cada série começa no primeiro ano em que a fonte tem dado.','Population, median age, 65 and over, children per woman and life expectancy before 1990: UN estimates (World Population Prospects 2024), within today’s borders. Each series starts in the first year the source has data.','Población, edad mediana, 65 años o más, hijos por mujer y esperanza de vida antes de 1990: estimaciones de la ONU (World Population Prospects 2024), con las fronteras de hoy. Cada serie empieza en el primer año con dato en la fuente.','Population, âge médian, 65 ans ou plus, enfants par femme et espérance de vie avant 1990 : estimations de l’ONU (World Population Prospects 2024), dans les frontières actuelles. Chaque série commence la première année où la source a une donnée.','Bevölkerung, Medianalter, 65 und älter, Kinder je Frau und Lebenserwartung vor 1990: UN-Schätzungen (World Population Prospects 2024), in heutigen Grenzen. Jede Reihe beginnt im ersten Jahr mit Daten der Quelle.','Popolazione, età mediana, 65 anni o più, figli per donna e speranza di vita prima del 1990: stime ONU (World Population Prospects 2024), entro i confini attuali. Ogni serie parte dal primo anno con dati nella fonte.'],
    cls:['Medido: pesquisa domiciliar de {y} (Banco Mundial, PIP), a mesma do mapa de pobreza.','Measured: {y} household survey (World Bank PIP), the same as the poverty map.','Medido: encuesta de hogares de {y} (Banco Mundial, PIP), la misma del mapa de pobreza.','Mesuré : enquête auprès des ménages de {y} (Banque mondiale, PIP), la même que la carte de la pauvreté.','Gemessen: Haushaltsbefragung {y} (Weltbank PIP), dieselbe wie in der Armutskarte.','Misurato: indagine sulle famiglie del {y} (Banca Mondiale, PIP), la stessa della mappa della povertà.']
  }, t=k=>T[k][LI];
  const NS=STEPS.length, Y0=1950, NH=15;          // 15 pirâmides do passado: 1950, 1955 … 2020
  let PH=null, histOk=false;
  const hasH=d=>!!(d && d.pm && d.pm.length>=NS+NH);
  const attach=()=>{ if(!PH) return; for(const iso in PH.c){ const d=DEMO[iso]; if(d && d.pm && d.pf && d.pm.length===NS){ d.pm=d.pm.concat(PH.c[iso][0]); d.pf=d.pf.concat(PH.c[iso][1]); } } };
  const sum=a=>{ let s=0; for(let i=0;i<a.length;i++) s+=a[i]; return s; };
  const pv=(k,iso,y)=>{ const P=window.PASS&&window.PASS.P, a=P&&P[k]&&P[k][iso]; if(!a) return null; const v=a[y-Y0]; return v==null||v==='-'? null : v; };

  // ---- 1 e 2: valores demográficos de qualquer ano
  const d0=demoAt;
  demoAt=function(iso,y){
    if(y>5000) y-=10000;                             // ver pyramid(), abaixo
    if(!(y<2025)) return d0(iso,y);
    const d=DEMO[iso]; if(!d) return null; y=Math.max(Y0,Math.round(y));
    const med=pv('med',iso,y), tfr=pv('fec',iso,y), e0=pv('vida',iso,y);
    if(hasH(d)){
      const p=(y-Y0)/5, i=Math.min(NH-1,Math.floor(p)), f=p-i, row=(a,j)=> j>=NH? a[0] : a[NS+j], mix=a=>{ const A=row(a,i), B=row(a,i+1); return A.map((v,k)=>v+(B[k]-v)*f); };
      const m=mix(d.pm), w=mix(d.pf), tot=sum(m)+sum(w); if(!tot) return null;
      const g=(a,b)=>(sum(m.slice(a,b))+sum(w.slice(a,b)))/tot*100;
      let md=med; if(md==null){ let acc=0; for(let k=0;k<21;k++){ const c=m[k]+w[k]; if(acc+c>=tot/2){ md=k*5+(tot/2-acc)/c*5; break; } acc+=c; } }
      return {m, w, tot:tot*1000, young:g(0,3), work:g(3,13), old:g(13,21), med:md, tfr, e0};
    }
    const pop=pv('pop',iso,y), old=pv('a65',iso,y);
    if(pop==null || med==null || tfr==null || e0==null || old==null) return null;
    return {m:null, w:null, tot:pop, young:null, work:null, old, med, tfr, e0};
  };
  // a função original desenha o contorno tracejado de 2025 quando o ano é maior que 2025; para o passado ganhar o mesmo contorno, o ano vai somado de 10000 e demoAt desfaz
  const p0=pyramid;
  pyramid=function(iso,y,pct,cmp){
    if(!(y<2025)) return p0.apply(this,arguments);
    const a=demoAt(iso,y); if(!a || !a.m) return `<div class="nodata">${PH? t('none') : t('wait')}</div>`;
    if(cmp){ const c=demoAt(cmp,y); if(!c || !c.m) cmp=''; }
    return p0.call(this,iso,y+10000,pct,cmp);
  };
  const ac0=applyChunk;
  applyChunk=function(n,d){
    if(n==='pyrh'){ PH=d; attach(); try{ if(document.getElementById('stats').classList.contains('open') && SS.y<2025) statsCards(); }catch(e){} try{ if(st.sel && document.querySelector('.p3p')) panel(); }catch(e){} return; }   // a escala da pirâmide da ficha depende do passado: redesenha quando ele chega
    const r=ac0.apply(this,arguments);
    if(n==='pyr') attach();
    if(n==='hist') histOk=true;
    if(n==='evo' || n==='hist' || n==='passado') evoExt();
    return r; };
  const lc0=loadChunk;
  loadChunk=function(n){ if(n==='pyr'){ const a=lc0('pyr'); lc0('pyrh').catch(()=>{}); return a; } return lc0(n); };

  // controle do ano no painel de estatísticas: 1950 em diante
  const head=()=>{ const r=document.getElementById('stR'), b=document.getElementById('stY'); if(r){ r.min=Y0; r.value=SS.y; } if(b) b.textContent=SS.y; };
  const sr0=statsRender; statsRender=function(){ const r=sr0.apply(this,arguments); head(); return r; };
  const os0=openStats; openStats=function(){ const r=os0.apply(this,arguments); try{ const tl=tlOf(); if(tl && st.year<2025){ SS.y=Math.max(Y0,Math.round(st.year/5)*5); head(); statsCards(); } }catch(e){ console.warn(e); } return r; };
  // legenda das classes no painel: desde a v. de 13/12 a barra é medida (PIP), não curva ajustada
  const sc0=statsCards; statsCards=function(){ const r=sc0.apply(this,arguments); try{ const c=window.POB && POB.c && POB.c[SS.iso]; if(c && c.y>=2015) document.querySelectorAll('#stCards .sub2').forEach(e=>{ if(e.dataset.u1 || !/Gini/.test(e.textContent)) return; const tg=e.querySelectorAll('.dtag'); if(tg.length!==2) return; const t2=tg[1]; while(t2.nextSibling) t2.nextSibling.remove(); t2.replaceWith(document.createTextNode(t('cls').replace('{y}',c.y))); e.dataset.u1=1; }); }catch(e){} return r; };

  // ---- 3: Comparar > Evolução desde 1950
  function evoExt(){ const E=window.EVOD, P=window.PASS&&window.PASS.P; if(!E || !P || !histOk || E._u1) return; E._u1=1;
    const pad=E.y0-Y0, n=E.yN-Y0+1, H0=HIST.years[0]; if(pad<=0) return;
    const hv=(iso,k,y)=>{ const a=HIST.c[iso]&&HIST.c[iso][k]; if(!a || y<H0) return null; const v=a[y-H0]; return v==null? null : v; };
    for(const iso in E.c){ const c=E.c[iso];
      for(const k in c){ const a=c[k]; if(!Array.isArray(a)) continue; const b=new Array(pad).fill(null); for(let j=0;j<pad;j++) b[j]=hv(iso,k,Y0+j); c[k]=b.concat(a); }
      const pop=P.pop[iso];
      if(pop){ // meio do ano, como no Banco Mundial: a série do Atlas guarda 1º de janeiro do ano seguinte
        const a=new Array(n).fill(null); for(let y=Y0;y<=E.yN;y++){ let v=hv(iso,'poptot',y); if(v==null){ const j=y-Y0, q=pop[j], q0= j>0? pop[j-1] : (pop[1]!=null&&q!=null? 2*q-pop[1] : null); if(q!=null && q0!=null) v=(q+q0)/2; } a[y-Y0]=v; } c.poptot=a; }
      const un=(k,pk,hk)=>{ const s=P[pk][iso]; if(!s) return; const a=c[k] || new Array(n).fill(null); for(let y=Y0;y<=E.yN;y++){ const j=y-Y0; if(a[j]==null){ let v= hk? hv(iso,hk,y) : null; if(v==null && s[j]!=null && s[j]!=='-') v=s[j]; a[j]=v; } } c[k]=a; };
      un('vida','vida','vida'); un('fec','fec','fec'); un('mediana','med'); un('idade','a65');
      c._e=c._e||{}; c._s=c._s||{}; ['mediana','idade'].forEach(k=>{ if(c[k]){ c._e[k]=2024; c._s[k]='U1'; } });
    }
    E.y0=Y0; ['mediana','idade'].forEach(k=>{ if(!HIST.rank[k]) HIST.rank[k]={}; });
  }
  const es0=window.EVSRC; window.EVSRC=function(iso,hk){ const c=window.EVOD&&window.EVOD.c[iso]; if(c && c._s && c._s[hk]==='U1') return t('un'); return es0? es0.apply(this,arguments) : null; };
  // crédito da ONU no rodapé da aba Evolução
  const foot=el=>{ const f=el.querySelector('.evg ~ .evf'); if(f && !f.dataset.u1 && window.EVOD && window.EVOD._u1){ f.dataset.u1=1; f.appendChild(document.createTextNode(' '+t('evf'))); } };
  new MutationObserver(ms=>{ for(const m of ms) for(const nd of m.addedNodes){ if(nd.id==='evo'){ foot(nd); new MutationObserver(()=>foot(nd)).observe(nd,{childList:true}); } } }).observe(document.body,{childList:true});
  evoExt();
})();
