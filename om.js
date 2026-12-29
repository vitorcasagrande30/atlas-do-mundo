/* Atlas do Mundo: atalho "Onde morar". Um quadro que põe lado a lado, para até 5 países, os números que pesam na decisão de onde viver,
   cada um com o ano do dado. Não calcula nota nem ranking: só mostra o que os mapas já mostram. Botão na aba Sociedade; link direto #morar-bra-prt.
   Para acrescentar uma linha: a chave do mapa em ROWS. Corre por último (depois de nav.js). */
(function(){
  if(typeof MODES==='undefined' || typeof clNatv!=='function' || window.ATLAS_OM) return; window.ATLAS_OM=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const T={
   h:['Onde morar','Where to live','Dónde vivir','Où vivre','Wo leben','Dove vivere'],
   sub:['Os números que pesam na escolha de um país para viver, lado a lado. Cada um traz o ano do dado.','The figures that weigh on choosing a country to live in, side by side. Each one shows the year of the data.','Las cifras que pesan al elegir un país para vivir, lado a lado. Cada una lleva el año del dato.','Les chiffres qui comptent pour choisir un pays où vivre, côte à côte. Chacun indique l’année de la donnée.','Die Zahlen, die bei der Wahl eines Landes zum Leben zählen, nebeneinander. Jede zeigt das Jahr des Werts.','I numeri che pesano nella scelta di un paese in cui vivere, fianco a fianco. Ognuno riporta l’anno del dato.'],
   add:['Adicionar país','Add country','Añadir país','Ajouter un pays','Land hinzufügen','Aggiungi paese'],
   rm:['Tirar','Remove','Quitar','Retirer','Entfernen','Togli'],
   load:['Carregando…','Loading…','Cargando…','Chargement…','Lädt…','Caricamento…'],
   foot:['Toque no nome de um indicador para abrir o mapa dele, com a explicação e a fonte. Não há nota final: o peso de cada número depende de quem escolhe.','Tap an indicator’s name to open its map, with the explanation and the source. There is no final score: how much each figure weighs depends on who is choosing.','Toque el nombre de un indicador para abrir su mapa, con la explicación y la fuente. No hay nota final: el peso de cada cifra depende de quien elige.','Touchez le nom d’un indicateur pour ouvrir sa carte, avec l’explication et la source. Il n’y a pas de note finale : le poids de chaque chiffre dépend de celui qui choisit.','Tippen Sie auf den Namen eines Indikators, um dessen Karte mit Erklärung und Quelle zu öffnen. Es gibt keine Gesamtnote: Wie viel jede Zahl wiegt, hängt davon ab, wer wählt.','Tocca il nome di un indicatore per aprirne la mappa, con la spiegazione e la fonte. Non c’è un voto finale: il peso di ogni numero dipende da chi sceglie.'],
   link:['Copiar link','Copy link','Copiar enlace','Copier le lien','Link kopieren','Copia link'],
   ok:['Link copiado','Link copied','Enlace copiado','Lien copié','Link kopiert','Link copiato'],
   g:[['Vida','Life','Vida','Vie','Leben','Vita'],['Dinheiro','Money','Dinero','Argent','Geld','Denaro'],['Trabalho e impostos','Work and taxes','Trabajo e impuestos','Travail et impôts','Arbeit und Steuern','Lavoro e tasse']]
  }, t=k=>T[k][LI];
  // [grupo, mapa]
  const ROWS=[[0,'feliz'],[0,'vida'],[0,'homic'],[1,'pib'],[1,'custo'],[1,'salmin'],[1,'infl'],[1,'desemp'],[2,'horas'],[2,'trib'],[2,'apos']].filter(r=>MODE(r[1]));
  const MAX=5, S={c:[]};
  const yearOf=k=>{ const tr=TLR[k]; if(tr) return tr[2]||tr[1]; try{ const f=String(dclFoto(k)||''), m=f.match(/(19|20)\d\d/); return m? +m[0] : null; }catch(e){ return null; } };
  const cell=(k,iso)=>{ const m=MODE(k); try{
      if(window.ATLAS_SXAT){ const q=ATLAS_SXAT(k,iso); if(q!==undefined) return q? `<b>${m.fmt(q.v)}</b> <small>${q.y}</small>` : '—'; }
      const y=yearOf(k), v=clNatv(iso,k,'base',y==null? st.year : y); if(v==null || (typeof v==='number' && !isFinite(v))) return '—';
      let f, yy=y; try{ f=dclFoto(k); }catch(e){} try{ const h=hGet(iso,k,y); if(h && typeof v==='number' && Math.abs(h[0]-v)<=Math.abs(v)*1e-6 && h[1]) yy=h[1]; }catch(e){}   // série histórica: o ano em que o número foi medido de fato
      return `<b>${m.fmt(v)}</b> <small>${TLR[k]? yy : (f||'')}</small>`; }catch(e){ return '—'; } };
  const isos=()=>Object.keys(DATA.names).filter(i=>CREG[i]).sort((a,b)=>DATA.names[a].localeCompare(DATA.names[b]));
  const hash=()=>{ try{ history.replaceState(null,'','#morar-'+S.c.join('-').toLowerCase()); }catch(e){} };
  const close=()=>{ const el=document.getElementById('om'); if(el) el.remove(); try{ history.replaceState(null,'',location.pathname+location.search); if(typeof hashMake==='function'){ const h=hashMake(); if(h) history.replaceState(null,'','#'+String(h).replace(/^#/,'')); } }catch(e){} };
  const draw=()=>{ const el=document.getElementById('om'); if(!el) return; const all=isos(), COL=['#e3b75a','#5fd0c0','#e08a6a','#9db4e8','#c9a0dc'];
      const sel=(v,ix)=>`<select data-oms="${ix}">${all.filter(i=>i===v || !S.c.includes(i)).map(i=>`<option value="${i}"${i===v?' selected':''}>${DATA.names[i]}</option>`).join('')}</select>`;
      let g=-1; const rows=ROWS.map(([gi,k])=>{ const m=MODE(k), head= gi!==g? `<tr class="omg"><td colspan="${S.c.length+1}">${T.g[gi][LI]}</td></tr>` : ''; g=gi;
        return `${head}<tr><td><button class="lnk" data-omk="${k}">${m.label}</button><br><small>${m.unit||''}</small></td>${S.c.map(i=>`<td>${cell(k,i)}</td>`).join('')}</tr>`; }).join('');
      el.innerHTML=`<div class="evh"><h3>${t('h')}</h3><button class="x" id="omx">✕</button></div><p class="evf" style="margin:4px 0 0">${t('sub')}</p>
        <div class="evp">${S.c.map((iso,i)=>`<span class="evk"><span style="color:${COL[i]}">●</span> ${sel(iso,i)}${S.c.length>1? `<button class="evrm" data-omrm="${i}" title="${t('rm')}">✕</button>` : ''}</span>`).join('')}${S.c.length<MAX? `<select id="omadd"><option value="">+ ${t('add')}</option>${all.filter(i=>!S.c.includes(i)).map(i=>`<option value="${i}">${DATA.names[i]}</option>`).join('')}</select>` : ''} <button class="lnk" id="omlk">${t('link')}</button></div>
        <div class="cmpw"><table class="cmpt"><tr><th></th>${S.c.map((i,k)=>`<th style="color:${COL[k]}">${DATA.names[i]}</th>`).join('')}</tr>${rows}</table></div><div class="evf">${t('foot')}</div>`;
      el.querySelector('#omx').onclick=close;
      el.querySelectorAll('[data-oms]').forEach(x=>x.onchange=e=>{ S.c[+x.dataset.oms]=e.target.value; draw(); });
      el.querySelectorAll('[data-omrm]').forEach(x=>x.onclick=()=>{ S.c.splice(+x.dataset.omrm,1); draw(); });
      const ad=el.querySelector('#omadd'); if(ad) ad.onchange=e=>{ if(e.target.value){ S.c.push(e.target.value); draw(); } };
      el.querySelectorAll('[data-omk]').forEach(b=>b.onclick=()=>{ const k=b.dataset.omk; close(); setMode(k); });
      el.querySelector('#omlk').onclick=e=>{ try{ navigator.clipboard.writeText(location.href); e.target.textContent=t('ok'); }catch(_){} };
      hash(); };
  const open=list=>{ const pt=LI===0, r=st.sel&&R[st.sel], def=pt? ['BRA','PRT','USA'] : ['USA','DEU','ESP'];
      let l=(list&&list.length? list : S.c.length? S.c : def).filter(i=>DATA.names[i]&&CREG[i]); if(!list && r && DATA.names[r.iso] && !l.includes(r.iso)) l.unshift(r.iso); S.c=[...new Set(l)].slice(0,MAX); if(!S.c.length) S.c=def.slice();
      const o=document.getElementById('evo'); if(o) o.remove();
      let el=document.getElementById('om'); if(!el){ el=document.createElement('div'); el.id='om'; el.className='evo panel'; document.body.appendChild(el); } el.innerHTML=`<div class="evh"><h3>${t('load')}</h3></div>`;
      const need=[...new Set(ROWS.flatMap(r=>NEED[r[1]]||[]).concat(['hist']))]; let p=null; try{ p=loadChunks(need); }catch(e){} if(p) p.then(draw).catch(draw); else draw(); };
  window.ATLAS_MORAR=open;
  { const c=document.createElement('style'); c.textContent='#om .omg td{color:var(--gold2);font-family:inherit;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding-top:14px;border-bottom:1px solid rgba(227,183,90,.28)}#om .cmpt td:first-child small{font-size:11px}#om .cmpt td b{font-size:15px}@media(max-width:560px){#om .cmpt td:first-child{min-width:104px}#om .cmpt td,#om .cmpt th{padding:6px 6px}#om .cmpt td b{font-size:13.5px}}'
    +'#modes .grps.subs .grp.omb{border-style:dashed!important;border-color:rgba(227,183,90,.7)!important;color:var(--gold2)!important;margin-left:auto;white-space:nowrap}';
    document.head.appendChild(c); }
  // botão na linha de subgrupos da aba Sociedade
  const d0=drawModes; drawModes=function(){ const r=d0.apply(this,arguments); try{ const gr=document.querySelector('#modes .grps.subs'); if(!gr || gr.querySelector('.omb')) return r;
      const gi=GROUPS.findIndex(g=>g[1].includes('desemp')), b0=gr.querySelector('.grp[data-i="'+gi+'"]'); if(!b0 || b0.classList.contains('off')) return r;
      const b=document.createElement('button'); b.className='grp omb'; b.type='button'; b.textContent=t('h')+' →'; b.onclick=e=>{ e.stopPropagation(); open(); }; gr.appendChild(b); gr.classList.remove('one'); }catch(e){ console.warn('om',e); } return r; };
  try{ drawModes(); }catch(e){}
  // link direto
  try{ const h=String(window.ATLAS_H0||location.hash||'').replace(/^#/,''); if(/^morar(-|$)/.test(h)){ const l=h.split('-').slice(1).map(x=>x.toUpperCase()); setTimeout(()=>open(l.length? l : null), 1200); } }catch(e){}
})();
