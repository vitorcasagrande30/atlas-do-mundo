/* H6: estações oficiais de clima da NOAA (GHCN-Daily) nos mapas de temperatura e chuva. Lista em d/ghcn_t.js e d/ghcn_p.js (tools/ghcn.py, rotina ghcn.yml);
   a série mensal de cada estação vem na hora do serviço oficial de dados da NOAA (Global Summary of the Month, feito do GHCN-Daily). Corre depois de x.js */
(function(){ const X=window.XAPI; if(!X || !X.clChart) return;
  const {clChart,llTxt,srcLine,ptName,head,closeTp,esc,MON,deg,mm,nm,B,BASE,LANG,LI}=X;
  const D={
    'Estação oficial':['Official station','Estación oficial','Station officielle','Offizielle Station','Stazione ufficiale'],
    'toque para ver a série':['tap to see the series','toca para ver la serie','touchez pour voir la série','tippen, um die Reihe zu sehen','tocca per vedere la serie'],
    'carregando…':['loading…','cargando…','chargement…','wird geladen…','caricamento…'],
    'Pontos: estações oficiais da NOAA (GHCN-Daily) com medição de 1996 em diante':['Dots: official NOAA stations (GHCN-Daily) measuring since 1996 or later','Puntos: estaciones oficiales de la NOAA (GHCN-Daily) con medición desde 1996','Points : stations officielles de la NOAA (GHCN-Daily) avec mesures depuis 1996','Punkte: offizielle NOAA-Stationen (GHCN-Daily) mit Messungen ab 1996','Punti: stazioni ufficiali della NOAA (GHCN-Daily) con misure dal 1996'],
    'estações':['stations','estaciones','stations','Stationen','stazioni'],
    'Média do ano':['Annual mean','Media del año','Moyenne de l’année','Jahresmittel','Media dell’anno'],
    'Chuva no ano':['Annual rainfall','Lluvia en el año','Pluie de l’année','Jahresniederschlag','Pioggia nell’anno'],
    'Máxima média do ano':['Annual mean maximum','Máxima media del año','Maximale moyenne de l’année','Mittleres Jahresmaximum','Massima media dell’anno'],
    'Mínima média do ano':['Annual mean minimum','Mínima media del año','Minimale moyenne de l’année','Mittleres Jahresminimum','Minima media dell’anno'],
    'Mês a mês em':['Month by month in','Mes a mes en','Mois par mois en','Monat für Monat','Mese per mese nel'],
    'Máx.':['Max.','Máx.','Max.','Max.','Max.'],'Média':['Mean','Media','Moy.','Mittel','Media'],'Mín.':['Min.','Mín.','Min.','Min.','Min.'],'Chuva (mm)':['Rain (mm)','Lluvia (mm)','Pluie (mm)','Regen (mm)','Pioggia (mm)'],
    'só anos com os 12 meses medidos':['only years with all 12 months measured','solo años con los 12 meses medidos','seulement les années avec les 12 mois mesurés','nur Jahre mit allen 12 Monaten gemessen','solo anni con tutti i 12 mesi misurati'],
    'Nenhum ano com os 12 meses medidos.':['No year with all 12 months measured.','Ningún año con los 12 meses medidos.','Aucune année avec les 12 mois mesurés.','Kein Jahr mit allen 12 gemessenen Monaten.','Nessun anno con tutti i 12 mesi misurati.'],
    'A NOAA não tem resumo mensal desta estação.':['NOAA has no monthly summary for this station.','La NOAA no tiene resumen mensual de esta estación.','La NOAA n’a pas de résumé mensuel pour cette station.','Die NOAA hat keine Monatszusammenfassung für diese Station.','La NOAA non ha un riepilogo mensile per questa stazione.'],
    'Não consegui buscar a série na NOAA agora.':['Could not fetch the series from NOAA right now.','No pude obtener la serie de la NOAA ahora.','Impossible de récupérer la série auprès de la NOAA pour le moment.','Die Reihe konnte gerade nicht von der NOAA geladen werden.','Non sono riuscito a recuperare la serie dalla NOAA ora.'],
    'Dias de chuva no ano':['Rain days in the year','Días de lluvia en el año','Jours de pluie dans l’année','Regentage im Jahr','Giorni di pioggia nell’anno'],
    'Dias de chuva':['Rain days','Días de lluvia','Jours de pluie','Regentage','Giorni di pioggia'],
    'dias':['days','días','jours','Tage','giorni'],
    'Dias de chuva: contados no dado diário da mesma estação (GHCN-Daily), dias com pelo menos 0,1 mm, só nos meses com todos os dias medidos.':['Rain days: counted from the same station’s daily data (GHCN-Daily), days with at least 0.1 mm, only in months with every day measured.','Días de lluvia: contados en el dato diario de la misma estación (GHCN-Daily), días con al menos 0,1 mm, solo en los meses con todos los días medidos.','Jours de pluie : comptés dans les données quotidiennes de la même station (GHCN-Daily), jours avec au moins 0,1 mm, seulement les mois où chaque jour est mesuré.','Regentage: aus den Tageswerten derselben Station gezählt (GHCN-Daily), Tage mit mindestens 0,1 mm, nur in Monaten mit allen Tagen gemessen.','Giorni di pioggia: contati nel dato giornaliero della stessa stazione (GHCN-Daily), giorni con almeno 0,1 mm, solo nei mesi con tutti i giorni misurati.'],
    'Tentar de novo':['Try again','Intentar de nuevo','Réessayer','Erneut versuchen','Riprova'],
    'Ver na NOAA':['See at NOAA','Ver en la NOAA','Voir à la NOAA','Bei der NOAA ansehen','Vedi alla NOAA'],
    'altitude':['elevation','altitud','altitude','Höhe','altitudine'],
    'medição':['records','registros','mesures','Messungen','misure'],
    'Fonte: NOAA NCEI, Global Summary of the Month, feito com o GHCN-Daily; buscado na hora no serviço de dados da NOAA, como a NOAA publica. A média (ou a soma, na chuva) do ano só aparece nos anos com os 12 meses medidos.':['Source: NOAA NCEI, Global Summary of the Month, built from GHCN-Daily; fetched live from NOAA’s data service, as NOAA publishes it. The annual mean (or total, for rain) only appears in years with all 12 months measured.','Fuente: NOAA NCEI, Global Summary of the Month, hecho con el GHCN-Daily; obtenido en el momento del servicio de datos de la NOAA, tal como la NOAA lo publica. La media (o la suma, en la lluvia) del año solo aparece en los años con los 12 meses medidos.','Source : NOAA NCEI, Global Summary of the Month, établi à partir du GHCN-Daily ; récupéré en direct sur le service de données de la NOAA, tel que la NOAA le publie. La moyenne (ou le total, pour la pluie) de l’année n’apparaît que pour les années avec les 12 mois mesurés.','Quelle: NOAA NCEI, Global Summary of the Month, erstellt aus GHCN-Daily; live vom Datendienst der NOAA abgerufen, so wie die NOAA es veröffentlicht. Jahresmittel (bzw. Jahressumme beim Regen) nur für Jahre mit allen 12 gemessenen Monaten.','Fonte: NOAA NCEI, Global Summary of the Month, ricavato dal GHCN-Daily; recuperato al momento dal servizio dati della NOAA, così come la NOAA lo pubblica. La media (o la somma, per la pioggia) dell’anno compare solo negli anni con tutti i 12 mesi misurati.'],
  };
  const t = s => { if(LANG==='pt') return s; const d=D[s]; return d && d[LI-1] || s; };
  // modo -> [lista, variável principal]
  const VM={clt:['t','TAVG'], clx:['t','TMAX'], cln:['t','TMIN'], clp:['p','PRCP'], clw:['p','WETD']};   // dias de chuva: os mesmos pontos da chuva, contados do dado diário
  const G={t:null, p:null}, DET={}, WAIT={}, SER={};
  window.ATLAS_GHCN=function(n,d){ const f=WAIT[n]; delete WAIT[n]; if(f) f(d); };
  const load=(path,n)=>new Promise((res,rej)=>{ WAIT[n]=res; const s=document.createElement('script'); s.src=BASE+path+'.js?v='+B; s.onerror=()=>{ delete WAIT[n]; s.remove(); rej(new Error(n)); }; document.head.appendChild(s); });
  const pts=(w)=>{ if(G[w]) return G[w].pts; if(G[w]===null){ G[w]=false; load('ghcn_'+w,'ghcn_'+w).then(d=>{ const a=[]; for(const c in d.c){ const v=d.c[c]; for(let i=0;i<v.length;i+=2) a.push([v[i]/100, v[i+1]/100, c, i/2, w]); } G[w]={pts:a, n:d.n, d:d.d}; render(); legend(); }).catch(()=>{ G[w]=null; }); } return null; };
  const det=(w,c)=>{ const k=w+'_'+c; if(DET[k]) return DET[k]; if(!DET['_'+k]) DET['_'+k]=load('ghcn/'+k,k).then(d=>{ DET[k]=d; return d; }).catch(e=>{ delete DET['_'+k]; throw e; }); return DET['_'+k]; };
  const info=o=>{ const d=DET[o[4]+'_'+o[2]]; return d && d[o[3]]; };   // [código, altitude, nome, ano 1, ano 2]

  const _layers=layers;
  layers=function(){ const L=_layers(), vm=VM[st.mode]; if(!vm) return L; const a=pts(vm[0]); if(!a) return L;
    const zm=vs.zoom, fz=Math.sqrt(FZ), glob=st.view==='globo', r=(zm<2.5? 1.3 : zm<4? 2 : zm<6? 2.8 : 3.6)*fz;
    const lay=new deck.ScatterplotLayer({id:'xghcn', data:a, pickable:true, getPosition:d=>[d[0],d[1],26000], getRadius:r, radiusUnits:'pixels',
      getFillColor:[255,248,230,zm<2.5? 150 : 205], stroked:zm>=2.5, getLineColor:[15,20,30,210], lineWidthUnits:'pixels', getLineWidth:.7, autoHighlight:true, highlightColor:[255,214,120,255],
      parameters:{depthTest:glob}, updateTriggers:{getRadius:[r], getFillColor:[zm<2.5]},
      onClick:inf=>{ if(inf.object){ X.setPx([inf.x,inf.y]); selectTp('xghcn', inf.object); } return true; }});
    const lab=L.findIndex(l=>l.id==='clabels'); if(lab>=0) L.splice(lab,0,lay); else L.push(lay); return L; };

  const _tooltip=tooltip;
  tooltip=function(inf){ if(inf.layer && inf.layer.id==='xghcn' && inf.object){ const o=inf.object, s=info(o);
      if(!s){ det(o[4],o[2]).then(()=>{}).catch(()=>{}); return {html:`<b>${t('Estação oficial')}</b><br><small>${t('carregando…')}</small>`, className:'tt'}; }
      return {html:`<b>${esc(s[2])}</b><small>${t('Estação oficial')} · NOAA</small><br><small>${t('medição')} ${s[3]}–${s[4]}${s[1]!=null? ' · '+t('altitude')+' '+nf(s[1])+' m' : ''}</small><br><small>${t('toque para ver a série')}</small>`, className:'tt'}; }
    return _tooltip.apply(this,arguments); };

  const _legend=legend;
  legend=function(){ _legend.apply(this,arguments); const vm=VM[st.mode]; if(!vm) return; const el=document.getElementById('legend'); if(!el || el.querySelector('.xghl')) return;
    const g=G[vm[0]], p=document.createElement('div'); p.className='src xghl'; p.innerHTML=`<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#fff8e6;box-shadow:0 0 0 1px #0f141e;margin-right:6px;vertical-align:middle"></i>${t('Pontos: estações oficiais da NOAA (GHCN-Daily) com medição de 1996 em diante')}${g&&g.n? ' · '+nf(g.n)+' '+t('estações') : ''}`;
    const s=el.querySelector('.src'); if(s) s.insertAdjacentElement('beforebegin',p); else el.appendChild(p); };

  // série mensal da NOAA: {ano:{TAVG:[12],TMAX:[12],TMIN:[12],PRCP:[12]}}
  const serie=id=>{ if(SER[id]) return SER[id]; return SER[id]=fetch('https://www.ncei.noaa.gov/access/services/data/v1?dataset=global-summary-of-the-month&stations='+encodeURIComponent(id)+'&dataTypes=TAVG,TMAX,TMIN,PRCP&startDate=1700-01-01&endDate='+(new Date().getFullYear())+'-12-31&format=json&units=metric')
      .then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(a=>{ const y={}; (a||[]).forEach(r=>{ const [yy,mm]=String(r.DATE).split('-').map(Number); if(!yy||!mm) return; const o=y[yy]||(y[yy]={TAVG:Array(12).fill(null),TMAX:Array(12).fill(null),TMIN:Array(12).fill(null),PRCP:Array(12).fill(null),WETD:Array(12).fill(null)});
          for(const k of ['TAVG','TMAX','TMIN','PRCP']) if(r[k]!=null && r[k]!=='' && isFinite(+r[k])) o[k][mm-1]=+r[k]; }); return y; })
      .catch(e=>{ delete SER[id]; throw e; }); };
  // dias de chuva (≥ 0,1 mm) por mês, do GHCN-Daily; mês só conta com todos os dias medidos
  const WET={}; const wet=id=>{ if(WET[id]) return WET[id]; return WET[id]=fetch('https://www.ncei.noaa.gov/access/services/data/v1?dataset=daily-summaries&stations='+encodeURIComponent(id)+'&dataTypes=PRCP&startDate=1996-01-01&endDate='+(new Date().getFullYear())+'-12-31&format=json&units=metric')
      .then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(a=>{ const n={}, w={}; (a||[]).forEach(r=>{ const [yy,mm]=String(r.DATE).split('-').map(Number); if(!yy||!mm||r.PRCP==null||r.PRCP===''||!isFinite(+r.PRCP)) return; const k=yy*100+mm; n[k]=(n[k]||0)+1; if(+r.PRCP>=0.1) w[k]=(w[k]||0)+1; });
          const y={}; for(const k in n){ const yy=Math.floor(k/100), mm=k%100, dim=new Date(Date.UTC(yy,mm,0)).getUTCDate(); (y[yy]||(y[yy]=Array(12).fill(null)))[mm-1]= n[k]>=dim? (w[k]||0) : null; } return y; })
      .catch(e=>{ delete WET[id]; throw e; }); };
  const anual=(y,k)=>{ const out=[]; Object.keys(y).map(Number).sort((a,b)=>a-b).forEach(yy=>{ const v=y[yy][k]; if(v.every(x=>x!=null)){ const s=v.reduce((a,b)=>a+b,0); out.push([yy, k==='PRCP'||k==='WETD'? s : s/12]); } }); return out; };
  const fmtV=(k,v)=> k==='PRCP'? mm(Math.round(v)) : k==='WETD'? nf(Math.round(v))+' '+t('dias') : deg(v);
  const chartA=(a,k)=>{ if(a.length<2) return `<p class="xnote">${t('Nenhum ano com os 12 meses medidos.')}</p>`;
    const W=320,H=130,L=34,Rr=8,Tp=10,Bt=20, x0=a[0][0], x1=a[a.length-1][0], vs_=a.map(p=>p[1]); let lo=Math.min(...vs_), hi=Math.max(...vs_); if(hi-lo<1e-6){ hi+=1; lo-=1; } const pad=(hi-lo)*.08; lo-=pad; hi+=pad; if(k==='PRCP'||k==='WETD') lo=Math.max(0,lo);
    const X=y=>L+(x1===x0? 0 : (y-x0)/(x1-x0))*(W-L-Rr), Y=v=>Tp+(hi-v)/(hi-lo)*(H-Tp-Bt), col=k==='PRCP'||k==='WETD'? '#4f9fd8' : k==='TMAX'? '#e0652f' : k==='TMIN'? '#7fb3db' : '#f0c050';
    let h=`<svg viewBox="0 0 ${W} ${H}" class="xcl">`; [lo,(lo+hi)/2,hi].forEach(v=>{ h+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="rgba(255,255,255,.08)"/><text x="${L-3}" y="${(Y(v)+3.5).toFixed(1)}" font-size="9" fill="#b0a58d" text-anchor="end">${k==='PRCP'||k==='WETD'? nf(v) : nf(v,1)}</text>`; });
    const step=Math.max(1,Math.ceil((x1-x0)/6/10)*10); for(let yy=Math.ceil(x0/step)*step; yy<=x1; yy+=step) h+=`<text x="${X(yy).toFixed(1)}" y="${H-6}" font-size="9" fill="#b0a58d" text-anchor="middle">${yy}</text>`;
    let seg=[], path=''; a.forEach((p,i)=>{ if(i && p[0]-a[i-1][0]>1){ path+=seg.length>1? `<polyline fill="none" stroke="${col}" stroke-width="1.6" points="${seg.join(' ')}"/>` : ''; seg=[]; } seg.push(X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)); });
    if(seg.length>1) path+=`<polyline fill="none" stroke="${col}" stroke-width="1.6" points="${seg.join(' ')}"/>`;
    h+=path+a.map(p=>`<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="1.4" fill="${col}"><title>${p[0]}: ${fmtV(k,p[1])}</title></circle>`).join('')+'</svg>';
    return h; };
  const tabela=o=>{ const row=(l,v,d)=>`<tr><td>${l}</td>${v.map(x=>`<td>${x==null?'—':nf(x,d)}</td>`).join('')}</tr>`;
    return `<div class="xtw"><table class="xtb"><tr><th></th>${MON.map(m=>`<th>${m.slice(0,3)}</th>`).join('')}</tr>${row(t('Máx.'),o.TMAX,1)}${row(t('Média'),o.TAVG,1)}${row(t('Mín.'),o.TMIN,1)}${row(t('Chuva (mm)'),o.PRCP,0)}${o.WETD&&o.WETD.some(x=>x!=null)? row(t('Dias de chuva'),o.WETD,0) : ''}</table></div>`; };

  const _tpPanel=tpPanel;
  tpPanel=function(){ if(!st.tp || st.tp.k!=='xghcn') return _tpPanel.apply(this,arguments);
    const o=st.tp.o, el=document.getElementById('region'), s=info(o), vm=VM[st.mode]||['t','TAVG'], k=o[4]==='p'? (st.mode==='clw'? 'WETD' : 'PRCP') : (vm[0]==='t'? vm[1] : 'TAVG');
    if(o.rid===undefined) o.rid=ptName(); const r=o.rid&&R[o.rid];
    const sub=()=> (r? (r.sub? r.name+', ' : '')+nm(r.iso)+' · ' : '')+llTxt(o[0],o[1])+(s&&s[1]!=null? ' · '+nf(s[1])+' m' : '');
    if(o.yk!==undefined && o.yk!==(k==='WETD')){ o.y=null; o.ano=null; }
    const again=()=>{ if(st.tp && st.tp.o===o) panel(); };
    if(!s){ el.innerHTML=head(t('Estação oficial'), llTxt(o[0],o[1]))+`<p class="xnote">${t('carregando…')}</p>`; closeTp(el); det(o[4],o[2]).then(again).catch(()=>{}); render(); return; }
    const top=head(esc(s[2]), sub()), link=`<a class="lnk" target="_blank" rel="noopener" href="https://www.ncei.noaa.gov/cdo-web/datasets/GSOM/stations/GHCND:${encodeURIComponent(s[0])}/detail">${t('Ver na NOAA')} ↗</a>`, src=srcLine(t('Fonte: NOAA NCEI, Global Summary of the Month, feito com o GHCN-Daily; buscado na hora no serviço de dados da NOAA, como a NOAA publica. A média (ou a soma, na chuva) do ano só aparece nos anos com os 12 meses medidos.')+(k==='WETD'? ' '+t('Dias de chuva: contados no dado diário da mesma estação (GHCN-Daily), dias com pelo menos 0,1 mm, só nos meses com todos os dias medidos.') : ''));
    const p= k==='WETD'? Promise.all([serie(s[0]), wet(s[0])]).then(([y,w])=>{ const z=JSON.parse(JSON.stringify(y)); for(const yy in w){ const e=z[yy]||(z[yy]={TAVG:Array(12).fill(null),TMAX:Array(12).fill(null),TMIN:Array(12).fill(null),PRCP:Array(12).fill(null)}); e.WETD=w[yy]; } for(const yy in z) if(!z[yy].WETD) z[yy].WETD=Array(12).fill(null); return z; }) : serie(s[0]);
    if(!o.y){ el.innerHTML=top+`<p class="xnote">${t('carregando…')}</p>`; closeTp(el); render();
      p.then(y=>{ o.y=y; o.yk=(k==='WETD'); again(); }).catch(()=>{ if(!(st.tp && st.tp.o===o)) return; el.innerHTML=top+`<p class="xnote">${t('Não consegui buscar a série na NOAA agora.')}</p><button class="lnk" id="xgr">${t('Tentar de novo')}</button><div style="margin-top:8px">${link}</div>`+src; closeTp(el); const b=el.querySelector('#xgr'); if(b) b.onclick=again; }); return; }
    const y=o.y, anos=Object.keys(y).map(Number).sort((a,b)=>a-b);
    if(!anos.length){ el.innerHTML=top+`<p class="xnote">${t('A NOAA não tem resumo mensal desta estação.')}</p><div style="margin-top:8px">${link}</div>`+src; closeTp(el); render(); return; }
    if(o.ano==null){ const full=anos.filter(a=>y[a][k].every(x=>x!=null)); o.ano= full.length? full[full.length-1] : anos[anos.length-1]; }
    const ya=y[o.ano], ttl={TAVG:t('Média do ano'), TMAX:t('Máxima média do ano'), TMIN:t('Mínima média do ano'), PRCP:t('Chuva no ano'), WETD:t('Dias de chuva no ano')}[k], a=anual(y,k);
    const i=anos.indexOf(o.ano), nav=`<div class="ib" style="grid-template-columns:auto 1fr auto"><button class="lnk" id="xgp" ${i<=0? 'disabled style="opacity:.3"' : ''}>‹</button><b style="text-align:center">${t('Mês a mês em')} ${o.ano}</b><button class="lnk" id="xgn" ${i>=anos.length-1? 'disabled style="opacity:.3"' : ''}>›</button></div>`;
    el.innerHTML=top+`<h4>${ttl} <small style="color:var(--mute);text-transform:none;letter-spacing:0;font-family:Inter,sans-serif">· ${t('só anos com os 12 meses medidos')}</small></h4>`+chartA(a,k)
      +(a.length? `<div class="ib"><span>${a[a.length-1][0]}</span><b style="grid-column:2/4;text-align:right">${fmtV(k,a[a.length-1][1])}</b></div>` : '')
      +nav+clChart([ya.TAVG, ya.TMAX, ya.TMIN, ya.PRCP])+tabela(ya)+`<div style="margin-top:8px">${link}</div>`+src;
    closeTp(el);
    const go=d=>{ const j=anos.indexOf(o.ano)+d; if(j>=0 && j<anos.length){ o.ano=anos[j]; panel(); } };
    const bp=el.querySelector('#xgp'), bn=el.querySelector('#xgn'); if(bp) bp.onclick=()=>go(-1); if(bn) bn.onclick=()=>go(1);
    render(); };
})();
