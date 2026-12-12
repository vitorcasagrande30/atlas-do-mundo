#!/usr/bin/env python3
"""Gera as páginas iniciais: pt.html (/pt), en.html (/en) e index.html (/, em inglês, com escolha de língua).
O mapa interativo fica em /mapa (pt) e /map (en); quem chega com #endereço-antigo é levado ao mapa."""
import json, os, html, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
import paises as P, mapas as M
R = P.R; SITE = P.SITE; E = html.escape
FEAT = ['trib', 'pib', 'tur', 'milio', 'vida', 'internet']
TOPC = ['BRA', 'PRT', 'USA', 'ARG', 'CHN', 'ESP', 'ITA', 'FRA', 'DEU', 'JPN', 'MEX', 'GBR', 'CAN', 'IND', 'ARE', 'CHE']
NEWS = [
 ('2026-12-11', 'O site inteiro agora também em espanhol, francês, alemão e italiano: página inicial, mapas, países e Comparar.', 'The whole site now also in Spanish, French, German and Italian: home page, maps, countries and Compare.', 'es', 'es'),
 ('2026-12-11', 'Comparar: escolha o que comparar entre 80 indicadores; novo grupo Defesa (gasto militar, militares na ativa, ogivas nucleares).', 'Compare: choose what to compare among 80 indicators; new Defense group (military spending, active personnel, nuclear warheads).', 'comparar', 'compare'),
 ('2026-12-11', 'Comparar países: dois países lado a lado, com o comércio entre eles.', 'Compare countries: two countries side by side, with the trade between them.', 'comparar', 'compare'),
 ('2026-12-11', 'Gasto social público agora em 77 países, inclusive o Brasil (proteção social do FMI onde a OCDE não tem dado).', 'Public social spending now covers 77 countries, including Brazil (IMF social protection data where the OECD has none).', 'mapas/estado/gasto-social-publico', 'maps/state/public-social-spending'),
 ('2026-12-11', 'Uma página para cada mapa, com o ranking dos países, e uma para cada país.', 'A page for every map, with the country ranking, and one for every country.', 'mapas', 'maps'),
 ('2026-12-11', 'Turismo de perto: zoom até o bairro, mapa de ruas e mais 213 lugares nas capitais brasileiras.', 'Tourism up close: zoom to street level, street map and 213 more places in Brazilian state capitals.', 'mapas/turismo/destinos', 'maps/tourism/destinations'),
 ('2026-12-11', 'Milionários por país e o saldo de quem chega e quem sai (estimativas privadas da UBS e da Henley).', 'Millionaires by country and how many arrive and leave (private estimates by UBS and Henley).', 'mapas/estado/milionarios', 'maps/state/millionaires'),
 ('2026-12-11', 'Expectativas de mercado do México, da Turquia e do Peru, atualizadas toda semana com o Focus.', 'Market expectations for Mexico, Türkiye and Peru, updated weekly along with Brazil\'s Focus.', None, None),
 ('2026-12-10', 'Barreiras ao comércio: acordos em vigor e tarifa média entre cada par de países.', 'Trade barriers: agreements in force and the average tariff between every pair of countries.', 'mapas/comercio-mundial', 'maps/world-trade'),
]
T = {
 'pt': dict(lang='pt-BR', nome='Atlas do Mundo', mapa='/mapa', h1='O mundo em dados, com fonte e ano', sub='Mais de cem mapas interativos sobre economia, Estado, comércio, população, clima, energia e turismo. Toque num país, compare, ande no tempo e veja de onde vem cada número.',
   busca='Busque um país ou um assunto (ex.: Brasil, imposto, turismo)', abrir='Abrir o mapa', dest='Em destaque', lid='{n} lidera com {v}', temas='Temas', nm='{n} mapas', nm1='1 mapa', paises='Países', todos='Todos os {n} países →', todosm='Todos os mapas →',
   conf='Por que confiar', c1=('Fonte oficial em cada número', 'Banco Mundial, FMI, ONU, OCDE, bancos centrais e institutos de estatística, citados no próprio mapa.'), c2=('O ano sempre à vista', 'Cada valor mostra o ano do dado; projeções e estimativas são marcadas como tal.'), c3=('Sem cookies, sem cadastro', 'Gratuito, independente e sem fins comerciais.'),
   fontes='Fontes e metodologia →', novid='Novidades', kpais='país', kmapa='mapa', title='Atlas do Mundo · O mundo em dados, com fonte e ano', desc='Mapas interativos e rankings de países sobre economia, impostos, comércio, população, clima, energia e turismo, com a fonte e o ano de cada número.',
   pags=[('mapas', 'Mapas'), ('paises', 'Países'), ('comparar', 'Comparar'), ('sobre', 'Sobre')], olang='English', ohome='/en', rod='Projeto independente e sem fins comerciais. Dados de fontes oficiais e acadêmicas, citadas em cada mapa.', lgs='Outras línguas',
   fp=('sobre', 'fontes', 'privacidade', 'Sobre', 'Fontes', 'Privacidade')),
 'en': dict(lang='en', nome='Atlas of the World', mapa='/map', h1='The world in data, with source and year', sub='Over a hundred interactive maps on economy, government, trade, population, climate, energy and tourism. Tap a country, compare, move through time and see where every number comes from.',
   busca='Search a country or a topic (e.g. Japan, tax, tourism)', abrir='Open the map', dest='Featured', lid='{n} leads with {v}', temas='Topics', nm='{n} maps', nm1='1 map', paises='Countries', todos='All {n} countries →', todosm='All maps →',
   conf='Why trust it', c1=('An official source for every number', 'World Bank, IMF, UN, OECD, central banks and statistics offices, cited on the map itself.'), c2=('The year always in sight', 'Every value shows the year of the data; projections and estimates are labelled as such.'), c3=('No cookies, no sign-up', 'Free, independent and non-commercial.'),
   fontes='Sources and methodology →', novid="What's new", kpais='country', kmapa='map', title='Atlas of the World · The world in data, with source and year', desc='Interactive maps and country rankings on economy, taxes, trade, population, climate, energy and tourism, with the source and year of every number.',
   pags=[('maps', 'Maps'), ('countries', 'Countries'), ('compare', 'Compare'), ('about', 'About')], olang='Português', ohome='/pt', rod='Independent, non-commercial project. Data from official and academic sources, cited on every map.', lgs='Other languages',
   fp=('about', 'sources', 'privacy', 'About', 'Sources', 'Privacy')),
 'es': dict(lang='es', nome='Atlas del Mundo', mapa='/mapa-es', h1='El mundo en datos, con fuente y año', sub='Más de cien mapas interactivos sobre economía, Estado, comercio, población, clima, energía y turismo. Toque un país, compare, recorra el tiempo y vea de dónde viene cada cifra.',
   busca='Busque un país o un tema (ej.: México, impuestos, turismo)', abrir='Abrir el mapa', dest='Destacados', lid='{n} lidera con {v}', temas='Temas', nm='{n} mapas', nm1='1 mapa', paises='Países', todos='Los {n} países →', todosm='Todos los mapas →',
   conf='Por qué confiar', c1=('Fuente oficial en cada cifra', 'Banco Mundial, FMI, ONU, OCDE, bancos centrales e institutos de estadística, citados en el propio mapa.'), c2=('El año siempre a la vista', 'Cada valor muestra el año del dato; proyecciones y estimaciones se marcan como tales.'), c3=('Sin cookies, sin registro', 'Gratuito, independiente y sin fines comerciales.'),
   fontes='Fuentes y metodología →', novid='Novedades', kpais='país', kmapa='mapa', title='Atlas del Mundo · El mundo en datos, con fuente y año', desc='Mapas interactivos y rankings de países sobre economía, impuestos, comercio, población, clima, energía y turismo, con la fuente y el año de cada cifra.',
   pags=[('es/mapas', 'Mapas'), ('es/paises', 'Países'), ('es/comparar', 'Comparar'), ('es/acerca', 'Acerca de')], rod='Proyecto independiente y sin fines comerciales. Datos de fuentes oficiales y académicas, citadas en cada mapa.', lgs='Otros idiomas',
   fp=('es/acerca', 'es/fuentes', 'es/privacidad', 'Acerca de', 'Fuentes', 'Privacidad')),
 'fr': dict(lang='fr', nome='Atlas du Monde', mapa='/carte', h1="Le monde en données, avec source et année", sub="Plus de cent cartes interactives sur l'économie, l'État, le commerce, la population, le climat, l'énergie et le tourisme. Touchez un pays, comparez, voyagez dans le temps et voyez d'où vient chaque chiffre.",
   busca='Cherchez un pays ou un sujet (ex. : Canada, impôts, tourisme)', abrir='Ouvrir la carte', dest='À la une', lid='{n} en tête avec {v}', temas='Thèmes', nm='{n} cartes', nm1='1 carte', paises='Pays', todos='Les {n} pays →', todosm='Toutes les cartes →',
   conf='Pourquoi nous faire confiance', c1=('Une source officielle pour chaque chiffre', 'Banque mondiale, FMI, ONU, OCDE, banques centrales et instituts de statistique, cités sur la carte elle-même.'), c2=("L'année toujours visible", "Chaque valeur indique l'année de la donnée ; projections et estimations sont signalées comme telles."), c3=('Sans cookies, sans inscription', 'Gratuit, indépendant et sans but commercial.'),
   fontes='Sources et méthodologie →', novid='Nouveautés', kpais='pays', kmapa='carte', title='Atlas du Monde · Le monde en données, avec source et année', desc="Cartes interactives et classements de pays sur l'économie, les impôts, le commerce, la population, le climat, l'énergie et le tourisme, avec la source et l'année de chaque chiffre.",
   pags=[('fr/cartes', 'Cartes'), ('fr/pays', 'Pays'), ('fr/comparer', 'Comparer'), ('fr/a-propos', 'À propos')], rod='Projet indépendant et sans but commercial. Données de sources officielles et académiques, citées sur chaque carte.', lgs='Autres langues',
   fp=('fr/a-propos', 'fr/sources', 'fr/confidentialite', 'À propos', 'Sources', 'Confidentialité')),
 'de': dict(lang='de', nome='Atlas der Welt', mapa='/karte', h1='Die Welt in Daten, mit Quelle und Jahr', sub='Über hundert interaktive Karten zu Wirtschaft, Staat, Handel, Bevölkerung, Klima, Energie und Tourismus. Tippen Sie auf ein Land, vergleichen Sie, reisen Sie durch die Zeit und sehen Sie, woher jede Zahl stammt.',
   busca='Land oder Thema suchen (z. B. Österreich, Steuern, Tourismus)', abrir='Karte öffnen', dest='Im Blickpunkt', lid='{n} führt mit {v}', temas='Themen', nm='{n} Karten', nm1='1 Karte', paises='Länder', todos='Alle {n} Länder →', todosm='Alle Karten →',
   conf='Warum man ihm trauen kann', c1=('Eine amtliche Quelle für jede Zahl', 'Weltbank, IWF, UNO, OECD, Zentralbanken und Statistikämter, auf der Karte selbst genannt.'), c2=('Das Jahr immer im Blick', 'Jeder Wert zeigt das Jahr der Daten; Projektionen und Schätzungen sind als solche gekennzeichnet.'), c3=('Ohne Cookies, ohne Anmeldung', 'Kostenlos, unabhängig und nicht kommerziell.'),
   fontes='Quellen und Methodik →', novid='Neu', kpais='Land', kmapa='Karte', title='Atlas der Welt · Die Welt in Daten, mit Quelle und Jahr', desc='Interaktive Karten und Länder-Ranglisten zu Wirtschaft, Steuern, Handel, Bevölkerung, Klima, Energie und Tourismus, mit Quelle und Jahr jeder Zahl.',
   pags=[('de/karten', 'Karten'), ('de/laender', 'Länder'), ('de/vergleichen', 'Vergleichen'), ('de/ueber', 'Über')], rod='Unabhängiges, nicht kommerzielles Projekt. Daten aus amtlichen und wissenschaftlichen Quellen, auf jeder Karte angegeben.', lgs='Andere Sprachen',
   fp=('de/ueber', 'de/quellen', 'de/datenschutz', 'Über', 'Quellen', 'Datenschutz')),
 'it': dict(lang='it', nome='Atlante del Mondo', mapa='/mappa', h1='Il mondo in dati, con fonte e anno', sub="Oltre cento mappe interattive su economia, Stato, commercio, popolazione, clima, energia e turismo. Tocca un paese, confronta, viaggia nel tempo e scopri da dove viene ogni cifra.",
   busca='Cerca un paese o un tema (es.: Svizzera, tasse, turismo)', abrir='Apri la mappa', dest='In evidenza', lid='{n} in testa con {v}', temas='Temi', nm='{n} mappe', nm1='1 mappa', paises='Paesi', todos='Tutti i {n} paesi →', todosm='Tutte le mappe →',
   conf='Perché fidarsi', c1=('Una fonte ufficiale per ogni cifra', 'Banca Mondiale, FMI, ONU, OCSE, banche centrali e istituti di statistica, citati sulla mappa stessa.'), c2=("L'anno sempre in vista", "Ogni valore mostra l'anno del dato; proiezioni e stime sono indicate come tali."), c3=('Niente cookie, niente registrazione', 'Gratuito, indipendente e senza scopo di lucro.'),
   fontes='Fonti e metodologia →', novid='Novità', kpais='paese', kmapa='mappa', title='Atlante del Mondo · Il mondo in dati, con fonte e anno', desc="Mappe interattive e classifiche dei paesi su economia, tasse, commercio, popolazione, clima, energia e turismo, con la fonte e l'anno di ogni cifra.",
   pags=[('it/mappe', 'Mappe'), ('it/paesi', 'Paesi'), ('it/confronta', 'Confronta'), ('it/chi-siamo', 'Chi siamo')], rod='Progetto indipendente e senza scopo di lucro. Dati da fonti ufficiali e accademiche, citate in ogni mappa.', lgs='Altre lingue',
   fp=('it/chi-siamo', 'it/fonti', 'it/privacy', 'Chi siamo', 'Fonti', 'Privacy')),
}
CSS = """:root{--bg:#14120e;--ink:#efe6d2;--mute:#a89d86;--gold:#e3c35a;--line:rgba(255,240,210,.14)}*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}a{color:var(--gold)}
.wrap{max-width:1120px;margin:0 auto;padding:0 22px}header.top{position:sticky;top:0;z-index:20;background:rgba(20,18,14,.88);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;height:62px}.logo{font-family:Cinzel,Georgia,serif;font-weight:800;letter-spacing:.14em;color:var(--gold);text-decoration:none;font-size:19px;text-transform:uppercase;white-space:nowrap}
nav a{margin-left:18px;text-decoration:none;color:var(--ink);font-size:14.5px}nav a.btn{border:1px solid var(--gold);color:var(--gold);padding:7px 12px;border-radius:9px}
.hero{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}.hero img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.42;filter:saturate(.85)}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,18,14,.35),rgba(20,18,14,.92))}.hero .wrap{position:relative;z-index:1;padding-top:88px;padding-bottom:70px}
h1{font-family:Cinzel,Georgia,serif;font-size:clamp(30px,5vw,52px);line-height:1.12;letter-spacing:.02em;margin:0 0 14px;max-width:820px}.sub{font-size:clamp(16px,2vw,19px);color:#ddd3bf;max-width:760px;margin:0 0 26px}
.search{position:relative;max-width:620px}.search input{width:100%;font:inherit;font-size:16.5px;padding:14px 16px;border-radius:12px;border:1px solid rgba(255,240,210,.3);background:rgba(10,9,7,.82);color:var(--ink);outline:none}.search input:focus{border-color:var(--gold)}
.res{position:absolute;left:0;right:0;top:100%;margin-top:6px;background:#1c1914;border:1px solid var(--line);border-radius:12px;overflow:hidden;display:none;z-index:5}.res a{display:flex;justify-content:space-between;padding:10px 14px;text-decoration:none;color:var(--ink);border-bottom:1px solid var(--line)}.res a:hover,.res a.on{background:rgba(227,195,90,.1)}.res small{color:var(--mute)}
.cta{display:inline-block;margin-top:18px;padding:12px 20px;border-radius:12px;background:var(--gold);color:#1a150c;font-weight:700;text-decoration:none}
section{padding:46px 0 6px}h2{font-size:24px;margin:0 0 18px;font-family:Cinzel,Georgia,serif;letter-spacing:.03em;color:var(--gold)}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:18px}.card{display:block;text-decoration:none;color:var(--ink);border:1px solid var(--line);border-radius:14px;overflow:hidden;background:rgba(255,255,255,.02);transition:transform .15s,border-color .15s}
.card:hover{transform:translateY(-2px);border-color:rgba(227,195,90,.5)}.card img{display:block;width:100%;height:auto;aspect-ratio:40/21;object-fit:cover}.card .t{padding:12px 14px 14px}.card b{display:block;font-size:16.5px}.card span{color:var(--mute);font-size:14px}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}.tile{display:block;padding:14px 16px;border:1px solid var(--line);border-radius:12px;text-decoration:none;color:var(--ink)}.tile:hover{border-color:rgba(227,195,90,.5)}.tile small{display:block;color:var(--mute)}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips a{padding:8px 13px;border:1px solid var(--line);border-radius:999px;text-decoration:none;color:var(--ink);font-size:14.5px}.chips a:hover{border-color:var(--gold);color:var(--gold)}.more{display:inline-block;margin-top:14px}
.trust{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}.trust div{border-left:3px solid var(--gold);padding:4px 0 4px 14px}.trust b{display:block}.trust p{margin:4px 0 0;color:#d2c8b4;font-size:15px}
ul.news{list-style:none;padding:0;margin:0}ul.news li{display:flex;gap:16px;padding:10px 0;border-bottom:1px solid var(--line)}ul.news time{color:var(--mute);font-variant-numeric:tabular-nums;white-space:nowrap;font-size:14px;padding-top:2px}
footer{margin-top:56px;padding:22px 0 44px;border-top:1px solid var(--line);color:var(--mute);font-size:13.5px}footer a{color:var(--mute)}
nav a.btn{white-space:nowrap}@media(max-width:640px){nav a:not(.btn){display:none}.logo{font-size:15px;letter-spacing:.1em}nav a.btn{margin-left:8px;padding:6px 10px;font-size:13.5px}.hero .wrap{padding-top:56px;padding-bottom:48px}}"""
FONTS = P.FONTS
LANGS = P.LANGS()
def norm(s): return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
def build(lg, fname, redirect_lang=False):
    t = T[lg]; c = P.CFG[lg]; mc = M.CFG[lg]; G = M.index(lg); CS = M.cslugs()[lg]
    byk = {m['k']: (m, gsl, s) for g, gsl, ms in G for m, s in ms}
    D = json.load(open(os.path.join(R, 'tools', f'paises_{lg}.json'), encoding='utf-8'))
    names = {iso: (v.get('tur') or {}).get('name') for iso, v in D.items()}
    idx = [[names[iso], f"/{c['dir']}/{s}", t['kpais'], norm(names[iso])] for iso, s in CS.items() if names.get(iso)]
    idx += [[m['label'], M.url(lg, gsl, s), t['kmapa'], norm(m['label'] + ' ' + (m.get('title') or '') + ' ' + g)] for k, (m, gsl, s) in byk.items() for g in [next(G2 for G2, gs2, ms2 in G if gs2 == gsl)]]
    idx += [[g, f"/{mc['dir']}/{gsl}", t['temas'].lower(), norm(g)] for g, gsl, ms in G if ms]
    head_js = f"if(location.hash.length>1)location.replace('{t['mapa']}'+location.hash);"
    if redirect_lang:
        head_js = """(function(){var S=["en","pt","es","fr","de","it"],c=null;try{c=localStorage.getItem('atlas_lang')}catch(e){}if(S.indexOf(c)<0){c=null;var n=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];for(var i=0;i<n.length&&!c;i++){var q=String(n[i]).toLowerCase().split('-')[0];if(S.indexOf(q)>=0)c=q;}}
var h=location.hash.length>1?location.hash:'';var MP={pt:'/mapa',es:'/mapa-es',fr:'/carte',de:'/karte',it:'/mappa'};if(c&&c!=='en'){location.replace((h?MP[c]:'/'+c)+h);return}if(h)location.replace('/map'+h);})();"""
    o = 'en' if lg == 'pt' else 'pt'; canon = '/' if fname == 'index.html' else '/' + lg
    nav = ''.join(f'<a href="/{u}">{E(n)}</a>' for u, n in t['pags']) + f'<a class="btn" href="{t["mapa"]}">{E(t["abrir"])}</a>'
    feat = ''
    for k in FEAT:
        if k not in byk: continue
        m, gsl, s = byk[k]; rows = m.get('rows') or []
        hook = t['lid'].format(l=m['label'], n=rows[0][1], v=rows[0][3]) if rows else m['label']
        il = lg if os.path.exists(os.path.join(R, 'img', f'{lg}-{k}.webp')) else 'en'
        feat += f'<a class="card" href="{M.url(lg, gsl, s)}"><img src="/img/{il}-{k}.webp" alt="{E(m["title"] or m["label"])}" loading="lazy" width="800" height="420"><div class="t"><b>{E(m["title"] or m["label"])}</b><span>{E(hook)}</span></div></a>'
    tiles = ''.join(f'<a class="tile" href="/{mc["dir"]}/{gsl}"><b>{E(g)}</b><small>{E(t["nm1"] if len(ms) == 1 else t["nm"].format(n=len(ms)))}</small></a>' for g, gsl, ms in G if ms)
    chips = ''.join(f'<a href="/{c["dir"]}/{CS[i]}">{E(names[i])}</a>' for i in TOPC if i in CS and names.get(i))
    news = ''.join(f'<li><time datetime="{d}">{d[8:10]}/{d[5:7]}/{d[:4]}</time><span>' + (f'<a href="/{(lp if lg == "pt" else le)}">{E(tp if lg == "pt" else te)}</a>' if lp else E(tp if lg == 'pt' else te)) + '</span></li>' for d, tp, te, lp, le in NEWS) if lg in ('pt', 'en') else ''
    lgs = ' · '.join(f'<a href="/{x}" hreflang="{T[x]["lang"]}">{n}</a>' for x, n in [('pt', 'Português'), ('en', 'English'), ('es', 'Español'), ('fr', 'Français'), ('de', 'Deutsch'), ('it', 'Italiano')] if x != lg and x in T)
    hero = lg if os.path.exists(os.path.join(R, 'img', f'hero-{lg}.webp')) else 'en'
    cf = f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token": "{P.TOK}"}}\'></script>' if P.TOK else ''
    ld = {"@context": "https://schema.org", "@type": "WebSite", "name": t['nome'], "url": SITE + canon, "inLanguage": t['lang'], "description": t['desc'],
          "potentialAction": {"@type": "SearchAction", "target": SITE + t['mapa'] + "?q={search_term_string}", "query-input": "required name=search_term_string"}}
    alts = ''.join(f'<link rel="alternate" hreflang="{T[x]["lang"]}" href="{SITE}/{x}">' for x in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{SITE}/">'
    page = f"""<!DOCTYPE html>
<html lang="{t['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<script>{head_js}</script>
<title>{E(t['title'])}</title><meta name="description" content="{E(t['desc'])}"><link rel="canonical" href="{SITE}{canon}">{alts}
<meta property="og:title" content="{E(t['title'])}"><meta property="og:description" content="{E(t['desc'])}"><meta property="og:image" content="{SITE}/og.png"><meta property="og:url" content="{SITE}{canon}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="preload" as="image" href="/img/hero-{hero}.webp">{FONTS}<style>{CSS}</style>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></head>
<body><header class="top"><div class="wrap"><a class="logo" href="/{lg}">{E(t['nome'])}</a><nav>{nav}</nav></div></header>
<div class="hero"><img class="bg" src="/img/hero-{hero}.webp" alt="" width="1600" height="840"><div class="wrap"><h1>{E(t['h1'])}</h1><p class="sub">{E(t['sub'])}</p>
<div class="search"><input id="q" type="search" autocomplete="off" placeholder="{E(t['busca'])}" aria-label="{E(t['busca'])}"><div class="res" id="res"></div></div>
<a class="cta" href="{t['mapa']}">{E(t['abrir'])} →</a></div></div>
<main class="wrap">
<section><h2>{E(t['dest'])}</h2><div class="cards">{feat}</div><a class="more" href="/{mc['dir']}">{E(t['todosm'])}</a></section>
<section><h2>{E(t['temas'])}</h2><div class="tiles">{tiles}</div></section>
<section><h2>{E(t['paises'])}</h2><div class="chips">{chips}</div><a class="more" href="/{c['dir']}">{E(t['todos'].format(n=len(CS)))}</a></section>
<section><h2>{E(t['conf'])}</h2><div class="trust">{''.join(f'<div><b>{E(a)}</b><p>{E(b)}</p></div>' for a, b in (t['c1'], t['c2'], t['c3']))}</div><a class="more" href="/{t['fp'][1]}">{E(t['fontes'])}</a></section>
{f'<section><h2>{E(t["novid"])}</h2><ul class="news">{news}</ul></section>' if news else ''}
</main>
<footer><div class="wrap"><p>{E(t['rod'])}</p><p><a href="/{t['fp'][0]}">{t['fp'][3]}</a> · <a href="/{t['fp'][1]}">{t['fp'][4]}</a> · <a href="/{t['fp'][2]}">{t['fp'][5]}</a> · {P.contato(lg)}</p><p>{E(t['lgs'])}: {lgs}</p></div></footer>
<script>const IX={json.dumps(idx, ensure_ascii=False)};const N=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();
const q=document.getElementById('q'),r=document.getElementById('res');let sel=-1;
function show(){{const v=N(q.value.trim());if(!v){{r.style.display='none';return}}const a=IX.filter(x=>x[3].includes(v)).sort((x,y)=>(x[3].startsWith(v)?0:1)-(y[3].startsWith(v)?0:1)||x[0].length-y[0].length).slice(0,8);sel=-1;
r.innerHTML=a.map(x=>'<a href="'+x[1]+'"><span>'+x[0].replace(/</g,'&lt;')+'</span><small>'+x[2]+'</small></a>').join('');r.style.display=a.length?'block':'none'}}
q.addEventListener('input',show);q.addEventListener('keydown',e=>{{const L=r.querySelectorAll('a');if(!L.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){{e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+L.length)%L.length;L.forEach((x,i)=>x.classList.toggle('on',i===sel))}}else if(e.key==='Enter'){{location.href=(L[sel]||L[0]).href}}}});
document.addEventListener('click',e=>{{if(!e.target.closest('.search'))r.style.display='none'}});</script>{cf}
</body></html>"""
    open(os.path.join(R, fname), 'w', encoding='utf-8').write(page)
if __name__ == '__main__':
    for lg in LANGS: build(lg, lg + '.html')
    build('en', 'index.html', True); print('ok', LANGS)
