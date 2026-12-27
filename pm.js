/* Atlas do Mundo: revisão de produto, fase 1 (correções). Corre por último.
   1) fichas que abriam com "Sem dado" em mapas que mostram dado (rios, bacias, represas, visto, marcas, mapa político);
   2) o ano de "Variação da população" (2050) não vaza para os mapas seguintes;
   3) nomes de mapa repetidos entre abas. */
(function(){
  if(typeof MODES==='undefined' || typeof panel!=='function' || window.ATLAS_PM) return; window.ATLAS_PM=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   rios:['Este mapa não tem um número por país. Toque num rio ou numa bacia para ver a vazão e a área.','This map has no single figure per country. Tap a river or basin to see its flow and area.','Este mapa no tiene una cifra por país. Toca un río o una cuenca para ver su caudal y su área.','Cette carte n’a pas de chiffre par pays. Touchez un fleuve ou un bassin pour voir son débit et sa superficie.','Diese Karte hat keinen Wert je Land. Fluss oder Einzugsgebiet antippen, um Abfluss und Fläche zu sehen.','Questa mappa non ha un valore per paese. Tocca un fiume o un bacino per vederne portata e area.'],
   aqb:['Este mapa mede cada bacia, não o país. Toque numa bacia para ver o estresse hídrico dela.','This map measures each basin, not the country. Tap a basin to see its water stress.','Este mapa mide cada cuenca, no el país. Toca una cuenca para ver su estrés hídrico.','Cette carte mesure chaque bassin, pas le pays. Touchez un bassin pour voir son stress hydrique.','Diese Karte misst jedes Einzugsgebiet, nicht das Land. Gebiet antippen, um den Wasserstress zu sehen.','Questa mappa misura ogni bacino, non il paese. Tocca un bacino per vederne lo stress idrico.'],
   represas:['Este mapa mostra cada represa. Toque numa delas para ver o nome, o rio e o volume.','This map shows each dam. Tap one to see its name, river and volume.','Este mapa muestra cada represa. Toca una para ver su nombre, río y volumen.','Cette carte montre chaque barrage. Touchez-en un pour voir son nom, son fleuve et son volume.','Diese Karte zeigt jede Talsperre. Eine antippen, um Name, Fluss und Volumen zu sehen.','Questa mappa mostra ogni diga. Toccane una per vedere nome, fiume e volume.'],
   visto:['Escolha um passaporte na legenda. O mapa mostra o que cada país pede a quem viaja com ele.','Pick a passport in the legend. The map shows what each country requires from its holders.','Elige un pasaporte en la leyenda. El mapa muestra lo que cada país pide a quien viaja con él.','Choisissez un passeport dans la légende. La carte montre ce que chaque pays exige de ses titulaires.','Reisepass in der Legende wählen. Die Karte zeigt, was jedes Land von dessen Inhabern verlangt.','Scegli un passaporto nella legenda. La mappa mostra cosa chiede ogni paese a chi viaggia con esso.'],
   marcas:['Sem registro oficial aberto por marca neste país. Países com dado:','No open official registry by brand for this country. Countries with data:','Sin registro oficial abierto por marca en este país. Países con dato:','Pas de registre officiel ouvert par marque pour ce pays. Pays avec données :','Kein offenes amtliches Register nach Marke für dieses Land. Länder mit Daten:','Nessun registro ufficiale aperto per marca in questo paese. Paesi con dati:'],
   lClima:['Risco climático','Climate risk','Riesgo climático','Risque climatique','Klimarisiko','Rischio climatico'],
   lEner:['Eletricidade limpa','Clean electricity','Electricidad limpia','Électricité propre','Sauberer Strom','Elettricità pulita'],
   lTdep:['Fornecedor único','Single supplier','Proveedor único','Fournisseur unique','Ein Lieferant','Fornitore unico']
  }, T=k=>D[k][LI];

  // 3) nomes repetidos: "Clima" (aba e mapa de Riscos), "Energia" (aba e mapa), "Dependência" (comércio e energia)
  const ren=(k,from,l)=>{ const m=MODE(k); if(!m) return; try{ const d=Object.getOwnPropertyDescriptor(m,'label'); if(d && d.get) return; if(from.includes(m.label)) m.label=l; }catch(e){} };
  ren('clima',['Clima','Climate','Climat','Klima'],T('lClima'));
  ren('energia',['Energia','Energy','Energía','Énergie','Energie'],T('lEner'));
  ren('tdep',['Dependência','Dependence','Dependency','Dependencia','Dépendance','Abhängigkeit','Dipendenza'],T('lTdep'));
  try{ drawModes(); }catch(e){}

  // 2) "Variação da população" abre em 2050; ao sair dela sem ter mexido no ano, volta ao ano atual
  { let auto=false; const m0=setMode; setMode=function(k){ const was=st.mode, y0=st.year, r=m0.apply(this,arguments); try{ if(k==='pop' && was!=='pop') auto=(y0===2025 && st.year===2050); else if(was==='pop' && k!=='pop'){ if(auto && st.year===2050) setYear(2025); auto=false; } }catch(e){} return r; }; }

  // 1) cabeça da ficha quando o mapa não tem número por país
  const go=iso=>{ const rs=CREG[iso]; if(!rs||!rs.length) return; const r=(typeof MAINREG!=='undefined'&&MAINREG[iso])||rs[0]; try{ if(typeof CL!=='undefined') CL.nextC=true; select(r.id,true); }catch(e){} };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      if(st.tp || st.city || !st.sel) return r; const k=st.mode, el=document.getElementById('region'), big=el&&el.querySelector(':scope > .big'); if(!big || big.dataset.pm) return r;
      const nod=big.querySelector('strong[style*="20px"]'); if(!nod) return r;
      const sub=big.nextElementSibling, note=el.querySelector(':scope > .natnote');
      if(k==='paises'){ big.dataset.pm=1; big.style.display='none'; if(sub && !sub.className) sub.style.display='none'; const tg=el.querySelector(':scope > .dtagrow'); if(tg) tg.style.display='none'; if(note) note.remove(); return r; }
      let msg=null, extra='';
      if(k==='rios' || k==='aqb' || k==='represas') msg=T(k);
      else if(k==='visto') msg=T('visto');
      else if(k==='marcas' && window.MRC){ msg=T('marcas'); extra=' '+Object.keys(MRC.c).filter(i=>DATA.names[i]).map(i=>`<a href="#" data-pm="${i}">${DATA.names[i]}</a>`).join(' · '); }
      if(!msg) return r;
      big.dataset.pm=1; big.style.display='none';
      if(note) note.remove();
      (el.querySelector(':scope > .dtagrow')||sub||big).insertAdjacentHTML('afterend',`<div class="natnote pmn">${msg}${extra}</div>`);
      el.querySelectorAll('[data-pm]').forEach(a=>a.onclick=e=>{ e.preventDefault(); go(a.dataset.pm); });
    }catch(e){ console.warn('pm',e); } return r; };
  { const c=document.createElement('style'); c.textContent='.pmn a{color:var(--gold2,#f6d98f);text-decoration:underline;text-underline-offset:2px}'; document.head.appendChild(c); }
})();
