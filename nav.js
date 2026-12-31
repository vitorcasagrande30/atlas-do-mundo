/* Atlas do Mundo: revisão de produto, fase 4. Navegação em 9 abas, com os grupos antigos como subgrupos.
   GROUPS não muda (outros módulos dependem dele): esta camada só redesenha a barra. Linha 1 = abas; linha 2 = subgrupos da aba (se houver mais de um); linha 3 = mapas.
   Um grupo novo que não esteja em SUP vira aba própria no fim, para nunca sumir. Corre por último. */
(function(){
  if(typeof GROUPS==='undefined' || typeof drawModes!=='function' || window.ATLAS_NAV) return; window.ATLAS_NAV=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  // [nomes nas 6 línguas, mapas-âncora: cada um identifica um grupo antigo]
  const SUP=[
   [['Países','Countries','Países','Pays','Länder','Paesi'],['paises']],
   [['Economia','Economy','Economía','Économie','Wirtschaft','Economia'],['pibtot','pib','trib','divida']],
   [['Comércio','Trade','Comercio','Commerce','Handel','Commercio'],['rel','fluxo','pxexp']],
   [['População','Population','Población','Population','Bevölkerung','Popolazione'],['popt','refug','migr']],
   [['Sociedade','Society','Sociedad','Société','Gesellschaft','Società'],['desemp','assist','obes','relig','lingua','medal']],
   [['Poder','Power','Poder','Pouvoir','Macht','Potere'],['regime','democ','militar','armas','conflito']],
   [['Natureza','Nature','Naturaleza','Nature','Natur','Natura'],['clt','floresta','rios','aguapc','sismo','clima']],
   [['Infraestrutura','Infrastructure','Infraestructura','Infrastructures','Infrastruktur','Infrastrutture'],['energia','matriz','ev','internet','logist','mar']],
   [['Viagem','Travel','Viajes','Voyage','Reisen','Viaggi']],
  ]; SUP[8][1]=['tur','turpc','visto']; window.ATLAS_SUP=SUP;
  const plan=()=>{ const used=new Set(), out=SUP.map(s=>{ const gs=[]; for(const k of s[1]){ const i=GROUPS.findIndex(g=>g[1].includes(k)); if(i>=0 && !used.has(i)){ used.add(i); gs.push(i); } } return {n:s[0][LI], gs}; }).filter(s=>s.gs.length);
    GROUPS.forEach((g,i)=>{ if(!used.has(i) && g[1].length) out.push({n:g[0], gs:[i]}); }); return out; };
  { const c=document.createElement('style'); c.textContent='#modes .sups{display:flex;gap:3px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid rgba(227,183,90,.28);margin-bottom:3px}#modes .sups::-webkit-scrollbar{display:none}'
    +'#modes .grps.subs{border-bottom:0!important;gap:5px!important;margin:1px 0 4px;flex-wrap:nowrap!important;overflow-x:auto}'
    +'#modes .grps.subs .grp{font-family:inherit!important;font-size:11.5px!important;font-weight:600!important;letter-spacing:.03em!important;text-transform:none!important;padding:3px 10px!important;border-radius:999px!important;border:1px solid rgba(255,240,210,.16)!important;background:transparent!important;color:var(--ink2)!important}'
    +'#modes .grps.subs .grp.on{color:var(--gold2)!important;border-color:rgba(227,183,90,.6)!important;background:rgba(227,183,90,.14)!important}'
    +'#modes .grps.one{display:none!important}#modes .grps .grp.off{display:none!important}';
    document.head.appendChild(c); }
  const d0=drawModes; drawModes=function(){ const r=d0.apply(this,arguments); try{
      const el=document.getElementById('modes'), gr=el&&el.querySelector('.grps'); if(!gr || el.querySelector('.sups')) return r;
      const P=plan(), on=gr.querySelector('.grp.on'), gi=on? +on.dataset.i : 0, si=Math.max(0,P.findIndex(s=>s.gs.includes(gi))), S=P[si];
      const bar=document.createElement('div'); bar.className='sups'; bar.innerHTML=P.map((s,i)=>`<button class="grp${i===si?' on':''}" data-s="${i}">${s.n}</button>`).join('');
      gr.insertAdjacentElement('beforebegin',bar); bar.querySelectorAll('.grp').forEach(b=>b.onclick=()=>{ const g=GROUPS[P[+b.dataset.s].gs[0]]; setMode(g[1][0]); });
      gr.classList.add('subs'); gr.classList.toggle('one', S.gs.length<2);
      gr.querySelectorAll('.grp').forEach(b=>b.classList.toggle('off', !S.gs.includes(+b.dataset.i)));
      { const o=bar.querySelector('.grp.on'); if(o) bar.scrollLeft=Math.max(0,o.offsetLeft-(bar.clientWidth-o.offsetWidth)/2); }
      S.gs.forEach(i=>{ const b=gr.querySelector('.grp[data-i="'+i+'"]'); if(b) gr.appendChild(b); });   // ordem dos subgrupos = ordem do plano
    }catch(e){ console.warn('nav',e); } return r; };
  try{ drawModes(); }catch(e){}
})();
