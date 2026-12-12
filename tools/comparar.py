#!/usr/bin/env python3
"""Comparar dois países: página-ferramenta (/comparar, /compare), dados em cmp/<lg>.json,
e páginas prontas dos pares mais buscados (/comparar/<a>-x-<b>, /compare/<a>-vs-<b>).
Indicadores vêm de tools/mapas_<lg>.json; comércio entre os dois vem de d/tr_*.js e d/hs4_<lg>.js."""
import json, os, re, html, sys
sys.path.insert(0, os.path.dirname(__file__))
import paises as P, mapas as M
R = P.R; SITE = P.SITE; E = html.escape
GR = [('pes', ['popt', 'vida', 'mediana', 'fec', 'urb']), ('eco', ['pibtot', 'pib', 'cresc', 'infl', 'desemp', 'gini', 'pobreza']),
      ('est', ['trib', 'gsoc', 'divida', 'juros', 'democ']), ('soc', ['mort_inf', 'homic', 'internet', 'gasto_saude', 'gasto_educ']),
      ('amb', ['co2_pc', 'kwh']), ('tur', ['tur', 'turpc'])]
TITLE = {'tur'}
PAIRS = [('BRA','ARG'),('BRA','PRT'),('BRA','USA'),('BRA','MEX'),('BRA','CHN'),('BRA','CHL'),('BRA','COL'),('BRA','IND'),('BRA','ESP'),('BRA','ITA'),('BRA','CAN'),('BRA','AUS'),('BRA','RUS'),('BRA','ZAF'),('BRA','URY'),('BRA','PRY'),('BRA','DEU'),('BRA','FRA'),('BRA','JPN'),('BRA','GBR'),
  ('ARG','CHL'),('ARG','URY'),('USA','CHN'),('USA','CAN'),('USA','MEX'),('USA','RUS'),('USA','GBR'),('USA','JPN'),('USA','IND'),('CHN','IND'),('CHN','JPN'),('CHN','RUS'),('JPN','KOR'),('KOR','PRK'),('PRT','ESP'),('ESP','ITA'),('FRA','DEU'),('FRA','ITA'),('FRA','GBR'),('DEU','GBR'),
  ('DEU','ITA'),('NOR','SWE'),('SWE','DNK'),('CHE','AUT'),('NLD','BEL'),('IRL','GBR'),('AUS','NZL'),('CAN','AUS'),('ARE','SAU'),('ISR','IRN'),('TUR','GRC'),('RUS','UKR'),('POL','DEU'),('IND','PAK'),('IDN','MYS'),('VNM','THA'),('EGY','MAR'),('NGA','ZAF'),('MEX','COL'),('PER','COL')]
CFG = {
 'pt': dict(dir='comparar', sep='x', t='Comparar países', d='Compare dois países lado a lado: população, economia, impostos, gasto social, sociedade, energia, turismo e o comércio entre eles, com fonte e ano.',
   pt='{a} x {b}: comparação lado a lado', pd='{a} e {b} lado a lado: população, PIB, renda, inflação, impostos, gasto social, expectativa de vida, gasto militar, turismo e o comércio entre os dois, com fonte e ano.',
   ga='País A', gb='País B', ph='Digite um país', troca='Trocar', ind='Indicador', com='Comércio entre os dois', vende='{a} vende para {b}', compra='{b} vende para {a}', prod='Principais produtos', esc='Escolher o que comparar', filtro='Filtrar indicadores', ini='Voltar à seleção inicial', limpa='Limpar', fecha='Pronto', todos='marcar todos', nada='Nenhum indicador escolhido. Use "Escolher o que comparar".', semcom='Sem dado de comércio entre os dois.', ano='Bens, {y}. Fonte: CEPII BACI sobre dados da ONU.',
   escolha='Escolha dois países para comparar.', pop='Comparações populares', link='Copiar link desta comparação', ok='Link copiado', nota='O maior valor de cada linha aparece destacado; isso não quer dizer melhor ou pior. Cada número vem da fonte do mapa correspondente (clique no nome do indicador). Defesa: gasto militar do SIPRI e militares na ativa do IISS, ambos pelo Banco Mundial; ogivas nucleares são estimativa da Federation of American Scientists (2026); aeronaves, caças, frota naval, submarinos, porta-aviões e tanques são estimativas do Global Firepower (2026), sem detalhamento de fonte por país.', sem='—',
   G={'pes':'Pessoas','eco':'Economia','est':'Estado','soc':'Sociedade','amb':'Energia e clima','tur':'Turismo'}, pais='Ver a página de {n}', mapa='/mapa', hs='hs4_pt', bi='bi', mi='mi'),
 'en': dict(dir='compare', sep='vs', t='Compare countries', d='Compare two countries side by side: population, economy, taxes, social spending, society, energy, tourism and the trade between them, with source and year.',
   pt='{a} vs {b}: side-by-side comparison', pd='{a} and {b} side by side: population, GDP, income, inflation, taxes, social spending, life expectancy, military spending, tourism and the trade between them, with source and year.',
   ga='Country A', gb='Country B', ph='Type a country', troca='Swap', ind='Indicator', com='Trade between them', vende='{a} sells to {b}', compra='{a} buys from {b}', prod='Main products', esc='Choose what to compare', filtro='Filter indicators', ini='Back to the default selection', limpa='Clear', fecha='Done', todos='select all', nada='No indicator selected. Use "Choose what to compare".', semcom='No trade data between the two.', ano='Goods, {y}. Source: CEPII BACI based on UN data.',
   escolha='Choose two countries to compare.', pop='Popular comparisons', link='Copy link to this comparison', ok='Link copied', nota='The higher value in each row is highlighted; that does not mean better or worse. Every number comes from the source of the corresponding map (click the indicator name). Defense: military spending from SIPRI and active personnel from IISS, both via the World Bank; nuclear warheads are a Federation of American Scientists estimate (2026); aircraft, fighters, naval fleet, submarines, aircraft carriers and tanks are Global Firepower estimates (2026), without per-country sourcing.', sem='—',
   G={'pes':'People','eco':'Economy','est':'Government','soc':'Society','amb':'Energy and climate','tur':'Tourism'}, pais='See the {n} page', mapa='/map', hs='hs4_en', bi='bn', mi='m'),
 'es': dict(dir='es/comparar', sep='vs', t='Comparar países', d='Compare dos países lado a lado: población, economía, impuestos, gasto social, sociedad, energía, turismo y el comercio entre ellos, con fuente y año.',
   pt='{a} vs {b}: comparación lado a lado', pd='{a} y {b} lado a lado: población, PIB, ingreso, inflación, impuestos, gasto social, esperanza de vida, gasto militar, turismo y el comercio entre ambos, con fuente y año.',
   ga='País A', gb='País B', ph='Escriba un país', troca='Intercambiar', ind='Indicador', com='Comercio entre ambos', vende='{a} vende a {b}', compra='{b} vende a {a}', prod='Productos principales', esc='Elegir qué comparar', filtro='Filtrar indicadores', ini='Volver a la selección inicial', limpa='Limpiar', fecha='Listo', todos='marcar todos', nada='Ningún indicador elegido. Use "Elegir qué comparar".', semcom='Sin datos de comercio entre ambos.', ano='Bienes, {y}. Fuente: CEPII BACI sobre datos de la ONU.',
   escolha='Elija dos países para comparar.', pop='Comparaciones populares', link='Copiar el enlace de esta comparación', ok='Enlace copiado', nota='El valor más alto de cada fila aparece destacado; eso no significa mejor ni peor. Cada cifra viene de la fuente del mapa correspondiente (haga clic en el nombre del indicador). Defensa: gasto militar del SIPRI y militares en activo del IISS, ambos vía Banco Mundial; ojivas nucleares, estimación de la Federation of American Scientists (2026); aeronaves, cazas, flota naval, submarinos, portaaviones y tanques, estimaciones de Global Firepower (2026), sin fuente detallada por país.', sem='—',
   pais='Ver la página de {n}', hs='hs4_es', bi='mil mill.', mi='mill.', loc='es-ES'),
 'fr': dict(dir='fr/comparer', sep='vs', t='Comparer des pays', d="Comparez deux pays côte à côte : population, économie, impôts, dépenses sociales, société, énergie, tourisme et le commerce entre eux, avec source et année.",
   pt='{a} vs {b} : comparaison côte à côte', pd="{a} et {b} côte à côte : population, PIB, revenu, inflation, impôts, dépenses sociales, espérance de vie, dépenses militaires, tourisme et le commerce entre les deux, avec source et année.",
   ga='Pays A', gb='Pays B', ph='Tapez un pays', troca='Inverser', ind='Indicateur', com='Commerce entre les deux', vende='{a} vend à {b}', compra='{b} vend à {a}', prod='Principaux produits', esc='Choisir quoi comparer', filtro='Filtrer les indicateurs', ini='Revenir à la sélection initiale', limpa='Effacer', fecha='OK', todos='tout cocher', nada='Aucun indicateur choisi. Utilisez « Choisir quoi comparer ».', semcom='Pas de données de commerce entre les deux.', ano="Biens, {y}. Source : CEPII BACI d'après des données de l'ONU.",
   escolha='Choisissez deux pays à comparer.', pop='Comparaisons populaires', link='Copier le lien de cette comparaison', ok='Lien copié', nota="La valeur la plus élevée de chaque ligne est mise en évidence ; cela ne veut pas dire meilleure ou pire. Chaque chiffre vient de la source de la carte correspondante (cliquez sur le nom de l'indicateur). Défense : dépenses militaires du SIPRI et militaires d'active de l'IISS, via la Banque mondiale ; ogives nucléaires, estimation de la Federation of American Scientists (2026) ; aéronefs, chasseurs, flotte navale, sous-marins, porte-avions et chars, estimations de Global Firepower (2026), sans source détaillée par pays.", sem='—',
   pais='Voir la page de {n}', hs='hs4_fr', bi='Md', mi='M', loc='fr-FR'),
 'de': dict(dir='de/vergleichen', sep='vs', t='Länder vergleichen', d='Zwei Länder nebeneinander vergleichen: Bevölkerung, Wirtschaft, Steuern, Sozialausgaben, Gesellschaft, Energie, Tourismus und der Handel zwischen ihnen, mit Quelle und Jahr.',
   pt='{a} vs {b}: Vergleich nebeneinander', pd='{a} und {b} nebeneinander: Bevölkerung, BIP, Einkommen, Inflation, Steuern, Sozialausgaben, Lebenserwartung, Militärausgaben, Tourismus und der Handel zwischen beiden, mit Quelle und Jahr.',
   ga='Land A', gb='Land B', ph='Land eingeben', troca='Tauschen', ind='Indikator', com='Handel zwischen beiden', vende='{a} verkauft an {b}', compra='{b} verkauft an {a}', prod='Wichtigste Produkte', esc='Auswählen, was verglichen wird', filtro='Indikatoren filtern', ini='Zur Startauswahl', limpa='Leeren', fecha='Fertig', todos='alle markieren', nada='Kein Indikator ausgewählt. „Auswählen, was verglichen wird“ benutzen.', semcom='Keine Handelsdaten zwischen beiden.', ano='Waren, {y}. Quelle: CEPII BACI auf Basis von UN-Daten.',
   escolha='Zwei Länder zum Vergleichen wählen.', pop='Beliebte Vergleiche', link='Link zu diesem Vergleich kopieren', ok='Link kopiert', nota='Der höhere Wert jeder Zeile ist hervorgehoben; das heißt nicht besser oder schlechter. Jede Zahl stammt aus der Quelle der jeweiligen Karte (auf den Namen des Indikators klicken). Verteidigung: Militärausgaben vom SIPRI und aktive Soldaten vom IISS, beide über die Weltbank; Atomsprengköpfe: Schätzung der Federation of American Scientists (2026); Flugzeuge, Kampfflugzeuge, Flotte, U-Boote, Flugzeugträger und Panzer: Schätzungen von Global Firepower (2026), ohne Quellenangabe je Land.', sem='—',
   pais='Seite von {n} ansehen', hs='hs4_de', bi='Mrd.', mi='Mio.', loc='de-DE'),
 'it': dict(dir='it/confronta', sep='vs', t='Confronta paesi', d="Confronta due paesi fianco a fianco: popolazione, economia, tasse, spesa sociale, società, energia, turismo e il commercio tra loro, con fonte e anno.",
   pt='{a} vs {b}: confronto fianco a fianco', pd="{a} e {b} fianco a fianco: popolazione, PIL, reddito, inflazione, tasse, spesa sociale, speranza di vita, spesa militare, turismo e il commercio tra i due, con fonte e anno.",
   ga='Paese A', gb='Paese B', ph='Scrivi un paese', troca='Scambia', ind='Indicatore', com='Commercio tra i due', vende='{a} vende a {b}', compra='{b} vende a {a}', prod='Prodotti principali', esc='Scegli cosa confrontare', filtro='Filtra gli indicatori', ini='Torna alla selezione iniziale', limpa='Svuota', fecha='Fatto', todos='seleziona tutti', nada='Nessun indicatore scelto. Usa «Scegli cosa confrontare».', semcom='Nessun dato di commercio tra i due.', ano="Beni, {y}. Fonte: CEPII BACI su dati ONU.",
   escolha='Scegli due paesi da confrontare.', pop='Confronti popolari', link='Copia il link di questo confronto', ok='Link copiato', nota="Il valore più alto di ogni riga è evidenziato; non significa migliore o peggiore. Ogni cifra viene dalla fonte della mappa corrispondente (clicca sul nome dell'indicatore). Difesa: spesa militare dal SIPRI e militari in servizio dall'IISS, entrambi tramite Banca Mondiale; testate nucleari: stima della Federation of American Scientists (2026); aerei, caccia, flotta navale, sottomarini, portaerei e carri armati: stime di Global Firepower (2026), senza fonte dettagliata per paese.", sem='—',
   pais='Vedi la pagina di {n}', hs='hs4_it', bi='mld', mi='mln', loc='it-IT'),
}
def chunk(name):
    s = open(os.path.join(R, 'd', name + '.js'), encoding='utf-8').read(); return json.loads(s[s.index(',') + 1:s.rindex(')')])
def isos_tr():
    s = open(os.path.join(R, 'r.js'), encoding='utf-8').read(); return re.search(r"const ISOS='([^']+)'", s).group(1).split()
def money(lg, v):  # v em milhões de US$
    if v >= 1000: x = f'{v / 1000:,.1f}'; u = CFG[lg]['bi']
    else: x = f'{v:,.0f}'; u = CFG[lg]['mi']
    return f'US$ {loc(lg, x)} {u}'
def loc(lg, x):
    if lg in ('pt', 'es', 'de', 'it'): return x.replace(',', 'X').replace('.', ',').replace('X', '.')
    if lg == 'fr': return x.replace(',', '\u202f').replace('.', ',')
    return x
SKIP = {'paises', 'rel', 'pxexp', 'pximp', 'pxprod', 'pop', 'vacina'}
XK = ['gmil', 'tropas', 'aero', 'caca', 'navio', 'sub', 'porta', 'tanque', 'nuc']
DEF = [k for g, ks in GR for k in ks] + ['militar'] + XK
DEFX = {
 'pt': dict(g='Defesa', gmil=('Gasto militar em dólares', 'US$ por ano', 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD'),
            tropas=('Militares na ativa', 'mil pessoas', 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1'),
            nuc=('Ogivas nucleares (estimativa)', 'ogivas', 'https://fas.org/initiative/status-world-nuclear-forces/'),
            aero=('Aeronaves militares (estimativa)', 'aeronaves', 'https://www.globalfirepower.com/aircraft-total.php'), caca=('Caças (estimativa)', 'aviões', 'https://www.globalfirepower.com/aircraft-total-fighters.php'),
            navio=('Frota naval (estimativa)', 'embarcações', 'https://www.globalfirepower.com/navy-ships.php'), sub=('Submarinos (estimativa)', 'submarinos', 'https://www.globalfirepower.com/navy-submarines.php'),
            porta=('Porta-aviões (estimativa)', 'navios', 'https://www.globalfirepower.com/navy-aircraft-carriers.php'), tanque=('Tanques (estimativa)', 'tanques', 'https://www.globalfirepower.com/armor-tanks-total.php'), mil='mil'),
 'en': dict(g='Defense', gmil=('Military spending in dollars', 'US$ per year', 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD'),
            tropas=('Active military personnel', 'thousand people', 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1'),
            nuc=('Nuclear warheads (estimate)', 'warheads', 'https://fas.org/initiative/status-world-nuclear-forces/'),
            aero=('Military aircraft (estimate)', 'aircraft', 'https://www.globalfirepower.com/aircraft-total.php'), caca=('Fighter aircraft (estimate)', 'aircraft', 'https://www.globalfirepower.com/aircraft-total-fighters.php'),
            navio=('Naval fleet (estimate)', 'vessels', 'https://www.globalfirepower.com/navy-ships.php'), sub=('Submarines (estimate)', 'submarines', 'https://www.globalfirepower.com/navy-submarines.php'),
            porta=('Aircraft carriers (estimate)', 'ships', 'https://www.globalfirepower.com/navy-aircraft-carriers.php'), tanque=('Tanks (estimate)', 'tanks', 'https://www.globalfirepower.com/armor-tanks-total.php'), mil='thousand'),
 'es': dict(g='Defensa', gmil=('Gasto militar en dólares', 'US$ por año', 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD'), tropas=('Militares en activo', 'miles de personas', 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1'), nuc=('Ojivas nucleares (estimación)', 'ojivas', 'https://fas.org/initiative/status-world-nuclear-forces/'), aero=('Aeronaves militares (estimación)', 'aeronaves', 'https://www.globalfirepower.com/aircraft-total.php'), caca=('Cazas (estimación)', 'aviones', 'https://www.globalfirepower.com/aircraft-total-fighters.php'), navio=('Flota naval (estimación)', 'embarcaciones', 'https://www.globalfirepower.com/navy-ships.php'), sub=('Submarinos (estimación)', 'submarinos', 'https://www.globalfirepower.com/navy-submarines.php'), porta=('Portaaviones (estimación)', 'buques', 'https://www.globalfirepower.com/navy-aircraft-carriers.php'), tanque=('Tanques (estimación)', 'tanques', 'https://www.globalfirepower.com/armor-tanks-total.php'), mil='mil'),
 'fr': dict(g='Défense', gmil=('Dépenses militaires en dollars', 'US$ par an', 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD'), tropas=("Militaires d'active", 'milliers de personnes', 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1'), nuc=('Ogives nucléaires (estimation)', 'ogives', 'https://fas.org/initiative/status-world-nuclear-forces/'), aero=('Aéronefs militaires (estimation)', 'aéronefs', 'https://www.globalfirepower.com/aircraft-total.php'), caca=('Avions de chasse (estimation)', 'avions', 'https://www.globalfirepower.com/aircraft-total-fighters.php'), navio=('Flotte navale (estimation)', 'navires', 'https://www.globalfirepower.com/navy-ships.php'), sub=('Sous-marins (estimation)', 'sous-marins', 'https://www.globalfirepower.com/navy-submarines.php'), porta=('Porte-avions (estimation)', 'navires', 'https://www.globalfirepower.com/navy-aircraft-carriers.php'), tanque=('Chars (estimation)', 'chars', 'https://www.globalfirepower.com/armor-tanks-total.php'), mil='k'),
 'de': dict(g='Verteidigung', gmil=('Militärausgaben in Dollar', 'US$ pro Jahr', 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD'), tropas=('Aktive Soldaten', 'Tausend Personen', 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1'), nuc=('Atomsprengköpfe (Schätzung)', 'Sprengköpfe', 'https://fas.org/initiative/status-world-nuclear-forces/'), aero=('Militärflugzeuge (Schätzung)', 'Flugzeuge', 'https://www.globalfirepower.com/aircraft-total.php'), caca=('Kampfflugzeuge (Schätzung)', 'Flugzeuge', 'https://www.globalfirepower.com/aircraft-total-fighters.php'), navio=('Marineflotte (Schätzung)', 'Schiffe', 'https://www.globalfirepower.com/navy-ships.php'), sub=('U-Boote (Schätzung)', 'U-Boote', 'https://www.globalfirepower.com/navy-submarines.php'), porta=('Flugzeugträger (Schätzung)', 'Schiffe', 'https://www.globalfirepower.com/navy-aircraft-carriers.php'), tanque=('Panzer (Schätzung)', 'Panzer', 'https://www.globalfirepower.com/armor-tanks-total.php'), mil='Tsd.'),
 'it': dict(g='Difesa', gmil=('Spesa militare in dollari', 'US$ all’anno', 'https://data.worldbank.org/indicator/MS.MIL.XPND.CD'), tropas=('Militari in servizio', 'migliaia di persone', 'https://data.worldbank.org/indicator/MS.MIL.TOTL.P1'), nuc=('Testate nucleari (stima)', 'testate', 'https://fas.org/initiative/status-world-nuclear-forces/'), aero=('Aerei militari (stima)', 'aerei', 'https://www.globalfirepower.com/aircraft-total.php'), caca=('Caccia (stima)', 'aerei', 'https://www.globalfirepower.com/aircraft-total-fighters.php'), navio=('Flotta navale (stima)', 'navi', 'https://www.globalfirepower.com/navy-ships.php'), sub=('Sottomarini (stima)', 'sottomarini', 'https://www.globalfirepower.com/navy-submarines.php'), porta=('Portaerei (stima)', 'navi', 'https://www.globalfirepower.com/navy-aircraft-carriers.php'), tanque=('Carri armati (stima)', 'carri', 'https://www.globalfirepower.com/armor-tanks-total.php'), mil='mila'),
}
def num(lg, v):
    return loc(lg, f'{v:,.0f}')
def defesa(lg, mil, ind, val, CS):
    X = DEFX[lg]; F = json.load(open(os.path.join(R, 'tools', 'defesa.json'), encoding='utf-8'))
    if mil: ind.append(mil[0]); [val.setdefault(i, {}).__setitem__('militar', v) for i, v in mil[1].items()]
    for k in XK:
        rows = sorted([(i, v, y) for i, (v, y) in F[k].items() if i in CS], key=lambda r: -r[1])
        ys = [y for _, _, y in rows]; my = max(set(ys), key=ys.count)
        lab, unit, url = X[k]
        ind.append([k, lab, X['g'], unit, str(my), url, len(rows), 1])
        for n, (i, v, y) in enumerate(rows):
            f = money(lg, v) if k == 'gmil' else (num(lg, v) + ' ' + X['mil'] if k == 'tropas' else num(lg, v))
            if y != my: f += f' ({y})'
            val.setdefault(i, {})[k] = [v, f, n + 1]
def data(lg):
    G = M.index(lg); CS = M.cslugs()[lg]
    D = json.load(open(os.path.join(R, 'tools', f'paises_{lg}.json'), encoding='utf-8'))
    names = {iso: (v.get('tur') or {}).get('name') for iso, v in D.items()}
    ind = []; val = {}; mil = None
    for g, gsl, ms in G:
        for m, s in ms:
            k = m['k']
            if k in SKIP or m.get('type') == 'cat' or len(m['rows']) < 10: continue
            lab = m['label'] if (k in DEF and k not in TITLE) else m['title']
            n = len(m['rows'])
            row = [k, lab, DEFX[lg]['g'] if k == 'militar' else g, m.get('unit') or '', str(m.get('dy') or ''), M.url(lg, gsl, s), n, 1 if k in DEF else 0]
            vv = {r[0]: [r[2], r[3], i + 1] for i, r in enumerate(m['rows'])}
            if k == 'militar': mil = (row, vv); continue
            ind.append(row)
            for i, v in vv.items(): val.setdefault(i, {})[k] = v
        if mil: defesa(lg, mil, ind, val, CS); mil = False
    cs = sorted([[iso, names[iso], CS[iso]] for iso in CS if names.get(iso)], key=lambda x: P.unicodedata.normalize('NFKD', x[1]).encode('ascii', 'ignore').decode().lower())
    return {'c': cs, 'i': ind, 'v': val, 'tr': isos_tr()}
def trade(lg, a, b, TR, HS):
    I = TR['tr']
    if a not in I: return None
    d = chunk('tr_' + str(I.index(a) // 5)).get(a)
    if not d: return None
    for p in d.get('p') or []:
        if p[0] == b:
            x, m = p[1], p[2]
            return dict(y=d.get('y'), x=x[0], m=m[0], xp=[(HS.get(h, h), v) for h, v in (x[2] or [])[:5]], mp=[(HS.get(h, h), v) for h, v in (m[2] or [])[:5]])
    return dict(y=d.get('y'), x=0, m=0, xp=[], mp=[])
def table(lg, DT, a, b):
    c = CFG[lg]; nm = {x[0]: x[1] for x in DT['c']}; out = ''; g0 = None
    for k, lab, gk, unit, yr, url, n, df in DT['i']:
        if not df: continue
        va = DT['v'].get(a, {}).get(k); vb = DT['v'].get(b, {}).get(k)
        if not va and not vb: continue
        if k == 'nuc': va = va or [0, '0', 0]; vb = vb or [0, '0', 0]
        if gk != g0: out += f'<tr class="gh"><th colspan="3">{E(gk)}</th></tr>'; g0 = gk
        mx = max(abs(va[0]) if va else 0, abs(vb[0]) if vb else 0) or 1
        def cell(v, o):
            if not v: return f'<td class="v">{c["sem"]}</td>'
            hi = ' hi' if o and v[0] > o[0] else ''
            w = max(2, round(abs(v[0]) / mx * 100))
            return f'<td class="v{hi}"><b>{E(v[1])}</b><i style="width:{w}%"></i><small>{(str(v[2]) + "º / " + str(n)) if v[2] else ""}</small></td>'
        out += f'<tr><td class="k"><a href="{url}">{E(lab)}</a><small>{E(unit)}{" · " + E(yr) if yr else ""}</small></td>{cell(va, vb)}{cell(vb, va)}</tr>'
    return f'<table class="cmp"><thead><tr><th>{E(c["ind"])}</th><th>{E(nm.get(a, a))}</th><th>{E(nm.get(b, b))}</th></tr></thead><tbody>{out}</tbody></table>'
def tradehtml(lg, DT, a, b, T):
    c = CFG[lg]; nm = {x[0]: x[1] for x in DT['c']}
    if not T or (not T['x'] and not T['m']): return f'<h2>{E(c["com"])}</h2><p class="note">{E(c["semcom"])}</p>'
    def lst(L): return '<ol>' + ''.join(f'<li>{E(n)} <span class="note">{E(money(lg, v))}</span></li>' for n, v in L) + '</ol>'
    return (f'<h2>{E(c["com"])}</h2><div class="tg"><div class="box"><h3>{E(c["vende"].format(a=nm[a], b=nm[b]))}</h3><p class="big">{E(money(lg, T["x"]))}</p><small>{E(c["prod"])}</small>{lst(T["xp"])}</div>'
            f'<div class="box"><h3>{E(c["compra"].format(a=nm[a], b=nm[b]))}</h3><p class="big">{E(money(lg, T["m"]))}</p><small>{E(c["prod"])}</small>{lst(T["mp"])}</div></div><p class="note">{E(c["ano"].format(y=T["y"]))}</p>')
CSS2 = """.esc{border-color:var(--gold)!important;color:var(--gold)!important}.esc.on{background:rgba(227,195,90,.12)!important}
.selp{border:1px solid var(--line);border-radius:12px;padding:12px;margin:0 0 16px;background:#16130f}.selh{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.selh input{flex:1 1 200px;font:inherit;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,240,210,.3);background:#0f0d0a;color:var(--ink)}
.selh button,.chip,.all{font:inherit;font-size:13.5px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer}.selh .ok{border-color:var(--gold);color:var(--gold)}
.sg h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);margin:12px 0 6px}.sg h3 .all{font-size:12px;padding:2px 8px;margin-left:6px;text-transform:none;letter-spacing:0;color:var(--mute)}.chip{margin:0 6px 6px 0}.chip.on{background:rgba(227,195,90,.16);border-color:var(--gold);color:var(--gold)}
.pick{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:end;margin:18px 0}.pick label{display:block;font-size:13px;color:var(--mute);margin-bottom:4px}
.pick input{width:100%;font:inherit;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,240,210,.3);background:#0f0d0a;color:var(--ink)}.pick input:focus{outline:none;border-color:var(--gold)}
.pick button{font:inherit;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer}.sw{position:relative}.dd{position:absolute;left:0;right:0;top:100%;z-index:5;background:#1c1914;border:1px solid var(--line);border-radius:10px;display:none;max-height:260px;overflow:auto}
.dd a{display:block;padding:8px 12px;color:var(--ink);text-decoration:none}.dd a:hover{background:rgba(227,195,90,.1)}
table.cmp{width:100%;border-collapse:collapse;table-layout:fixed}table.cmp th,table.cmp td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}table.cmp thead th{font-size:15px;color:var(--gold)}table.cmp th:first-child{width:38%}
table.cmp tr.gh th{padding-top:20px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}td.k a{color:var(--ink);text-decoration:none;border-bottom:1px dotted var(--mute)}td.k small,td.v small{display:block;color:var(--mute);font-size:12px}
td.v b{display:block;font-variant-numeric:tabular-nums}td.v i{display:block;height:5px;border-radius:3px;background:rgba(255,240,210,.25);margin:4px 0 2px}td.v.hi b{color:var(--gold)}td.v.hi i{background:var(--gold)}
.tg{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}.big{font-size:24px;font-weight:700;margin:2px 0 8px;color:var(--gold)}.tg ol{padding-left:20px;margin:6px 0 0;font-size:14.5px}
.acts{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.acts a,.acts button{font:inherit;font-size:14px;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:none;color:var(--ink);text-decoration:none;cursor:pointer}
@media(max-width:640px){.pick{grid-template-columns:1fr}table.cmp th:first-child{width:34%}td.v b{font-size:14px}}"""
JS = r"""<script>
const L=%(L)s, DT_URL='/cmp/%(lg)s.json';let DT=null,HS=null;const N=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const $=id=>document.getElementById(id);const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
let A=null,B=null,SEL=null,DEFK=[];
function money(v){let x,u;if(v>=1000){x=(v/1000).toFixed(1);u=L.bi}else{x=Math.round(v)+'';u=L.mi}x=Number(x).toLocaleString(L.loc,{maximumFractionDigits:1});return 'US$ '+x+' '+u}
function bySlug(s){return DT.c.find(x=>x[2]===s)}
function dd(inp,box,set){inp.addEventListener('input',()=>{const v=N(inp.value.trim());if(!v){box.style.display='none';return}const a=DT.c.filter(x=>N(x[1]).includes(v)).sort((x,y)=>(N(x[1]).startsWith(v)?0:1)-(N(y[1]).startsWith(v)?0:1)).slice(0,8);
 box.innerHTML=a.map(x=>'<a href="#" data-i="'+x[0]+'">'+esc(x[1])+'</a>').join('');box.style.display=a.length?'block':'none';box.querySelectorAll('a').forEach(e=>e.onclick=ev=>{ev.preventDefault();set(DT.c.find(x=>x[0]===e.dataset.i));box.style.display='none'})});}
function cell(v,o,mx,n){if(!v)return '<td class="v">—</td>';const hi=o&&v[0]>o[0]?' hi':'';const w=Math.max(2,Math.round(Math.abs(v[0])/mx*100));return '<td class="v'+hi+'"><b>'+esc(v[1])+'</b><i style="width:'+w+'%%"></i><small>'+(v[2]?v[2]+'º / '+n:'')+'</small></td>'}
function render(){if(!A||!B){$('out').innerHTML='<p class="note">'+L.escolha+'</p>';return}
 const cur=DT.i.filter(x=>SEL.has(x[0])).map(x=>x[0]),same=cur.length===DEFK.length&&cur.every(k=>DEFK.includes(k));const url=L.dir+'?a='+A[2]+'&b='+B[2]+(same?'':'&i='+cur.join('.'));history.replaceState(null,'',url);document.title=L.pt.replace('{a}',A[1]).replace('{b}',B[1])+' · '+L.nome;
 let h='<table class="cmp"><thead><tr><th>'+L.ind+'</th><th>'+esc(A[1])+'</th><th>'+esc(B[1])+'</th></tr></thead><tbody>',g0=null;
 let nr=0;for(const [k,lab,gk,unit,yr,u,n] of DT.i){if(!SEL.has(k))continue;let va=(DT.v[A[0]]||{})[k],vb=(DT.v[B[0]]||{})[k];if(!va&&!vb)continue;if(k==='nuc'){va=va||[0,'0',0];vb=vb||[0,'0',0]}nr++;if(gk!==g0){h+='<tr class="gh"><th colspan="3">'+esc(gk)+'</th></tr>';g0=gk}
  const mx=Math.max(va?Math.abs(va[0]):0,vb?Math.abs(vb[0]):0)||1;h+='<tr><td class="k"><a href="'+u+'">'+esc(lab)+'</a><small>'+esc(unit)+(yr?' · '+esc(yr):'')+'</small></td>'+cell(va,vb,mx,n)+cell(vb,va,mx,n)+'</tr>'}if(!nr)h+='<tr><td colspan="3" class="note">'+L.nada+'</td></tr>';
 h+='</tbody></table><div class="acts"><a href="/'+L.cdir+'/'+A[2]+'">'+L.pais.replace('{n}',esc(A[1]))+'</a><a href="/'+L.cdir+'/'+B[2]+'">'+L.pais.replace('{n}',esc(B[1]))+'</a><button id="cp">'+L.link+'</button></div><div id="trd"></div><p class="note">'+L.nota+'</p>';
 $('out').innerHTML=h;$('cp').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(location.href);$('cp').textContent=L.ok};trade()}
function trade(){const i=DT.tr.indexOf(A[0]);if(i<0){$('trd').innerHTML='';return}const k='tr_'+Math.floor(i/5);
 const go=()=>{const d=(window.__TR||{})[A[0]];let p=d&&(d.p||[]).find(x=>x[0]===B[0]);if(!d||!p||(!p[1][0]&&!p[2][0])){$('trd').innerHTML='<h2>'+L.com+'</h2><p class="note">'+L.semcom+'</p>';return}
  const lst=a=>'<ol>'+(a||[]).slice(0,5).map(([h,v])=>'<li>'+esc((HS&&HS[h])||h)+' <span class="note">'+money(v)+'</span></li>').join('')+'</ol>';
  $('trd').innerHTML='<h2>'+L.com+'</h2><div class="tg"><div class="box"><h3>'+esc(L.vende.replace('{a}',A[1]).replace('{b}',B[1]))+'</h3><p class="big">'+money(p[1][0])+'</p><small>'+L.prod+'</small>'+lst(p[1][2])+'</div><div class="box"><h3>'+esc(L.compra.replace('{a}',A[1]).replace('{b}',B[1]))+'</h3><p class="big">'+money(p[2][0])+'</p><small>'+L.prod+'</small>'+lst(p[2][2])+'</div></div><p class="note">'+L.ano.replace('{y}',d.y)+'</p>'};
 const need=[];if(!(window.__TR||{})[A[0]])need.push('/d/'+k+'.js');if(!HS)need.push('/d/'+L.hs+'.js');if(!need.length){go();return}let n=need.length;need.forEach(s=>{const e=document.createElement('script');e.src=s;e.onload=()=>{if(--n===0)go()};document.head.appendChild(e)})}
function picker(){const btn=$('esc'),pn=$('sel');const lab=()=>{btn.textContent=L.esc+' ('+SEL.size+')'};
 const draw=()=>{const f=N($('sf').value.trim());let h='',g0=null,gi=[];const fl=DT.i.filter(x=>!f||N(x[1]+' '+x[2]).includes(f));
  const grp={};fl.forEach(x=>(grp[x[2]]=grp[x[2]]||[]).push(x));
  for(const g in grp){h+='<div class="sg"><h3>'+esc(g)+' <button class="all" data-g="'+esc(g)+'">'+L.todos+'</button></h3>'+grp[g].map(x=>'<button class="chip'+(SEL.has(x[0])?' on':'')+'" data-k="'+x[0]+'" aria-pressed="'+SEL.has(x[0])+'">'+esc(x[1])+'</button>').join('')+'</div>'}
  $('sl').innerHTML=h;$('sl').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{const k=b.dataset.k;SEL.has(k)?SEL.delete(k):SEL.add(k);b.classList.toggle('on');b.setAttribute('aria-pressed',SEL.has(k));lab();render()});
  $('sl').querySelectorAll('.all').forEach(b=>b.onclick=()=>{grp[b.dataset.g].forEach(x=>SEL.add(x[0]));draw();lab();render()})};
 btn.onclick=()=>{pn.hidden=!pn.hidden;btn.classList.toggle('on',!pn.hidden);if(!pn.hidden)draw()};
 $('sf').oninput=draw;$('sini').onclick=()=>{SEL=new Set(DEFK);draw();lab();render()};$('slim').onclick=()=>{SEL=new Set();draw();lab();render()};$('sok').onclick=()=>{pn.hidden=true;btn.classList.remove('on')};lab()}
window.ATLAS_CHUNK=(n,d)=>{if(n.slice(0,3)==='tr_'){window.__TR=Object.assign(window.__TR||{},d)}else if(n.slice(0,3)==='hs4'){HS=d}};
fetch(DT_URL).then(r=>r.json()).then(d=>{DT=d;const q=new URLSearchParams(location.search);DEFK=DT.i.filter(x=>x[7]).map(x=>x[0]);const qi=q.get('i');SEL=new Set(qi!==null?qi.split('.').filter(k=>DT.i.some(x=>x[0]===k)):DEFK);picker();A=bySlug(q.get('a')||L.da)||null;B=bySlug(q.get('b')||L.db)||null;
 $('ia').value=A?A[1]:'';$('ib').value=B?B[1]:'';dd($('ia'),$('da'),x=>{A=x;$('ia').value=x[1];render()});dd($('ib'),$('db'),x=>{B=x;$('ib').value=x[1];render()});
 $('sw').onclick=()=>{[A,B]=[B,A];$('ia').value=A?A[1]:'';$('ib').value=B?B[1]:'';render()};if(L.static&&A&&B&&qi===null){trade();return}render()});
document.addEventListener('click',e=>{if(!e.target.closest('.sw')){$('da').style.display='none';$('db').style.display='none'}});
</script>"""
def page(lg, DT, a=None, b=None, TRD=None, HS=None):
    c = CFG[lg]; pc = P.CFG[lg]; nm = {x[0]: x[1] for x in DT['c']}; sl = {x[0]: x[2] for x in DT['c']}
    SLO = {o: {x[0]: x[2] for x in DATA[o]['c']} for o in DATA if o != lg}
    if a:
        path = f"/{c['dir']}/{sl[a]}-{c['sep']}-{sl[b]}"; opath = {o: f"/{CFG[o]['dir']}/{SLO[o][a]}-{CFG[o]['sep']}-{SLO[o][b]}" for o in SLO if a in SLO[o] and b in SLO[o]}
        title = c['pt'].format(a=nm[a], b=nm[b]); desc = c['pd'].format(a=nm[a], b=nm[b])
    else:
        path = '/' + c['dir']; opath = {o: '/' + CFG[o]['dir'] for o in SLO}; title = c['t']; desc = c['d']
    L = dict(c); L.update(nome=pc['nome'], cdir=pc['dir'], loc=c.get('loc') or ('pt-BR' if lg == 'pt' else 'en-US'), static=bool(a), da=sl.get(a, ''), db=sl.get(b, ''), dir='/' + c['dir'])
    L['pt'] = c['pt']
    b0 = f'<p class="crumb"><a href="{pc["home"]}">{E(pc["nome"])}</a> › ' + (f'<a href="/{c["dir"]}">{E(c["t"])}</a> › {E(nm[a])} {c["sep"]} {E(nm[b])}' if a else E(c['t'])) + '</p>'
    b0 += f'<h1>{E(title if a else c["t"])}</h1><p class="lead">{E(desc)}</p>'
    b0 += f'<div class="pick"><div class="sw"><label for="ia">{E(c["ga"])}</label><input id="ia" placeholder="{E(c["ph"])}" autocomplete="off"><div class="dd" id="da"></div></div><button id="sw" aria-label="{E(c["troca"])}">⇄</button><div class="sw"><label for="ib">{E(c["gb"])}</label><input id="ib" placeholder="{E(c["ph"])}" autocomplete="off"><div class="dd" id="db"></div></div></div>'
    b0 += f'<div class="acts"><button id="esc" class="esc">{E(c["esc"])}</button></div><div id="sel" class="selp" hidden><div class="selh"><input id="sf" placeholder="{E(c["filtro"])}" autocomplete="off"><button id="sini">{E(c["ini"])}</button><button id="slim">{E(c["limpa"])}</button><button id="sok" class="ok">{E(c["fecha"])}</button></div><div id="sl"></div></div>'
    if a:
        T = trade(lg, a, b, DT, HS)
        b0 += f'<div id="out">{table(lg, DT, a, b)}<div class="acts"><a href="/{pc["dir"]}/{sl[a]}">{E(c["pais"].format(n=nm[a]))}</a><a href="/{pc["dir"]}/{sl[b]}">{E(c["pais"].format(n=nm[b]))}</a></div><div id="trd">{tradehtml(lg, DT, a, b, T)}</div><p class="note">{E(c["nota"])}</p></div>'
    else:
        b0 += '<div id="out"></div>'
    b0 += f'<h2>{E(c["pop"])}</h2><ul class="cols">' + ''.join(f'<li><a href="/{c["dir"]}/{sl[x]}-{c["sep"]}-{sl[y]}">{E(nm[x])} {c["sep"]} {E(nm[y])}</a></li>' for x, y in PAIRS if x in sl and y in sl) + '</ul>'
    js = JS % {'L': json.dumps(L, ensure_ascii=False), 'lg': lg}
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": title, "description": desc, "url": SITE + path, "inLanguage": pc['lang']}
    h = P.shell(lg, path, opath, title, desc, b0, ld).replace('</style>', CSS2 + '</style>', 1).replace('</body>', js + '</body>', 1)
    return path, h
DATA = {}
def build():
    for lg in P.LANGS(): DATA[lg] = data(lg)
    os.makedirs(os.path.join(R, 'cmp'), exist_ok=True); n = 0
    for lg in DATA:
        c = CFG[lg]; DT = DATA[lg]
        json.dump(DT, open(os.path.join(R, 'cmp', lg + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        HS = chunk(c['hs'])
        os.makedirs(os.path.dirname(os.path.join(R, c['dir'])) or R, exist_ok=True)
        path, h = page(lg, DT); open(os.path.join(R, c['dir'] + '.html'), 'w', encoding='utf-8').write(h)
        os.makedirs(os.path.join(R, c['dir']), exist_ok=True)
        for a, b in PAIRS:
            if a not in {x[0] for x in DT['c']} or b not in {x[0] for x in DT['c']}: continue
            path, h = page(lg, DT, a, b, None, HS); open(os.path.join(R, path.lstrip('/') + '.html'), 'w', encoding='utf-8').write(h); n += 1
    return n
if __name__ == '__main__':
    print('pares', build())
