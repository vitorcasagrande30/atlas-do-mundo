#!/usr/bin/env python3
"""Gera uma página por mapa (pt: /mapas/<tema>/<mapa>, en: /maps/<theme>/<map>), uma por tema e o índice,
a partir de tools/mapas_pt.json e tools/mapas_en.json (extraídos do próprio site: título, descrição, fonte e ranking de países)."""
import json, os, re, html, sys
sys.path.insert(0, os.path.dirname(__file__))
import paises as P
R = P.R; SITE = P.SITE; E = html.escape
CFG = {
 'pt': dict(dir='mapas', cdir='paises', home='/pt', idx='Mapas', idxt='Todos os mapas do Atlas', idxd='Mais de cem mapas interativos sobre economia, Estado, comércio, população, sociedade, clima, energia e turismo, cada um com fonte, ano e ranking de países.',
   tema='{g}: mapas e rankings', temad='Mapas de {g} no Atlas do Mundo, com a fonte, o ano e o ranking dos países.', mapa='{t}: mapa e ranking dos países', mapad='{t}. {d} Ranking de {n} países, fonte: {s}',
   full='Abrir em tela cheia', fonte='Fonte', ano='Dado de', selo={'obs':'Observado','ofi':'Projeção oficial','est':'Estimativa publicada','calc':'Cálculo do Atlas'},
   rk='Ranking dos países', top='Maior valor: {a} ({av}). Menor: {z} ({zv}).', pais='País', val='Valor', mais='Outros mapas de {g}', sem='Este mapa mostra categorias, sem ranking numérico.', nmaps='{n} mapas'),
 'en': dict(dir='maps', cdir='countries', home='/en', idx='Maps', idxt='All maps in the Atlas', idxd='Over a hundred interactive maps on economy, government, trade, population, society, climate, energy and tourism, each with source, year and country ranking.',
   tema='{g}: maps and rankings', temad='{g} maps in Atlas of the World, with source, year and country ranking.', mapa='{t}: map and country ranking', mapad='{t}. {d} Ranking of {n} countries, source: {s}',
   full='Open full screen', fonte='Source', ano='Data from', selo={'obs':'Observed','ofi':'Official projection','est':'Published estimate','calc':'Atlas calculation'},
   rk='Country ranking', top='Highest: {a} ({av}). Lowest: {z} ({zv}).', pais='Country', val='Value', mais='Other {g} maps', sem='This map shows categories, with no numeric ranking.', nmaps='{n} maps'),
 'es': dict(dir='es/mapas', cdir='es/paises', home='/es', idx='Mapas', idxt='Todos los mapas del Atlas', idxd='Más de cien mapas interactivos sobre economía, Estado, comercio, población, sociedad, clima, energía y turismo, cada uno con fuente, año y ranking de países.',
   tema='{g}: mapas y rankings', temad='Mapas de {g} en el Atlas del Mundo, con la fuente, el año y el ranking de países.', mapa='{t}: mapa y ranking de países', mapad='{t}. {d} Ranking de {n} países, fuente: {s}',
   full='Abrir en pantalla completa', fonte='Fuente', ano='Dato de', selo={'obs':'Observado','ofi':'Proyección oficial','est':'Estimación publicada','calc':'Cálculo del Atlas'},
   rk='Ranking de países', top='Valor más alto: {a} ({av}). Más bajo: {z} ({zv}).', pais='País', val='Valor', mais='Otros mapas de {g}', sem='Este mapa muestra categorías, sin ranking numérico.', nmaps='{n} mapas'),
 'fr': dict(dir='fr/cartes', cdir='fr/pays', home='/fr', idx='Cartes', idxt="Toutes les cartes de l'Atlas", idxd="Plus de cent cartes interactives sur l'économie, l'État, le commerce, la population, la société, le climat, l'énergie et le tourisme, chacune avec source, année et classement des pays.",
   tema='{g} : cartes et classements', temad="Cartes « {g} » de l'Atlas du Monde, avec la source, l'année et le classement des pays.", mapa='{t} : carte et classement des pays', mapad='{t}. {d} Classement de {n} pays, source : {s}',
   full='Ouvrir en plein écran', fonte='Source', ano='Donnée de', selo={'obs':'Observé','ofi':'Projection officielle','est':'Estimation publiée','calc':"Calcul de l'Atlas"},
   rk='Classement des pays', top='Valeur la plus haute : {a} ({av}). La plus basse : {z} ({zv}).', pais='Pays', val='Valeur', mais='Autres cartes « {g} »', sem='Cette carte montre des catégories, sans classement numérique.', nmaps='{n} cartes'),
 'de': dict(dir='de/karten', cdir='de/laender', home='/de', idx='Karten', idxt='Alle Karten des Atlas', idxd='Über hundert interaktive Karten zu Wirtschaft, Staat, Handel, Bevölkerung, Gesellschaft, Klima, Energie und Tourismus, jeweils mit Quelle, Jahr und Länder-Rangliste.',
   tema='{g}: Karten und Ranglisten', temad='Karten zu „{g}“ im Atlas der Welt, mit Quelle, Jahr und Länder-Rangliste.', mapa='{t}: Karte und Länder-Rangliste', mapad='{t}. {d} Rangliste von {n} Ländern, Quelle: {s}',
   full='Im Vollbild öffnen', fonte='Quelle', ano='Daten von', selo={'obs':'Beobachtet','ofi':'Amtliche Projektion','est':'Veröffentlichte Schätzung','calc':'Berechnung des Atlas'},
   rk='Länder-Rangliste', top='Höchster Wert: {a} ({av}). Niedrigster: {z} ({zv}).', pais='Land', val='Wert', mais='Weitere Karten zu „{g}“', sem='Diese Karte zeigt Kategorien, ohne Rangliste.', nmaps='{n} Karten'),
 'it': dict(dir='it/mappe', cdir='it/paesi', home='/it', idx='Mappe', idxt="Tutte le mappe dell'Atlante", idxd="Oltre cento mappe interattive su economia, Stato, commercio, popolazione, società, clima, energia e turismo, ognuna con fonte, anno e classifica dei paesi.",
   tema='{g}: mappe e classifiche', temad="Mappe «{g}» dell'Atlante del Mondo, con fonte, anno e classifica dei paesi.", mapa='{t}: mappa e classifica dei paesi', mapad='{t}. {d} Classifica di {n} paesi, fonte: {s}',
   full='Apri a schermo intero', fonte='Fonte', ano='Dato del', selo={'obs':'Osservato','ofi':'Proiezione ufficiale','est':'Stima pubblicata','calc':"Calcolo dell'Atlante"},
   rk='Classifica dei paesi', top='Valore più alto: {a} ({av}). Più basso: {z} ({zv}).', pais='Paese', val='Valore', mais='Altre mappe «{g}»', sem='Questa mappa mostra categorie, senza classifica numerica.', nmaps='{n} mappe'),
}
def load(lg): return json.load(open(os.path.join(R, 'tools', f'mapas_{lg}.json'), encoding='utf-8'))
def cslugs():
    D = {lg: json.load(open(os.path.join(R, 'tools', f'paises_{lg}.json'), encoding='utf-8')) for lg in P.LANGS()}; out = {}
    for lg in D:
        seen = set(); out[lg] = {}
        for iso, v in D[lg].items():
            nm = ((v.get('tur') or {}).get('name') or iso).strip(); s = P.slug(nm) or iso.lower()
            if s in seen: s = s + '-' + iso.lower()
            seen.add(s)
            nb = [x for x in ((v.get('tur') or {}).get('nb') or []) if P.ok(x[1])]
            if (v.get('tur') or {}).get('name') and len(nb) >= 2: out[lg][iso] = s
    return out
def index(lg):
    d = load(lg); gs = []; seenm = set()
    for g, ks in d['groups']:
        gsl = P.slug(g); ms = []
        for k in ks:
            m = next((x for x in d['maps'] if x and x.get('k') == k and not x.get('err')), None)
            if not m: continue
            s = P.slug(m['label']) or k
            if (gsl, s) in seenm: s = s + '-' + k
            seenm.add((gsl, s)); ms.append((m, s))
        gs.append((g, gsl, ms))
    return gs
def url(lg, gsl, s): return f"/{CFG[lg]['dir']}/{gsl}/{s}"
def ranks(lg):
    out = {}
    for g, gsl, ms in index(lg):
        for m, s in ms:
            rows = m.get('rows') or []
            if m.get('type') == 'cat' or len(rows) < 30: continue
            for i, r in enumerate(rows): out.setdefault(r[0], []).append((m['title'] or m['label'], url(lg, gsl, s), r[3], i + 1, len(rows)))
    return out
def sup():
    """As abas do mapa, lidas do próprio nav.js (SUP): [(nomes nas 6 línguas, mapas-âncora)]."""
    t = open(os.path.join(R, 'nav.js'), encoding='utf-8').read()
    a = t.index('const SUP=['); b = t.index('];', a)
    out = [(json.loads('[' + n.replace("'", '"') + ']'), json.loads('[' + k.replace("'", '"') + ']') if k else []) for n, k in re.findall(r"\[\[('[^\]]*')\](?:,\[([^\]]*)\])?\]", t[a:b])]
    for i, k in re.findall(r"SUP\[(\d+)\]\[1\]=\[([^\]]*)\]", t):
        out[int(i)] = (out[int(i)][0], json.loads('[' + k.replace("'", '"') + ']'))
    return out
LI = {'pt': 0, 'en': 1, 'es': 2, 'fr': 3, 'de': 4, 'it': 5}
def abas(lg, G):
    """Agrupa os temas pelas abas, como o nav.js: cada aba pega os temas que contêm um mapa-âncora; tema que sobra vira aba própria no fim."""
    d = load(lg); keys = {P.slug(g): set(ks) for g, ks in d['groups']}; used = set(); out = []
    for nomes, anc in sup():
        gs = []
        for k in anc:
            for g, gsl, ms in G:
                if gsl not in used and ms and k in keys.get(gsl, ()):
                    used.add(gsl); gs.append((g, gsl, ms)); break
        if gs: out.append((nomes[LI[lg]], gs))
    for g, gsl, ms in G:
        if ms and gsl not in used: out.append((g, [(g, gsl, ms)]))
    return out
def build(lg):
    c = CFG[lg]; CS = cslugs(); G = index(lg); OL = [k for k in P.LANGS() if k != lg]
    OK = {o: {m['k']: (gsl, s) for g, gsl, ms in index(o) for m, s in ms} for o in OL}
    GKO = {o: {gi: gsl for gi, (g, gsl, ms) in enumerate(index(o))} for o in OL}
    n = 0; os.makedirs(os.path.join(R, c['dir']), exist_ok=True)
    for gi, (g, gsl, ms) in enumerate(G):
        if not ms: continue
        os.makedirs(os.path.join(R, c['dir'], gsl), exist_ok=True)
        for m, s in ms:
            path = url(lg, gsl, s); opath = {o: (url(o, *OK[o][m['k']]) if m['k'] in OK[o] else '/' + CFG[o]['dir']) for o in OL}
            title = c['mapa'].format(t=m['label'] or m['title']); rows = m.get('rows') or []
            iso2 = lambda iso: CS[lg].get(iso)
            hashv = f"{P.CFG[lg]['murl']}#{m['k']}-foto-mundo-z20-10e-20n"
            b = f'<p class="crumb"><a href="{c["home"]}">{E(P.CFG[lg]["nome"])}</a> › <a href="/{c["dir"]}">{E(c["idx"])}</a> › <a href="/{c["dir"]}/{gsl}">{E(g)}</a> › {E(m["label"])}</p>'
            b += f'<h1>{E(m["title"] or m["label"])}</h1><p class="lead">{E(m.get("desc") or "")}</p>'
            b += f'<div class="mapf"><iframe src="{hashv.replace("#", "?limpo=1#", 1)}" title="{E(m["title"] or m["label"])}" loading="lazy" allowfullscreen></iframe></div><p><a class="cta" href="{hashv}">{E(c["full"])}</a></p>'
            b += f'<p class="note"><b>{E(c["selo"].get(m.get("dcl"), ""))}</b> · {E(c["ano"])} {E(m.get("dy") or str(m.get("year") or ""))}' + (f' · {E(m["unit"])}' if m.get('unit') else '') + f'<br>{E(c["fonte"])}: {E(m.get("src") or "")}</p>'
            if rows and m.get('type') != 'cat':
                b += f'<h2>{E(c["rk"])}</h2><p>{E(c["top"].format(a=rows[0][1], av=rows[0][3], z=rows[-1][1], zv=rows[-1][3]))}</p><table class="rk"><tr><th class="n">#</th><th>{E(c["pais"])}</th><th class="n">{E(c["val"])}</th></tr>'
                for i, r in enumerate(rows):
                    sl = iso2(r[0]); nm = f'<a href="/{c["cdir"]}/{sl}">{E(r[1])}</a>' if sl else E(r[1])
                    b += f'<tr><td class="n">{i + 1}</td><td>{nm}</td><td class="n">{E(r[3])}</td></tr>'
                b += '</table>'
            else:
                b += f'<p class="note">{E(c["sem"])}</p>'
            outros = [(mm, ss) for mm, ss in ms if mm['k'] != m['k']]
            if outros: b += f'<h2>{E(c["mais"].format(g=g))}</h2><ul class="cols">' + ''.join(f'<li><a href="{url(lg, gsl, ss)}">{E(mm["label"])}</a></li>' for mm, ss in outros) + '</ul>'
            b += f'<p class="note">{P.CFG[lg]["fontes"]}</p>'
            desc = c['mapad'].format(t=m['title'] or m['label'], d=(m.get('desc') or '').rstrip('.') + '.', n=len(rows), s=(m.get('src') or '')[:120])[:300]
            ld = {"@context": "https://schema.org", "@type": "Dataset", "name": m['title'] or m['label'], "description": (m.get('desc') or m['label'])[:5000] + (' ' + (m.get('src') or '')),
                  "url": SITE + path, "inLanguage": P.CFG[lg]['lang'], "spatialCoverage": "World", "temporalCoverage": str(m.get('dy') or m.get('year') or ''),
                  "creator": {"@type": "Organization", "name": P.CFG[lg]['nome'], "url": SITE}, "isAccessibleForFree": True,
                  "variableMeasured": m['title'] or m['label'], "citation": m.get('src') or ''}
            html_ = P.shell(lg, path, opath, title, desc, b, ld).replace('</style>', '.rk td:first-child,.rk th:first-child{width:48px}.mapf{position:relative;height:560px;border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:14px 0 6px;background:#0d0c0a}.mapf iframe{position:absolute;inset:0;width:100%;height:100%;border:0}@media(max-width:700px){.mapf{height:430px}}</style>', 1)
            open(os.path.join(R, c['dir'], gsl, s + '.html'), 'w', encoding='utf-8').write(html_); n += 1
        tb = f'<p class="crumb"><a href="{c["home"]}">{E(P.CFG[lg]["nome"])}</a> › <a href="/{c["dir"]}">{E(c["idx"])}</a> › {E(g)}</p><h1>{E(c["tema"].format(g=g))}</h1><div class="grid">'
        for m, s in ms:
            rows = m.get('rows') or []; t5 = ', '.join(r[1] for r in rows[:5]) if rows and m.get('type') != 'cat' else ''
            tb += f'<div class="box"><h3 style="margin-top:2px"><a href="{url(lg, gsl, s)}">{E(m["label"])}</a></h3><p class="note" style="margin:4px 0">{E((m.get("desc") or "")[:180])}</p>' + (f'<p style="font-size:14px;margin:4px 0">1–5: {E(t5)}</p>' if t5 else '') + '</div>'
        tb += '</div>'
        opg = {o: (f"/{CFG[o]['dir']}/{GKO[o][gi]}" if GKO[o].get(gi) else '/' + CFG[o]['dir']) for o in OL}
        open(os.path.join(R, c['dir'], gsl + '.html'), 'w', encoding='utf-8').write(P.shell(lg, f"/{c['dir']}/{gsl}", opg, c['tema'].format(g=g), c['temad'].format(g=g), tb))
    ib = f'<p class="crumb"><a href="{c["home"]}">{E(P.CFG[lg]["nome"])}</a> › {E(c["idx"])}</p><h1>{E(c["idxt"])}</h1><p class="lead">{E(c["idxd"])}</p>'
    for aba, gs in abas(lg, G):   # índice pelas 9 abas do mapa (nav.js); os endereços dos temas e dos mapas não mudam
        nm = sum(len(ms) for g, gsl, ms in gs)
        if len(gs) == 1 and gs[0][0] == aba:   # aba com um tema só, de mesmo nome: sem subtítulo repetido
            g, gsl, ms = gs[0]
            ib += f'<h2><a href="/{c["dir"]}/{gsl}" style="text-decoration:none">{E(g)}</a> <span class="note">· {E(c["nmaps"].format(n=nm))}</span></h2><ul class="cols">' + ''.join(f'<li><a href="{url(lg, gsl, s)}">{E(m["label"])}</a></li>' for m, s in ms) + '</ul>'
            continue
        ib += f'<h2>{E(aba)} <span class="note">· {E(c["nmaps"].format(n=nm))}</span></h2>'
        for g, gsl, ms in gs:
            ib += f'<h3><a href="/{c["dir"]}/{gsl}" style="text-decoration:none">{E(g)}</a> <span class="note">· {E(c["nmaps"].format(n=len(ms)))}</span></h3><ul class="cols">' + ''.join(f'<li><a href="{url(lg, gsl, s)}">{E(m["label"])}</a></li>' for m, s in ms) + '</ul>'
    open(os.path.join(R, c['dir'] + '.html'), 'w', encoding='utf-8').write(P.shell(lg, '/' + c['dir'], {o: '/' + CFG[o]['dir'] for o in OL}, c['idxt'], c['idxd'], ib))
    return n
if __name__ == '__main__':
    for lg in P.LANGS(): print(lg, build(lg))
