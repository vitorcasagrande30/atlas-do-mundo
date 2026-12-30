/* G1b: mapas que leem partes do data.js que ficaram em d/dx_*.js esperam o pedaço antes de abrir (o pedaço normalmente já chegou: h0.js o pede logo depois da primeira tela). Lista medida em tools/dividir_data.py */
(function(){ if(!window.ATLAS_DXOK) return;
  var M={"dens": ["dx_pais"], "bloco": ["dx_pais"], "mediana": ["dx_pais"], "fec": ["dx_pais"], "vida": ["dx_pais"], "democ": ["dx_pais"], "sistema": ["dx_pais"], "produto": ["dx_pais"], "conc": ["dx_pais"], "sismo": ["dx_pais"], "ciclone": ["dx_pais"], "agua": ["dx_pais"], "migr": ["dx_pais"], "extra": ["dx_mais"], "matriz": ["dx_mais"], "tur": ["dx_tur"], "turpc": ["dx_pais", "dx_tur"], "turpib": ["dx_tur"], "relig": ["dx_mais"], "religp": ["dx_mais"], "lingua": ["dx_mais"], "divers": ["dx_mais"], "peso": ["dx_com"], "fluxo": ["dx_com"], "abert": ["dx_com"], "saldo": ["dx_com"], "mulheres_trab": ["dx_pais"], "nemnem": ["dx_pais"], "pobreza": ["dx_pais"], "migrtot": ["dx_pais"], "turrcp": ["dx_tur"], "pobrezatot": ["dx_pais"], "religtot": ["dx_mais"], "etnia": ["dx_mais"]};
  for(var k in M) NEED[k]=(NEED[k]||[]).concat(M[k]);
  var sm=setMode; setMode=function(k){ var g=M[k]&&M[k].filter(function(x){ return !ATLAS_DXOK(x); }), t=this, a=arguments;
    if(g && g.length){ if(window.ATLAS_HURRY) ATLAS_HURRY(); var p=loadChunks(g); if(p){ var lb=(MODE(k)||{}).label; if(lb) loadingMsg(true, lb); var go=function(){ if(lb) loadingMsg(false); sm.apply(t,a); }; p.then(go, go); return; } }
    return sm.apply(this,arguments); };
})();
