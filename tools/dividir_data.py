"""G1b: divide o data.js. Fica no data.js só o que a primeira tela lê; o resto vai para d/dx_*.js,
que chegam depois da primeira tela (h0.js põe na fila) ou na hora em que um mapa pede (dx.js).

Uso:
  python3 tools/dividir_data.py            divide (aceita data.js inteiro ou já dividido: junta antes)
  python3 tools/dividir_data.py --juntar   regrava o data.js inteiro, sem d/dx_*.js (para editar à mão)

Quem edita um dado que está num pedaço: --juntar, editar, rodar de novo sem opção.
Os geradores que leem "names" do data.js continuam funcionando: names fica no núcleo.

Como o núcleo segura o lugar de cada parte que saiu:
- parte que o app guarda numa constante na abertura (ex.: const GOV = DATA.gov): um objeto com as mesmas
  chaves, cada uma um getter; quando o pedaço chega, os getters viram valores, no mesmo objeto;
- parte que ninguém lê na abertura: um getter na própria chave, que vira valor quando o pedaço chega.
Se algum código ler antes de o pedaço chegar, o getter busca o pedaço na hora (pedido síncrono) e segue:
o resultado é sempre o mesmo de antes; ATLAS_DXSYNC guarda cada vez que isso aconteceu.
"""
import json, os, re, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DJ = os.path.join(R, 'data.js')
D = os.path.join(R, 'd')

# a ordem das chaves de DATA não importa (só a tradução da abertura percorre DATA); ao juntar, as partes voltam no fim
# grupo -> partes. 'S' = segura o lugar com objeto de chaves (o app guarda a parte numa constante); 'G' = getter na chave
GRUPOS = {
    'dx_pais': [('DATA', 'alinh', 'S'), ('DATA', 'bruf', 'S'), ('DATA', 'gov', 'S'), ('DATA', 'haz', 'S'), ('DATA', 'kf', 'G'),
                ('DATA', 'prod', 'S'), ('DATA', 'prodx', 'S'), ('DATA', 'regdemo', 'S'), ('DATA', 'trocas', 'S'),
                ('DATA', 'corr', 'G'), ('DATA', 'estn', 'G'), ('DATA', 'demo', 'S'), ('DATA', 'obs', 'G')],
    'dx_com': [('DATA', 'trade', 'G')] + [('V32D', k, 'G') for k in ['bm', 'bx', 'ca', 'fdi', 'gdpn', 'mm', 'mr', 'mrn', 'ms', 'xs']],
    'dx_tur': [('V31D', 'arr', 'G'), ('V31D', 'whc', 'G'), ('V31D', 'rcp', 'G')],
    'dx_mais': [('DATA', 'capr', 'S'), ('DATA', 'gem2', 'S'), ('V31D', 'eth', 'G'), ('V31D', 'lang', 'G'), ('V31D', 'rel', 'S')],
}
OBJ = {'DATA': 'const DATA', 'V31D': 'const V31D', 'V32D': 'const V32D'}
MARCA = '/* G1b:'

RUNTIME = r"""/* G1b: partes do data.js que a primeira tela não lê estão em d/dx_*.js (gerado por tools/dividir_data.py) */
(function(){ var G=%s, O={DATA:DATA,V31D:V31D,V32D:V32D}, OK={}, PH={}, FAIL={};
  window.ATLAS_DXSYNC=[];
  function val(o,k,v,en){ Object.defineProperty(o,k,{value:v,writable:true,enumerable:en,configurable:true}); }
  function fill(g,d){ if(OK[g]) return; OK[g]=1; if(typeof L10N_WALK==='function') L10N_WALK(d);
    G[g].forEach(function(e){ var o=O[e[0]], k=e[1], v=d[e[0]+'.'+k];
      if(e[2]){ var ph=PH[e[0]+'.'+k]; for(var kk in v) val(ph,kk,v[kk],true); val(o,k,ph,true); } else val(o,k,v,true); }); }
  function sync(g,id){ if(OK[g]) return true; if(FAIL[g]) return false;
    try{ var x=new XMLHttpRequest(); x.open('GET',(window.ATLAS_ROOT||'')+'d/'+g+'.js'+(window.ATLAS_B? '?v='+window.ATLAS_B : ''),false); x.send(null);
      if(x.status!==200) throw new Error(x.status); window.ATLAS_DXSYNC.push(g+' '+id); (0,eval)(x.responseText); }catch(err){ FAIL[g]=1; return false; }
    if(window.CHUNK_DATA) delete CHUNK_DATA[g]; if(window.CHUNK_OK) CHUNK_OK[g]=1; return !!OK[g]; }
  Object.keys(G).forEach(function(g){ G[g].forEach(function(e){ var o=O[e[0]], k=e[1], id=e[0]+'.'+k;
    if(e[2]){ var ph={}; PH[id]=ph; e[2].forEach(function(kk){ Object.defineProperty(ph,kk,{enumerable:true,configurable:true,
        get:function(){ return sync(g,id+'.'+kk)? ph[kk] : undefined; }, set:function(v){ sync(g,id+'.'+kk); val(ph,kk,v,true); }}); });
      val(o,k,ph,false); }
    else Object.defineProperty(o,k,{enumerable:false,configurable:true, get:function(){ return sync(g,id)? o[k] : undefined; }, set:function(v){ val(o,k,v,true); }}); }); });
  window.ATLAS_DX=function(g,d){ fill(g,d); if(window.CHUNK_DATA) CHUNK_DATA[g]={}; };
  window.ATLAS_DXOK=function(g){ return !!OK[g]; };
  window.ATLAS_DXG=Object.keys(G);
})();
"""


def ler():
    linhas = open(DJ, encoding='utf-8').read().split('\n')
    corpo, rt = [], None
    for l in linhas:
        if l.startswith(MARCA):
            rt = True
            break
        corpo.append(l)
    lin = {}
    for l in corpo:
        if not l.strip():
            continue
        m = re.match(r'^(const \w+|window\.\w+) = (.*?);?\s*$', l, re.S)
        lin[m.group(1)] = l
    obj = {}
    for nome, cab in OBJ.items():
        l = lin[cab]
        obj[nome] = json.loads(l[len(cab) + 3:].rstrip().rstrip(';'))
    if rt:  # já dividido: junta os pedaços de volta, cada parte no lugar onde estava
        for g, partes in GRUPOS.items():
            t = open(os.path.join(D, g + '.js'), encoding='utf-8').read()
            d = json.loads(t[t.index(',') + 1:t.rindex(')')])
            for nome, k, _ in partes:
                obj[nome][k] = d[nome + '.' + k]
    return corpo, lin, obj


def js(v):
    return json.dumps(v, ensure_ascii=False, separators=(',', ':'))


def gravar(corpo, lin, obj, dividir):
    out = []
    pedacos = {}
    meta = {}
    if dividir:
        for g, partes in GRUPOS.items():
            pedacos[g] = {}
            for nome, k, tipo in partes:
                v = obj[nome][k]
                pedacos[g][nome + '.' + k] = v
                meta.setdefault(g, []).append([nome, k, list(v.keys()) if tipo == 'S' else 0])
        fora = {(n, k) for ps in GRUPOS.values() for n, k, _ in ps}
        obj = {n: {k: v for k, v in o.items() if (n, k) not in fora} for n, o in obj.items()}
    for l in corpo:
        if not l.strip():
            continue
        cab = re.match(r'^(const \w+|window\.\w+) = ', l).group(1)
        nome = next((n for n, c in OBJ.items() if c == cab), None)
        out.append(f'{cab} = {js(obj[nome])};' if nome else l)
    if dividir:
        out.append(RUNTIME % js(meta))
        for g, d in pedacos.items():
            with open(os.path.join(D, g + '.js'), 'w', encoding='utf-8') as f:
                f.write('ATLAS_DX(' + js(g) + ',' + js(d) + ');\n')
    else:
        for g in GRUPOS:
            p = os.path.join(D, g + '.js')
            if os.path.exists(p):
                os.remove(p)
    with open(DJ, 'w', encoding='utf-8') as f:
        f.write('\n'.join(out) + '\n')


if __name__ == '__main__':
    corpo, lin, obj = ler()
    gravar(corpo, lin, obj, '--juntar' not in sys.argv)
    tam = os.path.getsize(DJ)
    print('data.js', round(tam / 1024), 'KB', *(f'{g} {round(os.path.getsize(os.path.join(D, g + ".js")) / 1024)} KB' for g in GRUPOS if os.path.exists(os.path.join(D, g + '.js'))))
