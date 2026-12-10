/* Atlas do Mundo: passado. Corre depois de app.*.js. Séries em d/passado.js (ONU desde 1950; Banco Mundial; FMI; Ember) */
(function(){
  if(typeof HIST==='undefined' || HIST.years[0]!==1960) return;
  const V=(k,iso,y,y0,carry)=>{ const P=window.PASS; if(!P) return null; const a=P.P[k][iso]; if(!a) return null; for(let j=y-y0, n=0; j>=0 && n<=(carry||0); j--, n++) if(a[j]!=null && a[j]!=='-') return a[j]; return null; };
  const fill=()=>{ const P=window.PASS; ATLAS_PAD(HIST.c); if(!P) return; for(const k in P.wb) for(const iso in P.wb[k]){ const c=HIST.c[iso]; if(!c || !c[k]) continue; const a=P.wb[k][iso]; for(let i=0;i<30;i++) c[k][i]=a[i]; } };
  const ac0=applyChunk; applyChunk=function(n,d){ if(n==='passado'){ window.PASS=d; for(const iso in DEMO){ const m=d.P.med[iso]; if(m && DEMO[iso].med) DEMO[iso].med=STEPS.map((y,i)=>m[y-1950]!=null? m[y-1950] : DEMO[iso].med[i]); } } const r=ac0.apply(this,arguments); if(n==='passado'||n==='hist'){ fill(); WMED={}; } return r; };
  const lc0=loadChunk; loadChunk=function(n){ return n==='hist'? lc0('passado').catch(()=>{}).then(()=>lc0('hist')) : lc0(n); };
  fill(); lc0('passado').catch(()=>{});
  const raw=f=>{ CL.raw++; try{ return f(); } finally{ CL.raw--; } };
  // estados e regiões: o passado só existe para o país inteiro
  const hid=iso=>clMulti(iso) && !CL.raw && (st.lvl==='r' || st.open===iso);
  const B={}, b25=(rid,k)=>{ const q=rid+k; return q in B? B[q] : (B[q]=raw(()=>val(rid,k,'base',2025))); };
  const rt=(iso,y)=>{ const p=V('pop',iso,y,1950), c=CTRY[iso]; return p==null||!c||!c.pop||!c.pop[0]? null : p/c.pop[0]; };
  const past=(k,f,from)=>{ const h0=HSER[k]; HSER[k]=(rid,y)=>{ if(y>=(from||2025)) return h0? h0(rid,y) : undefined; const r=R[rid]; if(hid(r.iso)) return y>=2025? (h0? h0(rid,y) : undefined) : null; return f(rid,r.iso,y); }; };
  ['popt','dens'].forEach(k=>past(k,(rid,iso,y)=>{ const b=b25(rid,k), x=rt(iso,y); return b==null||x==null? null : b*x; }));
  { const h0=HSER.popabs; HSER.popabs=(rid,y)=>{ if(y==null||y>=2025) return h0? h0(rid,y) : undefined; const x=rt(R[rid].iso,y); if(x==null) return undefined; return b25(rid,'popabs')*x; }; }
  { const c0=cval; cval=function(iso,mode,sc=st.scen,y=st.year){ if(mode==='peso' && y<2025) return V('peso',iso,y,1990); return c0.call(this,iso,mode,sc,y); }; }
  past('pop',(rid,iso,y)=>{ const x=rt(iso,y); return x==null? null : (x-1)*100; });
  past('idade',(rid,iso,y)=>V('a65',iso,y,1950)); past('mediana',(rid,iso,y)=>{ const v=V('med',iso,y,1950); return v==null&&y>=2025? undefined : v; },2101);
  past('fec',(rid,iso,y)=>V('fec',iso,y,1950)); past('vida',(rid,iso,y)=>V('vida',iso,y,1950));
  past('pib',(rid,iso,y)=>{ const a=hGet(iso,'pib_pc',y,0), b=hGet(iso,'pib_pc',2025,2); return a&&b&&R[rid].x0? R[rid].x0*a[0]/b[0] : null; });
  past('divida',(rid,iso,y)=>V('divida',iso,y,2000));
  past('peso',(rid,iso,y)=>{ const v=V('peso',iso,y,1990); if(v==null) return null; const rs=CREG[iso]; if(rs.length<2) return v; let s=0; rs.forEach(x=>s+=b25(x.id,'peso')||0); return s? v*(b25(rid,'peso')||0)/s : null; });
  past('abert',(rid,iso,y)=>{ const h=hGet(iso,'export',y,1); return h? h[0] : null; });
  past('saldo',(rid,iso,y)=>V('saldo',iso,y,1975,1));
  past('energia',(rid,iso,y)=>V('energia',iso,y,2000,1));
  past('carbel',(rid,iso,y)=>V('carbel',iso,y,2000,1)); past('kwh',(rid,iso,y)=>{ const v=V('kwh',iso,y,2000,1); return v==null? null : Math.max(20,v); });
  past('matriz',(rid,iso,y)=>{ const v=V('matriz',iso,y,2000,1); return v==null? null : PASS.mk[+v]; });
  { const g0=HSER.gini; HSER.gini=(rid,y)=>{ if(y==null || y>=2024) return g0(rid); if(hid(R[rid].iso)) return null; const h=hGet(R[rid].iso,'gini',y,5); return h? h[0] : null; };
    const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='gini' && y<2024){ const h=hGet(R[rid].iso,'gini',y,5); return h? h[1] : null; } return d0(rid,mode,y); }; }
  // estados: a linha do tempo começa onde os estados têm dado
  { const E=new Set(['pib','cresc','popt','pibtot','desemp','vida']), t0=tlOf; tlOf=function(k){ const m=k||st.mode, t=t0(m); return t && st.est && window.ESTD && E.has(m) && t[0]<ESTD.y0? [ESTD.y0,t[1],t[2]] : t; };
    const l0=legend; legend=function(){ const r=l0.apply(this,arguments); if(st.est!==legend._e || st.mode!==legend._m){ legend._e=st.est; legend._m=st.mode; setTimeout(()=>{ const t=tlOf(); if(t && (st.year<t[0])) setYear(t[0]); else tlDraw(); },0); } return r; }; }
  Object.assign(TLR,{popt:[1950,2100,2023],dens:[1950,2100,2023],pop:[1950,2100,2023],idade:[1950,2100,2023],mediana:[1950,2100,2023],pib:[1990,2031,2025],divida:[2000,2031,2025],
    peso:[1990,2025,2025],abert:[1960,2025,2025],saldo:[1980,2025,2025],carbel:[2000,2025,2025],kwh:[2000,2025,2025],matriz:[2000,2025,2025],gini:[1990,2024,2024]});
  const add=(k,n)=>{ NEED[k]=[...new Set([...(NEED[k]||[]),...n])]; };
  ['popt','dens','pop','idade','mediana','fec','vida','divida','peso','saldo','carbel','kwh','matriz','energia'].forEach(k=>add(k,['passado'])); ['pib','abert','gini'].forEach(k=>add(k,['passado','hist']));
  ['peso','abert','saldo','carbel','kwh','matriz','gini'].forEach(k=>FIXED.delete(k));
  // variação desde 2025: no passado a escala vai até -90%
  { const m=MODE('pop'), d=m.dom; Object.defineProperty(m,'dom',{configurable:true,get:()=>st.year<2025? [-90,0,80] : d}); }
  const L=(document.documentElement.lang||'pt').slice(0,2), T={
    pt:['Antes de 2025: estimativas da ONU (World Population Prospects 2024), nas fronteiras de hoje.','Passado: Banco Mundial.','Passado: FMI.','Passado: Ember, via Our World in Data.'],
    en:['Before 2025: UN estimates (World Population Prospects 2024), within today’s borders.','Past: World Bank.','Past: IMF.','Past: Ember, via Our World in Data.'],
    es:['Antes de 2025: estimaciones de la ONU (World Population Prospects 2024), con las fronteras de hoy.','Pasado: Banco Mundial.','Pasado: FMI.','Pasado: Ember, vía Our World in Data.'],
    fr:['Avant 2025 : estimations de l’ONU (World Population Prospects 2024), dans les frontières actuelles.','Passé : Banque mondiale.','Passé : FMI.','Passé : Ember, via Our World in Data.'],
    de:['Vor 2025: UN-Schätzungen (World Population Prospects 2024), in heutigen Grenzen.','Vergangenheit: Weltbank.','Vergangenheit: IWF.','Vergangenheit: Ember, über Our World in Data.'],
    it:['Prima del 2025: stime ONU (World Population Prospects 2024), entro i confini attuali.','Passato: Banca Mondiale.','Passato: FMI.','Passato: Ember, tramite Our World in Data.']}[L]||null;
  if(T){ const S=(ks,i)=>ks.forEach(k=>{ const m=MODE(k); if(m&&m.src) m.src+=' '+T[i]; }); S(['popt','dens','pop','idade','mediana'],0); S(['pib','peso','abert','saldo','gini'],1); S(['divida'],2); S(['carbel','kwh','matriz'],3); }
  SIMV++; window.ATLAS_PAST=1;
  if(TLR[st.mode]) tlDraw();
})();
// valor do mundo: etiqueta na linha do tempo e fatia do país na ficha
(function(){ if(!window.ATLAS_PAST) return;
  const L=(document.documentElement.lang||'pt').slice(0,2), T={pt:['Mundo','do mundo',' bilhões'],en:['World','of the world',' billion'],es:['Mundo','del mundo',' mil millones'],fr:['Monde','du monde',' milliards'],de:['Welt','der Welt',' Milliarden'],it:['Mondo','del mondo',' miliardi']}[L]||['World','of the world',' billion'];
  const SH=new Set(['popt','pibtot','co2pctot','geetot','urbtot','idadetot','florestatot','agritot','militartot','kwhtot']);
  const wv=(k,y)=>{ const P=window.PASS, w=P&&P.W&&P.W[k]; if(!w) return null; const t=tlOf(k); if(!t) y=3000; const n=w[1].length-1; let j=Math.min(n, y-w[0]); if(t && y-w[0]-n>3) return null; for(let q=0; j>=0 && q<=3; j--, q++) if(w[1][j]!=null) return [w[1][j], w[0]+j]; return null; };
  const el=document.createElement('div'); el.id='wld'; document.getElementById('timeline').appendChild(el);
  const css=document.createElement('style'); css.textContent='#wld{position:absolute;left:18px;top:-22px;height:28px;display:flex;align-items:center;gap:7px;padding:0 13px;border-radius:14px;background:#1a1610;border:1px solid rgba(227,183,90,.55);font-size:14px;color:var(--ink);white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.5);pointer-events:none}#wld:empty{display:none}#wld span{color:var(--gold2);font-weight:600}#wld b{font-variant-numeric:tabular-nums}#wld small{color:var(--ink2);font-size:12px}#region .wsh{font-size:14px;font-weight:600;color:var(--gold2);margin:2px 0 4px}'; document.head.appendChild(css);
  const draw=()=>{ const k=st.mode, m=MODE(k), v=m&&wv(k,st.year); el.innerHTML= v? `<span>${T[0]}</span><b>${k==='popt'? nf(v[0]/1000,2)+T[2] : m.fmt(v[0])}</b><small>${v[1]}</small>` : ''; };
  const d0=tlDraw; tlDraw=function(){ const r=d0.apply(this,arguments); draw(); return r; };
  const s0=setYear; setYear=function(){ const r=s0.apply(this,arguments); draw(); return r; };
  const m0=setMode; setMode=function(){ const r=m0.apply(this,arguments); draw(); return r; };
  const a0=applyChunk; applyChunk=function(n){ const r=a0.apply(this,arguments); if(n==='passado') draw(); return r; };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{ const q=st.sel&&R[st.sel], k=st.mode; if(!q||st.tp||st.city||st.esel||!SH.has(k)) return r; if(clMulti(q.iso) && !st.selC && q.sub) return r;
      const w=wv(k,st.year), L2=w&&rankList(k,'c','base',TLR[k]? w[1] : st.year).find(x=>x.k===q.iso); if(!L2||!w[0]) return r; const box=document.querySelector('#region .big, #region .rv, #region .val'), s=L2.v/w[0]*100; if(!box) return r; const e=document.createElement('div'); e.className='wsh'; e.textContent=(s<.1? '<'+nf(.1,1) : nf(s,1))+'% '+T[1]; box.insertAdjacentElement('afterend',e); }catch(e){ console.warn(e); } return r; };
  draw();
})();
// passado 2: pobreza, turismo, conflitos; homicídios mais novos (d/passado2.js)
(function(){ if(!window.ATLAS_PAST) return; let Q=null;
  const A=(k,iso,y,y0,carry)=>{ const a=Q&&Q[k][iso]; if(!a) return null; for(let j=y-y0, n=0; j>=0 && n<=(carry||0); j--, n++) if(j<a.length && a[j]!=null) return [a[j], y0+j]; return null; };
  const a0=applyChunk; applyChunk=function(n,d){ if(n==='passado2'){ Q=d; homFill(); SIMV++; for(const k in memo) delete memo[k]; for(const k in RKC) delete RKC[k]; return; } const r=a0.apply(this,arguments); if(n==='hist') homFill(); return r; };
  const homFill=()=>{ if(!Q) return; const y0=HIST.years[0]; let mx=0; for(const iso in Q.hom){ const a=HIST.c[iso]&&HIST.c[iso].homic; if(!a) continue; for(const y in Q.hom[iso]){ const i=+y-y0; if(i<a.length && a[i]==null){ a[i]=Q.hom[iso][y]; } if(+y>mx) mx=+y; } } if(TLR.homic && mx>TLR.homic[1]){ TLR.homic=[TLR.homic[0],mx,mx]; if(TLR.homictot) TLR.homictot=[TLR.homictot[0],TLR.homic[1]>2023?2023:TLR.homictot[1],TLR.homictot[2]]; } };
  const wrap=(k,f,lim)=>{ const h0=HSER[k]; HSER[k]=(rid,y)=>{ if(y==null || y>=lim || !Q) return h0? h0(rid,y) : undefined; const v=f(rid,R[rid].iso,y); return v===undefined? (h0? h0(rid,y) : undefined) : v; }; };
  wrap('pobreza',(rid,iso,y)=>{ const v=A('pov',iso,y,1990,5); return v? v[0] : null; },2025);
  const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(Q && y<2025){ if(mode==='pobreza'){ const v=A('pov',R[rid].iso,y,1990,5); return v? v[1] : null; } if(mode==='turpc'){ const v=A('arr',R[rid].iso,y,1995,1); return v? v[1] : null; } } return d0(rid,mode,y); };
  const TF={}, tf=iso=>{ if(iso in TF) return TF[iso]; const c=TUR.arr[iso], w=c&&A('arr',iso,Math.min(c[1],2019),1995,2); let f=1; if(c&&w&&w[0]>0){ const r=c[0]*1e6/w[0]; f= (c[1]<=2020 || r<.6 || r>1.8)? r : 1; } return TF[iso]=f; };   // a série antiga de alguns países conta também quem não pernoita: alinha ao dado atual
  wrap('turpc',(rid,iso,y)=>{ const c=TUR.arr[iso]; if(c && c[1]<=y) return undefined; const v=A('arr',iso,y,1995,1), p=popAt(iso,y); return v&&p? Math.max(.05, v[0]*tf(iso)/p*100) : null; },2025);
  wrap('turpib',(rid,iso,y)=>{ if(y>2019) return undefined; const a=hGet(iso,'turrcp',y,1), b=hGet(iso,'pibtot',y,0); return a&&b? a[0]/b[0]*100 : null; },2025);
  wrap('conflito',(rid,iso,y)=>{ if(!DATA.names[iso]) return null; const a=Q.conf[iso], v=a? a[y-1989]||0 : 0; return v>=1000? 'guerra' : v>=25? 'menor' : 'paz'; },2025);
  Object.assign(TLR,{pobreza:[1990,2025,2025], turpc:[1995,2025,2025], turpib:[1995,2025,2025], conflito:[1989,2025,2025]});
  ['pobreza','turpc','turpib','conflito','homic','homictot'].forEach(k=>{ FIXED.delete(k); NEED[k]=[...new Set([...(NEED[k]||[]),'passado2','hist'])]; });
  const L=(document.documentElement.lang||'pt').slice(0,2), T={pt:['Antes de 2025: Banco Mundial, último dado dos cinco anos anteriores.','Antes: chegadas de turistas do Banco Mundial (UN Tourism), 1995–2020.','Antes de 2025: mortes por ano no país, UCDP GED 25.1 (1989–2024).'],en:['Before 2025: World Bank, latest figure within the previous five years.','Earlier years: tourist arrivals from the World Bank (UN Tourism), 1995–2020.','Before 2025: deaths per year in the country, UCDP GED 25.1 (1989–2024).'],es:['Antes de 2025: Banco Mundial, último dato de los cinco años anteriores.','Antes: llegadas de turistas del Banco Mundial (ONU Turismo), 1995–2020.','Antes de 2025: muertes por año en el país, UCDP GED 25.1 (1989–2024).'],fr:['Avant 2025 : Banque mondiale, dernière donnée des cinq années précédentes.','Avant : arrivées de touristes, Banque mondiale (ONU Tourisme), 1995–2020.','Avant 2025 : morts par an dans le pays, UCDP GED 25.1 (1989–2024).'],de:['Vor 2025: Weltbank, letzter Wert der vorangegangenen fünf Jahre.','Früher: Touristenankünfte laut Weltbank (UN Tourism), 1995–2020.','Vor 2025: Tote pro Jahr im Land, UCDP GED 25.1 (1989–2024).'],it:['Prima del 2025: Banca Mondiale, ultimo dato dei cinque anni precedenti.','Prima: arrivi di turisti, Banca Mondiale (UN Tourism), 1995–2020.','Prima del 2025: morti per anno nel paese, UCDP GED 25.1 (1989–2024).']}[L];
  if(T){ [['pobreza',0],['turpc',1],['turpib',1],['conflito',2]].forEach(([k,i])=>{ const m=MODE(k); if(m&&m.src) m.src+=' '+T[i]; }); }
  SIMV++;
})();
// link direto, guardado por h0.js
(function(){ const h=window.ATLAS_LINK; if(!h) return; window.ATLAS_H0=h; const go=n=>{ try{ history.replaceState(null,'',h); hashApply(h); const o=document.getElementById('ola'); if(o) o.remove(); }catch(e){ if(n) setTimeout(()=>go(n-1),400); else console.warn(e); } }; setTimeout(()=>go(3),0); })();
