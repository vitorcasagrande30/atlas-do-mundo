/* Atlas do Mundo: Sankey de várias colunas, reutilizável (SK1). Não desenha nada sozinho: exporta window.ATLAS_SK = {flow, bind, pal}.
   flow(o) devolve uma string com o SVG e, logo abaixo, a linha de leitura; depois de pôr no DOM, chamar bind(bloco) para ligar o toque.
   o.cols  : 2 ou 3 colunas; cada uma é uma lista de nós {k, l, c?, iso?} na ordem em que aparecem de cima para baixo.
             k = chave única no diagrama; l = rótulo; c = cor; iso = código do país (o toque oferece abrir a ficha dele).
   o.links : [{s, t, v, c?}], só entre colunas vizinhas (s numa coluna, t na seguinte); v > 0.
   o.heads : títulos das colunas (opcional).      o.f   : formatador de valor (obrigatório).
   o.n     : máximo de nós por coluna (número, ou lista por coluna); o que passa é somado em "Outros".   o.oth : rótulo desse resto.
   o.by    : 's' (padrão) pinta a faixa com a cor do nó de origem; 't', com a do destino.
   o.pct   : true mostra também a parcela do total da coluna na linha de leitura.
   o.hint  : texto da linha de leitura antes de qualquer toque.
   o.x     : posição das barras no desenho de 320 de largura (padrão [104,209] com 2 colunas, [86,156.5,227] com 3).
   o.h     : altura útil do desenho (padrão 150).
   O tamanho de cada nó é o maior entre o que entra e o que sai dele. */
(function(){
  if(window.ATLAS_SK || typeof DATA==='undefined') return;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const OTH=['Outros','Other','Otros','Autres','Andere','Altri'], OPEN=['abrir a ficha','open the card','abrir la ficha','ouvrir la fiche','Karte öffnen','apri la scheda'];
  const PAL=['#5fd0c5','#e9813a','#e3b75a','#9db4e8','#c9a0dc','#8fbf6a','#d9777a','#6fa8dc','#b8963a','#a0a8b0'];
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const cut=(s,n)=> s.length>n? s.slice(0,Math.max(1,n-1))+'…' : s;
  const num=(v,d)=> typeof nf==='function'? nf(v,d) : v.toFixed(d);

  function flow(o){
    const f=o.f||(v=>String(v)), nc=o.cols.length, W=320, bw=7, pad=3, top=o.heads? 14 : 4;
    let cols=o.cols.map((c,ci)=>c.map(n=>({k:String(n.k), l:n.l==null? String(n.k) : String(n.l), c:n.c, iso:n.iso, ci})));
    const at={}; cols.forEach(c=>c.forEach(n=>{ at[n.k]=n; }));
    let links=(o.links||[]).filter(l=>l && l.v>0 && at[l.s] && at[l.t] && at[l.t].ci===at[l.s].ci+1).map(l=>({s:String(l.s), t:String(l.t), v:+l.v, c:l.c}));
    const size=()=>{ for(const k in at){ at[k].i=0; at[k].o=0; } links.forEach(l=>{ at[l.s].o+=l.v; at[l.t].i+=l.v; }); for(const k in at) at[k].v=Math.max(at[k].i,at[k].o); };
    size();
    // corte por coluna: o que passa de n vira um nó "Outros"
    cols=cols.map((c,ci)=>{ const n=Array.isArray(o.n)? o.n[ci] : o.n; c=c.filter(x=>x.v>0); if(!n || c.length<=n) return c;
      const keep=new Set(c.slice().sort((a,b)=>b.v-a.v).slice(0,n-1).map(x=>x.k)), ok='_o'+ci, on={k:ok, l:o.oth||OTH[LI], c:'#5c6370', ci, rest:1}; at[ok]=on;
      links.forEach(l=>{ if(at[l.s].ci===ci && l.s!==ok && !keep.has(l.s)) l.s=ok; if(at[l.t].ci===ci && l.t!==ok && !keep.has(l.t)) l.t=ok; });
      return c.filter(x=>keep.has(x.k)).concat([on]); });
    { const m={}; links.forEach(l=>{ const k=l.s+'\u0001'+l.t; if(m[k]) m[k].v+=l.v; else m[k]=l; }); links=Object.values(m); }
    size();
    if(!links.length) return '';
    const X=o.x||(nc===2? [104,209] : [86,156.5,227]), colT=cols.map(c=>c.reduce((q,n)=>q+n.v,0)), sc=(o.h||150)/Math.max(1e-12,...colT);
    const slot=(n,ci)=>Math.max((ci===0||ci===nc-1)? 19 : 12, n.v*sc+pad);
    const body=Math.max(40,...cols.map((c,ci)=>c.reduce((q,n)=>q+slot(n,ci),0))), H=top+body+4;
    cols.forEach((c,ci)=>{ let y=top+(body-c.reduce((q,n)=>q+slot(n,ci),0))/2; c.forEach((n,i)=>{ const h=Math.max(1.6,n.v*sc), sl=slot(n,ci); n.y=y+(sl-h)/2; n.h=h; n.x=X[ci]; n.idx=i; n.c=n.c||PAL[(i+ci*3)%PAL.length]; n.so=0; n.to=0; y+=sl; }); });
    // cada faixa ocupa, no nó de origem e no de destino, a ordem do nó da outra ponta
    const bySrc=links.slice().sort((a,b)=>at[a.s].ci-at[b.s].ci || at[a.s].idx-at[b.s].idx || at[a.t].idx-at[b.t].idx);
    bySrc.forEach(l=>{ const s=at[l.s]; l.y0=s.y+s.so; s.so+=l.v*sc; });
    links.slice().sort((a,b)=>at[a.t].idx-at[b.t].idx || at[a.s].idx-at[b.s].idx).forEach(l=>{ const t=at[l.t]; l.y1=t.y+t.to; t.to+=l.v*sc; });
    const pc=(v,ci)=>{ if(!o.pct || !(colT[ci]>0)) return ''; const p=v/colT[ci]*100; return ' · '+num(p, p<10? 1 : 0)+'%'; };
    let g=`<svg viewBox="0 0 ${W} ${Math.ceil(H)}" class="fxs sks">`;
    if(o.heads) cols.forEach((c,ci)=>{ const a= ci===0? 'end' : ci===nc-1? 'start' : 'middle', x= ci===0? X[0]+bw : ci===nc-1? X[ci] : X[ci]+bw/2; g+=`<text x="${x}" y="9" text-anchor="${a}" class="fh">${esc(o.heads[ci]||'')}</text>`; });
    bySrc.forEach(l=>{ const s=at[l.s], t=at[l.t], th=Math.max(0.5,l.v*sc), x0=s.x+bw, x1=t.x, m=(x0+x1)/2, c=l.c||(o.by==='t'? t.c : s.c), tx=esc(s.l+' → '+t.l+': '+f(l.v));
      g+=`<path class="skl" data-s="${esc(s.k)}" data-t="${esc(t.k)}" data-i="${tx}" d="M${x0},${l.y0.toFixed(1)}C${m},${l.y0.toFixed(1)} ${m},${l.y1.toFixed(1)} ${x1},${l.y1.toFixed(1)}L${x1},${(l.y1+th).toFixed(1)}C${m},${(l.y1+th).toFixed(1)} ${m},${(l.y0+th).toFixed(1)} ${x0},${(l.y0+th).toFixed(1)}Z" fill="${c}"><title>${tx}</title></path>`; });
    cols.forEach((c,ci)=>{ const edge= ci===0? 'l' : ci===nc-1? 'r' : 'm', room= edge==='l'? X[0]-6 : edge==='r'? W-X[ci]-bw-5 : (X[ci+1]-X[ci]-bw-8), mx=Math.max(4,Math.floor(room/4.5));
      c.forEach(n=>{ const cy=n.y+n.h/2, info=esc(n.l+' · '+f(n.v)+pc(n.v,ci)), hh=Math.max(n.h,16);
        g+=`<g class="skn" data-k="${esc(n.k)}" data-i="${info}"${n.iso? ` data-iso="${esc(n.iso)}"` : ''}><title>${info}</title><rect x="${n.x}" y="${n.y.toFixed(1)}" width="${bw}" height="${n.h.toFixed(1)}" rx="1.5" fill="${n.c}"/>`;
        if(edge==='l') g+=`<text x="${n.x-4}" y="${(cy-0.5).toFixed(1)}" text-anchor="end">${esc(cut(n.l,mx))}</text><text x="${n.x-4}" y="${(cy+8).toFixed(1)}" text-anchor="end" class="fv">${esc(f(n.v))}</text><rect class="skh" x="0" y="${(cy-hh/2).toFixed(1)}" width="${n.x+bw+1}" height="${hh.toFixed(1)}"/>`;
        else if(edge==='r') g+=`<text x="${n.x+bw+4}" y="${(cy-0.5).toFixed(1)}">${esc(cut(n.l,mx))}</text><text x="${n.x+bw+4}" y="${(cy+8).toFixed(1)}" class="fv">${esc(f(n.v))}</text><rect class="skh" x="${n.x-1}" y="${(cy-hh/2).toFixed(1)}" width="${W-n.x+1}" height="${hh.toFixed(1)}"/>`;
        else g+=`<text x="${n.x+bw+3}" y="${(cy+2.8).toFixed(1)}" class="skm">${esc(cut(n.l,mx))}</text><rect class="skh" x="${n.x-2}" y="${(cy-hh/2).toFixed(1)}" width="${bw+4+Math.min(room,cut(n.l,mx).length*4.5)}" height="${hh.toFixed(1)}"/>`;
        g+='</g>'; }); });
    return g+`</svg><div class="ski" data-d="${esc(o.hint||'')}">${esc(o.hint||'')}</div>`;
  }

  const go=iso=>{ const rs=CREG[iso]; if(!rs||!rs.length) return; const r=rs.find(q=>q.id!=='crimea')||rs[0]; try{ if(typeof CL!=='undefined') CL.nextC=true; select(r.id,true); }catch(e){} };
  function bind(el){ if(!el || !el.querySelectorAll) return; el.querySelectorAll('svg.sks').forEach(svg=>{ if(svg._sk) return; svg._sk=1;
      const nx=svg.nextElementSibling, info= nx && nx.classList.contains('ski')? nx : null, L=[...svg.querySelectorAll('.skl')], N=[...svg.querySelectorAll('.skn')]; let pin=null;
      const show=(w,txt,iso)=>{ const k= typeof w==='string'? w : null; svg.classList.toggle('on',w!=null);
        L.forEach(p=>p.classList.toggle('hi', w!=null && (p===w || p.dataset.s===k || p.dataset.t===k)));
        N.forEach(n=>n.classList.toggle('hi', w!=null && (n.dataset.k===k || (w.dataset && (n.dataset.k===w.dataset.s || n.dataset.k===w.dataset.t)))));
        if(!info) return; info.textContent= w==null? info.dataset.d : txt;
        if(w!=null && iso && DATA.names[iso] && CREG[iso]){ const b=document.createElement('button'); b.className='lnk'; b.type='button'; b.textContent=OPEN[LI]+' →'; b.onclick=e=>{ e.stopPropagation(); go(iso); }; info.appendChild(document.createTextNode(' ')); info.appendChild(b); } };
      const wire=(x,w,iso)=>{ x.addEventListener('mouseenter',()=>{ if(pin==null) show(w,x.dataset.i,iso); }); x.addEventListener('mouseleave',()=>{ if(pin==null) show(null); });
        x.addEventListener('click',e=>{ e.stopPropagation(); if(pin===w){ pin=null; show(null); } else { pin=w; show(w,x.dataset.i,iso); } }); };
      N.forEach(n=>wire(n,n.dataset.k,n.dataset.iso)); L.forEach(p=>wire(p,p));
      svg.addEventListener('click',()=>{ pin=null; show(null); });
    }); }

  { const c=document.createElement('style'); c.textContent='.sks{width:100%;height:auto;display:block;margin:4px 0 2px}.sks text{fill:var(--ink);font-size:8.6px;pointer-events:none}.sks .fv{fill:var(--mute);font-size:7.6px}.sks .fh{fill:var(--gold2);font-size:7.6px;letter-spacing:.3px;text-transform:uppercase}'
    +'.sks .skm{font-size:7.8px;paint-order:stroke;stroke:rgba(18,14,9,.85);stroke-width:2.4px;stroke-linejoin:round}.sks .skl{fill-opacity:.34;transition:fill-opacity .12s;cursor:pointer}.sks.on .skl{fill-opacity:.07}.sks.on .skl.hi{fill-opacity:.72}'
    +'.sks .skn{cursor:pointer}.sks .skh{fill:transparent}.sks.on .skn text{opacity:.5}.sks.on .skn.hi text{opacity:1}.ski{min-height:17px;font-size:12px;line-height:1.35;color:var(--mute);margin:0 0 6px}.ski .lnk{font-size:12px}';
    document.head.appendChild(c); }
  window.ATLAS_SK={flow,bind,pal:PAL};
})();
