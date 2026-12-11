#!/usr/bin/env python3
"""Gera as páginas fixas do site (Sobre, Fontes, Privacidade em pt e en), sitemap.xml e robots.txt.
Fontes de cada mapa: tools/modos.json (extraído do próprio site: grupo, nome, título, descrição, fonte).
Contato: lido da variável de ambiente ATLAS_CONTATO (no GitHub, variável do repositório CONTATO_EMAIL);
sem ela, o contato aponta para os tópicos (issues) do repositório."""
import json, os, html, datetime, re
R = os.path.join(os.path.dirname(__file__), '..')
M = json.load(open(os.path.join(R, 'tools', 'modos.json'), encoding='utf-8'))
SITE = 'https://atlasoftheworld.org'
ISSUES = 'https://github.com/vitorcasagrande30/atlas-do-mundo/issues'
CT = os.environ.get('ATLAS_CONTATO', '').strip()
HOJE = datetime.date.today().isoformat()
E = html.escape
def contato(lg):
    if CT: return f'<a href="mailto:{E(CT)}">{E(CT)}</a>'
    return f'<a href="{ISSUES}">{"página de tópicos do projeto no GitHub" if lg == "pt" else "project's issue page on GitHub"}</a>'
L = {
 'pt': dict(lang='pt-BR', home='/pt', nome='Atlas do Mundo', pags={'mapas':'Mapas','paises':'Países','comparar':'Comparar','sobre':'Sobre','fontes':'Fontes e metodologia','privacidade':'Privacidade'}, abrir='Abrir o mapa', mapa='/mapa',
   rod='Projeto independente e sem fins comerciais. Dados de fontes oficiais e acadêmicas, citadas em cada mapa.'),
 'en': dict(lang='en', home='/en', nome='Atlas of the World', pags={'maps':'Maps','countries':'Countries','compare':'Compare','about':'About','sources':'Sources and methodology','privacy':'Privacy'}, abrir='Open the map', mapa='/map',
   rod='Independent, non-commercial project. Data from official and academic sources, cited on every map.'),
}
PAR = {'sobre':'about','fontes':'sources','privacidade':'privacy'}
CSS = """:root{--bg:#14120e;--ink:#efe6d2;--mute:#a89d86;--gold:#e3c35a;--line:rgba(255,240,210,.14)}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:var(--gold)}header,main,footer{max-width:860px;margin:0 auto;padding:0 20px}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-top:22px;padding-bottom:18px;border-bottom:1px solid var(--line)}
.logo{font-family:Cinzel,Georgia,serif;font-weight:800;letter-spacing:.14em;color:var(--gold);text-decoration:none;font-size:20px;text-transform:uppercase}
nav a{margin-left:16px;text-decoration:none;color:var(--ink);font-size:14.5px}nav a.on{color:var(--gold)}
.cta{display:inline-block;margin:6px 0 0;padding:10px 16px;border:1px solid var(--gold);border-radius:10px;text-decoration:none;font-weight:600}
h1{font-family:Cinzel,Georgia,serif;font-size:30px;letter-spacing:.04em;margin:34px 0 8px}h2{font-size:19px;margin:30px 0 8px;color:var(--gold)}
.lead{color:var(--mute);font-size:17px;margin-top:0}dl{margin:0}dt{font-weight:600;margin-top:14px}dd{margin:2px 0 0;color:#d8cfbc;font-size:14.5px}
footer{margin-top:48px;padding-top:18px;padding-bottom:40px;border-top:1px solid var(--line);color:var(--mute);font-size:13.5px}footer a{color:var(--mute)}"""
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Inter:wght@400;600&display=swap" rel="stylesheet">'
def page(lg, slug, title, desc, body, tok):
    c = L[lg]; other = 'en' if lg == 'pt' else 'pt'
    oslug = PAR.get(slug) or {v: k for k, v in PAR.items()}[slug]
    nav = ''.join(f'<a href="/{s}"{" class=on" if s == slug else ""}>{E(t)}</a>' for s, t in c['pags'].items())
    nav += f'<a href="/{oslug}" hreflang="{L[other]["lang"]}">{"English" if lg == "pt" else "Português"}</a>'
    cf = f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token": "{tok}"}}\'></script>' if tok else ''
    return f"""<!DOCTYPE html>
<html lang="{c['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)} · {E(c['nome'])}</title><meta name="description" content="{E(desc)}">
<link rel="canonical" href="{SITE}/{slug}"><link rel="alternate" hreflang="{c['lang']}" href="{SITE}/{slug}"><link rel="alternate" hreflang="{L[other]['lang']}" href="{SITE}/{oslug}">
<meta property="og:title" content="{E(title)} · {E(c['nome'])}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{SITE}/og.png"><meta property="og:url" content="{SITE}/{slug}"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">{FONTS}<style>{CSS}</style></head>
<body><header><a class="logo" href="{c['home']}">{E(c['nome'])}</a><nav>{nav}</nav></header>
<main>{body}</main>
<footer><p>{E(c['rod'])}</p><p><a href="{c['mapa']}">{E(c['abrir'])}</a> · {contato(lg)}</p></footer>{cf}
</body></html>"""
def n_maps(lg): return sum(len(g[1]) for g in M[lg])
def sobre(lg):
    n = n_maps(lg)
    if lg == 'pt':
        return f"""<h1>Sobre o Atlas do Mundo</h1><p class="lead">{n} mapas interativos sobre economia, Estado, comércio, população, sociedade, clima, energia, turismo e mais, sempre com a fonte e o ano de cada número.</p>
<p><a class="cta" href="/mapa">Abrir o mapa</a></p>
<h2>O que é</h2><p>O Atlas do Mundo reúne dados de fontes oficiais e acadêmicas (Banco Mundial, FMI, ONU, OCDE, IBGE, bancos centrais, institutos de estatística) num mapa só. Toque num país para ver a ficha, compare dois países, ande na linha do tempo e veja de onde vem cada número.</p>
<h2>Como os dados são tratados</h2><p>Cada mapa diz o que é dado observado, o que é projeção oficial e o que é estimativa de terceiros. Quando o Atlas faz uma conta própria, ela aparece marcada como cálculo do Atlas, com o método escrito. A lista completa está em <a href="/fontes">Fontes e metodologia</a>.</p>
<h2>Quem faz</h2><p>Projeto independente e sem fins comerciais de Vitor Rodolfo Haluch Casagrande, de São Paulo. Feito com apoio de ferramentas de inteligência artificial; dados e textos são conferidos contra as fontes citadas.</p>
<h2>Contato</h2><p>Encontrou um erro, tem uma sugestão ou quer usar os mapas? {('Escreva para ' if CT else 'Use a ')+contato(lg)}.</p>"""
    return f"""<h1>About Atlas of the World</h1><p class="lead">{n} interactive maps on economy, government, trade, population, society, climate, energy, tourism and more, always with the source and year of every number.</p>
<p><a class="cta" href="/map">Open the map</a></p>
<h2>What it is</h2><p>Atlas of the World brings together data from official and academic sources (World Bank, IMF, UN, OECD, central banks, national statistics offices) in a single map. Tap a country to see its profile, compare two countries, move along the timeline and see where every number comes from.</p>
<h2>How the data is handled</h2><p>Each map states what is observed data, what is an official projection and what is a third-party estimate. When the Atlas does its own calculation, it is labelled as an Atlas calculation, with the method written out. The full list is in <a href="/sources">Sources and methodology</a>.</p>
<h2>Who makes it</h2><p>An independent, non-commercial project by Vitor Rodolfo Haluch Casagrande, from São Paulo, Brazil. Built with the help of artificial intelligence tools; data and texts are checked against the cited sources.</p>
<h2>Contact</h2><p>Found an error, have a suggestion or want to use the maps? {('Write to ' if CT else 'Use the ')+contato(lg)}.</p>"""
def fontes(lg):
    h = ('<h1>Fontes e metodologia</h1><p class="lead">De onde vem cada mapa do Atlas. Os números são os publicados pela fonte; quando há conta própria, o mapa avisa.</p>'
         '<h2>Como ler os selos</h2><dl><dt>Observado</dt><dd>Dado medido e publicado por uma fonte oficial ou acadêmica.</dd><dt>Projeção oficial</dt><dd>Projeção de um órgão oficial (ONU, IBGE, FMI, bancos centrais).</dd><dt>Estimativa publicada</dt><dd>Estimativa de estudo ou índice de terceiros; não é dado medido.</dd><dt>Cálculo do Atlas</dt><dd>Índice montado pelo Atlas a partir de dados observados, com o método na legenda.</dd></dl>'
         if lg == 'pt' else
         '<h1>Sources and methodology</h1><p class="lead">Where every map in the Atlas comes from. Numbers are as published by the source; when the Atlas does its own calculation, the map says so.</p>'
         '<h2>Reading the labels</h2><dl><dt>Observed</dt><dd>Measured data published by an official or academic source.</dd><dt>Official projection</dt><dd>Projection by an official body (UN, IBGE, IMF, central banks).</dd><dt>Published estimate</dt><dd>Estimate from a third-party study or index; not measured data.</dd><dt>Atlas calculation</dt><dd>Index built by the Atlas from observed data, with the method in the legend.</dd></dl>')
    for g, ms in M[lg]:
        h += f'<h2>{E(g)}</h2><dl>' + ''.join(f'<dt>{E(m[1])}</dt><dd>{E(m[4] or "")}</dd>' for m in ms if m[4]) + '</dl>'
    return h
def priv(lg):
    if lg == 'pt':
        return f"""<h1>Privacidade</h1><p class="lead">O Atlas não pede cadastro, não usa cookies e não vende dados.</p>
<h2>Contagem de visitas</h2><p>Usamos o Cloudflare Web Analytics, que conta visitas sem cookies e sem identificar pessoas: registra página, país, tipo de aparelho e navegador de forma agregada.</p>
<h2>Preferências no seu navegador</h2><p>O site guarda no seu próprio navegador (armazenamento local) a língua escolhida, o tamanho do texto e se você já viu a mensagem de boas-vindas. Isso não sai do seu aparelho.</p>
<h2>Serviços de terceiros</h2><p>Para mostrar fotos e resumos dos lugares turísticos, o site busca dados na Wikidata, na Wikipédia e no Wikimedia Commons; de perto, o mapa de ruas vem do OpenStreetMap. Esses serviços recebem o endereço IP do seu aparelho como em qualquer acesso à internet.</p>
<h2>Contato</h2><p>{contato(lg)}</p>"""
    return f"""<h1>Privacy</h1><p class="lead">The Atlas asks for no sign-up, uses no cookies and sells no data.</p>
<h2>Visit counting</h2><p>We use Cloudflare Web Analytics, which counts visits without cookies and without identifying people: it records page, country, device type and browser in aggregate.</p>
<h2>Preferences in your browser</h2><p>The site stores in your own browser (local storage) the language you chose, the text size and whether you have seen the welcome message. This never leaves your device.</p>
<h2>Third-party services</h2><p>To show photos and summaries of tourist places, the site fetches data from Wikidata, Wikipedia and Wikimedia Commons; close up, the street map comes from OpenStreetMap. These services receive your device's IP address as with any internet request.</p>
<h2>Contact</h2><p>{contato(lg)}</p>"""
def main():
    m = re.search(r'data-cf-beacon=.\{"token": "([0-9a-f]+)"', open(os.path.join(R, 'pt.html'), encoding='utf-8').read())
    tok = m.group(1) if m else ''
    D = {('pt','sobre'):('Sobre','O que é o Atlas do Mundo, quem faz e como os dados são tratados.',sobre),
         ('pt','fontes'):('Fontes e metodologia','A fonte de cada um dos mapas do Atlas do Mundo e como ler os selos de dado observado, projeção e estimativa.',fontes),
         ('pt','privacidade'):('Privacidade','O Atlas do Mundo não usa cookies, não pede cadastro e não vende dados.',priv),
         ('en','about'):('About','What Atlas of the World is, who makes it and how the data is handled.',sobre),
         ('en','sources'):('Sources and methodology','The source of every map in Atlas of the World and how to read the observed, projection and estimate labels.',fontes),
         ('en','privacy'):('Privacy','Atlas of the World uses no cookies, asks for no sign-up and sells no data.',priv)}
    urls = []
    for (lg, slug), (t, d, f) in D.items():
        open(os.path.join(R, slug + '.html'), 'w', encoding='utf-8').write(page(lg, slug, t, d, f(lg), tok)); urls.append('/' + slug)
    langs = ['en', 'pt', 'es', 'fr', 'de', 'it']
    sm_extra = ['/mapa', '/map']
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for l in langs:
        alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{"pt-BR" if a == "pt" else a}" href="{SITE}/{a}"/>' for a in langs)
        sm.append(f'<url><loc>{SITE}/{l}</loc><lastmod>{HOJE}</lastmod>{alt}</url>')
    for u in sm_extra + urls: sm.append(f'<url><loc>{SITE}{u}</loc><lastmod>{HOJE}</lastmod></url>')
    for d in ['mapas', 'maps', 'paises', 'countries', 'comparar', 'compare']:
        if os.path.exists(os.path.join(R, d + '.html')): sm.append(f'<url><loc>{SITE}/{d}</loc><lastmod>{HOJE}</lastmod></url>')
        for root, _, fs in sorted(os.walk(os.path.join(R, d))):
            for f in sorted(fs):
                if f.endswith('.html'):
                    rel = os.path.relpath(os.path.join(root, f), R)[:-5].replace(os.sep, '/')
                    sm.append(f'<url><loc>{SITE}/{rel}</loc><lastmod>{HOJE}</lastmod></url>')
    sm.append('</urlset>')
    open(os.path.join(R, 'sitemap.xml'), 'w').write('\n'.join(sm) + '\n')
    open(os.path.join(R, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    print('ok', urls, 'token' if tok else 'sem token', 'contato' if CT else 'sem contato')
if __name__ == '__main__':
    main()
