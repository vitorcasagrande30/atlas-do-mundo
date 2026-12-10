/* Atlas do Mundo: passado. Corre entre data.js e app.*.js: a régua das séries do Banco Mundial passa a começar em 1960 */
(function(){ var H=DATA.hist, n=30, TL={cresc:1961,infl:1960,mort_inf:1960,urb:1960,militar:1960,export:1960,co2_pc:1970,agri:1961,agua_uso:1980,gee:1970,pibtot:1960,co2pctot:1970,geetot:1970,urbtot:1960,idadetot:1960,agritot:1961,migrtot:1960,militartot:1960}, i;
  if(!H || H.years[0]!==1990) return;
  for(i=1989;i>=1960;i--) H.years.unshift(i);
  window.ATLAS_PAD=function(c){ for(var iso in c) for(var k in c[iso]){ var a=c[iso][k]; if(a && a.length===36) c[iso][k]=new Array(n).fill(null).concat(a); } };
  ATLAS_PAD(H.c||{});
  for(var k in TL) if(H.tl && H.tl[k]) H.tl[k][0]=TL[k];
})();
/* link direto para um mapa: guarda o endereço e só o aplica quando o Atlas terminou de montar (antes, abrir ou atualizar a página num link de População travava o site) */
(function(){ var h=location.hash; if(/^#[a-z0-9.]+-(\d{4}|foto)-.+-z\d+/.test(h)){ window.ATLAS_LINK=h; try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} } })();
