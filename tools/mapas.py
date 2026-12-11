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
}
def load(lg): return json.load(open(os.path.join(R, 'tools', f'mapas_{lg}.json'), encoding='utf-8'))
def cslugs():
    D = {lg: json.load(open(os.path.join(R, 'tools', f'paises_{lg}.json'), encoding='utf-8')) for lg in P.CFG}; out = {}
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
def build(lg):
    c = CFG[lg]; o = 'en' if lg == 'pt' else 'pt'; CS = cslugs(); G = index(lg); GO = index(o)
    ok = {(k): (gsl, s) for g, gsl, ms in GO for m, s in ms for k in [m['k']]}
    gko = {gi: gsl for gi, (g, gsl, ms) in enumerate(GO)}
    n = 0; os.makedirs(os.path.join(R, c['dir']), exist_ok=True)
    for gi, (g, gsl, ms) in enumerate(G):
        if not ms: continue
        os.makedirs(os.path.join(R, c['dir'], gsl), exist_ok=True)
        for m, s in ms:
            path = url(lg, gsl, s); oo = ok.get(m['k']); opath = url(o, *oo) if oo else '/' + CFG[o]['dir']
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
        og = gko.get(gi); opg = f"/{CFG[o]['dir']}/{og}" if og else '/' + CFG[o]['dir']
        open(os.path.join(R, c['dir'], gsl + '.html'), 'w', encoding='utf-8').write(P.shell(lg, f"/{c['dir']}/{gsl}", opg, c['tema'].format(g=g), c['temad'].format(g=g), tb))
    ib = f'<p class="crumb"><a href="{c["home"]}">{E(P.CFG[lg]["nome"])}</a> › {E(c["idx"])}</p><h1>{E(c["idxt"])}</h1><p class="lead">{E(c["idxd"])}</p>'
    for g, gsl, ms in G:
        if not ms: continue
        ib += f'<h2><a href="/{c["dir"]}/{gsl}" style="text-decoration:none">{E(g)}</a> <span class="note">· {E(c["nmaps"].format(n=len(ms)))}</span></h2><ul class="cols">' + ''.join(f'<li><a href="{url(lg, gsl, s)}">{E(m["label"])}</a></li>' for m, s in ms) + '</ul>'
    open(os.path.join(R, c['dir'] + '.html'), 'w', encoding='utf-8').write(P.shell(lg, '/' + c['dir'], '/' + CFG[o]['dir'], c['idxt'], c['idxd'], ib))
    return n
if __name__ == '__main__':
    print('pt', build('pt'), 'en', build('en'))
