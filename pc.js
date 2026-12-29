/* Atlas do Mundo: lote C — passado (série medida) nos mapas que só tinham a foto do último ano.
   Dados em d/pc_*.js, gerados por tools/passado_c.py (rotina passado_c.yml). Cada mapa é um bloco independente: se um falhar, os outros seguem.
   Corre depois de sx.js, p3.js e pf.js e antes de nav.js. Padrão do h1.js: HSER devolve o valor do ano; TLR dá a faixa; dataYear diz de que ano é o dado;
   com Estados ligado (ou o país aberto em regiões) o passado só existe para o país inteiro. */
(function(){
  if(typeof MODES==='undefined' || typeof HSER==='undefined' || typeof TLR==='undefined' || window.ATLAS_PC) return; window.ATLAS_PC=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const redo=k=>{ SIMV++; for(const x in memo) delete memo[x]; if(typeof RKC!=='undefined') for(const x in RKC) delete RKC[x];
    if(k && st.mode!==k) return; try{ const t=k&&TLR[k]; if(t && !FIXED.has(k)) st.year=Math.max(t[0],Math.min(t[1],st.year));      // a série chegou depois do mapa aberto: o ano cai dentro da faixa
      legend(); render(); panel(); if(st.rank) rank(); tlDraw(); }catch(e){ console.warn('pc',e); } };
  const hid=iso=>clMulti(iso) && !CL.raw && (st.lvl==='r' || st.open===iso);          // estados e regiões: o passado só existe para o país inteiro
  const need=(k,n)=>{ NEED[k]=[...new Set([...(NEED[k]||[]),...n])]; };
  const chunk=(nome,f)=>{ const a0=applyChunk; applyChunk=function(n,d){ if(n===nome){ try{ f(d); }catch(e){ console.warn('pc',nome,e); } return; } return a0.apply(this,arguments); }; };
  // acrescenta uma frase à fonte do mapa (e tira a que dizia que era só uma foto); aguenta outro módulo redefinir a fonte depois
  const srcNote=(k,note,strip)=>{ const m=MODE(k); if(!m) return; const cur=Object.getOwnPropertyDescriptor(m,'src'); if(cur && cur.get && cur.get._pc) return;
    const base=()=> cur? (cur.get? cur.get.call(m) : cur.value) : ''; const get=function(){ let s=String(base()||''); if(strip) s=s.replace(strip,'').trim(); return s+' '+note; }; get._pc=1;
    Object.defineProperty(m,'src',{configurable:true,enumerable:true,get}); };
  const place=(el,b)=>{ const at=el.querySelector('.pos')||el.querySelector('.dtagrow')||el.querySelector('.wsh, .big, .rv, .val'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b); };
  const css=document.createElement('style'); css.textContent='.pcc{margin:10px 0;padding:10px 12px;border:1px solid var(--line2);border-radius:12px;background:rgba(0,0,0,.22)}.pcc h4{margin:0 0 7px}.pcc p{margin:6px 0 0;font-size:11.5px;color:var(--mute);line-height:1.35}.pcc .pcr{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:13px;padding:2px 0}.pcc .pcr span{color:var(--ink2)}.pcc .pcr b{font-variant-numeric:tabular-nums}'; document.head.appendChild(css);

  // ================================================================ 1. Classes de renda (Banco Mundial, PIP: todas as pesquisas de cada país)
  try{ if(MODE('classe')){
    const T={
      note:['Antes de 2025: a pesquisa domiciliar do ano ou a mais recente dos cinco anos anteriores (Banco Mundial, PIP), só para o país inteiro. Pesquisas de anos diferentes nem sempre usam o mesmo método.',
            'Before 2025: the household survey of that year, or the latest within the previous five years (World Bank, PIP), for the whole country only. Surveys from different years do not always use the same method.',
            'Antes de 2025: la encuesta de hogares del año o la más reciente de los cinco años anteriores (Banco Mundial, PIP), solo para el país entero. Las encuestas de años distintos no siempre usan el mismo método.',
            'Avant 2025 : l’enquête auprès des ménages de l’année, ou la plus récente des cinq années précédentes (Banque mondiale, PIP), pour le pays entier seulement. Les enquêtes d’années différentes n’utilisent pas toujours la même méthode.',
            'Vor 2025: die Haushaltsbefragung des Jahres oder die jüngste der fünf Jahre davor (Weltbank, PIP), nur für das ganze Land. Befragungen verschiedener Jahre nutzen nicht immer dieselbe Methode.',
            'Prima del 2025: l’indagine sulle famiglie dell’anno o la più recente dei cinque anni precedenti (Banca Mondiale, PIP), solo per il paese intero. Le indagini di anni diversi non usano sempre lo stesso metodo.'],
      h:['As quatro classes','The four classes','Las cuatro clases','Les quatre classes','Die vier Schichten','Le quattro classi'],
      sv:['pesquisa de','survey of','encuesta de','enquête de','Befragung von','indagine del'],
      inc:['Renda por pessoa por dia','Income per person per day','Ingreso por persona al día','Revenu par personne et par jour','Einkommen pro Person und Tag','Reddito per persona al giorno'],
      con:['Consumo por pessoa por dia','Consumption per person per day','Consumo por persona al día','Consommation par personne et par jour','Konsum pro Person und Tag','Consumo per persona al giorno'],
      ppp:['em dólares de paridade de poder de compra de 2021','in 2021 purchasing-power-parity dollars','en dólares de paridad de poder adquisitivo de 2021','en dollars de parité de pouvoir d’achat de 2021','in Kaufkraftparitäts-Dollar von 2021','in dollari a parità di potere d’acquisto 2021'],
      urb:['Só áreas urbanas.','Urban areas only.','Solo áreas urbanas.','Zones urbaines seulement.','Nur städtische Gebiete.','Solo aree urbane.'],
      dif:['Método diferente do da pesquisa de {y}: a comparação entre os dois anos é aproximada.','Different method from the {y} survey: comparing the two years is approximate.','Método distinto del de la encuesta de {y}: la comparación entre los dos años es aproximada.','Méthode différente de celle de l’enquête de {y} : la comparaison entre les deux années est approximative.','Andere Methode als bei der Befragung von {y}: Der Vergleich der beiden Jahre ist nur näherungsweise möglich.','Metodo diverso da quello dell’indagine del {y}: il confronto tra i due anni è approssimativo.'],
      all:['Pesquisas','Surveys','Encuestas','Enquêtes','Befragungen','Indagini']
    }, t=k=>T[k][LI];
    const Y0=1981, CARRY=5, OLD=2015; let CC=null;
    const rowAt=(iso,y,carry)=>{ const s=CC&&CC.c[iso]; if(!s) return null; let b=null; for(const r of s){ if(r[0]<=y) b=r; else break; } return b && y-b[0]<=carry? b : null; };
    const last=iso=>{ const s=CC&&CC.c[iso]; return s? s[s.length-1] : null; };
    const h0=HSER.classe;
    HSER.classe=(rid,y)=>{ if(y==null || y>=2025) return h0? h0(rid,y) : undefined; if(!CC) return null; const q=R[rid]; if(!q || hid(q.iso)) return null; const r=rowAt(q.iso,y,CARRY); return r? r[3] : null; };
    const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='classe' && y<2025){ const q=R[rid], r=q&&rowAt(q.iso,y,CARRY); return r? r[0] : null; } return d0.apply(this,arguments); };
    // "≈ pessoas na classe média" no passado: a proporção da pesquisa vezes a população do país naquele ano (ONU), repartida pelas regiões só para a soma dar o país
    if(HSER.classetot && typeof popAt==='function'){ const hT=HSER.classetot; HSER.classetot=(rid,y)=>{ if(y==null || y>=2025) return hT(rid,y); const q=R[rid]; if(!q || !CC || hid(q.iso)) return null;
        const r=rowAt(q.iso,y,CARRY), p=popAt(q.iso,y); if(!r || !p) return null; let s=0; (CREG[q.iso]||[]).forEach(x=>s+=val(x.id,'popabs','base',2025)||0); const w=val(rid,'popabs','base',2025)||0; return s? r[3]/100*p*w/s : null; }; }
    TLR.classe=[Y0,2025,2025]; FIXED.delete('classe'); need('classe',['pc_classes']);
    chunk('pc_classes',d=>{ CC=d; window.PC_CLASSES=d; srcNote('classe',t('note')); redo('classe'); });
    { const a1=applyChunk; applyChunk=function(n){ const r=a1.apply(this,arguments); if(n==='pob') try{ srcNote('classe',t('note')); }catch(e){} return r; }; }
    srcNote('classe',t('note'));
    // ficha: as quatro classes da pesquisa do ano escolhido
    const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{ if(st.mode!=='classe' || !CC) return r; const q=st.sel&&R[st.sel]; if(!q||st.tp||st.city||st.esel) return r; const el=document.getElementById('region'); if(!el||el.querySelector('.pcc')) return r;
        const y=Math.round(st.year), L=last(q.iso), row= y>=2025? (L&&L[0]>=OLD? L : null) : rowAt(q.iso,y,CARRY); if(!row) return r;
        const c=row.slice(1,5), C=(typeof CLS!=='undefined'&&CLS)||[['','#b9472e'],['','#e0a04f'],['','#8fcf7a'],['','#5fa8d6']];
        const yrs=CC.c[q.iso].map(x=>x[0]), b=document.createElement('div'); b.className='evc pcc';
        b.innerHTML=`<h4>${t('h')} · ${t('sv')} ${row[0]}</h4><div class="clsbar">${c.map((v,k)=>`<i style="width:${v}%;background:${C[k][1]}" title="${C[k][0]}: ${nf(v,1)}%"></i>`).join('')}</div>`
          +c.map((v,k)=>`<div class="pcr"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${C[k][1]};margin-right:6px"></i>${C[k][0]}</span><b>${nf(v,1)}%</b></div>`).join('')
          +`<p>${t(row[5]==='i'?'inc':'con')}, ${t('ppp')}. ${row[6]==='u'? t('urb')+' ' : ''}${L && row[7]!==L[7]? t('dif').replace('{y}',L[0])+' ' : ''}${t('all')}: ${yrs.length>14? yrs[0]+'–'+yrs[yrs.length-1]+' ('+yrs.length+')' : yrs.join(', ')}.</p>`;
        place(el,b);
      }catch(e){ console.warn('pc classe',e); } return r; };
  } }catch(e){ console.warn('pc classes',e); }

  // ================================================================ 2. Dependência de energia (Energy Institute e Shift Data Portal, via Our World in Data)
  try{ if(MODE('depen')){
    const T={
      note:['Série desde 1965. Produção de quem o Energy Institute não lista: Shift Data Portal, até 2016; depois disso vale a última produção conhecida.',
            'Series since 1965. Production of countries the Energy Institute does not list: Shift Data Portal, up to 2016; after that the last known production is used.',
            'Serie desde 1965. Producción de los países que el Energy Institute no lista: Shift Data Portal, hasta 2016; después vale la última producción conocida.',
            'Série depuis 1965. Production des pays que l’Energy Institute ne recense pas : Shift Data Portal, jusqu’en 2016 ; ensuite, la dernière production connue est retenue.',
            'Reihe seit 1965. Förderung der Länder, die das Energy Institute nicht führt: Shift Data Portal, bis 2016; danach gilt die letzte bekannte Förderung.',
            'Serie dal 1965. Produzione dei paesi che l’Energy Institute non elenca: Shift Data Portal, fino al 2016; dopo vale l’ultima produzione nota.'],
      foto:[/\s*Foto do dado mais recente\.\s*$/,/\s*Snapshot of the latest data\.\s*$/,/\s*Foto del dato más reciente\.\s*$/,/\s*Instantané de la donnée la plus récente\.\s*$/,/\s*Momentaufnahme der neuesten Daten\.\s*$/,/\s*Fotografia del dato più recente\.\s*$/],
      h:['Por combustível em','By fuel in','Por combustible en','Par combustible en','Nach Brennstoff','Per combustibile nel'],
      fu:[['petróleo','gás','carvão'],['oil','gas','coal'],['petróleo','gas','carbón'],['pétrole','gaz','charbon'],['Öl','Gas','Kohle'],['petrolio','gas','carbone']],
      imp:['importa {v}% do consumo','imports {v}% of consumption','importa el {v}% del consumo','importe {v} % de la consommation','importiert {v} % des Verbrauchs','importa il {v}% del consumo'],
      exp:['exporta o equivalente a {v}% do consumo','exports the equivalent of {v}% of consumption','exporta el equivalente al {v}% del consumo','exporte l’équivalent de {v} % de la consommation','exportiert das Äquivalent von {v} % des Verbrauchs','esporta l’equivalente del {v}% del consumo'],
      eq:['produz o que consome','produces what it consumes','produce lo que consume','produit ce qu’il consomme','fördert, was es verbraucht','produce ciò che consuma'],
      none:['não consome','no consumption','no consume','pas de consommation','kein Verbrauch','nessun consumo'],
      pp:['pontos','points','puntos','points','Punkte','punti'],
      old:['Produção de {y} em parte dos combustíveis (último dado).','Production figure from {y} for some of the fuels (latest available).','Producción de {y} en parte de los combustibles (último dato).','Production de {y} pour une partie des combustibles (dernière donnée).','Förderung von {y} bei einem Teil der Brennstoffe (letzter Wert).','Produzione del {y} per parte dei combustibili (ultimo dato).']
    }, t=k=>T[k][LI];
    let DD=null;
    const at=(iso,y)=>{ const c=DD&&DD.c[iso], i=y-(DD? DD.y0 : 0); return c && i>=0 && i<c.v.length && c.v[i]!=null? i : -1; };
    const h0=HSER.depen;
    HSER.depen=(rid,y)=>{ if(y==null || !DD || y>=DD.yN) return h0? h0(rid,y) : undefined; const q=R[rid]; if(!q) return null; const i=at(q.iso,y); return i<0? null : Math.max(-100,Math.min(100,DD.c[q.iso].v[i])); };
    TLR.depen=[1965,2024,2024]; FIXED.delete('depen'); need('depen',['pc_depen']);
    chunk('pc_depen',d=>{ DD=d; window.PC_DEPEN=d; TLR.depen=[d.y0,d.yN,d.yN]; DCM.depen=['obs',String(d.yN)]; redo('depen'); });
    srcNote('depen',t('note'),t('foto'));
    // ficha: por combustível no ano escolhido (a de hoje já tem o seu bloco)
    const fmt=v=> v==null? t('none') : v>0.5? t('imp').replace('{v}',nf(v)) : v<-0.5? t('exp').replace('{v}',nf(-v)) : t('eq');
    const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{ if(st.mode!=='depen' || !DD) return r; const el=document.getElementById('region'); if(!el) return r;
        // a variação desde o começo da série sai em pontos (o formato do mapa escreve "importa X% do consumo")
        { const dl=el.querySelector('.delta'); if(dl && !dl.dataset.pc){ const m=/[\d.,]+/.exec(dl.textContent.replace(/^[^\d]*/,'')), yy=/(\d{4})\s*$/.exec(dl.textContent); if(m && yy){ dl.dataset.pc=1; const pre=dl.textContent.split(m[0])[0].replace(/[^▲▼]/g,''), w=dl.textContent.trim().split(/\s+/); dl.textContent=`${pre} ${m[0]} ${t('pp')} ${w[w.length-2]} ${yy[1]}`; } } }
        const y=Math.round(st.year); if(y>=DD.yN) return r; const q=st.sel&&R[st.sel]; if(!q||st.tp||st.city||st.esel) return r; if(el.querySelector('.pcc')) return r;
        const i=at(q.iso,y); if(i<0) return r; const c=DD.c[q.iso], o=c.o&&c.o[i], b=document.createElement('div'); b.className='evc pcc';
        b.innerHTML=`<h4>${t('h')} ${y}</h4>`+t('fu').map((n,k)=>`<div class="pcr"><span>${n}</span><b>${fmt(c.f[k][i])}</b></div>`).join('')+(o? `<p>${t('old').replace('{y}',y-o)}</p>` : '');
        place(el,b);
      }catch(e){ console.warn('pc depen',e); } return r; };
  } }catch(e){ console.warn('pc depen',e); }

  // ================================================================ 3. Gasto social público (saúde, educação, proteção social): as mesmas fontes da foto de hoje, ano a ano
  // Desligado e religado em 29/12/2026: a conferência dos números reprovou d/pc_gsoc.js (valores absurdos na fonte e degrau na série de educação,
  // p. ex. EUA 5,4% em 2021 e 6,9% em 2022). Com GSOC_ON=false o mapa segue como foto de hoje: sem linha do tempo, sem baixar o pacote, sem mexer na foto.
  const GSOC_ON=true;      // religado em 29/12/2026: a série vem limpa de tools/passado_c.py (limpa), com a mesma regra para todos
  try{ if(GSOC_ON && MODE('gsoc')){
    const T={
      note:['Antes de 2025: o valor do ano ou o mais recente dos três anos anteriores, pilar por pilar; saúde desde 2000, educação e proteção social desde 1980. Valores que não são medição (zero, saúde ou educação acima de 25% do PIB, queda isolada que volta no ano seguinte) ficam de fora, com a mesma regra para todos.',
            'Before 2025: the figure for the year, or the latest within the previous three years, pillar by pillar; health since 2000, education and social protection since 1980. Values that are not measurements (zero, health or education above 25% of GDP, an isolated drop that bounces back the next year) are left out, with the same rule for all.',
            'Antes de 2025: el valor del año o el más reciente de los tres años anteriores, pilar por pilar; salud desde 2000, educación y protección social desde 1980. Los valores que no son medición (cero, salud o educación por encima del 25% del PIB, caída aislada que vuelve al año siguiente) quedan fuera, con la misma regla para todos.',
            'Avant 2025 : la valeur de l’année ou la plus récente des trois années précédentes, pilier par pilier ; santé depuis 2000, éducation et protection sociale depuis 1980. Les valeurs qui ne sont pas des mesures (zéro, santé ou éducation au-delà de 25 % du PIB, chute isolée qui revient l’année suivante) sont écartées, avec la même règle pour tous.',
            'Vor 2025: der Wert des Jahres oder der jüngste der drei Jahre davor, Säule für Säule; Gesundheit seit 2000, Bildung und Sozialschutz seit 1980. Werte, die keine Messung sind (null, Gesundheit oder Bildung über 25 % des BIP, ein einzelner Einbruch, der im Folgejahr zurückkehrt), bleiben draußen, mit derselben Regel für alle.',
            'Prima del 2025: il valore dell’anno o il più recente dei tre anni precedenti, pilastro per pilastro; sanità dal 2000, istruzione e protezione sociale dal 1980. I valori che non sono misure (zero, sanità o istruzione oltre il 25% del PIL, calo isolato che rientra l’anno dopo) restano fuori, con la stessa regola per tutti.'],
      h:['Os três pilares em','The three pillars in','Los tres pilares en','Les trois piliers en','Die drei Säulen','I tre pilastri nel'],
      k:{h:['Saúde','Health','Salud','Santé','Gesundheit','Sanità'], e:['Educação','Education','Educación','Éducation','Bildung','Istruzione'], p:['Proteção social','Social protection','Protección social','Protection sociale','Sozialschutz','Protezione sociale']},
      s:{o:['OCDE','OECD','OCDE','OCDE','OECD','OCSE'], g:['FMI, governo geral','IMF, general government','FMI, gobierno general','FMI, administrations publiques','IWF, Gesamtstaat','FMI, amministrazioni pubbliche'],
         p:['FMI, governo central com previdência','IMF, central government incl. social security','FMI, gobierno central con seguridad social','FMI, administration centrale avec sécurité sociale','IWF, Zentralstaat mit Sozialversicherung','FMI, amministrazione centrale con previdenza'],
         c:['FMI, só governo central','IMF, central government only','FMI, solo gobierno central','FMI, administration centrale seulement','IWF, nur Zentralstaat','FMI, solo amministrazione centrale']},
      nd:['sem dado','no data','sin dato','pas de donnée','keine Daten','nessun dato'],
      tot:['Total','Total','Total','Total','Gesamt','Totale']
    }, t=k=>T[k][LI];
    const CARRY=3, START={t:2000,h:2000,e:1980,p:1980}; let GS=null;
    const pil=(iso,k,y)=>{ const c=GS&&GS.c[iso], a=c&&c[k]; if(!a) return null; for(let j=y-GS.y0, n=0; j>=0 && n<=CARRY; j--, n++) if(j<a.length && a[j]!=null) return [a[j], GS.y0+j]; return null; };
    const at=(iso,y)=>{ const o={h:pil(iso,'h',y), e:pil(iso,'e',y), p:pil(iso,'p',y)}; if(o.h&&o.e&&o.p) o.t=[+(o.h[0]+o.e[0]+o.p[0]).toFixed(1), Math.min(o.h[1],o.e[1],o.p[1])]; return o; };
    const h0=HSER.gsoc;
    HSER.gsoc=(rid,y)=>{ if(y==null || y>=2025) return h0? h0(rid,y) : undefined; if(!GS) return null; const q=R[rid]; if(!q) return null; const v=at(q.iso,y)[st.gsV||'t']; return v? v[0] : null; };
    const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='gsoc' && y<2025 && GS && R[rid]){ const v=at(R[rid].iso,y)[st.gsV||'t']; return v? v[1] : null; } return d0.apply(this,arguments); };
    const span=()=>[START[st.gsV||'t']||2000,2025,2025];
    TLR.gsoc=span(); FIXED.delete('gsoc'); need('gsoc',['pc_gsoc']);
    // a foto de hoje (d/tax.js) passa a usar o último valor da mesma série, para o mapa de hoje, a ficha e a linha do tempo dizerem o mesmo número
    const fresh=()=>{ const X=window.TAX; if(!X||!X.gs||!GS||X._pc) return; X._pc=1; for(const iso in X.gs){ const g=X.gs[iso], c=GS.c[iso]; if(!c) continue; for(const k of ['h','e','p']){ const a=c[k]; if(!a||!g[k]) continue; let j=a.length-1; while(j>=0 && a[j]==null) j--; if(j>=0 && GS.y0+j>=g[k][1]) g[k]=[a[j],GS.y0+j]; } } };
    chunk('pc_gsoc',d=>{ GS=d; window.PC_GSOC=d; fresh(); redo('gsoc'); });
    { const a1=applyChunk; applyChunk=function(n){ const r=a1.apply(this,arguments); if(n==='tax') try{ fresh(); }catch(e){} return r; }; }
    srcNote('gsoc',t('note'));
    // a faixa de anos muda com o pilar escolhido
    const l0=legend; legend=function(){ let ch=false; try{ if(st.mode==='gsoc'){ const sp=span(); if(TLR.gsoc[0]!==sp[0]){ TLR.gsoc=sp; ch=true; } } }catch(e){} const r=l0.apply(this,arguments); if(ch) setTimeout(()=>{ try{ if(st.year<TLR.gsoc[0]) setYear(TLR.gsoc[0]); tlDraw(); }catch(e){} },0); return r; };
    const pc=v=>nf(v,1)+'%';
    const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{ if(st.mode!=='gsoc' || !GS) return r; const y=Math.round(st.year); if(y>=2025) return r; const q=st.sel&&R[st.sel]; if(!q||st.tp||st.city||st.esel) return r; const el=document.getElementById('region'); if(!el||el.querySelector('.pcc')) return r;
        const g=at(q.iso,y), c=GS.c[q.iso]||{}; if(!g.h && !g.e && !g.p) return r; const b=document.createElement('div'); b.className='evc pcc';
        b.innerHTML=`<h4>${t('h')} ${y}</h4>`+['h','e','p'].map(k=>`<div class="pcr"><span>${T.k[k][LI]}${g[k]&&g[k][1]!==y? ' <em style="font-style:normal;color:var(--mute);font-size:11px">'+g[k][1]+'</em>' : ''}${k==='p'&&g.p&&c.s? ' <em style="font-style:normal;color:var(--mute);font-size:11px">· '+T.s[c.s][LI]+'</em>' : ''}</span><b>${g[k]? pc(g[k][0]) : t('nd')}</b></div>`).join('')
          +`<div class="pcr" style="border-top:1px solid var(--line2);margin-top:3px;padding-top:4px"><span>${t('tot')}</span><b>${g.t? pc(g.t[0]) : '—'}</b></div>`;
        place(el,b);
      }catch(e){ console.warn('pc gsoc',e); } return r; };
  } }catch(e){ console.warn('pc gsoc',e); }

  // quem entra num mapa cuja série passa de 2025 cai no dado mais novo (como já faz o mapa de refugiados)
  const LATE={};
  { const m0=setMode; setMode=function(k){ const was=st.mode, r=m0.apply(this,arguments); try{ if(LATE[k] && was!==k && TLR[k] && TLR[k][1]>2025 && st.year===2025) setYear(TLR[k][1]); }catch(e){} return r; }; }
  // um bloco que só liga a série de um pacote que já existe: corre quando o pacote chega (e já, se chegou antes)
  const after=(nome,f)=>{ const a0=applyChunk; applyChunk=function(n,d){ const r=a0.apply(this,arguments); if(n===nome){ try{ f(d); }catch(e){ console.warn('pc',nome,e); } } return r; }; };

  // ================================================================ 4. Carros elétricos (Ember; antes dela, IEA): ano fechado de cada país; o último ano da faixa = últimos 12 meses informados
  try{ if(MODE('ev') && HSER.ev){
    const N=['Na linha do tempo: ano fechado de cada país de {a} a {b}; {c} mostra os últimos 12 meses informados (ou o último ano fechado, onde só há dado anual).',
             'On the timeline: each country’s calendar year from {a} to {b}; {c} shows the latest 12 reported months (or the latest calendar year where only annual data exist).',
             'En la línea de tiempo: año cerrado de cada país de {a} a {b}; {c} muestra los últimos 12 meses informados (o el último año cerrado, donde solo hay dato anual).',
             'Sur la frise : année civile de chaque pays de {a} à {b} ; {c} montre les 12 derniers mois publiés (ou la dernière année civile, là où il n’existe que des données annuelles).',
             'Auf der Zeitleiste: Kalenderjahr jedes Landes von {a} bis {b}; {c} zeigt die letzten 12 gemeldeten Monate (oder das letzte Kalenderjahr, wo es nur Jahresdaten gibt).',
             'Sulla linea del tempo: anno solare di ciascun paese dal {a} al {b}; il {c} mostra gli ultimi 12 mesi comunicati (o l’ultimo anno solare, dove esiste solo il dato annuale).'][LI];
    const E=()=>window.EVD||null, h0=HSER.ev; let Y0=2010, YN=2026;
    const one=iso=>{ const d=E(); return (d&&d.c[iso])||null; };
    HSER.ev=(rid,y)=>{ if(y==null || !E() || y>=YN) return h0(rid,y); const q=R[rid], x=q&&one(q.iso); if(!x||!x.h) return null; const v=x.h[y]; return v==null? null : v; };
    { const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='ev' && E() && R[rid]){ const x=one(R[rid].iso); if(!x) return null; if(y>=YN){ const my=+String(x.m).slice(0,4); return my&&my!==y? my : null; } return null; } return d0.apply(this,arguments); }; }
    const setup=()=>{ const d=E(); if(!d) return; const n={}; let tot=0, mx=0; for(const i in d.c){ tot++; const x=d.c[i]; mx=Math.max(mx, +String(x.m).slice(0,4)||0); for(const y in (x.h||{})) n[y]=(n[y]||0)+1; }
      const ys=Object.keys(n).map(Number).sort((a,b)=>a-b); Y0=ys.find(y=>n[y]>=tot/4)||ys[0]||Y0; YN=Math.max(mx, (ys[ys.length-1]||0)); if(!(YN>Y0)) return;
      TLR.ev=[Y0,YN,YN]; FIXED.delete('ev'); DCM.ev=['obs',String(YN)]; LATE.ev=1;
      srcNote('ev', N.replace('{a}',Y0).replace('{b}',YN-1).replace('{c}',YN)); redo('ev'); };
    TLR.ev=[Y0,YN,YN]; FIXED.delete('ev'); LATE.ev=1;
    after('ev',setup); if(E()) setup();
  } }catch(e){ console.warn('pc ev',e); }

  // ================================================================ 5. Marcas de carros: o ano de cada país na linha do tempo (o cálculo por país da marca continua sendo o do tech.js)
  try{ if(MODE('marcas') && HSER.marcas){
    const N=['Na linha do tempo: o ano de cada país, desde {a}; o último ano pode estar incompleto (a ficha diz até que mês).',
             'On the timeline: each country’s own year, from {a}; the latest year may be incomplete (the card says up to which month).',
             'En la línea de tiempo: el año de cada país, desde {a}; el último año puede estar incompleto (la ficha dice hasta qué mes).',
             'Sur la frise : l’année de chaque pays, depuis {a} ; la dernière année peut être incomplète (la fiche indique jusqu’à quel mois).',
             'Auf der Zeitleiste: das jeweilige Jahr jedes Landes, ab {a}; das letzte Jahr kann unvollständig sein (die Karte nennt den letzten Monat).',
             'Sulla linea del tempo: l’anno di ciascun paese, dal {a}; l’ultimo anno può essere incompleto (la scheda indica fino a quale mese).'][LI];
    const M=()=>window.MRC||null, h0=HSER.marcas; let Y0=2015, YN=2026, VW={}, SRC=null;
    // o tech.js calcula a parte de cada país da marca sempre no último ano que encontra: aqui ele recebe só o ano pedido
    const view=y=>{ const d=M(); if(SRC!==d){ SRC=d; VW={}; } if(VW[y]) return VW[y]; const c={}; for(const i in d.c){ const v=d.c[i].y[y]; if(v) c[i]={y:{[y]:v}}; } return VW[y]={b:d.b,c}; };
    HSER.marcas=(rid,y)=>{ const d=M(); if(y==null || !d || y>=YN) return h0(rid,y); const keep=window.MRC; window.MRC=view(Math.round(y)); try{ return h0(rid,y); } finally{ window.MRC=keep; } };
    { const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='marcas' && M() && R[rid]){ const d=M().c[R[rid].iso]; if(!d) return null; if(y>=YN){ const l=+Object.keys(d.y).sort().pop(); return l&&l!==y? l : null; } return null; } return d0.apply(this,arguments); }; }
    // a pizza da ficha acompanha o ano da linha do tempo
    { const s0=setYear; setYear=function(y){ try{ const t=TLR.marcas; if(st.mode==='marcas' && t && !FIXED.has('marcas')) st.mrcY=String(Math.max(t[0],Math.min(t[1],Math.round(y)))); }catch(e){} return s0.apply(this,arguments); }; }
    const setup=()=>{ const d=M(); if(!d) return; let a=9999, b=0; for(const i in d.c) for(const y in d.c[i].y){ a=Math.min(a,+y); b=Math.max(b,+y); } if(!(b>a)) return; Y0=a; YN=b;
      TLR.marcas=[Y0,YN,YN]; FIXED.delete('marcas'); DCM.marcas=['obs',String(YN)]; LATE.marcas=1; srcNote('marcas', N.replace('{a}',Y0)); redo('marcas'); };
    TLR.marcas=[Y0,YN,YN]; FIXED.delete('marcas'); LATE.marcas=1;
    after('marcas',setup); if(M()) setup();
  } }catch(e){ console.warn('pc marcas',e); }

  // ================================================================ 6. Concentração das exportações (Banco Mundial, WITS: os mesmos 16 grupos de produtos, ano a ano)
  try{ if(MODE('conc')){
    const T={
      note:['Série desde {a}: um valor por ano de cada país; num ano sem declaração vale o mais recente dos três anteriores.',
            'Series from {a}: one value per year for each country; in a year with no report, the latest of the previous three is used.',
            'Serie desde {a}: un valor por año de cada país; en un año sin declaración vale el más reciente de los tres anteriores.',
            'Série depuis {a} : une valeur par an pour chaque pays ; une année sans déclaration reprend la plus récente des trois précédentes.',
            'Reihe ab {a}: ein Wert pro Jahr und Land; in einem Jahr ohne Meldung gilt der jüngste der drei Vorjahre.',
            'Serie dal {a}: un valore per anno per ciascun paese; in un anno senza dichiarazione vale il più recente dei tre precedenti.'],
      top:['Grupo que mais pesa em','Largest group in','Grupo que más pesa en','Premier groupe en','Größte Gruppe','Gruppo che pesa di più nel'],
      of:['das exportações','of exports','de las exportaciones','des exportations','der Exporte','delle esportazioni']
    }, t=k=>T[k][LI];
    const CH=[1,6,16,25,27,28,39,41,44,50,64,68,72,84,86,90], CARRY=3; let CD=null;      // um capítulo de cada grupo: o nome sai da mesma tabela do mapa de produto
    const gname=g=>{ try{ const k=hsFam(CH[g]), c=CATS.produto[k]; return c? c[0] : k; }catch(e){ return ''; } };
    const at=(iso,y)=>{ const c=CD&&CD.c[iso]; if(!c) return null; for(let j=y-c.a, n=0; j>=0 && n<=CARRY; j--, n++){ if(j<c.v.length && c.v[j]!=null) return [c.v[j], c.a+j, parseInt(c.g[j],16), c.s[j]]; } return null; };
    const h0=HSER.conc;
    HSER.conc=(rid,y)=>{ if(y==null || !CD || y>=CD.yN) return h0? h0(rid,y) : undefined; const q=R[rid]; if(!q) return null; const r=at(q.iso,Math.round(y)); return r? r[0] : null; };
    { const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='conc' && CD && R[rid]){ if(y<CD.yN){ const r=at(R[rid].iso,Math.round(y)); return r? r[1] : null; } const p=typeof PROD!=='undefined'&&PROD[R[rid].iso]; return p&&p.y? p.y : null; } return d0.apply(this,arguments); }; }
    need('conc',['pc_conc']);
    chunk('pc_conc',d=>{ CD=d; window.PC_CONC=d; const n={}; let tot=0; for(const i in d.c){ tot++; const c=d.c[i]; c.v.forEach((v,j)=>{ if(v!=null) n[c.a+j]=(n[c.a+j]||0)+1; }); }
      let a=d.y0; for(let y=d.y0;y<=d.yN;y++){ if((n[y]||0)>=tot/2){ a=y; break; } }      // a faixa começa quando mais da metade dos países tem dado
      TLR.conc=[a,d.yN,d.yN]; FIXED.delete('conc'); DCM.conc=['obs',String(d.yN)]; srcNote('conc', t('note').replace('{a}',a)); redo('conc'); });
    const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
        if(st.mode!=='conc' || !CD) return r; const el=document.getElementById('region'); if(!el) return r; const y=Math.round(st.year); if(y>=CD.yN) return r;
        const q=st.sel&&R[st.sel]; if(!q||st.tp||st.city||st.esel) return r; if(el.querySelector('.pcc')) return r; const x=at(q.iso,y); if(!x || isNaN(x[2])) return r;
        const b=document.createElement('div'); b.className='evc pcc';
        b.innerHTML=`<div class="pcr"><span>${t('top')} ${x[1]}</span><b>${gname(x[2])}</b></div><div class="pcr"><span>${t('of')}</span><b>${nf(x[3])}%</b></div>`;
        place(el,b);
      }catch(e){ console.warn('pc conc',e); } return r; };
  } }catch(e){ console.warn('pc conc',e); }

  // ================================================================ 7. Imposto sobre o lucro das empresas (Tax Foundation, a mesma fonte da foto): 1980 até a edição mais nova
  // Só a vista "Empresas" tem passado; renda e herança seguem como foto. O valor de hoje passa a ser o último ano da série (decisão do Vítor, 29/12/2026).
  try{ if(MODE('imposto')){
    const N=['Empresas: série anual de {a} a {b}, alíquota de cada ano (edição de {b} da Tax Foundation).',
             'Companies: annual series from {a} to {b}, the rate in force each year ({b} edition of the Tax Foundation data).',
             'Empresas: serie anual de {a} a {b}, tipo de cada año (edición {b} de la Tax Foundation).',
             'Sociétés : série annuelle de {a} à {b}, taux de chaque année (édition {b} de la Tax Foundation).',
             'Unternehmen: jährliche Reihe von {a} bis {b}, Satz des jeweiligen Jahres (Ausgabe {b} der Tax Foundation).',
             'Imprese: serie annuale dal {a} al {b}, aliquota di ogni anno (edizione {b} della Tax Foundation).'][LI];
    let IM=null; const m=MODE('imposto'), h0=HSER.imposto, corp=()=>st.ricoV==='c';
    const at=(iso,y)=>{ const a=IM&&IM.c[iso]; if(!a) return null; const j=Math.min(a.length-1, Math.round(y)-IM.y0); for(let i=j, n=0; i>=0 && n<=0; i--, n++) if(a[i]!=null) return [a[i], IM.y0+i]; return null; };
    const last=iso=>{ const a=IM&&IM.c[iso]; if(!a) return null; let j=a.length-1; while(j>=0 && a[j]==null) j--; return j>=0? [a[j], IM.y0+j] : null; };
    HSER.imposto=(rid,y)=>{ if(!corp() || !IM || y==null) return h0(rid,y); const q=R[rid]; if(!q) return null; if(hid(q.iso)) return y>=IM.yN? h0(rid,y) : null; const v= y>=IM.yN? last(q.iso) : at(q.iso,y); return v? v[0] : null; };
    { const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if(mode==='imposto' && corp() && IM && R[rid]){ const v= y>=IM.yN? last(R[rid].iso) : at(R[rid].iso,y); return v&&v[1]!==Math.round(y)? v[1] : null; } return d0.apply(this,arguments); }; }
    // a faixa de anos existe só na vista Empresas
    const sync=()=>{ if(!IM) return false; const on=corp(), had=!FIXED.has('imposto'); if(on){ TLR.imposto=[IM.y0r,IM.yN,IM.yN]; FIXED.delete('imposto'); LATE.imposto=1; } else { FIXED.add('imposto'); delete TLR.imposto; } return on!==had; };
    const src=Object.getOwnPropertyDescriptor(m,'src'); Object.defineProperty(m,'src',{configurable:true,enumerable:true,get:()=>{ let s=String(src.get? src.get.call(m) : src.value||''); if(corp() && IM) s=s.replace(/,?\s*2023\.?\s*$/,'.')+' '+N.replace('{a}',IM.y0r).replace(/\{b\}/g,IM.yN); return s; }});
    try{ Object.defineProperty(DCM.imposto,2,{configurable:true,get:()=>st.ricoV==='h'? '2020' : st.ricoV==='c'? String(IM? IM.yN : 2023) : '2026'}); }catch(e){}
    need('imposto',['pc_imposto']);
    chunk('pc_imposto',d=>{ IM=d; window.PC_IMPOSTO=d; const n={}; let tot=0; for(const i in d.c){ tot++; d.c[i].forEach((v,j)=>{ if(v!=null) n[d.y0+j]=(n[d.y0+j]||0)+1; }); }
      d.y0r=d.y0; for(let y=d.y0;y<=d.yN;y++){ if((n[y]||0)>=tot/3){ d.y0r=y; break; } }       // a faixa começa quando um terço dos países já tem alíquota
      fresh(); sync(); if(st.mode==='imposto' && corp() && st.year===2025) st.year=d.yN; redo('imposto'); });
    // o cartão "Para quem tem dinheiro" e a foto usam o mesmo último ano da série
    const fresh=()=>{ if(!IM || !RDX || RDX._pc) return; RDX._pc=1; for(const iso in IM.c){ const v=last(iso); if(v) RDX.corp[iso]=[v[0],v[1]]; } };
    let RDX=null; { const a1=applyChunk; applyChunk=function(n,d){ if(n==='rico') RDX=d; const r=a1.apply(this,arguments); if(n==='rico') try{ fresh(); }catch(e){} return r; }; }
    const l0=legend; legend=function(){ let ch=false; try{ if(st.mode==='imposto') ch=sync(); }catch(e){} const r=l0.apply(this,arguments); if(ch) setTimeout(()=>{ try{ if(corp() && st.year===2025) setYear(IM.yN); tlDraw(); }catch(e){} },0); return r; };
  } }catch(e){ console.warn('pc imposto',e); }

  // ================================================================ 8. Parceiro líder e principal produto (CEPII BACI, HS92, ano a ano desde 1995)
  // Parceiro: a mesma regra da foto (China, EUA ou UE — os 27 de hoje — se a maior fatia passar de 20%; senão diversificado), agora na BACI até o último ano.
  // Produto: o código de 4 dígitos que mais rende em cada ano; o último ano segue sendo o da foto de hoje (BACI HS22).
  try{ if(MODE('parceiro') || MODE('produto')){
    const T={
      np:['Série de {a} a {b} na base BACI do CEPII (HS92): a regra do mapa aplicada a cada ano, com a União Europeia contada sempre com os 27 países de hoje.',
          'Series from {a} to {b} in CEPII’s BACI database (HS92): the map’s rule applied to each year, with the European Union always counted as today’s 27 members.',
          'Serie de {a} a {b} en la base BACI del CEPII (HS92): la regla del mapa aplicada a cada año, con la Unión Europea contada siempre con los 27 países de hoy.',
          'Série de {a} à {b} dans la base BACI du CEPII (SH92) : la règle de la carte appliquée à chaque année, l’Union européenne comptée toujours avec ses 27 membres actuels.',
          'Reihe von {a} bis {b} in der BACI-Datenbank des CEPII (HS92): die Regel der Karte für jedes Jahr, die EU stets mit den heutigen 27 Mitgliedern.',
          'Serie dal {a} al {b} nella banca dati BACI del CEPII (SH92): la regola della mappa applicata a ogni anno, con l’Unione europea contata sempre con i 27 paesi di oggi.'],
      nh:['Antes de {b}: o produto (código de 4 dígitos) que mais rendeu em cada ano desde {a}, na base BACI do CEPII em HS92, para a série ser comparável.',
          'Before {b}: the product (4-digit code) that earned most in each year since {a}, in CEPII’s BACI database in HS92, so the series is comparable.',
          'Antes de {b}: el producto (código de 4 dígitos) que más rindió cada año desde {a}, en la base BACI del CEPII en HS92, para que la serie sea comparable.',
          'Avant {b} : le produit (code à 4 chiffres) qui a le plus rapporté chaque année depuis {a}, dans la base BACI du CEPII en SH92, pour une série comparable.',
          'Vor {b}: das Produkt (vierstelliger Code) mit dem höchsten Erlös in jedem Jahr seit {a}, in der BACI-Datenbank des CEPII in HS92, damit die Reihe vergleichbar ist.',
          'Prima del {b}: il prodotto (codice a 4 cifre) che ha reso di più ogni anno dal {a}, nella banca dati BACI del CEPII in SH92, perché la serie sia confrontabile.'],
      tp:['Maior comprador em','Largest buyer in','Mayor comprador en','Premier acheteur en','Größter Abnehmer','Primo acquirente nel'],
      g3:['Maior fatia entre China, EUA e UE','Largest share among China, US and EU','Mayor cuota entre China, EE. UU. y UE','Part la plus forte entre Chine, États-Unis et UE','Größter Anteil unter China, USA und EU','Quota maggiore tra Cina, USA e UE'],
      th:['Principal produto em','Main product in','Producto principal en','Premier produit en','Wichtigstes Produkt','Prodotto principale nel'],
      of:['das exportações','of exports','de las exportaciones','des exportations','der Exporte','delle esportazioni']
    }, t=k=>T[k][LI];
    let CX=null; const CAT={c:'chn',u:'usa',e:'eu',o:'out'};
    const at=(iso,y)=>{ const c=CX&&CX.c[iso]; if(!c) return null; const j=Math.round(y)-c.a; if(j<0||j>=c.p.length||c.p[j]==='-') return null; return {y:Math.round(y),p:c.p[j],f:c.f[j],t:c.t[j],ts:c.ts[j],h:c.h[j],hs:c.hs[j]}; };
    const nmC=x=>{ try{ return (DATA.names&&DATA.names[x==='TWN'&&!DATA.names.TWN? 'S19' : x])||x; }catch(e){ return x; } };
    const hn=h=>{ try{ return hsName(String(h).padStart(4,'0')); }catch(e){ return String(h); } };
    if(MODE('parceiro')){ const h0=HSER.parceiro;
      HSER.parceiro=(rid,y)=>{ if(!CX || y==null) return h0? h0(rid,y) : undefined; const q=R[rid]; if(!q) return null; if(hid(q.iso)) return null; const x=at(q.iso,Math.min(y,CX.yN)); return x? CAT[x.p] : null; };
      need('parceiro',['pc_comex']); }
    if(MODE('produto')){ const h0=HSER.produto;
      HSER.produto=(rid,y)=>{ if(!CX || y==null || y>=CX.yN) return h0? h0(rid,y) : undefined; const q=R[rid]; if(!q) return null; if(hid(q.iso)) return null; const x=at(q.iso,y); return x&&x.h!=null? hsFam(String(x.h).padStart(4,'0')) : null; };
      need('produto',['pc_comex']); }
    chunk('pc_comex',d=>{ CX=d; window.PC_COMEX=d;
      if(MODE('parceiro')){ TLR.parceiro=[d.y0,d.yN,d.yN]; FIXED.delete('parceiro'); DCM.parceiro=['obs',String(d.yN)]; srcNote('parceiro', t('np').replace('{a}',d.y0).replace('{b}',d.yN), /Banco Mundial \(WITS\)[^.]*\.|World Bank \(WITS\)[^.]*\.|Banco Mundial \(WITS\)[^.]*\.|Banque mondiale \(WITS\)[^.]*\.|Weltbank \(WITS\)[^.]*\.|Banca Mondiale \(WITS\)[^.]*\./); }
      if(MODE('produto')){ TLR.produto=[d.y0,d.yN,d.yN]; FIXED.delete('produto'); srcNote('produto', t('nh').replace('{a}',d.y0).replace('{b}',d.yN)); }
      redo(st.mode==='produto'? 'produto' : 'parceiro'); });
    { const d0=dataYear; dataYear=function(rid,mode,y=st.year){ if((mode==='parceiro'||mode==='produto') && CX && R[rid]) return null; return d0.apply(this,arguments); }; }
    // o bloco antigo "Principais destinos" (WITS 2023) passa a ser o da BACI do último ano; em anos antigos sai (o bloco novo diz o maior comprador do ano)
    const DH=['Principais destinos','Main destinations','Principales destinos','Principales destinations','Wichtigste Ziele','Principali destinazioni'];
    const dest=(el,iso,y)=>{ const h=[...el.querySelectorAll('.sub2')].find(x=>DH.includes(x.textContent.trim())); if(!h) return; const p=h.nextElementSibling;
      const TR=window.ATLAS_TR, d=TR&&TR.TRD[iso];
      if(y<CX.yN || !d || !d.p || !d.x){ if(TR && !d && TR.CH(iso)) TR.need(TR.CH(iso),()=>{ try{ if(st.mode==='parceiro') panel(); }catch(e){} }); h.remove(); if(p&&p.tagName==='P') p.remove(); return; }
      const top=d.p.map(x=>[x[0], x[1]&&x[1][0]]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5);
      h.textContent=DH[LI]+' · '+d.y; if(p&&p.tagName==='P') p.textContent=top.map(x=>nmC(x[0])+' '+nf(x[1]/d.x*100,0)+'%').join(' · '); };
    const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
        if((st.mode!=='parceiro' && st.mode!=='produto') || !CX) return r; const el=document.getElementById('region'); if(!el) return r;
        const q=st.sel&&R[st.sel]; if(!q||st.tp||st.city||st.esel||hid(q.iso)) return r; if(el.querySelector('.pcc')) return r; const y=Math.round(st.year);
        if(st.mode==='parceiro') try{ dest(el,q.iso,y); }catch(e){}
        if(st.mode==='produto' && y>=CX.yN) return r; const x=at(q.iso,Math.min(y,CX.yN)); if(!x) return r;
        const b=document.createElement('div'); b.className='evc pcc';
        b.innerHTML= st.mode==='parceiro'
          ? `<div class="pcr"><span>${t('tp')} ${x.y}</span><b>${nmC(x.t)}${x.ts!=null? ' · '+nf(x.ts)+'%' : ''}</b></div><div class="pcr"><span>${t('g3')}</span><b>${nf(x.f)}%</b></div>`
          : `<div class="pcr"><span>${t('th')} ${x.y}</span><b>${hn(x.h)}</b></div><div class="pcr"><span>${t('of')}</span><b>${nf(x.hs)}%</b></div>`;
        place(el,b);
      }catch(e){ console.warn('pc comex',e); } return r; };
  } }catch(e){ console.warn('pc comex',e); }

  try{ if(TLR[st.mode]) tlDraw(); }catch(e){}
})();
