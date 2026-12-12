#!/usr/bin/env python3
"""Gera uma página estática por país (pt em /paises/<slug>, en em /countries/<slug>) e os índices,
a partir de tools/paises_pt.json e tools/paises_en.json (extraídos das fichas do próprio site)."""
import json, os, re, html, unicodedata, datetime
R = os.path.join(os.path.dirname(__file__), '..')
SITE = 'https://atlasoftheworld.org'
E = html.escape
CT = os.environ.get('ATLAS_CONTATO', '').strip()
ISSUES = 'https://github.com/vitorcasagrande30/atlas-do-mundo/issues'
def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
CFG = {
 'pt': dict(lang='pt-BR', dir='paises', nome='Atlas do Mundo', home='/pt', murl='/mapa', idx='Países', idxt='Todos os países em números', idxd='Ficha de cada país do mundo com população, economia, impostos, comércio e turismo, sempre com fonte e ano.',
   t='{n} em números', d='{n}: população, PIB, inflação, impostos, comércio exterior e turismo, com a fonte e o ano de cada dado.',
   ess='Dados essenciais', nb='Números básicos', est='O Estado em números', com='Comércio exterior', parc='Maiores parceiros comerciais', exp='O que mais vende', imp='O que mais compra',
   tur='Turismo', arr='Chegadas de turistas internacionais', dest='Destinos conhecidos', mapa='Ver {n} no mapa interativo', fontes='Cada número vem da fonte indicada no mapa correspondente; veja <a href="/fontes">Fontes e metodologia</a>.',
   ind='Indicador', val='Valor', ano='Ano', cmpt='Comparar {n} com', cdir2='comparar', csep='x', rk='Posição nos mapas do Atlas', pos='Posição', resumo='Em resumo', pags={'mapas':'Mapas','paises':'Países','comparar':'Comparar','sobre':'Sobre'}, rod='Projeto independente e sem fins comerciais. Dados de fontes oficiais e acadêmicas, citadas em cada mapa.',
   abrir='Abrir o mapa', lead='{n} tem {pop} habitantes ({popy})', pib=', PIB de {v} ({y})', ppc=' e renda média de {v} por pessoa em poder de compra ({y})', and_=' e ',
   other='countries', otherl='English', vende='vende', compra='compra'),
 'en': dict(lang='en', dir='countries', nome='Atlas of the World', home='/en', murl='/map', idx='Countries', idxt='Every country in numbers', idxd='A profile of every country with population, economy, taxes, trade and tourism, always with source and year.',
   t='{n} in numbers', d='{n}: population, GDP, inflation, taxes, trade and tourism, with the source and year of every figure.',
   ess='Key facts', nb='Basic numbers', est='Government in numbers', com='Foreign trade', parc='Largest trading partners', exp='Top exports', imp='Top imports',
   tur='Tourism', arr='International tourist arrivals', dest='Well-known destinations', mapa='See {n} on the interactive map', fontes='Every number comes from the source shown on the corresponding map; see <a href="/sources">Sources and methodology</a>.',
   ind='Indicator', val='Value', ano='Year', cmpt='Compare {n} with', cdir2='compare', csep='vs', rk='Rank in the Atlas maps', pos='Rank', resumo='In short', pags={'maps':'Maps','countries':'Countries','compare':'Compare','about':'About'}, rod='Independent, non-commercial project. Data from official and academic sources, cited on every map.',
   abrir='Open the map', lead='{n} has a population of {pop} ({popy})', pib=', a GDP of {v} ({y})', ppc=' and an average income of {v} per person in purchasing power ({y})', and_=' and ',
   other='paises', otherl='Português', vende='sells', compra='buys'),
 'es': dict(lang='es', dir='es/paises', nome='Atlas del Mundo', home='/es', murl='/mapa-es', idx='Países', idxt='Todos los países en cifras', idxd='Ficha de cada país del mundo con población, economía, impuestos, comercio y turismo, siempre con fuente y año.',
   t='{n} en cifras', d='{n}: población, PIB, inflación, impuestos, comercio exterior y turismo, con la fuente y el año de cada dato.',
   ess='Datos esenciales', nb='Cifras básicas', est='El Estado en cifras', com='Comercio exterior', parc='Mayores socios comerciales', exp='Lo que más vende', imp='Lo que más compra',
   tur='Turismo', arr='Llegadas de turistas internacionales', dest='Destinos conocidos', mapa='Ver {n} en el mapa interactivo', fontes='Cada cifra viene de la fuente indicada en el mapa correspondiente; vea <a href="/es/fuentes">Fuentes y metodología</a>.',
   ind='Indicador', val='Valor', ano='Año', cmpt='Comparar {n} con', cdir2='es/comparar', csep='vs', rk='Posición en los mapas del Atlas', pos='Posición', resumo='En resumen', pags={'es/mapas':'Mapas','es/paises':'Países','es/comparar':'Comparar','es/acerca':'Acerca de'}, rod='Proyecto independiente y sin fines comerciales. Datos de fuentes oficiales y académicas, citadas en cada mapa.',
   abrir='Abrir el mapa', lead='{n} tiene {pop} habitantes ({popy})', pib=', un PIB de {v} ({y})', ppc=' y un ingreso medio de {v} por persona en poder de compra ({y})', and_=' y ', vende='vende', compra='compra', fontesp='/es/fuentes'),
 'fr': dict(lang='fr', dir='fr/pays', nome="Atlas du Monde", home='/fr', murl='/carte', idx='Pays', idxt='Tous les pays en chiffres', idxd="La fiche de chaque pays du monde : population, économie, impôts, commerce et tourisme, toujours avec la source et l'année.",
   t='{n} en chiffres', d="{n} : population, PIB, inflation, impôts, commerce extérieur et tourisme, avec la source et l'année de chaque donnée.",
   ess='Données essentielles', nb='Chiffres de base', est="L'État en chiffres", com='Commerce extérieur', parc='Principaux partenaires commerciaux', exp='Ce qu’il vend le plus', imp='Ce qu’il achète le plus',
   tur='Tourisme', arr='Arrivées de touristes internationaux', dest='Destinations connues', mapa='Voir {n} sur la carte interactive', fontes='Chaque chiffre vient de la source indiquée sur la carte correspondante ; voir <a href="/fr/sources">Sources et méthodologie</a>.',
   ind='Indicateur', val='Valeur', ano='Année', cmpt='Comparer {n} avec', cdir2='fr/comparer', csep='vs', rk="Rang dans les cartes de l'Atlas", pos='Rang', resumo='En bref', pags={'fr/cartes':'Cartes','fr/pays':'Pays','fr/comparer':'Comparer','fr/a-propos':'À propos'}, rod='Projet indépendant et sans but commercial. Données de sources officielles et académiques, citées sur chaque carte.',
   abrir='Ouvrir la carte', lead='{n} : {pop} habitants ({popy})', pib=', PIB de {v} ({y})', ppc=" et revenu moyen de {v} par personne en parité de pouvoir d'achat ({y})", and_=' et ', vende='vend', compra='achète', fontesp='/fr/sources'),
 'de': dict(lang='de', dir='de/laender', nome='Atlas der Welt', home='/de', murl='/karte', idx='Länder', idxt='Alle Länder in Zahlen', idxd='Steckbrief jedes Landes der Welt mit Bevölkerung, Wirtschaft, Steuern, Handel und Tourismus, immer mit Quelle und Jahr.',
   t='{n} in Zahlen', d='{n}: Bevölkerung, BIP, Inflation, Steuern, Außenhandel und Tourismus, mit Quelle und Jahr jeder Angabe.',
   ess='Wichtigste Daten', nb='Grundzahlen', est='Der Staat in Zahlen', com='Außenhandel', parc='Größte Handelspartner', exp='Wichtigste Exporte', imp='Wichtigste Importe',
   tur='Tourismus', arr='Ankünfte internationaler Touristen', dest='Bekannte Reiseziele', mapa='{n} auf der interaktiven Karte ansehen', fontes='Jede Zahl stammt aus der Quelle, die auf der jeweiligen Karte angegeben ist; siehe <a href="/de/quellen">Quellen und Methodik</a>.',
   ind='Indikator', val='Wert', ano='Jahr', cmpt='{n} vergleichen mit', cdir2='de/vergleichen', csep='vs', rk='Rang in den Karten des Atlas', pos='Rang', resumo='Kurz gesagt', pags={'de/karten':'Karten','de/laender':'Länder','de/vergleichen':'Vergleichen','de/ueber':'Über'}, rod='Unabhängiges, nicht kommerzielles Projekt. Daten aus amtlichen und wissenschaftlichen Quellen, auf jeder Karte angegeben.',
   abrir='Karte öffnen', lead='{n}: {pop} Einwohner ({popy})', pib=', BIP von {v} ({y})', ppc=' und durchschnittliches Einkommen von {v} pro Kopf in Kaufkraft ({y})', and_=' und ', vende='verkauft', compra='kauft', fontesp='/de/quellen'),
 'it': dict(lang='it', dir='it/paesi', nome='Atlante del Mondo', home='/it', murl='/mappa', idx='Paesi', idxt='Tutti i paesi in cifre', idxd="La scheda di ogni paese del mondo con popolazione, economia, tasse, commercio e turismo, sempre con fonte e anno.",
   t='{n} in cifre', d="{n}: popolazione, PIL, inflazione, tasse, commercio estero e turismo, con la fonte e l'anno di ogni dato.",
   ess='Dati essenziali', nb='Cifre di base', est='Lo Stato in cifre', com='Commercio estero', parc='Principali partner commerciali', exp='Cosa vende di più', imp='Cosa compra di più',
   tur='Turismo', arr='Arrivi di turisti internazionali', dest='Destinazioni note', mapa='Vedi {n} sulla mappa interattiva', fontes="Ogni cifra viene dalla fonte indicata nella mappa corrispondente; vedi <a href=\"/it/fonti\">Fonti e metodologia</a>.",
   ind='Indicatore', val='Valore', ano='Anno', cmpt='Confronta {n} con', cdir2='it/confronta', csep='vs', rk="Posizione nelle mappe dell'Atlante", pos='Posizione', resumo='In sintesi', pags={'it/mappe':'Mappe','it/paesi':'Paesi','it/confronta':'Confronta','it/chi-siamo':'Chi siamo'}, rod='Progetto indipendente e senza scopo di lucro. Dati da fonti ufficiali e accademiche, citate in ogni mappa.',
   abrir='Apri la mappa', lead='{n}: {pop} abitanti ({popy})', pib=', PIL di {v} ({y})', ppc=" e reddito medio di {v} a persona a parità di potere d'acquisto ({y})", and_=' e ', vende='vende', compra='compra', fontesp='/it/fonti'),
}
CSS = """:root{--bg:#14120e;--ink:#efe6d2;--mute:#a89d86;--gold:#e3c35a;--line:rgba(255,240,210,.14)}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}a{color:var(--gold)}
header,main,footer{max-width:900px;margin:0 auto;padding:0 20px}header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-top:22px;padding-bottom:18px;border-bottom:1px solid var(--line)}
.logo{font-family:Cinzel,Georgia,serif;font-weight:800;letter-spacing:.14em;color:var(--gold);text-decoration:none;font-size:20px;text-transform:uppercase}nav a{margin-left:16px;text-decoration:none;color:var(--ink);font-size:14.5px}
.crumb{font-size:13px;color:var(--mute);margin:18px 0 0}.crumb a{color:var(--mute)}h1{font-family:Cinzel,Georgia,serif;font-size:32px;letter-spacing:.03em;margin:8px 0 8px}
h2{font-size:19px;margin:32px 0 10px;color:var(--gold)}h3{font-size:15px;margin:18px 0 6px;color:var(--ink)}.lead{color:#d8cfbc;font-size:17.5px;margin-top:0}
.cta{display:inline-block;margin:8px 0 0;padding:10px 16px;border:1px solid var(--gold);border-radius:10px;text-decoration:none;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:15px}td,th{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{color:var(--mute);font-weight:600;font-size:13px}td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}td.y{color:var(--mute);width:70px;text-align:right}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}.box{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:rgba(255,255,255,.02)}
ul.cols{columns:3 200px;padding-left:18px;font-size:14.5px}.note{color:var(--mute);font-size:13.5px}
footer{margin-top:48px;padding-top:18px;padding-bottom:40px;border-top:1px solid var(--line);color:var(--mute);font-size:13.5px}footer a{color:var(--mute)}.lgs{margin-left:14px;font-size:12.5px}.lgs a{margin-left:8px;color:var(--mute)}"""
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Inter:wght@400;600&display=swap" rel="stylesheet">'
def contato(lg):
    return f'<a href="mailto:{E(CT)}">{E(CT)}</a>' if CT else f'<a href="{ISSUES}">GitHub</a>'
def tok():
    m = re.search(r'data-cf-beacon=.\{"token": "([0-9a-f]+)"', open(os.path.join(R, 'pt.html'), encoding='utf-8').read())
    return m.group(1) if m else ''
TOK = tok()
def LANGS():
    """Línguas com dados extraídos (tools/paises_<lg>.json e tools/mapas_<lg>.json)."""
    return [lg for lg in CFG if os.path.exists(os.path.join(R, 'tools', f'paises_{lg}.json')) and os.path.exists(os.path.join(R, 'tools', f'mapas_{lg}.json'))]
LNAME = {'pt': 'PT', 'en': 'EN', 'es': 'ES', 'fr': 'FR', 'de': 'DE', 'it': 'IT'}
def shell(lg, path, alts, title, desc, body, ld=None):
    c = CFG[lg]
    if isinstance(alts, str): alts = {('en' if lg == 'pt' else 'pt'): alts}
    alts = {k: v for k, v in alts.items() if k in CFG and k != lg and v}
    nav = ''.join(f'<a href="/{s}">{E(t)}</a>' for s, t in c['pags'].items()) + '<span class="lgs">' + ''.join(f'<a href="{alts[k]}" hreflang="{CFG[k]["lang"]}">{LNAME[k]}</a>' for k in CFG if k in alts) + '</span>'
    cf = f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token": "{TOK}"}}\'></script>' if TOK else ''
    lds = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>' if ld else ''
    return f"""<!DOCTYPE html>
<html lang="{c['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)} · {E(c['nome'])}</title><meta name="description" content="{E(desc)}">
<link rel="canonical" href="{SITE}{path}"><link rel="alternate" hreflang="{c['lang']}" href="{SITE}{path}">{''.join(f'<link rel="alternate" hreflang="{CFG[k]["lang"]}" href="{SITE}{alts[k]}">' for k in alts)}
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{SITE}/og.png"><meta property="og:url" content="{SITE}{path}"><meta property="og:type" content="article">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">{FONTS}<style>{CSS}</style>{lds}</head>
<body><header><a class="logo" href="{c['home']}">{E(c['nome'])}</a><nav>{nav}</nav></header>
<main>{body}</main>
<footer><p>{E(c['rod'])}</p><p><a href="{c['murl']}">{E(c['abrir'])}</a> · {contato(lg)}</p></footer>{cf}
</body></html>"""
def popw(lg, v):
    if lg in ('es', 'fr', 'de', 'it'):
        W = {'es': (' millones de', ' mil millones de'), 'fr': (' millions d’', ' milliards d’'), 'de': (' Millionen', ' Milliarden'), 'it': (' milioni di', ' miliardi di')}[lg]
        v2 = re.sub(r'\s*(mill?\.?|M|Mio\.?|mln|mi)$', W[0], v.strip()); v2 = re.sub(r'\s*(mil mill\.?|Md\.?|Mrd\.?|mld|B)$', W[1], v2)
        return v2 if v2 != v.strip() else v
    if lg == 'pt': return re.sub(r' mi$', ' milhões de', re.sub(r' bi$', ' bilhões de', v))
    return re.sub(r'([\d.]+)M$', r'\1 million', re.sub(r'([\d.]+)B$', r'\1 billion', re.sub(r'([\d.]+)K$', r'\1 thousand', v)))
def ok(v): return v and v.strip() not in ('—', '-', '')
def parse_rel(t):
    L = [x.strip() for x in t.split('\n') if x.strip()]; out = []
    for i in range(len(L) - 1):
        if re.match(r'^US\$ [\d.,]+ ?(bi|mi|mil|tri|bn|m|k|tn|thousand)?$', L[i + 1]) and not L[i].startswith('US$') and len(out) < 8 and not re.search(r'%|·', L[i]):
            out.append((L[i], L[i + 1]))
    stop = [j for j, x in enumerate(out) if False]
    return out[:5]
def parse_px(t):
    L = [x.strip() for x in t.split('\n') if x.strip()]; tot = [j for j, x in enumerate(L) if re.match(r'^US\$ [\d.,]+ ?\w*$', x)]
    if len(tot) < 2: return None
    def items(a, b):
        r = []; j = a + 1
        while j < b - 1 and len(r) < 5:
            if '·' in L[j + 1] and L[j + 1].startswith('US$'): r.append((L[j], L[j + 1])); j += 2
            else: j += 1
        return r
    return dict(xt=L[tot[0]], x=items(tot[0], tot[1]), mt=L[tot[1]], m=items(tot[1], len(L)))
RANKS = {}
def build(lg, D, slugs):
    c = CFG[lg]; os.makedirs(os.path.join(R, c['dir']), exist_ok=True); made = []
    for iso, v in D.items():
        tr = v.get('tur') or {}; nm = (tr.get('name') or '').strip()
        if not nm or not tr.get('nb'): continue
        s = slugs[lg][iso]; path = f"/{c['dir']}/{s}"; opath = {k: f"/{CFG[k]['dir']}/{slugs[k][iso]}" for k in slugs if k != lg and iso in slugs[k]}
        nb = [x for x in tr['nb'] if ok(x[1])]
        if len(nb) < 2: continue
        g = {x[3]: x for x in nb}
        lead = ''
        if 'popt' in g:
            lead = c['lead'].format(n=nm, pop=popw(lg, g['popt'][1]), popy=g['popt'][2])
            if 'pibtot' in g: lead += c['pib'].format(v=g['pibtot'][1], y=g['pibtot'][2])
            if 'pib' in g: lead += c['ppc'].format(v=g['pib'][1], y=g['pib'][2])
            lead = lead.replace('d’ ', 'd’') + '.'
        cx = v.get('c'); mode = 'pib'
        maplink = f"{c['murl']}#{mode}-foto-mundo-z{40 if not cx else 40}-{abs(round(cx[0])) if cx else 0}{'w' if cx and cx[0] < 0 else 'e'}-{abs(round(cx[1])) if cx else 0}{'s' if cx and cx[1] < 0 else 'n'}"
        b = f'<p class="crumb"><a href="{c["home"]}">{E(c["nome"])}</a> › <a href="/{c["dir"]}">{E(c["idx"])}</a> › {E(nm)}</p><h1>{E(c["t"].format(n=nm))}</h1>'
        if lead: b += f'<p class="lead">{E(lead)}</p>'
        b += f'<p><a class="cta" href="{maplink}">{E(c["mapa"].format(n=nm))}</a></p>'
        sug = []
        try:
            import comparar as CM
            for a2, b2 in CM.PAIRS:
                if iso in (a2, b2):
                    o2 = b2 if a2 == iso else a2
                    if o2 in slugs[lg] and o2 not in [x[0] for x in sug]: sug.append((o2, f"/{c['cdir2']}/{slugs[lg][a2]}-{c['csep']}-{slugs[lg][b2]}"))
            names2 = {i2: ((D[i2].get('tur') or {}).get('name') or '').strip() for i2 in D}
            inv = {v2: k2 for k2, v2 in names2.items() if v2}
            for pn, _ in parse_rel((v.get('rel') or {}).get('rel') or ''):
                o2 = inv.get(pn)
                if o2 and o2 != iso and o2 not in [x[0] for x in sug]: sug.append((o2, f"/{c['cdir2']}?a={s}&b={slugs[lg][o2]}"))
            sug = sug[:8]
            if sug: b += f'<p class="note" style="margin-top:14px">{E(c["cmpt"].format(n=nm))}: ' + ' · '.join(f'<a href="{u2}">{E(names2.get(o2) or o2)}</a>' for o2, u2 in sug) + f' · <a href="/{c["cdir2"]}?a={s}">…</a></p>'
        except Exception as e2:
            pass
        ess = [x for x in tr.get('ess') or [] if ok(x[1])]
        b += '<div class="grid">'
        if ess: b += f'<div class="box"><h2 style="margin-top:4px">{E(c["ess"])}</h2><table>' + ''.join(f'<tr><td>{E(x[0])}</td><td class="n">{E(x[1])}</td></tr>' for x in ess) + '</table></div>'
        b += f'<div class="box"><h2 style="margin-top:4px">{E(c["nb"])}</h2><table>' + ''.join(f'<tr><td>{E(x[0])}</td><td class="n">{E(x[1])}</td><td class="y">{E(x[2])}</td></tr>' for x in nb) + '</table></div></div>'
        est = [x for x in (v.get('trib') or {}).get('est') or [] if ok(x[1])]
        if est: b += f'<h2>{E(c["est"])}</h2><table>' + ''.join(f'<tr><td>{E(x[0].capitalize() if x[0].isupper() else x[0])}</td><td class="n">{E(x[1])}</td><td class="note">{E(x[2])}</td></tr>' for x in est) + '</table>'
        rl = v.get('rel') or {}; par = parse_rel(rl.get('rel') or ''); px = parse_px(rl.get('px') or '')
        if par or px:
            b += f'<h2>{E(c["com"])}</h2><div class="grid">'
            if par: b += f'<div class="box"><h3>{E(c["parc"])}</h3><table>' + ''.join(f'<tr><td>{E(a)}</td><td class="n">{E(x)}</td></tr>' for a, x in par) + '</table></div>'
            if px and px['x']: b += f'<div class="box"><h3>{E(c["exp"])} · {E(px["xt"])}</h3><table>' + ''.join(f'<tr><td>{E(a)}</td><td class="n">{E(x)}</td></tr>' for a, x in px['x']) + '</table></div>'
            if px and px['m']: b += f'<div class="box"><h3>{E(c["imp"])} · {E(px["mt"])}</h3><table>' + ''.join(f'<tr><td>{E(a)}</td><td class="n">{E(x)}</td></tr>' for a, x in px['m']) + '</table></div>'
            b += '</div>'
        if ok(tr.get('arr')) or tr.get('dest'):
            b += f'<h2>{E(c["tur"])}</h2>'
            if ok(tr.get('arr')): b += f'<p>{E(c["arr"])}: <b>{E(tr["arr"])}</b> <span class="note">({E((tr.get("arry") or "").split("·")[-1].strip())})</span></p>'
            if tr.get('dest'): b += f'<h3>{E(c["dest"])}</h3><ul class="cols">' + ''.join(f'<li>{E(d[0])}</li>' for d in tr['dest'][:12]) + '</ul>'
            if tr.get('unesco'): b += f'<p class="note">{E(tr["unesco"])}</p>'
        rk = RANKS.get(lg, {}).get(iso) or []
        if rk:
            b += f'<h2>{E(c["rk"])}</h2><table><tr><th>{E(c["ind"])}</th><th class="n">{E(c["val"])}</th><th class="n">{E(c["pos"])}</th></tr>' + ''.join(f'<tr><td><a href="{u}">{E(t)}</a></td><td class="n">{E(f)}</td><td class="n">{p}º / {n}</td></tr>' for t, u, f, p, n in rk) + '</table>'
        res = (v.get('pib') or {}).get('resumo') or ''
        if res: b += f'<h2>{E(c["resumo"])}</h2><p>{E(res)}</p>'
        b += f'<p class="note">{c["fontes"]}</p>'
        desc = c['d'].format(n=nm)
        ld = {"@context": "https://schema.org", "@type": "WebPage", "name": c['t'].format(n=nm), "description": desc, "inLanguage": c['lang'], "url": SITE + path,
              "about": {"@type": "Country", "name": nm}, "isPartOf": {"@type": "WebSite", "name": c['nome'], "url": SITE},
              "breadcrumb": {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": c['nome'], "item": SITE + c['home']}, {"@type": "ListItem", "position": 2, "name": c['idx'], "item": f"{SITE}/{c['dir']}"}, {"@type": "ListItem", "position": 3, "name": nm}]}}
        open(os.path.join(R, c['dir'], s + '.html'), 'w', encoding='utf-8').write(shell(lg, path, opath, c['t'].format(n=nm), desc, b, ld))
        made.append((nm, s, iso))
    made.sort(key=lambda x: unicodedata.normalize('NFKD', x[0]).encode('ascii', 'ignore').decode().lower())
    body = f'<p class="crumb"><a href="{c["home"]}">{E(c["nome"])}</a> › {E(c["idx"])}</p><h1>{E(c["idxt"])}</h1><p class="lead">{E(c["idxd"])}</p><ul class="cols">' + ''.join(f'<li><a href="/{c["dir"]}/{s}">{E(n)}</a></li>' for n, s, i in made) + '</ul>'
    open(os.path.join(R, c['dir'] + '.html'), 'w', encoding='utf-8').write(shell(lg, '/' + c['dir'], {k: '/' + CFG[k]['dir'] for k in slugs}, c['idxt'], c['idxd'], body))
    return made
def main():
    D = {lg: json.load(open(os.path.join(R, 'tools', f'paises_{lg}.json'), encoding='utf-8')) for lg in LANGS()}
    slugs = {lg: {} for lg in D}
    for lg in D:
        seen = set()
        for iso, v in D[lg].items():
            nm = ((v.get('tur') or {}).get('name') or iso).strip(); s = slug(nm) or iso.lower()
            if s in seen: s = s + '-' + iso.lower()
            seen.add(s); slugs[lg][iso] = s
    try:
        import mapas
        for lg in D: RANKS[lg] = mapas.ranks(lg)
    except Exception as e:
        print('sem ranking', e)
    for lg in D: print(lg, len(build(lg, D[lg], slugs)))
if __name__ == '__main__':
    main()
