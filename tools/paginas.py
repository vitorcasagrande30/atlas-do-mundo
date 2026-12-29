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
    t = {'pt': 'página de tópicos do projeto no GitHub', 'en': "project's issue page on GitHub"}.get(lg) or ISS[lg]
    return f'<a href="{ISSUES}">{t}</a>'
L = {
 'pt': dict(lang='pt-BR', home='/pt', nome='Atlas do Mundo', pags={'mapas':'Mapas','paises':'Países','comparar':'Comparar','sobre':'Sobre','fontes':'Fontes e metodologia','privacidade':'Privacidade'}, abrir='Abrir o mapa', mapa='/mapa',
   rod='Projeto independente e sem fins comerciais. Dados de fontes oficiais e acadêmicas, citadas em cada mapa.'),
 'en': dict(lang='en', home='/en', nome='Atlas of the World', pags={'maps':'Maps','countries':'Countries','compare':'Compare','about':'About','sources':'Sources and methodology','privacy':'Privacy'}, abrir='Open the map', mapa='/map',
   rod='Independent, non-commercial project. Data from official and academic sources, cited on every map.'),
}
L.update({
 'es': dict(lang='es', home='/es', nome='Atlas del Mundo', pags={'es/mapas':'Mapas','es/paises':'Países','es/comparar':'Comparar','es/acerca':'Acerca de','es/fuentes':'Fuentes y metodología','es/privacidad':'Privacidad'}, abrir='Abrir el mapa', mapa='/mapa-es',
   rod='Proyecto independiente y sin fines comerciales. Datos de fuentes oficiales y académicas, citadas en cada mapa.'),
 'fr': dict(lang='fr', home='/fr', nome='Atlas du Monde', pags={'fr/cartes':'Cartes','fr/pays':'Pays','fr/comparer':'Comparer','fr/a-propos':'À propos','fr/sources':'Sources et méthodologie','fr/confidentialite':'Confidentialité'}, abrir='Ouvrir la carte', mapa='/carte',
   rod='Projet indépendant et sans but commercial. Données de sources officielles et académiques, citées sur chaque carte.'),
 'de': dict(lang='de', home='/de', nome='Atlas der Welt', pags={'de/karten':'Karten','de/laender':'Länder','de/vergleichen':'Vergleichen','de/ueber':'Über','de/quellen':'Quellen und Methodik','de/datenschutz':'Datenschutz'}, abrir='Karte öffnen', mapa='/karte',
   rod='Unabhängiges, nicht kommerzielles Projekt. Daten aus amtlichen und wissenschaftlichen Quellen, auf jeder Karte angegeben.'),
 'it': dict(lang='it', home='/it', nome='Atlante del Mondo', pags={'it/mappe':'Mappe','it/paesi':'Paesi','it/confronta':'Confronta','it/chi-siamo':'Chi siamo','it/fonti':'Fonti e metodologia','it/privacy':'Privacy'}, abrir='Apri la mappa', mapa='/mappa',
   rod='Progetto indipendente e senza scopo di lucro. Dati da fonti ufficiali e accademiche, citate in ogni mappa.'),
})
KIND = {'pt': {'sobre':'sobre','fontes':'fontes','priv':'privacidade'}, 'en': {'sobre':'about','fontes':'sources','priv':'privacy'},
        'es': {'sobre':'es/acerca','fontes':'es/fuentes','priv':'es/privacidad'}, 'fr': {'sobre':'fr/a-propos','fontes':'fr/sources','priv':'fr/confidentialite'},
        'de': {'sobre':'de/ueber','fontes':'de/quellen','priv':'de/datenschutz'}, 'it': {'sobre':'it/chi-siamo','fontes':'it/fonti','priv':'it/privacy'}}
LNAME = {'pt': 'PT', 'en': 'EN', 'es': 'ES', 'fr': 'FR', 'de': 'DE', 'it': 'IT'}
def LANGS():
    return [lg for lg in L if lg in ('pt', 'en') or (os.path.exists(os.path.join(R, 'tools', f'mapas_{lg}.json')) and os.path.exists(os.path.join(R, 'tools', f'paises_{lg}.json')))]
CSS = """:root{--bg:#14120e;--ink:#efe6d2;--mute:#a89d86;--gold:#e3c35a;--line:rgba(255,240,210,.14)}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Inter,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:var(--gold)}header,main,footer{max-width:860px;margin:0 auto;padding:0 20px}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-top:22px;padding-bottom:18px;border-bottom:1px solid var(--line)}
.logo{font-family:Cinzel,Georgia,serif;font-weight:800;letter-spacing:.14em;color:var(--gold);text-decoration:none;font-size:20px;text-transform:uppercase}
nav a{margin-left:16px;text-decoration:none;color:var(--ink);font-size:14.5px}nav a.on{color:var(--gold)}
.cta{display:inline-block;margin:6px 0 0;padding:10px 16px;border:1px solid var(--gold);border-radius:10px;text-decoration:none;font-weight:600}
h1{font-family:Cinzel,Georgia,serif;font-size:30px;letter-spacing:.04em;margin:34px 0 8px}h2{font-size:19px;margin:30px 0 8px;color:var(--gold)}
.lead{color:var(--mute);font-size:17px;margin-top:0}dl{margin:0}dt{font-weight:600;margin-top:14px}dd{margin:2px 0 0;color:#d8cfbc;font-size:14.5px}
footer{margin-top:48px;padding-top:18px;padding-bottom:40px;border-top:1px solid var(--line);color:var(--mute);font-size:13.5px}footer a{color:var(--mute)}.lgs{margin-left:14px;font-size:12.5px}.lgs a{margin-left:8px;color:var(--mute)}"""
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Inter:wght@400;600&display=swap" rel="stylesheet">'
def page(lg, slug, title, desc, body, tok):
    c = L[lg]; kind = next(k for k, v in KIND[lg].items() if v == slug)
    alts = {o: KIND[o][kind] for o in LANGS() if o != lg}
    nav = ''.join(f'<a href="/{s}"{" class=on" if s == slug else ""}>{E(t)}</a>' for s, t in c['pags'].items())
    nav += '<span class="lgs">' + ''.join(f'<a href="/{alts[o]}" hreflang="{L[o]["lang"]}">{LNAME[o]}</a>' for o in L if o in alts) + '</span>'
    cf = f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token": "{tok}"}}\'></script>' if tok else ''
    return f"""<!DOCTYPE html>
<html lang="{c['lang']}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)} · {E(c['nome'])}</title><meta name="description" content="{E(desc)}">
<link rel="canonical" href="{SITE}/{slug}"><link rel="alternate" hreflang="{c['lang']}" href="{SITE}/{slug}">{''.join(f'<link rel="alternate" hreflang="{L[o]["lang"]}" href="{SITE}/{alts[o]}">' for o in alts)}
<meta property="og:title" content="{E(title)} · {E(c['nome'])}"><meta property="og:description" content="{E(desc)}"><meta property="og:image" content="{SITE}/og.png"><meta property="og:url" content="{SITE}/{slug}"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">{FONTS}<style>{CSS}</style></head>
<body><header><a class="logo" href="{c['home']}">{E(c['nome'])}</a><nav>{nav}</nav></header>
<main>{body}</main>
<footer><p>{E(c['rod'])}</p><p><a href="{c['mapa']}">{E(c['abrir'])}</a> · {contato(lg)}</p></footer>{cf}
</body></html>"""
def groups(lg):
    if lg in M: return M[lg]
    d = json.load(open(os.path.join(R, 'tools', f'mapas_{lg}.json'), encoding='utf-8'))
    by = {m['k']: m for m in d['maps'] if m and not m.get('err')}
    return [(g, [[k, by[k].get('label'), by[k].get('title'), by[k].get('desc'), by[k].get('src')] for k in ks if k in by]) for g, ks in d['groups']]
def n_maps(lg): return sum(len(g[1]) for g in groups(lg))

SOBRE = {
 'es': ("""<h1>Acerca del Atlas del Mundo</h1><p class="lead">{n} mapas interactivos sobre economía, Estado, comercio, población, sociedad, clima, energía, turismo y más, siempre con la fuente y el año de cada cifra.</p>
<p><a class="cta" href="/mapa-es">Abrir el mapa</a></p>
<h2>Qué es</h2><p>El Atlas del Mundo reúne datos de fuentes oficiales y académicas (Banco Mundial, FMI, ONU, OCDE, bancos centrales, institutos de estadística) en un solo mapa. Toque un país para ver su ficha, compare dos países, recorra la línea de tiempo y vea de dónde viene cada cifra.</p>
<h2>Cómo se tratan los datos</h2><p>Cada mapa indica qué es dato observado, qué es proyección oficial y qué es estimación de terceros. Cuando el Atlas hace un cálculo propio, aparece marcado como cálculo del Atlas, con el método escrito. La lista completa está en <a href="/es/fuentes">Fuentes y metodología</a>.</p>
<h2>Quién lo hace</h2><p>Proyecto independiente y sin fines comerciales de Vitor Rodolfo Haluch Casagrande, de São Paulo (Brasil). Hecho con ayuda de herramientas de inteligencia artificial; los datos y textos se verifican con las fuentes citadas.</p>
<h2>Contacto</h2><p>¿Encontró un error, tiene una sugerencia o quiere usar los mapas? {c}.</p>""", 'Escriba a ', 'Use la '),
 'fr': ("""<h1>À propos de l'Atlas du Monde</h1><p class="lead">{n} cartes interactives sur l'économie, l'État, le commerce, la population, la société, le climat, l'énergie, le tourisme et plus, toujours avec la source et l'année de chaque chiffre.</p>
<p><a class="cta" href="/carte">Ouvrir la carte</a></p>
<h2>Ce que c'est</h2><p>L'Atlas du Monde réunit des données de sources officielles et académiques (Banque mondiale, FMI, ONU, OCDE, banques centrales, instituts de statistique) sur une seule carte. Touchez un pays pour voir sa fiche, comparez deux pays, parcourez la frise chronologique et voyez d'où vient chaque chiffre.</p>
<h2>Comment les données sont traitées</h2><p>Chaque carte indique ce qui est donnée observée, projection officielle ou estimation de tiers. Quand l'Atlas fait son propre calcul, il est signalé comme calcul de l'Atlas, avec la méthode écrite. La liste complète est dans <a href="/fr/sources">Sources et méthodologie</a>.</p>
<h2>Qui le fait</h2><p>Projet indépendant et sans but commercial de Vitor Rodolfo Haluch Casagrande, de São Paulo (Brésil). Réalisé avec l'aide d'outils d'intelligence artificielle ; données et textes sont vérifiés auprès des sources citées.</p>
<h2>Contact</h2><p>Vous avez trouvé une erreur, une suggestion ou voulez utiliser les cartes ? {c}.</p>""", 'Écrivez à ', 'Utilisez la '),
 'de': ("""<h1>Über den Atlas der Welt</h1><p class="lead">{n} interaktive Karten zu Wirtschaft, Staat, Handel, Bevölkerung, Gesellschaft, Klima, Energie, Tourismus und mehr, immer mit Quelle und Jahr jeder Zahl.</p>
<p><a class="cta" href="/karte">Karte öffnen</a></p>
<h2>Was es ist</h2><p>Der Atlas der Welt bündelt Daten aus amtlichen und wissenschaftlichen Quellen (Weltbank, IWF, UNO, OECD, Zentralbanken, Statistikämter) in einer einzigen Karte. Tippen Sie auf ein Land, um seinen Steckbrief zu sehen, vergleichen Sie zwei Länder, bewegen Sie sich auf der Zeitleiste und sehen Sie, woher jede Zahl stammt.</p>
<h2>Wie die Daten behandelt werden</h2><p>Jede Karte zeigt, was beobachtete Daten, was amtliche Projektion und was Schätzung Dritter ist. Wo der Atlas selbst rechnet, ist das als Berechnung des Atlas gekennzeichnet, mit beschriebener Methode. Die vollständige Liste steht unter <a href="/de/quellen">Quellen und Methodik</a>.</p>
<h2>Wer es macht</h2><p>Ein unabhängiges, nicht kommerzielles Projekt von Vitor Rodolfo Haluch Casagrande aus São Paulo (Brasilien). Mit Hilfe von KI-Werkzeugen erstellt; Daten und Texte werden mit den genannten Quellen abgeglichen.</p>
<h2>Kontakt</h2><p>Einen Fehler gefunden, einen Vorschlag oder Interesse an den Karten? {c}.</p>""", 'Schreiben Sie an ', 'Nutzen Sie die '),
 'it': ("""<h1>Chi siamo: l'Atlante del Mondo</h1><p class="lead">{n} mappe interattive su economia, Stato, commercio, popolazione, società, clima, energia, turismo e altro, sempre con la fonte e l'anno di ogni cifra.</p>
<p><a class="cta" href="/mappa">Apri la mappa</a></p>
<h2>Che cos'è</h2><p>L'Atlante del Mondo riunisce dati di fonti ufficiali e accademiche (Banca Mondiale, FMI, ONU, OCSE, banche centrali, istituti di statistica) in un'unica mappa. Tocca un paese per vederne la scheda, confronta due paesi, muoviti sulla linea del tempo e scopri da dove viene ogni cifra.</p>
<h2>Come vengono trattati i dati</h2><p>Ogni mappa indica cosa è dato osservato, cosa è proiezione ufficiale e cosa è stima di terzi. Quando l'Atlante fa un calcolo proprio, è segnalato come calcolo dell'Atlante, con il metodo scritto. L'elenco completo è in <a href="/it/fonti">Fonti e metodologia</a>.</p>
<h2>Chi lo fa</h2><p>Progetto indipendente e senza scopo di lucro di Vitor Rodolfo Haluch Casagrande, di San Paolo (Brasile). Realizzato con l'aiuto di strumenti di intelligenza artificiale; dati e testi vengono verificati con le fonti citate.</p>
<h2>Contatti</h2><p>Hai trovato un errore, hai un suggerimento o vuoi usare le mappe? {c}.</p>""", 'Scrivi a ', 'Usa la '),
}
ISS = {'es': 'página de temas del proyecto en GitHub', 'fr': 'page des tickets du projet sur GitHub', 'de': 'Issue-Seite des Projekts auf GitHub', 'it': 'pagina delle segnalazioni del progetto su GitHub'}
FONTH = {
 'es': '<h1>Fuentes y metodología</h1><p class="lead">De dónde viene cada mapa del Atlas. Las cifras son las publicadas por la fuente; cuando hay cálculo propio, el mapa lo indica.</p><h2>Cómo leer las etiquetas</h2><dl><dt>Observado</dt><dd>Dato medido y publicado por una fuente oficial o académica.</dd><dt>Proyección oficial</dt><dd>Proyección de un organismo oficial (ONU, FMI, bancos centrales).</dd><dt>Estimación publicada</dt><dd>Estimación de un estudio o índice de terceros; no es dato medido.</dd><dt>Cálculo del Atlas</dt><dd>Índice armado por el Atlas a partir de datos observados, con el método en la leyenda.</dd></dl>',
 'fr': "<h1>Sources et méthodologie</h1><p class=\"lead\">D'où vient chaque carte de l'Atlas. Les chiffres sont ceux publiés par la source ; quand il y a un calcul propre, la carte le signale.</p><h2>Lire les étiquettes</h2><dl><dt>Observé</dt><dd>Donnée mesurée et publiée par une source officielle ou académique.</dd><dt>Projection officielle</dt><dd>Projection d'un organisme officiel (ONU, FMI, banques centrales).</dd><dt>Estimation publiée</dt><dd>Estimation d'une étude ou d'un indice de tiers ; ce n'est pas une donnée mesurée.</dd><dt>Calcul de l'Atlas</dt><dd>Indice construit par l'Atlas à partir de données observées, avec la méthode dans la légende.</dd></dl>",
 'de': '<h1>Quellen und Methodik</h1><p class="lead">Woher jede Karte des Atlas stammt. Die Zahlen sind so, wie die Quelle sie veröffentlicht; rechnet der Atlas selbst, sagt die Karte das.</p><h2>Die Kennzeichnungen lesen</h2><dl><dt>Beobachtet</dt><dd>Gemessene Daten, veröffentlicht von einer amtlichen oder wissenschaftlichen Quelle.</dd><dt>Amtliche Projektion</dt><dd>Projektion einer amtlichen Stelle (UNO, IWF, Zentralbanken).</dd><dt>Veröffentlichte Schätzung</dt><dd>Schätzung aus einer Studie oder einem Index Dritter; keine gemessenen Daten.</dd><dt>Berechnung des Atlas</dt><dd>Vom Atlas aus beobachteten Daten gebildeter Index, Methode in der Legende.</dd></dl>',
 'it': "<h1>Fonti e metodologia</h1><p class=\"lead\">Da dove viene ogni mappa dell'Atlante. Le cifre sono quelle pubblicate dalla fonte; quando c'è un calcolo proprio, la mappa lo segnala.</p><h2>Come leggere le etichette</h2><dl><dt>Osservato</dt><dd>Dato misurato e pubblicato da una fonte ufficiale o accademica.</dd><dt>Proiezione ufficiale</dt><dd>Proiezione di un ente ufficiale (ONU, FMI, banche centrali).</dd><dt>Stima pubblicata</dt><dd>Stima di uno studio o indice di terzi; non è un dato misurato.</dd><dt>Calcolo dell'Atlante</dt><dd>Indice costruito dall'Atlante a partire da dati osservati, con il metodo nella legenda.</dd></dl>",
}
PRIV = {
 'es': """<h1>Privacidad</h1><p class="lead">El Atlas no pide registro, no usa cookies y no vende datos.</p>
<h2>Conteo de visitas</h2><p>Usamos Cloudflare Web Analytics, que cuenta visitas sin cookies y sin identificar personas: registra página, país, tipo de dispositivo y navegador de forma agregada.</p>
<h2>Preferencias en su navegador</h2><p>El sitio guarda en su propio navegador (almacenamiento local) el idioma elegido, el tamaño del texto, la posición de las ventanas y si ya vio el mensaje de bienvenida. Eso no sale de su dispositivo.</p>
<h2>Servicios de terceros</h2><p>Para mostrar fotos y resúmenes de lugares turísticos, el sitio consulta Wikidata, Wikipedia y Wikimedia Commons; de cerca, el mapa de calles viene de OpenStreetMap. Estos servicios reciben la dirección IP de su dispositivo, como en cualquier acceso a internet.</p>
<h2>Contacto</h2><p>{c}</p>""",
 'fr': """<h1>Confidentialité</h1><p class="lead">L'Atlas ne demande aucune inscription, n'utilise pas de cookies et ne vend pas de données.</p>
<h2>Comptage des visites</h2><p>Nous utilisons Cloudflare Web Analytics, qui compte les visites sans cookies et sans identifier les personnes : il enregistre de façon agrégée la page, le pays, le type d'appareil et le navigateur.</p>
<h2>Préférences dans votre navigateur</h2><p>Le site conserve dans votre propre navigateur (stockage local) la langue choisie, la taille du texte, la position des fenêtres et si vous avez déjà vu le message d'accueil. Cela ne quitte pas votre appareil.</p>
<h2>Services tiers</h2><p>Pour afficher photos et résumés des lieux touristiques, le site interroge Wikidata, Wikipédia et Wikimedia Commons ; de près, le plan des rues vient d'OpenStreetMap. Ces services reçoivent l'adresse IP de votre appareil, comme pour tout accès à internet.</p>
<h2>Contact</h2><p>{c}</p>""",
 'de': """<h1>Datenschutz</h1><p class="lead">Der Atlas verlangt keine Anmeldung, nutzt keine Cookies und verkauft keine Daten.</p>
<h2>Besucherzählung</h2><p>Wir nutzen Cloudflare Web Analytics, das Besuche ohne Cookies und ohne Personen zu identifizieren zählt: Seite, Land, Gerätetyp und Browser werden zusammengefasst erfasst.</p>
<h2>Einstellungen in Ihrem Browser</h2><p>Die Seite speichert in Ihrem eigenen Browser (lokaler Speicher) die gewählte Sprache, die Textgröße, die Position der Fenster und ob Sie die Begrüßung schon gesehen haben. Das verlässt Ihr Gerät nicht.</p>
<h2>Dienste Dritter</h2><p>Für Fotos und Kurztexte zu Sehenswürdigkeiten ruft die Seite Wikidata, Wikipedia und Wikimedia Commons ab; in der Nahansicht stammt der Stadtplan von OpenStreetMap. Diese Dienste erhalten die IP-Adresse Ihres Geräts, wie bei jedem Internetzugriff.</p>
<h2>Kontakt</h2><p>{c}</p>""",
 'it': """<h1>Privacy</h1><p class="lead">L'Atlante non chiede registrazione, non usa cookie e non vende dati.</p>
<h2>Conteggio delle visite</h2><p>Usiamo Cloudflare Web Analytics, che conta le visite senza cookie e senza identificare le persone: registra in forma aggregata pagina, paese, tipo di dispositivo e browser.</p>
<h2>Preferenze nel tuo browser</h2><p>Il sito salva nel tuo browser (memoria locale) la lingua scelta, la dimensione del testo, la posizione delle finestre e se hai già visto il messaggio di benvenuto. Questo non lascia il tuo dispositivo.</p>
<h2>Servizi di terzi</h2><p>Per mostrare foto e riassunti dei luoghi turistici, il sito interroga Wikidata, Wikipedia e Wikimedia Commons; da vicino, la mappa stradale viene da OpenStreetMap. Questi servizi ricevono l'indirizzo IP del tuo dispositivo, come in qualsiasi accesso a internet.</p>
<h2>Contatti</h2><p>{c}</p>""",
}
META = {
 'es': (('Acerca de', 'Qué es el Atlas del Mundo, quién lo hace y cómo se tratan los datos.'), ('Fuentes y metodología', 'La fuente de cada mapa del Atlas del Mundo y cómo leer las etiquetas de dato observado, proyección y estimación.'), ('Privacidad', 'El Atlas del Mundo no usa cookies, no pide registro y no vende datos.')),
 'fr': (('À propos', "Ce qu'est l'Atlas du Monde, qui le fait et comment les données sont traitées."), ('Sources et méthodologie', "La source de chaque carte de l'Atlas du Monde et comment lire les étiquettes donnée observée, projection et estimation."), ('Confidentialité', "L'Atlas du Monde n'utilise pas de cookies, ne demande aucune inscription et ne vend pas de données.")),
 'de': (('Über', 'Was der Atlas der Welt ist, wer ihn macht und wie die Daten behandelt werden.'), ('Quellen und Methodik', 'Die Quelle jeder Karte im Atlas der Welt und wie man die Kennzeichnungen beobachtet, Projektion und Schätzung liest.'), ('Datenschutz', 'Der Atlas der Welt nutzt keine Cookies, verlangt keine Anmeldung und verkauft keine Daten.')),
 'it': (('Chi siamo', "Cos'è l'Atlante del Mondo, chi lo fa e come vengono trattati i dati."), ('Fonti e metodologia', "La fonte di ogni mappa dell'Atlante del Mondo e come leggere le etichette dato osservato, proiezione e stima."), ('Privacy', "L'Atlante del Mondo non usa cookie, non chiede registrazione e non vende dati.")),
}
LIC = {   # L1: licença do conteúdo do Atlas (decisão do Vítor, 29/12/2026: CC BY-NC 4.0). Os dados de cada fonte seguem a licença da fonte, listada em Fontes.
 'pt': ('Licença', 'Mapas, textos e cálculos do Atlas: <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.pt_BR" rel="license noopener" target="_blank">Creative Commons Atribuição-NãoComercial 4.0 (CC BY-NC 4.0)</a>. Pode copiar e adaptar citando o Atlas do Mundo, sem uso comercial. Os dados de cada fonte seguem a licença da própria fonte, indicada em Fontes e metodologia.'),
 'en': ('Licence', 'Atlas maps, texts and calculations: <a href="https://creativecommons.org/licenses/by-nc/4.0/" rel="license noopener" target="_blank">Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)</a>. You may copy and adapt them with credit to Atlas of the World, for non-commercial use. Each source’s data keeps that source’s licence, listed under Sources and methodology.'),
 'es': ('Licencia', 'Mapas, textos y cálculos del Atlas: <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.es" rel="license noopener" target="_blank">Creative Commons Atribución-NoComercial 4.0 (CC BY-NC 4.0)</a>. Puede copiarlos y adaptarlos citando el Atlas del Mundo, sin uso comercial. Los datos de cada fuente siguen la licencia de la propia fuente, indicada en Fuentes y metodología.'),
 'fr': ('Licence', 'Cartes, textes et calculs de l’Atlas : <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.fr" rel="license noopener" target="_blank">Creative Commons Attribution - Pas d’utilisation commerciale 4.0 (CC BY-NC 4.0)</a>. Vous pouvez les copier et les adapter en citant l’Atlas du Monde, sans usage commercial. Les données de chaque source suivent la licence de cette source, indiquée dans Sources et méthodologie.'),
 'de': ('Lizenz', 'Karten, Texte und Berechnungen des Atlas: <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.de" rel="license noopener" target="_blank">Creative Commons Namensnennung - Nicht kommerziell 4.0 (CC BY-NC 4.0)</a>. Kopieren und Bearbeiten mit Nennung des Atlas der Welt erlaubt, nicht kommerziell. Die Daten jeder Quelle unterliegen der Lizenz dieser Quelle, angegeben unter Quellen und Methodik.'),
 'it': ('Licenza', 'Mappe, testi e calcoli dell’Atlante: <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.it" rel="license noopener" target="_blank">Creative Commons Attribuzione - Non commerciale 4.0 (CC BY-NC 4.0)</a>. Puoi copiarli e adattarli citando l’Atlante del Mondo, senza uso commerciale. I dati di ogni fonte seguono la licenza della fonte stessa, indicata in Fonti e metodologia.')}
def lic(lg):
    t, x = LIC.get(lg, LIC['en']); return f'<h2>{t}</h2><p>{x}</p>'
def sobre(lg):
    h = _sobre(lg); i = h.rfind('<h2>')      # a licença entra antes do contato, que é sempre a última seção
    return h[:i] + lic(lg) + h[i:] if i > 0 else h + lic(lg)
def _sobre(lg):
    n = n_maps(lg)
    if lg in SOBRE:
        t, w, u = SOBRE[lg]; return t.replace('{n}', str(n)).replace('{c}', (w if CT else u) + contato(lg))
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
    h = FONTH[lg] if lg in FONTH else ('<h1>Fontes e metodologia</h1><p class="lead">De onde vem cada mapa do Atlas. Os números são os publicados pela fonte; quando há conta própria, o mapa avisa.</p>'
         '<h2>Como ler os selos</h2><dl><dt>Observado</dt><dd>Dado medido e publicado por uma fonte oficial ou acadêmica.</dd><dt>Projeção oficial</dt><dd>Projeção de um órgão oficial (ONU, IBGE, FMI, bancos centrais).</dd><dt>Estimativa publicada</dt><dd>Estimativa de estudo ou índice de terceiros; não é dado medido.</dd><dt>Cálculo do Atlas</dt><dd>Índice montado pelo Atlas a partir de dados observados, com o método na legenda.</dd></dl>'
         if lg == 'pt' else
         '<h1>Sources and methodology</h1><p class="lead">Where every map in the Atlas comes from. Numbers are as published by the source; when the Atlas does its own calculation, the map says so.</p>'
         '<h2>Reading the labels</h2><dl><dt>Observed</dt><dd>Measured data published by an official or academic source.</dd><dt>Official projection</dt><dd>Projection by an official body (UN, IBGE, IMF, central banks).</dd><dt>Published estimate</dt><dd>Estimate from a third-party study or index; not measured data.</dd><dt>Atlas calculation</dt><dd>Index built by the Atlas from observed data, with the method in the legend.</dd></dl>')
    for g, ms in groups(lg):
        h += f'<h2>{E(g)}</h2><dl>' + ''.join(f'<dt>{E(m[1])}</dt><dd>{E(m[4] or "")}</dd>' for m in ms if m[4]) + '</dl>'
    return h + lic(lg)
def priv(lg):
    if lg in PRIV: return PRIV[lg].replace('{c}', contato(lg))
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
    for lg in LANGS():
        if lg in META:
            for (t, d), f, kind in zip(META[lg], (sobre, fontes, priv), ('sobre', 'fontes', 'priv')): D[(lg, KIND[lg][kind])] = (t, d, f)
    urls = []
    for (lg, slug), (t, d, f) in D.items():
        os.makedirs(os.path.dirname(os.path.join(R, slug + '.html')), exist_ok=True)
        open(os.path.join(R, slug + '.html'), 'w', encoding='utf-8').write(page(lg, slug, t, d, f(lg), tok)); urls.append('/' + slug)
    langs = ['en', 'pt', 'es', 'fr', 'de', 'it']
    sm_extra = ['/mapa', '/map', '/mapa-es', '/carte', '/karte', '/mappa']
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for l in langs:
        alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{"pt-BR" if a == "pt" else a}" href="{SITE}/{a}"/>' for a in langs)
        sm.append(f'<url><loc>{SITE}/{l}</loc><lastmod>{HOJE}</lastmod>{alt}</url>')
    for u in sm_extra + urls: sm.append(f'<url><loc>{SITE}{u}</loc><lastmod>{HOJE}</lastmod></url>')
    for d in ['mapas', 'maps', 'paises', 'countries', 'comparar', 'compare', 'es', 'fr', 'de', 'it']:
        if os.path.exists(os.path.join(R, d + '.html')): sm.append(f'<url><loc>{SITE}/{d}</loc><lastmod>{HOJE}</lastmod></url>')
        for root, _, fs in sorted(os.walk(os.path.join(R, d))):
            for f in sorted(fs):
                if f.endswith('.html'):
                    rel = os.path.relpath(os.path.join(root, f), R)[:-5].replace(os.sep, '/')
                    sm.append(f'<url><loc>{SITE}/{rel}</loc><lastmod>{HOJE}</lastmod></url>')
    seen = set(); sm = [x for x in sm if not (x.startswith('<url><loc>') and (x.split('</loc>')[0] in seen or seen.add(x.split('</loc>')[0])))]
    sm.append('</urlset>')
    open(os.path.join(R, 'sitemap.xml'), 'w').write('\n'.join(sm) + '\n')
    open(os.path.join(R, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
    print('ok', urls, 'token' if tok else 'sem token', 'contato' if CT else 'sem contato')
if __name__ == '__main__':
    main()
