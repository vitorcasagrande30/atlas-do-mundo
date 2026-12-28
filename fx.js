/* Atlas do Mundo: FX1. Grupo "Gente em movimento" (migração + refugiados) e grupo "Defesa e conflitos" (gasto militar + venda de armas + conflitos).
   Fichas com diagrama de Sankey: de onde vem ← país → para onde vai.
   Dados: d/refug.js (ACNUR, Refugee Data Finder) e d/armas.js (SIPRI via Banco Mundial). Corre depois de tech.js. */
(function(){
  if(typeof MODES==='undefined' || typeof GROUPS==='undefined' || window.ATLAS_FX) return; window.ATLAS_FX=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   gG:['Gente em movimento','People on the move','Gente en movimiento','Populations en mouvement','Menschen in Bewegung','Persone in movimento'],
   gD:['Defesa e conflitos','Defence and conflict','Defensa y conflictos','Défense et conflits','Verteidigung und Konflikte','Difesa e conflitti'],
   rl:['Refugiados','Refugees','Refugiados','Réfugiés','Flüchtlinge','Rifugiati'],
   rtI:['Refugiados que o país acolhe','Refugees hosted by the country','Refugiados que acoge el país','Réfugiés accueillis par le pays','Vom Land aufgenommene Flüchtlinge','Rifugiati accolti dal paese'],
   rtO:['Refugiados que saíram do país','Refugees who left the country','Refugiados que salieron del país','Réfugiés ayant quitté le pays','Aus dem Land Geflüchtete','Rifugiati usciti dal paese'],
   ru:['mil pessoas','thousand people','miles de personas','milliers de personnes','Tausend Personen','migliaia di persone'],
   rd:['Pessoas que cruzaram uma fronteira fugindo de guerra ou perseguição e estão sob proteção internacional, no fim de cada ano (2026: meio do ano). Escolha na legenda entre quem acolhe e de onde saíram. A ficha mostra de onde vêm e para onde foram.','People who crossed a border fleeing war or persecution and are under international protection, at the end of each year (2026: mid-year). Use the legend to switch between host countries and countries of origin. The country card shows where they come from and where they went.','Personas que cruzaron una frontera huyendo de la guerra o la persecución y están bajo protección internacional, a fin de cada año (2026: mitad del año). Elige en la leyenda entre quién acoge y de dónde salieron. La ficha muestra de dónde vienen y adónde fueron.','Personnes ayant franchi une frontière pour fuir la guerre ou la persécution et placées sous protection internationale, en fin d’année (2026 : mi-année). Choisissez dans la légende entre pays d’accueil et pays d’origine. La fiche montre d’où elles viennent et où elles sont allées.','Menschen, die vor Krieg oder Verfolgung über eine Grenze geflohen sind und unter internationalem Schutz stehen, jeweils zum Jahresende (2026: Jahresmitte). In der Legende zwischen Aufnahme- und Herkunftsländern wählen. Die Länderkarte zeigt, woher sie kommen und wohin sie gingen.','Persone che hanno attraversato un confine fuggendo da guerra o persecuzione e sono sotto protezione internazionale, a fine anno (2026: metà anno). Nella legenda si sceglie tra chi accoglie e da dove sono partite. La scheda mostra da dove vengono e dove sono andate.'],
   rs:['ACNUR (UNHCR), Refugee Data Finder: refugiados, pessoas em situação semelhante e outras que precisam de proteção internacional. Fim de cada ano desde 1975; 2026 é o meio do ano. Não inclui solicitantes de refúgio ainda sem decisão, deslocados dentro do próprio país nem os refugiados palestinos registrados na UNRWA, que aparecem à parte na ficha.','UNHCR, Refugee Data Finder: refugees, people in refugee-like situations and other people in need of international protection. End of each year since 1975; 2026 is mid-year. Excludes asylum-seekers awaiting a decision, people displaced within their own country and Palestine refugees registered with UNRWA, shown separately in the card.','ACNUR, Refugee Data Finder: refugiados, personas en situación similar y otras personas que necesitan protección internacional. Fin de cada año desde 1975; 2026 es la mitad del año. No incluye solicitantes de asilo sin decisión, desplazados dentro de su propio país ni los refugiados palestinos registrados en la UNRWA, que aparecen aparte en la ficha.','HCR, Refugee Data Finder : réfugiés, personnes en situation assimilable et autres personnes ayant besoin d’une protection internationale. Fin de chaque année depuis 1975 ; 2026 correspond à la mi-année. Hors demandeurs d’asile en attente, déplacés internes et réfugiés palestiniens enregistrés auprès de l’UNRWA, indiqués à part dans la fiche.','UNHCR, Refugee Data Finder: Flüchtlinge, Menschen in flüchtlingsähnlicher Lage und andere international Schutzbedürftige. Jahresende seit 1975; 2026 ist die Jahresmitte. Ohne Asylsuchende mit offenem Verfahren, Binnenvertriebene und bei der UNRWA registrierte Palästina-Flüchtlinge, die in der Länderkarte getrennt stehen.','UNHCR, Refugee Data Finder: rifugiati, persone in situazione analoga e altre persone bisognose di protezione internazionale. Fine di ogni anno dal 1975; il 2026 è metà anno. Esclusi i richiedenti asilo in attesa, gli sfollati interni e i rifugiati palestinesi registrati presso l’UNRWA, indicati a parte nella scheda.'],
   pick:['Mostrar','Show','Mostrar','Afficher','Anzeigen','Mostra'],
   host:['Quem acolhe','Host countries','Quién acoge','Pays d’accueil','Aufnahmeländer','Chi accoglie'],
   orig:['De onde saíram','Countries of origin','De dónde salieron','Pays d’origine','Herkunftsländer','Da dove sono partiti'],
   mid:['meio de','mid-','mitad de','mi-','Mitte','metà'],
   end:['fim de','end of','fin de','fin','Ende','fine'],
   rin:['Acolhidos no país','Hosted in the country','Acogidos en el país','Accueillis dans le pays','Im Land aufgenommen','Accolti nel paese'],
   rout:['Saíram do país','Left the country','Salieron del país','Ont quitté le pays','Aus dem Land geflohen','Usciti dal paese'],
   from:['de onde vêm','where they come from','de dónde vienen','d’où ils viennent','woher sie kommen','da dove vengono'],
   to:['onde estão','where they are','dónde están','où ils sont','wo sie sind','dove sono'],
   oth:['outros','others','otros','autres','andere','altri'],
   und:['sem detalhe por país','not broken down by country','sin detalle por país','non détaillé par pays','nicht nach Land aufgeschlüsselt','senza dettaglio per paese'],
   unk:['origem não informada','origin unknown','origen desconocido','origine inconnue','Herkunft unbekannt','origine sconosciuta'],
   stl:['apátridas','stateless','apátridas','apatrides','Staatenlose','apolidi'],
   ia:['Solicitantes de refúgio no país, sem decisão','Asylum-seekers in the country, awaiting a decision','Solicitantes de asilo en el país, sin decisión','Demandeurs d’asile dans le pays, en attente','Asylsuchende im Land, Verfahren offen','Richiedenti asilo nel paese, in attesa'],
   oa:['Solicitantes de refúgio do país no exterior','Asylum-seekers from the country abroad','Solicitantes de asilo del país en el exterior','Demandeurs d’asile du pays à l’étranger','Asylsuchende aus dem Land im Ausland','Richiedenti asilo del paese all’estero'],
   idp:['Deslocados dentro do próprio país','Displaced within the country','Desplazados dentro del propio país','Déplacés à l’intérieur du pays','Binnenvertriebene','Sfollati interni'],
   un:['Refugiados palestinos registrados na UNRWA','Palestine refugees registered with UNRWA','Refugiados palestinos registrados en la UNRWA','Réfugiés palestiniens enregistrés auprès de l’UNRWA','Bei der UNRWA registrierte Palästina-Flüchtlinge','Rifugiati palestinesi registrati presso l’UNRWA'],
   none:['Sem refugiados registrados pelo ACNUR neste país.','No refugees recorded by UNHCR for this country.','Sin refugiados registrados por el ACNUR en este país.','Aucun réfugié enregistré par le HCR pour ce pays.','Keine vom UNHCR erfassten Flüchtlinge für dieses Land.','Nessun rifugiato registrato dall’UNHCR per questo paese.'],
   rsrc:['ACNUR, Refugee Data Finder','UNHCR, Refugee Data Finder','ACNUR, Refugee Data Finder','HCR, Refugee Data Finder','UNHCR, Refugee Data Finder','UNHCR, Refugee Data Finder'],
   tap:['Toque num país do diagrama para abrir a ficha dele.','Tap a country in the diagram to open its card.','Toca un país del diagrama para abrir su ficha.','Touchez un pays du diagramme pour ouvrir sa fiche.','Land im Diagramm antippen, um seine Karte zu öffnen.','Tocca un paese nel diagramma per aprirne la scheda.'],
   mh:['Migrantes: de onde vieram e para onde foram','Migrants: where they came from and where they went','Migrantes: de dónde vinieron y adónde fueron','Migrants : d’où ils viennent et où ils sont partis','Migranten: woher sie kamen und wohin sie gingen','Migranti: da dove sono venuti e dove sono andati'],
   min:['Nascidos fora que vivem no país','Foreign-born living in the country','Nacidos fuera que viven en el país','Nés à l’étranger vivant dans le pays','Im Ausland Geborene im Land','Nati all’estero che vivono nel paese'],
   mout:['Nascidos no país que vivem fora','Born in the country, living abroad','Nacidos en el país que viven fuera','Nés dans le pays vivant à l’étranger','Im Land Geborene im Ausland','Nati nel paese che vivono all’estero'],
   msrc:['ONU, International Migrant Stock 2024 (estoque de migrantes por país de nascimento).','UN, International Migrant Stock 2024 (migrant stock by country of birth).','ONU, International Migrant Stock 2024 (migrantes por país de nacimiento).','ONU, International Migrant Stock 2024 (migrants par pays de naissance).','UN, International Migrant Stock 2024 (Migranten nach Geburtsland).','ONU, International Migrant Stock 2024 (migranti per paese di nascita).'],
   al:['Venda de armas','Arms trade','Venta de armas','Ventes d’armes','Waffenhandel','Vendita di armi'],
   atX:['Armas: quem vende','Arms: who sells','Armas: quién vende','Armes : qui vend','Waffen: wer verkauft','Armi: chi vende'],
   atM:['Armas: quem compra','Arms: who buys','Armas: quién compra','Armes : qui achète','Waffen: wer kauft','Armi: chi compra'],
   au:['milhões de TIV por ano (média de 5 anos)','million TIV per year (5-year average)','millones de TIV por año (media de 5 años)','millions de TIV par an (moyenne sur 5 ans)','Mio. TIV pro Jahr (5-Jahres-Mittel)','milioni di TIV l’anno (media di 5 anni)'],
   ad:['Grandes armas convencionais entregues: aviões, navios, tanques, mísseis, defesa aérea. A medida é o TIV do SIPRI, que conta o volume militar de cada entrega, não o preço pago; por isso não se soma ao comércio em dólares. O mapa mostra a média dos cinco anos até o ano escolhido, porque um único lote muda muito um ano isolado.','Major conventional weapons delivered: aircraft, ships, tanks, missiles, air defence. The measure is SIPRI’s TIV, which counts the military volume of each delivery, not the price paid, so it cannot be added to trade in dollars. The map shows the five-year average up to the chosen year, because a single batch swings any one year.','Grandes armas convencionales entregadas: aviones, buques, tanques, misiles, defensa aérea. La medida es el TIV del SIPRI, que cuenta el volumen militar de cada entrega, no el precio pagado; por eso no se suma al comercio en dólares. El mapa muestra la media de los cinco años hasta el año elegido, porque un solo lote cambia mucho un año aislado.','Armes conventionnelles majeures livrées : avions, navires, chars, missiles, défense aérienne. La mesure est le TIV du SIPRI, qui compte le volume militaire de chaque livraison et non le prix payé ; elle ne s’additionne donc pas au commerce en dollars. La carte montre la moyenne des cinq années jusqu’à l’année choisie, car un seul lot fait varier une année isolée.','Gelieferte schwere konventionelle Waffen: Flugzeuge, Schiffe, Panzer, Raketen, Luftabwehr. Maß ist der TIV des SIPRI, der das militärische Volumen jeder Lieferung zählt, nicht den Preis; er lässt sich nicht zum Handel in Dollar addieren. Die Karte zeigt das Fünfjahresmittel bis zum gewählten Jahr, weil eine einzelne Lieferung ein Einzeljahr stark verzerrt.','Grandi armi convenzionali consegnate: aerei, navi, carri armati, missili, difesa aerea. La misura è il TIV del SIPRI, che conta il volume militare di ogni consegna, non il prezzo pagato; perciò non si somma al commercio in dollari. La mappa mostra la media dei cinque anni fino all’anno scelto, perché un singolo lotto altera molto un anno isolato.'],
   as:['SIPRI, Arms Transfers Database (valores TIV), via Banco Mundial (MS.MIL.XPRT.KD e MS.MIL.MPRT.KD), 1960 a 2025.','SIPRI Arms Transfers Database (TIV), via World Bank (MS.MIL.XPRT.KD and MS.MIL.MPRT.KD), 1960 to 2025.','SIPRI, Arms Transfers Database (valores TIV), vía Banco Mundial (MS.MIL.XPRT.KD y MS.MIL.MPRT.KD), 1960 a 2025.','SIPRI, Arms Transfers Database (TIV), via Banque mondiale (MS.MIL.XPRT.KD et MS.MIL.MPRT.KD), 1960 à 2025.','SIPRI Arms Transfers Database (TIV), über Weltbank (MS.MIL.XPRT.KD und MS.MIL.MPRT.KD), 1960 bis 2025.','SIPRI, Arms Transfers Database (TIV), tramite Banca Mondiale (MS.MIL.XPRT.KD e MS.MIL.MPRT.KD), dal 1960 al 2025.'],
   sell:['Quem vende','Who sells','Quién vende','Qui vend','Wer verkauft','Chi vende'],
   buy:['Quem compra','Who buys','Quién compra','Qui achète','Wer kauft','Chi compra'],
   ah:['Armas vendidas e compradas por ano','Arms sold and bought per year','Armas vendidas y compradas por año','Armes vendues et achetées par an','Verkaufte und gekaufte Waffen pro Jahr','Armi vendute e comprate per anno'],
   afrom:['de quem compra','who it buys from','a quién compra','à qui il achète','von wem gekauft','da chi compra'],
   ato:['para quem vende','who it sells to','a quién vende','à qui il vend','an wen verkauft','a chi vende'],
   abs:['Quem vende a quem: SIPRI, registo de transferências (entregas por ano, 1950 a 2025). União Soviética contada como Rússia, Tchecoslováquia como Tchéquia e Iugoslávia como Sérvia. Entregas a grupos armados, à OTAN e à ONU ficam em “outros”.','Who sells to whom: SIPRI trade register (deliveries by year, 1950 to 2025). Soviet Union counted as Russia, Czechoslovakia as Czechia, Yugoslavia as Serbia. Deliveries to armed groups, NATO and the UN are under “others”.','Quién vende a quién: SIPRI, registro de transferencias (entregas por año, 1950 a 2025). Unión Soviética contada como Rusia, Checoslovaquia como Chequia y Yugoslavia como Serbia. Las entregas a grupos armados, a la OTAN y a la ONU van en “otros”.','Qui vend à qui : SIPRI, registre des transferts (livraisons par an, 1950 à 2025). Union soviétique comptée comme Russie, Tchécoslovaquie comme Tchéquie, Yougoslavie comme Serbie. Les livraisons aux groupes armés, à l’OTAN et à l’ONU sont dans « autres ».','Wer an wen verkauft: SIPRI-Transferregister (Lieferungen pro Jahr, 1950 bis 2025). Sowjetunion als Russland gezählt, Tschechoslowakei als Tschechien, Jugoslawien als Serbien. Lieferungen an bewaffnete Gruppen, NATO und UNO stehen unter „andere“.','Chi vende a chi: SIPRI, registro dei trasferimenti (consegne per anno, 1950-2025). Unione Sovietica contata come Russia, Cecoslovacchia come Cechia, Jugoslavia come Serbia. Le consegne a gruppi armati, NATO e ONU sono in “altri”.'],
   fv:['Valor declarado pelo governo','Value declared by the government','Valor declarado por el gobierno','Valeur déclarée par le gouvernement','Von der Regierung gemeldeter Wert','Valore dichiarato dal governo'],
   fx:['armas entregues','arms delivered','armas entregadas','armes livrées','gelieferte Waffen','armi consegnate'],
   fl:['licenças autorizadas, não entregas','licences granted, not deliveries','licencias autorizadas, no entregas','licences accordées, pas des livraisons','erteilte Genehmigungen, keine Lieferungen','licenze autorizzate, non consegne'],
   fa:['contratos assinados, não entregas','contracts signed, not deliveries','contratos firmados, no entregas','contrats signés, pas des livraisons','unterzeichnete Verträge, keine Lieferungen','contratti firmati, non consegne'],
   fno:['não divulga (até 2022)','not disclosed (to 2022)','no lo divulga (hasta 2022)','non divulguée (jusqu’en 2022)','nicht veröffentlicht (bis 2022)','non lo divulga (fino al 2022)'],
   fsince:['não divulga desde','not disclosed since','no lo divulga desde','non divulguée depuis','nicht veröffentlicht seit','non lo divulga dal'],
   fbn:['bi','bn','mil M','Md','Mrd.','mld'], fmn:['mi','m','M','M','Mio.','mln'],
   fsrc:['Valor em dólares correntes: dado oficial de cada governo, reunido pelo SIPRI (1994 a 2022). Cada país usa a sua definição de “arma”, por isso os valores não se comparam entre países.','Value in current dollars: each government’s official figure, compiled by SIPRI (1994 to 2022). Each country uses its own definition of “arms”, so values are not comparable across countries.','Valor en dólares corrientes: dato oficial de cada gobierno, reunido por el SIPRI (1994 a 2022). Cada país usa su propia definición de «arma», por eso los valores no son comparables entre países.','Valeur en dollars courants : chiffre officiel de chaque gouvernement, réuni par le SIPRI (1994 à 2022). Chaque pays a sa propre définition d’« arme » ; les valeurs ne sont pas comparables entre pays.','Wert in laufenden Dollar: offizielle Angabe jeder Regierung, vom SIPRI zusammengestellt (1994 bis 2022). Jedes Land definiert „Waffen“ anders; die Werte sind zwischen Ländern nicht vergleichbar.','Valore in dollari correnti: dato ufficiale di ciascun governo, raccolto dal SIPRI (1994-2022). Ogni paese usa la propria definizione di “arma”; i valori non sono confrontabili tra paesi.'],
   sold:['vendeu','sold','vendió','a vendu','verkauft','venduto'],
   bought:['comprou','bought','compró','a acheté','gekauft','comprato'],
   wsh:['do total mundial','of the world total','del total mundial','du total mondial','des Weltgesamtwerts','del totale mondiale'],
   avg:['média','average','media','moyenne','Mittel','media']
  }, T=k=>D[k][LI];
  const nm=k=> k==='XXX'||k==='UNK'? T('unk') : k==='XXA'? T('stl') : (DATA.names[k]||k);
  const big=v=> v>=1e6? nf(v/1e6, v>=1e7? 0 : 1)+({pt:' mi',en:'M',es:' M',fr:' M',de:' Mio.',it:' mln'})[['pt','en','es','fr','de','it'][LI]] : v>=1e4? nf(v/1e3,0)+({pt:' mil',en:'k',es:' mil',fr:' k',de:' Tsd.',it:' mila'})[['pt','en','es','fr','de','it'][LI]] : nf(v,0);
  const redo=()=>{ SIMV++; for(const k in memo) delete memo[k]; if(typeof RKC!=='undefined') for(const k in RKC) delete RKC[k]; try{ legend(); render(); panel(); if(st.rank) rank(); }catch(e){ console.warn('fx',e); } };

  // ---------- Sankey: entradas ← país → saídas. L e Rr: [[chave, valor]]; totais incluem o que não está na lista
  function sankey(o){ const W=320, colL='#5fd0c5', colR='#e9813a', pad=3, top=14;
    const side=(a,tot)=>{ const s=a.slice(0,o.n||7).map(x=>[x[0],x[1]]), rest=tot-s.reduce((q,x)=>q+x[1],0); if(rest>tot*0.004 && rest>0) s.push(['_',rest]); return s; };
    const L=o.lt>0? side(o.l||[],o.lt) : [], Rr=o.rt>0? side(o.r||[],o.rt) : [];
    const SL=19, sc=150/Math.max(o.lt||0,o.rt||0,1), slots=a=>a.reduce((q,x)=>q+Math.max(SL,x[1]*sc+pad),0);
    const body=Math.max(slots(L),slots(Rr),60), H=top+body+6;
    const lay=a=>{ let y=top+(body-slots(a))/2; return a.map(x=>{ const h=Math.max(1.6,x[1]*sc), sl=Math.max(SL,x[1]*sc+pad), r={k:x[0],v:x[1],y:y+(sl-h)/2,h}; y+=sl; return r; }); };
    const NL=lay(L), NR=lay(Rr), xl=108, xc=156, xr=204, bw=7, f=o.f||big;
    const restOf=(a,tot)=>{ const top=a.slice(0,o.n||7), more=a.slice(o.n||7).filter(x=>x[1]>0 && !/^0[.,]0*$/.test(String(f(x[1])))), und=tot-a.reduce((q,x)=>q+x[1],0); return {more, und: und>tot*0.004 && und>0? und : 0}; };
    const RL=o.lt>0? restOf(o.l||[],o.lt) : {more:[],und:0}, RR=o.rt>0? restOf(o.r||[],o.rt) : {more:[],und:0}, moreL=RL.more.length>0, moreR=RR.more.length>0;
    const olist=(q,side,h,col)=> q.more.length? `<div class="fxo" data-side="${side}" hidden><h5><i class="fxi" style="background:${col}"></i>${h} · ${T('oth')}</h5>${q.more.map(x=>`<button class="fxor${DATA.names[x[0]]&&CREG[x[0]]?' go':''}" data-iso="${x[0]}"><span>${nm(x[0])}</span><b>${f(x[1])}</b></button>`).join('')}${q.und? `<div class="fxor"><span>${T('und')}</span><b>${f(q.und)}</b></div>` : ''}</div>` : '';
    const hL=(o.lt||0)*sc, hR=(o.rt||0)*sc, cyL=top+(body-hL)/2, cyR=top+(body-hR)/2;
    const lab=k=> k==='_'? T('oth') : nm(k), cut=s=> s.length>19? s.slice(0,18)+'…' : s;
    const rib=(x0,y0,h0,x1,y1,h1,c)=>{ const m=(x0+x1)/2; return `<path d="M${x0},${y0.toFixed(1)}C${m},${y0.toFixed(1)} ${m},${y1.toFixed(1)} ${x1},${y1.toFixed(1)}L${x1},${(y1+h1).toFixed(1)}C${m},${(y1+h1).toFixed(1)} ${m},${(y0+h0).toFixed(1)} ${x0},${(y0+h0).toFixed(1)}Z" fill="${c}" fill-opacity=".32"/>`; };
    let g=`<svg viewBox="0 0 ${W} ${H}" class="fxs">`;
    g+=`<text x="${xl+bw}" y="9" text-anchor="end" class="fh">${o.hl||''}</text><text x="${xr}" y="9" class="fh">${o.hr||''}</text>`;
    let acc=cyL; NL.forEach(n=>{ const h=n.v*sc; g+=rib(xl+bw,n.y,n.h,xc,acc,h,colL); acc+=h;
      g+=`<rect x="${xl}" y="${n.y.toFixed(1)}" width="${bw}" height="${n.h.toFixed(1)}" rx="1.5" fill="${colL}"/><g class="fn${n.k!=='_'&&DATA.names[n.k]?' go':''}${n.k==='_'&&moreL?' more':''}" data-iso="${n.k}" data-side="l"><text x="${xl-5}" y="${(n.y+n.h/2+1).toFixed(1)}" text-anchor="end">${cut(lab(n.k))}${n.k==='_'&&moreL?' ＋':''}</text><text x="${xl-5}" y="${(n.y+n.h/2+9).toFixed(1)}" text-anchor="end" class="fv">${(o.f||big)(n.v)}</text><title>${lab(n.k)}: ${nf(n.v,0)}</title></g>`; });
    acc=cyR; NR.forEach(n=>{ const h=n.v*sc; g+=rib(xc+bw,acc,h,xr,n.y,n.h,colR); acc+=h;
      g+=`<rect x="${xr}" y="${n.y.toFixed(1)}" width="${bw}" height="${n.h.toFixed(1)}" rx="1.5" fill="${colR}"/><g class="fn${n.k!=='_'&&DATA.names[n.k]?' go':''}${n.k==='_'&&moreR?' more':''}" data-iso="${n.k}" data-side="r"><text x="${xr+bw+5}" y="${(n.y+n.h/2+1).toFixed(1)}">${cut(lab(n.k))}${n.k==='_'&&moreR?' ＋':''}</text><text x="${xr+bw+5}" y="${(n.y+n.h/2+9).toFixed(1)}" class="fv">${(o.f||big)(n.v)}</text><title>${lab(n.k)}: ${nf(n.v,0)}</title></g>`; });
    if(hL>0) g+=`<rect x="${xc}" y="${cyL.toFixed(1)}" width="${bw/2}" height="${Math.max(1.6,hL).toFixed(1)}" fill="${colL}"/>`;
    if(hR>0) g+=`<rect x="${xc+bw/2}" y="${cyR.toFixed(1)}" width="${bw/2}" height="${Math.max(1.6,hR).toFixed(1)}" fill="${colR}"/>`;
    return g+'</svg>'+olist(RL,'l',o.hl||'',colL)+olist(RR,'r',o.hr||'',colR); }
  const bindS=b=>{ b.querySelectorAll('.fn.more').forEach(x=>x.onclick=()=>{ const d=b.querySelector('.fxo[data-side="'+x.dataset.side+'"]'); if(!d) return; d.hidden=!d.hidden; const t=x.querySelector('text'); if(t) t.textContent=t.textContent.replace(/[＋－]$/, d.hidden? '＋' : '－'); if(!d.hidden) try{ d.scrollIntoView({block:'nearest',behavior:'smooth'}); }catch(e){} }); b.querySelectorAll('.fn.go, .fxor.go').forEach(x=>x.onclick=()=>{ const rs=CREG[x.dataset.iso]; if(!rs||!rs.length) return; const r=rs.find(q=>q.id!=='crimea')||rs[0]; try{ if(typeof CL!=='undefined') CL.nextC=true; select(r.id,true); }catch(e){} }); };
  const place=(el,b)=>{ const at=el.querySelector('.wsh, .big, .rv, .val'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b); };
  { const c=document.createElement('style'); c.textContent='.fxc .fxi{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px}.fxc .fxd{margin:8px 0 4px;border-top:1px solid var(--line2);padding-top:6px}.fxc .fxd summary{cursor:pointer;font-size:12px;color:var(--gold2);letter-spacing:.04em;list-style:none}.fxc .fxd summary::-webkit-details-marker{display:none}.fxc .fxd summary:after{content:" ＋"}.fxc .fxd[open] summary:after{content:" －"}.fxc .fxs{width:100%;height:auto;display:block;margin:4px 0 2px}.fxc .fxs text{fill:var(--ink);font-size:8.6px}.fxc .fxs .fv{fill:var(--mute);font-size:7.6px}.fxc .fxs .fh{fill:var(--gold2);font-size:7.6px;letter-spacing:.3px;text-transform:uppercase}.fxc .fn.go,.fxc .fn.more{cursor:pointer}.fxc .fn.more text{fill:var(--gold2)}.fxc .fxo{margin:4px 0 8px;border:1px solid var(--line2);border-radius:8px;padding:6px 8px;max-height:260px;overflow:auto}.fxc .fxo h5{margin:0 0 4px;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}.fxc .fxor{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;gap:10px;width:100%;font-size:12.5px;padding:3px 0;border-top:1px solid rgba(255,255,255,.06)}.fxc .fxor span{color:var(--ink2)}.fxc .fxor b{font-variant-numeric:tabular-nums}.fxc .fxor.go{cursor:pointer}.fxc .fxor.go:hover span{color:var(--gold2)}.fxc .fn.go{cursor:pointer}.fxc .fn.go:hover text{fill:var(--gold2)}.fxc .fxk{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:12.5px;margin:8px 0 4px}.fxc .fxk b{font-variant-numeric:tabular-nums;text-align:right}.fxc .fxk span{color:var(--ink2)}.fxc .fxk span small{display:block;color:var(--mute);font-size:11px}.fxc .fxk .fno{color:#e9a25a;font-weight:600}.fxc .fxt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0}.fxc .fxt div{background:rgba(255,255,255,.04);border-radius:8px;padding:6px 8px}.fxc .fxt small{display:block;color:var(--mute);font-size:11px}.fxc .fxt b{font-size:15px}.fxc .fxt i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px}.fxc .fxl{width:100%;height:auto;display:block}.fxc .fxl text{fill:var(--mute);font-size:8px}.fxc .fxl .gl{stroke:rgba(255,255,255,.08)}'; document.head.appendChild(c); }

  // ---------- grupos
  const take=ks=>{ for(const g of GROUPS) g[1]=g[1].filter(k=>!ks.includes(k)); };
  const GG=[T('gG'),[]], GD=[T('gD'),[]];
  { const had=k=>!!MODE(k); const m=['migr'].filter(had), d1=['militar'].filter(had), d2=['conflito'].filter(had);
    take(['migr','militar','conflito']); GG[1]=m; GD[1]=d1.concat(d2);
    const ip=GROUPS.findIndex(g=>g[1].includes('popt')); GROUPS.splice(ip>=0? ip+1 : GROUPS.length, 0, GG);
    const io=GROUPS.findIndex(g=>g[1].includes('regime')||g[1].includes('democ')); GROUPS.splice(io>=0? io+1 : GROUPS.length, 0, GD); }

  // ---------- refugiados
  const RF=()=>window.REFD||null; st.refS=st.refS||'in';
  const rser=(iso,y)=>{ const d=RF(); if(!d) return null; const a=d.s[st.refS][iso]; if(!a) return DATA.names[iso]? 0 : null; const j=Math.max(0,Math.min(d.y,Math.round(y))-d.y0); return a[j]||0; };
  if(!MODE('refug')){
    const fm=v=> v>=1000? nf(v/1000, v>=10000? 0 : 1)+({pt:' milhões',en:' million',es:' millones',fr:' millions',de:' Mio.',it:' milioni'})[['pt','en','es','fr','de','it'][LI]] : v>=1? nf(v, v<10? 1 : 0)+({pt:' mil',en:' thousand',es:' mil',fr:' mille',de:' Tsd.',it:' mila'})[['pt','en','es','fr','de','it'][LI]] : nf(v*1000,0);
    const mm={k:'refug',label:T('rl'),unit:T('ru'),src:T('rs'),desc:T('rd'),type:'num',log:true,dom:[1,4000],stops:['#232a3a','#3c4f7a','#5f7fb0','#a9b98a','#e9c46a','#f6e8b0'],fmt:fm,tick:v=> v>=1000? nf(v/1000)+' M' : nf(v)};
    Object.defineProperty(mm,'title',{configurable:true,get(){ return st.refS==='out'? T('rtO') : T('rtI'); }});
    MODES.push(mm);
    IC.refug='<circle cx="8" cy="6" r="2.3"/><path d="M4 21v-6l-1-4 5-2 3 3h4"/><path d="M8 13v8"/><path d="M15 19h6m-3-3 3 3-3 3"/>';
    NUM_MODES.push('refug'); HKEY.refug='refug';
    HSER.refug=(rid,y)=>{ const q=R[rid], d=RF(); if(!q||!d) return null; const v=rser(q.iso, y==null? st.year : y); return v==null? null : (v>0? Math.max(0.001,v/1000) : 0); };
    TLR.refug=[1975,2026,2026]; DCM.refug=['obs','1975–2026'];
    NEED.refug=['refug'];
    window.EVX=Object.assign(window.EVX||{},{refug:(id,e)=>{ const v=rser(e.iso,2026); return v==null? null : {v:v/1000,y:2026}; }});
    GG[1].push('refug');
  }
  // ---------- armas
  const AR=()=>window.ARMD||null; st.armS=st.armS||'x';
  const a5=(iso,y,s)=>{ const d=AR(), c=d&&d.c[iso]; if(!d) return null; if(!c||!c[s]) return DATA.names[iso]? 0 : null; const j=Math.min(d.yN,Math.round(y))-d.y0; let t=0; for(let i=Math.max(0,j-4);i<=j;i++) t+=c[s][i]||0; return t/5; };
  const abil=(iso,y)=>{ const d=window.ARMB; if(!d) return null; const j=Math.min(d.yN,Math.round(y))-d.y0, lo=j-4, sum=s=>{ let t=0; for(const it of s.split(',')){ const q=it.indexOf(':'), i=+it.slice(0,q); if(i>=lo && i<=j) t+=+it.slice(q+1); } return t/5; };
    const out=[], inn=[]; const me=d.p[iso]; if(me) for(const b in me){ const v=sum(me[b]); if(v>0) out.push([b,v]); }
    for(const a in d.p){ const s=d.p[a][iso]; if(s){ const v=sum(s); if(v>0) inn.push([a,v]); } }
    const srt=a=>a.sort((p,q)=>q[1]-p[1]), tt=a=>a.reduce((q,x)=>q+x[1],0); return {out:srt(out), inn:srt(inn), ot:tt(out), it:tt(inn)}; };
  const FIN={"ALB":["x",4,2018],"AUS":["l",11021,2022],"AUT":["x",405,2022],"BEL":["l",1858,2022],"BGR":["x",1740,2022],"BIH":["x",166,2021],"BRA":["x",648,2022],"CAN":["x",1631,2022],"CHE":["x",1000,2022],"CYP":["l",4,2022],"CZE":["x",1442,2022],"DEU":["x",1972,2022],"DNK":["x",204,2022],"ESP":["x",4303,2022],"EST":["x",27,2022],"FIN":["x",131,2022],"FRA":["x",7926,2022],"GBR":["a",14795,2022],"GRC":["l",467,2022],"HRV":["x",111,2022],"HUN":["x",73,2022],"IND":["x",2028,2022],"IRL":["x",133,2022],"IRN":["x",1000,2022],"ISR":["a",12546,2022],"ITA":["x",5789,2022],"KOR":["a",17300,2022],"LTU":["x",98,2022],"LUX":["x",4,2022],"LVA":["l",553,2022],"MKD":["x",5,2021],"MLT":["x",2,2022],"MNE":["x",8,2021],"NLD":["x",981,2022],"NOR":["x",757,2022],"PAK":["x",212,2018],"POL":["x",1241,2022],"PRT":["x",466,2022],"ROU":["x",226,2022],"RUS":["x",10800,2022],"SRB":["x",449,2021],"SVK":["x",170,2022],"SVN":["x",39,2022],"SWE":["x",1508,2022],"TUR":["x",4396,2022],"TWN":["x",0,2007],"UKR":["x",1108,2021],"USA":["a",51925,2022],"ZAF":["l",286,2022]};   // tools/armas_valor.py
  const finRow=(iso)=>{ const q=FIN[iso], xs=a5(iso,2025,'x')||0, usd=v=> v>=1000? `US$ ${nf(v/1000,1)} ${T('fbn')}` : `US$ ${nf(v,0)} ${T('fmn')}`;
    if(q && q[2]>=2019) return `<span>${T('fv')} (${q[2]})<small>${T(q[0]==='x'? 'fx' : q[0]==='l'? 'fl' : 'fa')}</small></span><b>${usd(q[1])}</b>`;
    if(xs<10) return '';   // quem quase não exporta armas não precisa da linha
    return `<span>${T('fv')}</span><b class="fno">${q? T('fsince')+' '+q[2] : T('fno')}</b>`; };
  if(!MODE('armas')){
    const fm=v=>nf(v, v<10? 1 : 0)+' TIV';
    const mm={k:'armas',label:T('al'),unit:T('au'),src:T('as'),desc:T('ad'),type:'num',log:true,dom:[1,13000],stops:['#232a3a','#4a3f6b','#8a4f7d','#c9605f','#e9a25a','#f6e8b0'],fmt:fm,tick:v=>nf(v)};
    Object.defineProperty(mm,'title',{configurable:true,get(){ return st.armS==='m'? T('atM') : T('atX'); }});
    MODES.push(mm);
    IC.armas='<path d="M3 17l9-9 3 3-9 9H3z"/><path d="M14 6l2-2 4 4-2 2"/><path d="M7 13l4 4"/>';
    NUM_MODES.push('armas'); HKEY.armas='armas';
    HSER.armas=(rid,y)=>{ const q=R[rid]; if(!q||!AR()) return null; const v=a5(q.iso, y==null? st.year : y, st.armS); return v==null? null : (v>0? Math.max(0.01,v) : 0); };
    TLR.armas=[1964,2025,2025]; DCM.armas=['obs','1960–2025'];
    NEED.armas=['armas','armasb'];
    window.EVX=Object.assign(window.EVX||{},{armas:(id,e)=>{ const v=a5(e.iso,2025,st.armS); return v==null? null : {v,y:2025}; }});
    GD[1].splice(GD[1].includes('militar')? 1 : 0, 0, 'armas');
  }
  const a0=applyChunk; applyChunk=function(n,d){ if(n==='refug'){ window.REFD=d; if(st.mode==='refug') redo(); else SIMV++; return; } if(n==='armasb'){ window.ARMB=d; if(st.mode==='armas') redo(); else SIMV++; return; } if(n==='armas'){ window.ARMD=d; if(st.mode==='armas') redo(); else SIMV++; return; } return a0.apply(this,arguments); };

  { const m0=setMode; setMode=function(k){ const was=st.mode, r=m0.apply(this,arguments); try{ if(k==='refug' && was!=='refug' && st.year===2025) setYear(2026); }catch(e){} return r; }; }
  // seletores na legenda
  const l0=legend; legend=function(){ const r=l0.apply(this,arguments); try{ const k=st.mode; if(k!=='refug' && k!=='armas') return r; const el=document.getElementById('legend'), p0=el&&el.querySelector('h3 + p'); if(!p0||el.querySelector('.fxsw')) return r;
      const key=k==='refug'? 'refS' : 'armS', opts= k==='refug'? [['in',T('host')],['out',T('orig')]] : [['x',T('sell')],['m',T('buy')]];
      const b=document.createElement('div'); b.className='totsw pobsw fxsw'; b.innerHTML=`<span>${T('pick')}</span><div class="tchips">${opts.map(o=>`<button data-fx="${o[0]}" class="${st[key]===o[0]?'on':''}">${o[1]}</button>`).join('')}</div>`;
      p0.insertAdjacentElement('afterend',b); b.querySelectorAll('[data-fx]').forEach(x=>x.onclick=()=>{ st[key]=x.dataset.fx; redo(); });
    }catch(e){ console.warn('fx legend',e); } return r; };

  // fichas
  const line2=(A,B,y0,cA,cB,now)=>{ const W=300,H=96,pl=30,pr=6,pt=6,pb=14,n=Math.max(A.length,B.length), mx=Math.max(1,...A,...B), X=i=>pl+i*(W-pl-pr)/Math.max(1,n-1), Y=v=>pt+(H-pt-pb)*(1-v/mx);
    let s=`<svg viewBox="0 0 ${W} ${H}" class="fxl">`; [0,.5,1].forEach(f=>{ s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" class="gl"/><text x="${pl-3}" y="${Y(mx*f)+3}" text-anchor="end">${big(mx*f)}</text>`; });
    const ys=[y0, y0+Math.round((n-1)/2), y0+n-1]; ys.forEach((y,i)=>{ s+=`<text x="${X(y-y0)}" y="${H-3}" text-anchor="${i===0?'start':i===2?'end':'middle'}">${y}</text>`; });
    const pl2=(a,c)=> a.length? `<polyline points="${a.map((v,i)=>X(i).toFixed(1)+','+Y(v||0).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>` : '';
    s+=pl2(A,cA)+pl2(B,cB); if(now!=null && now>=y0 && now<=y0+n-1) s+=`<line x1="${X(now-y0)}" x2="${X(now-y0)}" y1="${pt}" y2="${H-pb}" stroke="rgba(246,217,143,.45)" stroke-dasharray="2 3"/>`; return s+'</svg>'; };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      const k=st.mode; if(k!=='refug' && k!=='armas' && k!=='migr') return r; const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||el.querySelector('.fxc')) return r;
      const iso=q.iso, b=document.createElement('div'); b.className='evc fxc';
      if(k==='refug'){ const d=RF(); if(!d) return r; const c=d.c[iso], lab=`${T('mid')}${/[a-zà-ú]$/.test(T('mid'))? ' ' : ''}${d.y}`;
        if(!c){ b.innerHTML=`<h4>${T('rl')} · ${lab}</h4><p>${T('none')}</p><p class="evs">${T('rsrc')}</p>`; place(el,b); return r; }
        const row=(l,v)=> v? `<span>${l}</span><b>${nf(v,0)}</b>` : '';
        const si=d.s.in[iso]||[], so=d.s.out[iso]||[], n=d.y-d.y0+1, z=a=>Array.from({length:n},(_,i)=>a[i]||0);
        const out=st.refS==='out', dot=c=>`<i class="fxi" style="background:${c}"></i>`;
        b.innerHTML=`<h4>${T('rl')} · ${lab}</h4>`
          +((c.it||c.ot)? sankey({l:c.in,lt:c.it,r:c.out,rt:c.ot,hl:T('from'),hr:T('to')}) : '')
          +`<div class="fxk"><span>${dot(out?'#5fd0c5':'#e9813a')}${out? T('rin') : T('rout')}</span><b>${big(out? (c.it||0) : (c.ot||0))}</b>${row(T('ia'),c.ia)}${row(T('oa'),c.oa)}${row(T('idp'),c.idp)}${row(T('un')+' ('+d.uy+')',c.un)}</div>`
          +`<details class="fxd"><summary>${T('rin')} × ${T('rout').toLowerCase()} · ${d.y0}–${d.y}</summary>${line2(z(si),z(so),d.y0,'#5fd0c5','#e9813a',st.year)}</details>`
          +`<p>${T('tap')}</p><p class="evs">${T('rsrc')}</p>`;
        place(el,b); bindS(b); return r; }
      if(k==='migr'){ const M=(typeof MIGD!=='undefined')&&MIGD[iso]; if(!M || !(M.imi||M.emi)) return r;
        b.innerHTML=`<h4>${T('mh')}</h4><div class="fxt"><div><small><i style="background:#5fd0c5"></i>${T('min')}</small><b>${big(M.imi||0)}</b></div><div><small><i style="background:#e9813a"></i>${T('mout')}</small><b>${big(M.emi||0)}</b></div></div>`
          +sankey({l:M.de||[],lt:M.imi||0,r:M.para||[],rt:M.emi||0,hl:T('from'),hr:T('to'),n:8})+`<p>${T('tap')}</p><p class="evs">${T('msrc')}</p>`;
        place(el,b); bindS(b); return r; }
      if(k==='armas'){ const d=AR(), c=d&&d.c[iso]; if(!d) return r; const y=Math.max(1964,Math.min(d.yN,st.year)), q0=abil(iso,y), x=a5(iso,y,'x')||(q0? q0.ot : 0)||0, m=a5(iso,y,'m')||(q0? q0.it : 0)||0, w=d.c.WLD, wx=w&&w.x? a5('WLD',y,'x') : null;
        const A=(c&&c.x)||[], B=(c&&c.m)||[], n=d.yN-d.y0+1, z=a=>Array.from({length:n},(_,i)=>a[i]||0), sh=v=> wx? ` · ${nf(v/wx*100, v/wx<0.1? 1 : 0)}% ${T('wsh')}` : '';
        const dot=c=>`<i class="fxi" style="background:${c}"></i>`, tv=v=>`${nf(v, v<10? 1 : 0)} TIV${v? sh(v) : ''}`, fr=finRow(iso);
        b.innerHTML=`<h4>${T('al')} · ${T('avg')} ${y-4}–${y}</h4><div class="fxk"><span>${dot('#e9813a')}${T('sold')}</span><b>${tv(x)}</b><span>${dot('#5fd0c5')}${T('bought')}</span><b>${tv(m)}</b>${fr}</div>`
          +(()=>{ const q=abil(iso,y); if(!q || !(q.it||q.ot)) return ''; const f=v=>nf(v, v<10? 1 : 0); return sankey({l:q.inn,lt:Math.max(q.it,m),r:q.out,rt:Math.max(q.ot,x),hl:T('afrom'),hr:T('ato'),f}); })()
          +`<details class="fxd"${window.ARMB? '' : ((x||m)?' open':'')}><summary>${T('ah')} · ${d.y0}–${d.yN}</summary>${line2(z(A),z(B),d.y0,'#e9813a','#5fd0c5',st.year)}</details><p class="evs">${T('as')} ${window.ARMB? T('abs') : ''}${fr? ' '+T('fsrc') : ''}</p>`;
        place(el,b); bindS(b); return r; }
    }catch(e){ console.warn('fx panel',e); } return r; };
  SIMV++; try{ drawModes(); }catch(e){}
  const h=window.ATLAS_LINK||window.ATLAS_H0||''; if(/^#(refug|armas)-/.test(h)) setTimeout(()=>{ try{ hashApply(h); }catch(e){} }, 600);
})();
