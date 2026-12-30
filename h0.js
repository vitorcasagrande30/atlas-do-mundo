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
/* G1: na abertura pela aba Países, as bandeiras do mapa (flagmap0) chegam primeiro; os pacotes de fundo (alta resolução, séries históricas) esperam a primeira tela e depois vêm um por vez */
(function(){ var L=window.ATLAS_LINK||'', h=location.hash||'', LOW={flags:3,flagmap:2,passado:4,hist:5,base:6,passado2:7,dx_pais:1.5,dx_com:1.6,dx_tur:6.5,dx_mais:6.6}, q=[], open=false, busy=false;
  var paises = !(L && !/^#paises-/.test(L)) && !(h.length>1 && !/^#paises/.test(h));
  function next(){ if(busy || !q.length) return; q.sort(function(a,b){ return a[0]-b[0]; }); var it=q.shift(); busy=true; it[1](function(){ busy=false; next(); }); }
  function flush(){ var a=q; q=[]; a.forEach(function(it){ it[1](function(){}); }); }
  window.ATLAS_OPEN=function(){ if(open) return; open=true; next(); };
  var W=function(name, go){ if(!paises || !LOW[name] || (open && !q.length && !busy)) { go(function(){}); return; } q.push([LOW[name], go]); if(open) next(); };
  /* G1b: pedaços que leem partes do data.js que estão em d/dx_*.js esperam essas partes; depois da primeira tela, todas as partes entram na fila */
  var DEP={passado:'dx_pais',pob:'dx_pais',quakes:'dx_pais',storms:'dx_pais',extra:'dx_mais',indus:'dx_mais'};
  window.ATLAS_WAIT=function(name, go){ var g=DEP[name], p=g && window.ATLAS_DXOK && !ATLAS_DXOK(g) && window.loadChunks && loadChunks([g]); if(p){ var f=function(){ W(name, go); }; p.then(f, f); return; } W(name, go); };
  addEventListener('load', function(){ setTimeout(function(){ if(window.loadChunks && window.ATLAS_DXG) loadChunks(ATLAS_DXG); }, 400); });
  var hurry=function(){ open=true; flush(); ['pointerdown','keydown','wheel'].forEach(function(e){ removeEventListener(e,hurry,true); }); };
  ['pointerdown','keydown','wheel'].forEach(function(e){ addEventListener(e,hurry,true); });
  window.ATLAS_HURRY=hurry;
  setTimeout(function(){ window.ATLAS_OPEN(); }, 20000);
})();
