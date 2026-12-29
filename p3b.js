/* Atlas do Mundo: revisão de produto, fase 3 (resto). Blocos próprios da ficha por aba, só com dados que o site já tem.
   Política: regime ano a ano (V-Dem). Defesa: gasto (% do PIB, dólares, efetivo), armas vendidas e compradas, indústria, conflitos.
   Transportes: logística, ferrovia, hidrovia, maiores portos e aeroportos (substitui o "Em foco" dessas abas).
   Ambiente: o território em km² (floresta hoje e em 1990, agropecuária, áreas protegidas) e o total de gases.
   Água: lista dos maiores rios e represas do país. Povos e cultura: composição também em Grupos étnicos e Cor ou raça.
   Visto: para onde o passaporte entra sem visto e quem entra sem visto no país. Pobreza do Brasil: linha IBGE × Banco Mundial.
   Só aparece com o país inteiro (ou país sem estados); selecionar um estado esconde os blocos. Corre antes de pf.js. */
(function(){
  if(typeof GROUPS==='undefined' || typeof panel!=='function' || window.ATLAS_P3B) return; window.ATLAS_P3B=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const D={
   reg:['Regime ano a ano','Regime year by year','Régimen año a año','Régime année par année','Regime Jahr für Jahr','Regime anno per anno'],
   chg:['Mudanças','Changes','Cambios','Changements','Wechsel','Cambiamenti'],
   nochg:['Mesmo regime em todo o período.','Same regime throughout the period.','Mismo régimen en todo el período.','Même régime sur toute la période.','Gleiches Regime im ganzen Zeitraum.','Stesso regime per tutto il periodo.'],
   rsrc:['V-Dem v16, classificação Regimes of the World, via Our World in Data.','V-Dem v16, Regimes of the World classification, via Our World in Data.','V-Dem v16, clasificación Regimes of the World, vía Our World in Data.','V-Dem v16, classification Regimes of the World, via Our World in Data.','V-Dem v16, Klassifikation Regimes of the World, über Our World in Data.','V-Dem v16, classificazione Regimes of the World, tramite Our World in Data.'],
   def:['Defesa em números','Defence in figures','Defensa en cifras','La défense en chiffres','Verteidigung in Zahlen','La difesa in cifre'],
   gpib:['Gasto militar','Military spending','Gasto militar','Dépenses militaires','Militärausgaben','Spesa militare'],
   gusd:['Gasto militar em dólares','Military spending in dollars','Gasto militar en dólares','Dépenses militaires en dollars','Militärausgaben in Dollar','Spesa militare in dollari'],
   trop:['Militares na ativa','Active military personnel','Militares en activo','Militaires d’active','Aktive Soldaten','Militari in servizio'],
   pib:['do PIB','of GDP','del PIB','du PIB','des BIP','del PIL'],
   ven:['Vendeu armas','Arms sold','Vendió armas','Armes vendues','Waffen verkauft','Armi vendute'], com:['Comprou armas','Arms bought','Compró armas','Armes achetées','Waffen gekauft','Armi acquistate'],
   avg:['média','average','media','moyenne','Mittel','media'], wld:['do total mundial','of the world total','del total mundial','du total mondial','des Weltgesamts','del totale mondiale'],
   ind:['Empresas entre as 100 maiores fabricantes de armas','Companies among the 100 largest arms makers','Empresas entre los 100 mayores fabricantes de armas','Entreprises parmi les 100 premiers fabricants d’armes','Firmen unter den 100 größten Rüstungsherstellern','Aziende tra i 100 maggiori produttori di armi'],
   none:['nenhuma','none','ninguna','aucune','keine','nessuna'],
   conf:['Conflitos armados','Armed conflicts','Conflictos armados','Conflits armés','Bewaffnete Konflikte','Conflitti armati'],
   m12:['Mortes nos últimos 12 meses','Deaths in the last 12 months','Muertes en los últimos 12 meses','Morts sur les 12 derniers mois','Tote in den letzten 12 Monaten','Morti negli ultimi 12 mesi'],
   te:['com o Estado','involving the state','con el Estado','impliquant l’État','mit dem Staat','con lo Stato'], tn:['entre grupos armados','between armed groups','entre grupos armados','entre groupes armés','zwischen bewaffneten Gruppen','tra gruppi armati'], tu:['contra civis','against civilians','contra civiles','contre des civils','gegen Zivilisten','contro civili'],
   noconf:['Nenhum conflito armado registrado nos últimos 12 meses.','No armed conflict recorded in the last 12 months.','Ningún conflicto armado registrado en los últimos 12 meses.','Aucun conflit armé enregistré sur les 12 derniers mois.','Kein bewaffneter Konflikt in den letzten 12 Monaten verzeichnet.','Nessun conflitto armato registrato negli ultimi 12 mesi.'],
   dsrc:['Banco Mundial (gasto e efetivo); SIPRI (armas, registo de transferências, e Top 100); UCDP (conflitos).','World Bank (spending and personnel); SIPRI (arms transfers register and Top 100); UCDP (conflicts).','Banco Mundial (gasto y efectivos); SIPRI (registro de transferencias y Top 100); UCDP (conflictos).','Banque mondiale (dépenses et effectifs) ; SIPRI (registre des transferts et Top 100) ; UCDP (conflits).','Weltbank (Ausgaben und Personal); SIPRI (Transferregister und Top 100); UCDP (Konflikte).','Banca Mondiale (spesa e personale); SIPRI (registro dei trasferimenti e Top 100); UCDP (conflitti).'],
   tra:['Transportes do país','The country’s transport','Transportes del país','Les transports du pays','Verkehr des Landes','I trasporti del paese'],
   lpi:['Qualidade da logística (1 a 5)','Logistics quality (1 to 5)','Calidad logística (1 a 5)','Qualité de la logistique (1 à 5)','Logistikqualität (1 bis 5)','Qualità della logistica (1-5)'],
   lpii:['Infraestrutura (1 a 5)','Infrastructure (1 to 5)','Infraestructura (1 a 5)','Infrastructures (1 à 5)','Infrastruktur (1 bis 5)','Infrastrutture (1-5)'],
   rail:['Ferrovias','Railways','Ferrocarriles','Voies ferrées','Eisenbahnen','Ferrovie'], railc:['Carga por ferrovia','Rail freight','Carga por ferrocarril','Fret ferroviaire','Schienengüterverkehr','Merci su ferrovia'],
   hid:['Carga por rios e canais','Freight on rivers and canals','Carga por ríos y canales','Fret fluvial','Fracht auf Flüssen und Kanälen','Merci su fiumi e canali'],
   teu:['Contêineres nos portos','Containers in ports','Contenedores en los puertos','Conteneurs dans les ports','Container in Häfen','Container nei porti'],
   pax:['Passageiros aéreos','Air passengers','Pasajeros aéreos','Passagers aériens','Fluggäste','Passeggeri aerei'],
   ports:['Maiores portos (carga em 12 meses)','Largest ports (cargo over 12 months)','Mayores puertos (carga en 12 meses)','Principaux ports (fret sur 12 mois)','Größte Häfen (Fracht in 12 Monaten)','Maggiori porti (merci in 12 mesi)'],
   ports2:['Maiores portos (escalas de navios por ano)','Largest ports (ship calls per year)','Mayores puertos (escalas por año)','Principaux ports (escales par an)','Größte Häfen (Schiffsanläufe pro Jahr)','Maggiori porti (scali all’anno)'],
   calls:['escalas','calls','escalas','escales','Anläufe','scali'], wrank:['no mundo','in the world','en el mundo','au monde','weltweit','al mondo'],
   air:['Maiores aeroportos','Largest airports','Mayores aeropuertos','Principaux aéroports','Größte Flughäfen','Maggiori aeroporti'],
   paxm:['mi passageiros','M passengers','M pasajeros','M passagers','Mio. Fluggäste','mln passeggeri'],
   tsrc:['Banco Mundial (LPI, ferrovias, passageiros); FMI PortWatch (portos); ACI e OurAirports (aeroportos).','World Bank (LPI, railways, passengers); IMF PortWatch (ports); ACI and OurAirports (airports).','Banco Mundial (LPI, ferrocarriles, pasajeros); FMI PortWatch (puertos); ACI y OurAirports (aeropuertos).','Banque mondiale (LPI, rail, passagers) ; FMI PortWatch (ports) ; ACI et OurAirports (aéroports).','Weltbank (LPI, Bahn, Fluggäste); IWF PortWatch (Häfen); ACI und OurAirports (Flughäfen).','Banca Mondiale (LPI, ferrovie, passeggeri); FMI PortWatch (porti); ACI e OurAirports (aeroporti).'],
   amb:['O território em km²','The territory in km²','El territorio en km²','Le territoire en km²','Das Staatsgebiet in km²','Il territorio in km²'],
   flo:['Floresta','Forest','Bosque','Forêt','Wald','Foresta'], since:['desde','since','desde','depuis','seit','dal'],
   agr:['Agropecuária','Farmland','Agropecuaria','Terres agricoles','Landwirtschaft','Agricoltura'], pro:['Áreas protegidas','Protected areas','Áreas protegidas','Aires protégées','Schutzgebiete','Aree protette'],
   land:['Área de terra','Land area','Superficie terrestre','Superficie terrestre','Landfläche','Superficie terrestre'],
   asrc:['Banco Mundial (% do território) × área de terra do país; a conta em km² é do Atlas.','World Bank (% of territory) × the country’s land area; the km² figure is the Atlas’s calculation.','Banco Mundial (% del territorio) × superficie terrestre; la cifra en km² es cálculo del Atlas.','Banque mondiale (% du territoire) × superficie terrestre ; le chiffre en km² est un calcul de l’Atlas.','Weltbank (% der Fläche) × Landfläche; die km²-Zahl ist eine Rechnung des Atlas.','Banca Mondiale (% del territorio) × superficie terrestre; il dato in km² è un calcolo dell’Atlas.'],
   riv:['Maiores rios que passam pelo país','Largest rivers crossing the country','Mayores ríos que pasan por el país','Plus grands fleuves traversant le pays','Größte Flüsse durch das Land','Maggiori fiumi che attraversano il paese'],
   rivn:['rios','rivers','ríos','cours d’eau','Flüsse','fiumi'],
   flow:['vazão média máxima','highest mean flow','caudal medio máximo','débit moyen maximal','höchster mittlerer Abfluss','portata media massima'],
   rsrc2:['HydroRIVERS 1.0 (vazão média modelada de 1971 a 2000); nomes: Natural Earth. A vazão é a do trecho mais caudaloso do rio, que pode ficar fora do país.','HydroRIVERS 1.0 (modelled mean flow 1971–2000); names: Natural Earth. The flow is that of the river’s largest stretch, which may lie outside the country.','HydroRIVERS 1.0 (caudal medio modelado 1971–2000); nombres: Natural Earth. El caudal es el del tramo más caudaloso, que puede estar fuera del país.','HydroRIVERS 1.0 (débit moyen modélisé 1971–2000) ; noms : Natural Earth. Le débit est celui du tronçon le plus fort, parfois hors du pays.','HydroRIVERS 1.0 (modellierter mittlerer Abfluss 1971–2000); Namen: Natural Earth. Der Abfluss gilt für den stärksten Abschnitt, der auch außerhalb liegen kann.','HydroRIVERS 1.0 (portata media modellata 1971–2000); nomi: Natural Earth. La portata è quella del tratto maggiore, che può essere fuori dal paese.'],
   dam:['Maiores represas do país','Largest dams in the country','Mayores presas del país','Plus grands barrages du pays','Größte Talsperren des Landes','Maggiori dighe del paese'],
   damn:['represas','dams','presas','barrages','Talsperren','dighe'], vol:['guardam','store','almacenan','retiennent','speichern','trattengono'],
   dsrc2:['Global Dam Watch 1.0 (2024): represas com reservatório de 0,1 km³ ou mais, pelo volume.','Global Dam Watch 1.0 (2024): dams with reservoirs of 0.1 km³ or more, by volume.','Global Dam Watch 1.0 (2024): presas con embalse de 0,1 km³ o más, por volumen.','Global Dam Watch 1.0 (2024) : barrages avec retenue de 0,1 km³ ou plus, par volume.','Global Dam Watch 1.0 (2024): Talsperren mit Stauraum ab 0,1 km³, nach Volumen.','Global Dam Watch 1.0 (2024): dighe con invaso di 0,1 km³ o più, per volume.'],
   vis:['Viajar sem visto','Visa-free travel','Viajar sin visado','Voyager sans visa','Visumfrei reisen','Viaggiare senza visto'],
   vout:['Com o passaporte de {p}, entra sem visto em','With a {p} passport, visa-free entry to','Con pasaporte de {p}, entra sin visado en','Avec un passeport de {p}, entrée sans visa dans','Mit einem Pass von {p} visumfrei in','Con il passaporto di {p} entra senza visto in'],
   vin:['Entram sem visto em {p} os passaportes de','Visa-free entry to {p} for passports of','Entran sin visado en {p} los pasaportes de','Entrent sans visa en {p} les passeports de','Visumfrei nach {p} mit Pässen von','Entrano senza visto in {p} i passaporti di'],
   pais:['países','countries','países','pays','Ländern','paesi'],
   vsrc:['Passport Index (passport-index-data, fev/2026), turismo. “Sem visto” não inclui autorização eletrônica, visto na chegada nem visto eletrônico.','Passport Index (passport-index-data, Feb 2026), tourism. “Visa-free” excludes electronic authorisation, visa on arrival and e-visa.','Passport Index (passport-index-data, feb 2026), turismo. “Sin visado” no incluye autorización electrónica, visado a la llegada ni visado electrónico.','Passport Index (passport-index-data, févr. 2026), tourisme. « Sans visa » exclut autorisation électronique, visa à l’arrivée et visa électronique.','Passport Index (passport-index-data, Feb. 2026), Tourismus. „Visumfrei“ ohne eTA, Visum bei Ankunft und E-Visum.','Passport Index (passport-index-data, feb 2026), turismo. «Senza visto» esclude autorizzazione elettronica, visto all’arrivo e visto elettronico.'],
   pob:['IBGE e Banco Mundial usam a mesma linha de US$ 8,30 por dia, mas não a mesma conta: o IBGE converte a linha em R$ 773 por mês e a aplica à renda da PNAD Contínua com o próprio método (24,8% em 2025; 2024 revisado para 26,5%); o Banco Mundial reprocessa a mesma pesquisa com o método único que usa em todos os países (20,6% em 2024). Por isso o Brasil aparece com um número em “A de cada país” e outro em “Mesma para todos”.',
        'IBGE and the World Bank use the same US$ 8.30-a-day line, but not the same calculation: IBGE converts it to R$ 773 a month and applies it to PNAD Contínua income with its own method (24.8% in 2025; 2024 revised to 26.5%); the World Bank reprocesses the same survey with the single method it uses for every country (20.6% in 2024). That is why Brazil shows one figure under “Each country’s own” and another under “Same for all”.',
        'El IBGE y el Banco Mundial usan la misma línea de US$ 8,30 al día, pero no la misma cuenta: el IBGE la convierte en R$ 773 al mes y la aplica al ingreso de la PNAD Continua con su propio método (24,8% en 2025; 2024 revisado a 26,5%); el Banco Mundial reprocesa la misma encuesta con el método único que usa en todos los países (20,6% en 2024). Por eso Brasil tiene una cifra en “La de cada país” y otra en “La misma para todos”.',
        'L’IBGE et la Banque mondiale utilisent le même seuil de 8,30 dollars par jour, mais pas le même calcul : l’IBGE le convertit en 773 R$ par mois et l’applique au revenu de la PNAD Contínua avec sa propre méthode (24,8 % en 2025 ; 2024 révisé à 26,5 %) ; la Banque mondiale retraite la même enquête avec la méthode unique qu’elle applique à tous les pays (20,6 % en 2024). D’où un chiffre pour le Brésil dans « Celui de chaque pays » et un autre dans « Le même pour tous ».',
        'IBGE und Weltbank nutzen dieselbe Linie von 8,30 US$ pro Tag, aber nicht dieselbe Rechnung: Das IBGE rechnet sie in 773 R$ im Monat um und wendet sie mit eigener Methode auf das Einkommen der PNAD Contínua an (24,8 % 2025; 2024 revidiert auf 26,5 %); die Weltbank wertet dieselbe Erhebung mit der einheitlichen Methode für alle Länder aus (20,6 % 2024). Daher hat Brasilien unter „Die des jeweiligen Landes“ eine andere Zahl als unter „Dieselbe für alle“.',
        'L’IBGE e la Banca Mondiale usano la stessa soglia di 8,30 dollari al giorno, ma non lo stesso calcolo: l’IBGE la converte in 773 R$ al mese e la applica al reddito della PNAD Contínua con il proprio metodo (24,8% nel 2025; 2024 rivisto al 26,5%); la Banca Mondiale rielabora la stessa indagine con il metodo unico che usa per tutti i paesi (20,6% nel 2024). Per questo il Brasile ha un dato in «Quella di ogni paese» e un altro in «La stessa per tutti».']
  }, T=k=>D[k][LI];
  // Banco Mundial, via tools/defesa.json (dado do Comparar): gasto militar em US$ milhões e militares na ativa em milhares, [valor, ano]
  const GM={"AFG":[278,2021],"ALB":[624,2025],"DZA":[25439,2025],"AGO":[1459,2025],"ARG":[3876,2025],"ARM":[1725,2025],"AUS":[35327,2025],"AUT":[6353,2025],"AZE":[4939,2025],"BHR":[1468,2025],"BGD":[3827,2025],"BLR":[1939,2025],"BEL":[14532,2025],"BLZ":[33,2025],"BEN":[217,2025],"BOL":[688,2025],"BIH":[231,2025],"BWA":[614,2025],"BRA":[23950,2025],"BRN":[560,2024],"BGR":[2589,2025],"BFA":[892,2025],"BDI":[227,2025],"CPV":[20,2025],"KHM":[739,2025],"CMR":[627,2025],"CAN":[37494,2025],"CAF":[74,2025],"TCD":[649,2025],"CHL":[5328,2025],"CHN":[335524,2025],"COL":[14503,2025],"COD":[1225,2025],"COG":[205,2025],"CRI":[0,2025],"CIV":[759,2025],"HRV":[2102,2025],"CUB":[129,2018],"CYP":[663,2025],"CZE":[7051,2025],"DNK":[14949,2025],"DOM":[1037,2025],"ECU":[2736,2025],"EGY":[2502,2025],"SLV":[490,2025],"GNQ":[121,2025],"EST":[1576,2025],"SWZ":[93,2025],"ETH":[528,2025],"FJI":[81,2025],"FIN":[8082,2025],"FRA":[68008,2025],"GAB":[356,2025],"GMB":[15,2025],"GEO":[658,2025],"DEU":[113586,2025],"GHA":[507,2025],"GRC":[8388,2025],"GTM":[633,2025],"GIN":[601,2025],"GNB":[22,2025],"GUY":[248,2025],"HTI":[39,2025],"HND":[580,2025],"HUN":[5002,2025],"ISL":[0,2025],"IND":[92057,2025],"IDN":[15025,2025],"IRN":[7396,2025],"IRQ":[6448,2025],"IRL":[1551,2025],"ISR":[48281,2025],"ITA":[48144,2025],"JAM":[287,2025],"JPN":[62158,2025],"JOR":[2555,2025],"KAZ":[1309,2025],"KEN":[1470,2025],"PRK":[1604,2018],"KOR":[47771,2025],"XKX":[235,2025],"KWT":[8088,2025],"KGZ":[601,2025],"LVA":[1732,2025],"LBN":[828,2025],"LSO":[40,2025],"LBR":[44,2025],"LBY":[1573,2023],"LTU":[2952,2025],"LUX":[855,2025],"MDG":[120,2025],"MWI":[163,2025],"MYS":[4933,2025],"MLI":[953,2025],"MLT":[125,2025],"MRT":[322,2025],"MUS":[24,2025],"MEX":[13648,2025],"MDA":[113,2025],"MNG":[221,2025],"MNE":[177,2025],"MAR":[6331,2025],"MOZ":[468,2025],"MMR":[5011,2024],"NAM":[411,2025],"NPL":[428,2025],"NLD":[28944,2025],"NZL":[2856,2025],"NIC":[116,2025],"NER":[489,2025],"NGA":[2102,2025],"MKD":[375,2025],"NOR":[17034,2025],"OMN":[5988,2025],"PAK":[11871,2025],"PAN":[0,2025],"PNG":[106,2025],"PRY":[421,2025],"PER":[2596,2025],"PHL":[6379,2025],"POL":[46760,2025],"PRT":[5861,2025],"QAT":[15412,2022],"ROU":[9725,2025],"RUS":[190417,2025],"RWA":[191,2025],"SAU":[83181,2025],"SEN":[567,2025],"SRB":[2781,2025],"SYC":[28,2025],"SLE":[32,2025],"SGP":[17438,2025],"SVK":[3118,2025],"SVN":[1222,2025],"SOM":[199,2025],"ZAF":[3174,2025],"SSD":[178,2025],"ESP":[40212,2025],"LKA":[1391,2025],"SDN":[369,2021],"SWE":[16473,2025],"CHE":[7591,2025],"TJK":[247,2025],"TZA":[1030,2025],"THA":[5984,2025],"TLS":[48,2025],"TGO":[205,2025],"TTO":[230,2025],"TUN":[1485,2025],"TUR":[29987,2025],"UGA":[1297,2025],"UKR":[84109,2025],"GBR":[88977,2025],"USA":[954387,2025],"URY":[1954,2025],"UZB":[1440,2018],"VEN":[2128,2017],"VNM":[10487,2025],"ZMB":[406,2025],"ZWE":[160,2025]}, TP={"AFG":[165,2020],"ALB":[8,2020],"DZA":[326,2020],"AGO":[117,2020],"ATG":[0,2020],"ARG":[103,2020],"ARM":[47,2020],"AUS":[60,2020],"AUT":[23,2020],"AZE":[82,2020],"BHS":[2,2020],"BHR":[19,2020],"BGD":[227,2020],"BRB":[1,2020],"BLR":[158,2020],"BEL":[24,2020],"BLZ":[2,2020],"BEN":[12,2020],"BOL":[71,2020],"BIH":[11,2020],"BWA":[9,2020],"BRA":[762,2020],"BRN":[8,2020],"BGR":[37,2020],"BFA":[11,2020],"BDI":[31,2020],"CPV":[1,2020],"KHM":[191,2020],"CMR":[34,2020],"CAN":[72,2020],"CAF":[10,2020],"TCD":[45,2020],"CHL":[114,2020],"CHN":[2535,2020],"COL":[428,2020],"COD":[134,2020],"COG":[12,2020],"CRI":[10,2020],"CIV":[27,2020],"HRV":[20,2020],"CUB":[76,2020],"CYP":[13,2020],"CZE":[27,2020],"DNK":[15,2020],"DJI":[13,2020],"DOM":[71,2020],"ECU":[42,2020],"EGY":[836,2020],"SLV":[42,2020],"GNQ":[1,2020],"ERI":[202,2020],"EST":[7,2020],"ETH":[138,2020],"FJI":[4,2020],"FIN":[22,2020],"FRA":[304,2020],"GAB":[7,2020],"GMB":[4,2020],"GEO":[26,2020],"DEU":[183,2020],"GHA":[16,2020],"GRC":[147,2020],"GTM":[43,2020],"GIN":[13,2020],"GNB":[4,2020],"GUY":[3,2020],"HTI":[1,2020],"HND":[23,2020],"HUN":[46,2020],"ISL":[0,2020],"IND":[3068,2020],"IDN":[676,2020],"IRN":[650,2020],"IRQ":[459,2020],"IRL":[9,2020],"ISR":[178,2020],"ITA":[338,2020],"JAM":[6,2020],"JPN":[261,2020],"JOR":[116,2020],"KAZ":[71,2020],"KEN":[24,2020],"PRK":[1469,2020],"KOR":[569,2020],"KWT":[25,2020],"KGZ":[21,2020],"LAO":[129,2020],"LVA":[9,2020],"LBN":[80,2020],"LSO":[2,2020],"LBR":[2,2020],"LBY":[0,2020],"LTU":[37,2020],"LUX":[1,2020],"MDG":[22,2020],"MWI":[15,2020],"MYS":[136,2020],"MLI":[41,2020],"MLT":[2,2020],"MRT":[21,2020],"MUS":[3,2020],"MEX":[341,2020],"MDA":[6,2020],"MNG":[18,2020],"MNE":[12,2020],"MAR":[246,2020],"MOZ":[11,2020],"MMR":[463,2020],"NAM":[16,2020],"NPL":[112,2020],"NLD":[41,2020],"NZL":[10,2020],"NIC":[12,2020],"NER":[10,2020],"NGA":[223,2020],"MKD":[16,2020],"NOR":[25,2020],"OMN":[47,2020],"PAK":[943,2020],"PAN":[28,2020],"PNG":[4,2020],"PRY":[29,2020],"PER":[158,2020],"PHL":[157,2020],"POL":[189,2020],"PRT":[52,2020],"QAT":[22,2020],"ROU":[128,2020],"RUS":[1454,2020],"RWA":[35,2020],"SAU":[282,2020],"SEN":[19,2020],"SRB":[32,2020],"SYC":[0,2020],"SLE":[9,2020],"SGP":[59,2020],"SVK":[18,2020],"SVN":[7,2020],"SOM":[14,2020],"ZAF":[89,2020],"SSD":[53,2020],"ESP":[199,2020],"LKA":[317,2020],"SDN":[144,2020],"SUR":[2,2020],"SWE":[15,2020],"CHE":[20,2020],"SYR":[269,2020],"TJK":[17,2020],"TZA":[28,2020],"THA":[455,2020],"TLS":[2,2020],"TGO":[10,2020],"TTO":[5,2020],"TUN":[48,2020],"TUR":[512,2020],"TKM":[57,2020],"UGA":[46,2020],"UKR":[298,2020],"ARE":[63,2020],"GBR":[153,2020],"USA":[1395,2020],"URY":[22,2020],"UZB":[68,2020],"VEN":[343,2020],"VNM":[522,2020],"PSE":[0,2020],"YEM":[40,2020],"ZMB":[16,2020],"ZWE":[51,2020]};
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const nm=i=>(DATA.names&&DATA.names[i])||i;
  const G=k=>(GROUPS.find(g=>g[1].includes(k))||[0,[]])[1];
  const isC=r=>!!r && (!r.sub || (st.selC && st.lvl==='c'));
  const NV=(iso,k,y)=>{ try{ const v=clNatv(iso,k,st.scen,y); return v==null||(typeof v==='number'&&!isFinite(v))? null : v; }catch(e){ return null; } };
  const lastV=(iso,k)=>{ const tl=TLR[k]; if(!tl) return null; let y=Math.max(tl[0],Math.min(tl[1],Math.round(st.year))); for(let i=0;i<15&&y>=tl[0];i++,y--){ const v=NV(iso,k,y); if(v!=null) return [v,y]; } return null; };
  const rows=a=>`<div class="risk p3r">${a.filter(Boolean).map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>`;
  const yr=y=>` <span class="p3y">(${y})</span>`;
  const cnt=v=>v>=1e4? cf(v) : nf(Math.round(v));
  const block=(cls,title,body,src)=>`<h4>${title}</h4>${body}${src? `<p class="evs">${src}</p>` : ''}`;
  const tried={}; const need=(ch)=>{ const miss=ch.filter(c=>!CHUNK_OK[c]); if(!miss.length) return true; const k=miss.join(','); if(!tried[k]){ tried[k]=1; try{ const p=loadChunks(miss); if(p) p.then(()=>{ try{ panel(); }catch(e){} }).catch(()=>{}); }catch(e){} } return false; };
  const put=(el,cls,html)=>{ if(!html || el.querySelector('.'+cls)) return; const b=document.createElement('div'); b.className='evc p3b '+cls; b.innerHTML=html; el.appendChild(b); };
  const km2=v=>nf(Math.round(v))+' km²';

  function politica(iso){ const tl=TLR.regime; if(!tl || !CATS.regime) return ''; const ys=[], cs=[]; for(let y=tl[0]; y<=tl[1]; y++){ const c=NV(iso,'regime',y); ys.push(y); cs.push(c); }
    if(!cs.some(Boolean)) return ''; const sel=Math.round(st.year), n=ys.length;
    const strip=`<div class="p3s">${cs.map((c,i)=>`<i title="${ys[i]}: ${c&&CATS.regime[c]? esc(CATS.regime[c][0]) : '–'}" style="background:${c&&CATS.regime[c]? CATS.regime[c][1] : 'transparent'}${ys[i]===sel? ';outline:2px solid var(--ink);outline-offset:-1px;z-index:1' : ''}"></i>`).join('')}</div><div class="p3a"><span>${ys[0]}</span><span>${ys[Math.round(n/2)]}</span><span>${ys[n-1]}</span></div>`;
    const used=[...new Set(cs.filter(Boolean))].sort(), leg=`<div class="p3l">${used.map(c=>`<span><i style="background:${CATS.regime[c][1]}"></i>${esc(CATS.regime[c][0])}</span>`).join('')}</div>`;
    const ch=[]; for(let i=1;i<n;i++) if(cs[i] && cs[i-1] && cs[i]!==cs[i-1]) ch.push(`<b>${ys[i]}</b> ${esc(CATS.regime[cs[i]][0])}`);
    const first=cs.findIndex(Boolean), start=`<b>${ys[first]}</b> ${esc(CATS.regime[cs[first]][0])}`;
    return block('p3pol',`${T('reg')} · ${esc(nm(iso))}`, strip+leg+`<div class="sub2" style="margin:8px 0 2px">${T('chg')}</div><p class="p3p">${ch.length? [start,...ch].join('<br>') : start+'<br>'+T('nochg')}</p>`, T('rsrc')); }

  function defesa(iso){ const out=[], k=st.mode;
    const p=lastV(iso,'militar'); if(p) out.push([T('gpib'), nf(p[0],1)+'% '+T('pib')+yr(p[1])]);
    if(GM[iso]) out.push([T('gusd'), 'US$ '+cf(GM[iso][0]*1e6)+yr(GM[iso][1])]);
    if(TP[iso]) out.push([T('trop'), cf(TP[iso][0]*1e3)+yr(TP[iso][1])]);
    if(k!=='armas'){ const t=window.ARMB&&ARMB.t; if(t&&t.c&&t.c[iso]){ const yN=Math.max(t.y0+4,Math.min(t.yN,Math.round(st.year))), a=yN-4, i0=a-t.y0, i1=yN-t.y0, w=t.c.WLD;
        const av=s=>{ if(!s) return 0; let x=0; for(let i=i0;i<=i1;i++) x+=+s[i]||0; return x/5; };
        for(const [f,l] of [['x','ven'],['m','com']]){ const v=av(t.c[iso][f]), wv=w? av(w[f]) : 0; out.push([T(l), `${nf(v,v<10?1:0)} TIV · ${T('avg')} ${a}–${yN}${wv? ` · ${nf(v/wv*100,1)}% ${T('wld')}` : ''}`]); } }
      else need(['armasb']); }
    if(k!=='armind'){ const A=window.ARMI; if(A&&A.n){ const nn=A.n[iso], c=nn? nn[nn.length-1] : 0, e=(A.e&&A.e[iso])||[]; out.push([T('ind')+yr(A.yN), c? `${c}${e.length? ': '+e.map(x=>esc(x[0])).join(', ') : ''}` : T('none')]); } else need(['armind']); }
    let cf2=''; const c=typeof CONF!=='undefined' && CONF.c && CONF.c[iso];
    if(c && c.m12){ const tp=c.tipos||{}, parts=[['estatal','te'],['nao_estatal','tn'],['unilateral','tu']].filter(([q])=>tp[q]).map(([q,l])=>`${cnt(tp[q])} ${T(l)}`);
      const names=String(c.nome||'').split(/;\s*/).filter(Boolean);
      cf2=rows([[T('m12'), cnt(c.m12)+(parts.length? `<br><span class="p3y">${parts.join(' · ')}</span>` : '')]])+(names.length? `<p class="p3p">${names.map(esc).join('<br>')}</p>` : ''); }
    else cf2=`<p class="p3p">${T('noconf')}</p>`;
    if(!out.length && !c) return '';
    return block('p3def',`${T('def')} · ${esc(nm(iso))}`, rows(out)+`<div class="sub2" style="margin:8px 0 2px">${T('conf')}</div>`+cf2, T('dsrc')); }

  function transportes(iso){ const c=(typeof TR!=='undefined'&&TR.c&&TR.c[iso])||{}, out=[];
    const a=(k,l,f)=>{ if(c[k]) out.push([T(l), f(c[k][0])+yr(c[k][1])]); };
    a('lpi','lpi',v=>nf(v,1)); a('lpi_infra','lpii',v=>nf(v,1)); a('teu','teu',v=>nf(v,v<10?2:1)+' mi TEU'.replace(' mi',LI? ' M' : ' mi')); a('airpax','pax',v=>cf(v*1e6)); a('railkm','rail',v=>nf(v)+' km'); a('railcargo','railc',v=>cf(v*1e6)+' t-km');
    const h=window.XA&&XA.hid&&XA.hid.c&&XA.hid.c[iso]; if(h&&h[0]) out.push([T('hid'), cf(h[0]*1e6)+' t'+yr(h[1])]);
    let lists='';
    if(TR.ports&&TR.ports.length){ const ps=TR.ports.map((p,i)=>[p,i]).filter(([p])=>p[3]===iso), byc=ps.some(([p])=>(p[16]||0)+(p[17]||0)>0);
        if(byc) ps.sort((x,y)=>((y[0][16]||0)+(y[0][17]||0))-((x[0][16]||0)+(x[0][17]||0)));
        if(ps.length) lists+=`<div class="sub2" style="margin:8px 0 2px">${T(byc?'ports':'ports2')}</div><p class="p3p">${ps.slice(0,5).map(([p,i])=>`${esc(p[2])} · ${byc? nf((p[16]||0)+(p[17]||0),1)+' Mt · ' : ''}${cnt(p[4])} ${T('calls')} <span class="p3y">(${i+1}º ${T('wrank')})</span>`).join('<br>')}</p>`; }
    else need(['ports']);
    if(TR.air&&TR.air.length){ const as=TR.air.filter(p=>p[5]===iso&&p[6]).sort((x,y)=>y[6]-x[6]).slice(0,5);
        if(as.length) lists+=`<div class="sub2" style="margin:8px 0 2px">${T('air')}</div><p class="p3p">${as.map(p=>`${esc(p[4]||p[3])} (${esc(p[2])}) · ${nf(p[6],1)} ${T('paxm')}${p[8]? yr(p[8]) : ''}`).join('<br>')}</p>`; }
    else need(['air']);
    if(!out.length && !lists) return '';
    return block('p3tra',`${T('tra')} · ${esc(nm(iso))}`, rows(out)+lists, T('tsrc')); }

  function ambiente(iso){ const A=DATA.kf&&DATA.kf[iso]&&DATA.kf[iso].a; if(!A) return ''; const out=[[T('land'), km2(A)]];
    const f=lastV(iso,'floresta'), f0=NV(iso,'floresta',1990);
    if(f){ let t=km2(f[0]*A/100)+yr(f[1]); if(f0!=null && f[1]>1990){ const d=(f[0]-f0)*A/100; t+=`<br><span class="p3y">1990: ${km2(f0*A/100)} · ${d<0?'−':'+'}${km2(Math.abs(d))} (${d<0?'−':'+'}${nf(Math.abs(f0? (f[0]-f0)/f0*100 : 0),1)}%) ${T('since')} 1990</span>`; } out.push([T('flo'), t]); }
    const g=lastV(iso,'agri'); if(g) out.push([T('agr'), km2(g[0]*A/100)+yr(g[1])]);
    const p=lastV(iso,'protegida'); if(p) out.push([T('pro'), km2(p[0]*A/100)+yr(p[1])]);
    try{ const id=st.sel, gs=typeof absOf==='function'? absOf('gee', id, true) : null; if(gs && String(gs).includes(': ')){ const [l,v]=String(gs).split(': '); out.push([esc(l), esc(v)]); } }catch(e){}
    if(out.length<2) return '';
    return block('p3amb',`${T('amb')} · ${esc(nm(iso))}`, rows(out), T('asrc')); }

  function rios(iso){ if(!window.XA || !XA.rios || !XA.rios.length || !XA.rn || !XA.rn.length) return null; const mx={};
    for(const r of XA.rios){ const i=r[5]; if(i<0) continue; const n=XA.rn[i]; if(!n || !(n[6]||[]).includes(iso)) continue; if(!mx[i] || r[2]>mx[i]) mx[i]=r[2]; }
    const nmr=i=>XA.rn[i][LI]||XA.rn[i][1]||XA.rn[i][0], by={}; for(const i in mx){ const n=XA.rn[i][0]||nmr(i); if(!by[n] || mx[i]>mx[by[n]]) by[n]=i; }
    const ks=Object.values(by).sort((a,b)=>mx[b]-mx[a]); if(!ks.length) return {n:0,h:''};
    return {n:ks.length, h:block('p3rio',`${T('riv')} · ${esc(nm(iso))}`, `<p class="p3p">${ks.slice(0,10).map((i,j)=>`<b>${j+1}.</b> ${esc(nmr(i))} · ${nf(mx[i])} m³/s`).join('<br>')}</p><p class="p3y" style="margin:4px 0 0">${T('flow')}</p>`, T('rsrc2'))}; }
  function represas(iso){ if(!window.XA || !XA.rep || !XA.rep.length) return null; const ds=XA.rep.filter(d=>d[5]===iso).sort((a,b)=>b[8]-a[8]); if(!ds.length) return {n:0,h:''};
    const tot=ds.reduce((s,d)=>s+(d[8]||0),0);
    return {n:ds.length, tot, h:block('p3rep',`${T('dam')} · ${esc(nm(iso))}`, `<p class="p3y" style="margin:0 0 4px">${ds.length} ${T('damn')} · ${T('vol')} ${nf(tot,tot<10?1:0)} km³</p><p class="p3p">${ds.slice(0,10).map((d,j)=>`<b>${j+1}.</b> ${esc(d[2])}${d[4]? ' · '+esc(d[4]) : ''}${d[6]? ' · '+d[6] : ''} · ${nf(d[8],d[8]<10?1:0)} km³`).join('<br>')}</p>`, T('dsrc2'))}; }

  function visto(iso){ const V=window.XA&&XA.vis, I=XA&&XA.visI; if(!V||!V.m||!I) return null; const fr=s=>/^L/.test(s||'');
    const out=[], inn=[]; const me=V.m[iso]; if(me){ const a=me.split(','); V.d.forEach((d,j)=>{ if(d!==iso && fr(a[j])) out.push(d); }); }
    const j=I[iso]; if(j!=null) for(const p in V.m){ if(p===iso) continue; if(fr(V.m[p].split(',')[j])) inn.push(p); }
    if(!me && j==null) return null;
    const lst=a=>a.map(nm).sort((x,y)=>String(x).localeCompare(String(y))).map(esc).join(', ');
    let h=''; if(me) h+=`<div class="sub2" style="margin:0 0 2px">${T('vout').replace('{p}',esc(nm(iso)))} <b>${out.length}</b> ${T('pais')}</div><p class="p3p">${lst(out)}</p>`;
    if(j!=null) h+=`<div class="sub2" style="margin:8px 0 2px">${T('vin').replace('{p}',esc(nm(iso)))} <b>${inn.length}</b> ${T('pais')}</div><p class="p3p">${lst(inn)}</p>`;
    return {n:out.length, h:block('p3vis',`${T('vis')} · ${esc(nm(iso))}`, h, T('vsrc'))}; }

  const css=document.createElement('style'); css.textContent=`.p3b .p3r{border:0;padding:0;margin:0}.p3b .p3r>div{align-items:baseline}.p3y{color:var(--mute);font-size:11px;font-weight:400}
.p3b .p3p{font-size:13px;color:var(--ink2);line-height:1.5;margin:2px 0 0}.p3b .p3p b{color:var(--ink);font-weight:600}
.p3s{display:flex;height:16px;border-radius:4px;overflow:hidden;margin:4px 0 2px}.p3s i{flex:1 1 0;min-width:0;position:relative}
.p3a{display:flex;justify-content:space-between;font-size:10.5px;color:var(--mute)}.p3l{display:flex;flex-wrap:wrap;gap:4px 12px;margin:6px 0 0;font-size:12px;color:var(--ink2)}.p3l span{display:flex;align-items:center;gap:5px}.p3l i{width:11px;height:11px;border-radius:3px;flex:none}
.p3pob{font-size:12px;color:var(--ink2);line-height:1.4;margin:-2px 0 10px;padding:0 2px}`;
  document.head.appendChild(css);

  const p0=panel; panel=function(){ const r0=p0.apply(this,arguments); try{
      const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||st.esel) return r0; const k=st.mode, iso=q.iso;
      if(k==='pobreza' && iso==='BRA'){ const c=el.querySelector(':scope > .pobc'); if(c && !el.querySelector('.p3pob')){ const d=document.createElement('div'); d.className='p3pob'; d.textContent=T('pob'); c.insertAdjacentElement('afterend',d); } }
      if(!isC(q)) return r0;
      if(G('regime').includes(k)) put(el,'p3pol',politica(iso));
      else if(G('militar').includes(k)) put(el,'p3def',defesa(iso));
      else if(G('logist').includes(k)){ const h=transportes(iso); if(h){ el.querySelectorAll(':scope > .focus').forEach(f=>{ const n=f.nextElementSibling; if(n&&n.classList.contains('pfx')) n.remove(); f.remove(); }); put(el,'p3tra',h); } }
      else if(G('floresta').includes(k)) put(el,'p3amb',ambiente(iso));
      else if(k==='rios'||k==='represas'){ const o= k==='rios'? rios(iso) : represas(iso); if(o){ put(el, k==='rios'? 'p3rio' : 'p3rep', o.h); const b=el.querySelector(':scope > .big'); if(b && o.n && !b.dataset.p3){ b.dataset.p3=1; b.textContent=`${nf(o.n)} ${T(k==='rios'? 'rivn' : 'damn')}`; } } }
      else if((k==='etnia'||k==='cor') && typeof cultBlock==='function' && !el.querySelector('.p3c')){ const h=cultBlock(q); if(h){ const b=document.createElement('div'); b.className='p3c'; b.innerHTML=h; const at=el.querySelector(':scope > .corb')||el.querySelector(':scope > .wsh, :scope > .pos'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b); } }
      else if(k==='visto'){ const o=visto(iso); if(o){ put(el,'p3vis',o.h); let p=''; try{ p=localStorage.getItem('atl_pass')||''; }catch(e){} const b=el.querySelector(':scope > .big'); if(b && !p && !b.dataset.p3){ b.dataset.p3=1; b.textContent=`${nf(o.n)} ${T('pais')}`; } } else need(['vistos']); }
    }catch(e){ console.warn('p3b',e); } return r0; };
  try{ if(st.sel) panel(); }catch(e){}
})();
