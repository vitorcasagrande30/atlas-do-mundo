/* Atlas do Mundo: C4b, frete e seguro na ficha A ↔ B (OCDE ITIC). Só a margem que o próprio importador declara, por produto SH4.
   Marca, em cada produto principal de cada sentido, quanto frete e seguro pesaram no valor importado. Dados: d/fr.js (quem declara) e d/fr_<ISO>.js. Corre depois de r.js */
(function(){
  if(typeof tpPanel!=='function' || window.ATLAS_FR) return; window.ATLAS_FR=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   f:['frete e seguro','freight and insurance','flete y seguro','fret et assurance','Fracht und Versicherung','nolo e assicurazione'],
   h:['Frete e seguro','Freight and insurance','Flete y seguro','Fret et assurance','Fracht und Versicherung','Nolo e assicurazione'],
   n:['% do valor que o importador pagou (CIF) que foi frete e seguro, declarado pelo próprio importador ao montar a estatística de comércio','% of the value paid by the importer (CIF) that was freight and insurance, as reported by the importer in its trade statistics','% del valor pagado por el importador (CIF) que fue flete y seguro, declarado por el propio importador en su estadística de comercio','% de la valeur payée par l’importateur (CAF) correspondant au fret et à l’assurance, déclarée par l’importateur dans ses statistiques commerciales','% des vom Importeur gezahlten Werts (CIF), der auf Fracht und Versicherung entfiel, laut Handelsstatistik des Importlands','% del valore pagato dall’importatore (CIF) costituito da nolo e assicurazione, dichiarato dall’importatore nelle sue statistiche commerciali'],
   no:['não declara frete por produto; a OCDE só estima por modelo, e esse número não é mostrado','does not report freight by product; the OECD only estimates it with a model, and that figure is not shown','no declara el flete por producto; la OCDE solo lo estima con un modelo, y esa cifra no se muestra','ne déclare pas le fret par produit ; l’OCDE ne fait qu’une estimation par modèle, non affichée','meldet keine Frachtkosten je Produkt; die OECD schätzt sie nur per Modell, diese Zahl wird nicht gezeigt','non dichiara il nolo per prodotto; l’OCSE lo stima solo con un modello, e quel dato non è mostrato'],
   s:['Fonte do frete: OCDE, International Transport and Insurance Costs of merchandise trade (ITIC), só os valores declarados pelo importador (sem os estimados por modelo); ano','Freight source: OECD, International Transport and Insurance Costs of merchandise trade (ITIC), importer-reported values only (model estimates left out); year','Fuente del flete: OCDE, International Transport and Insurance Costs of merchandise trade (ITIC), solo valores declarados por el importador (sin los estimados por modelo); año','Source du fret : OCDE, International Transport and Insurance Costs of merchandise trade (ITIC), valeurs déclarées par l’importateur uniquement (sans les estimations par modèle) ; année','Quelle Fracht: OECD, International Transport and Insurance Costs of merchandise trade (ITIC), nur vom Importland gemeldete Werte (ohne Modellschätzungen); Jahr','Fonte del nolo: OCSE, International Transport and Insurance Costs of merchandise trade (ITIC), solo valori dichiarati dall’importatore (senza le stime da modello); anno']};
  const T=k=>D[k][LI], FR={}; let IDX=null, asked={};
  const a0=applyChunk; applyChunk=function(n,d){ if(n==='fr'){ IDX=d; return; } if(/^fr_/.test(n)){ FR[n.slice(3)]=d; return; } return a0.apply(this,arguments); };
  const need=(n,cb)=>{ if(asked[n]) return; asked[n]=1; loadChunk(n).then(()=>{ try{ cb(); }catch(e){} }).catch(()=>{ asked[n]=0; }); };
  const nm=c=>{ try{ return window.ATLAS_TR.NM(c); }catch(e){ return c; } };
  const deco=()=>{ if(!st.tp||st.tp.k!=='rel') return; const {a,b}=st.tp.o, el=document.getElementById('region'); if(!el||el.querySelector('.frn')) return;
    if(!IDX){ need('fr',()=>{ if(st.tp&&st.tp.k==='rel') deco(); }); return; }
    const sides=[...el.querySelectorAll('.relS')].filter(s=>s.querySelector('h5')); if(sides.length<2) return;
    let used=[], miss=[];
    [[a,b,sides[0]],[b,a,sides[1]]].forEach(([ex,im,sd])=>{
      if(!IDX[im]){ miss.push(im); return; }
      if(!FR[im]){ need('fr_'+im,()=>{ if(st.tp&&st.tp.k==='rel'){ const e=document.getElementById('region'); e.querySelectorAll('.frn').forEach(x=>x.remove()); deco(); } }); return; }
      const P=FR[im].p[ex]||{}; let any=0;
      sd.querySelectorAll('.relp').forEach(p=>{ const c=p.querySelector('.relc'), m=c&&/(\d{4})/.exec(c.textContent), v=m&&P[m[1]]; if(v!=null){ any=1; const s=document.createElement('small'); s.className='frv'; s.textContent=` · ${T('f')} ${nf(v,1)}%`; c.after(s); } });
      if(any) used.push(FR[im].y); });
    if(!used.length&&!miss.length) return; const n=document.createElement('p'); n.className='frn sub2';
    n.innerHTML=(used.length? `${T('h')}: ${T('n')}. ` : '')+miss.map(c=>`${nm(c)} ${T('no')}.`).join(' ')+(used.length? ` ${T('s')} ${Math.max(...used)}.` : '');
    const at=el.querySelector('.relo'); if(at) at.before(n); else el.appendChild(n); };
  const p0=tpPanel; tpPanel=function(){ const r=p0.apply(this,arguments); try{ deco(); }catch(e){ console.warn('fr',e); } return r; };
  const css=document.createElement('style'); css.textContent='.frv{color:#d9c46a;font-size:11px;margin-left:2px}.frn{margin:8px 0 2px;line-height:1.4}'; document.head.appendChild(css);
})();
