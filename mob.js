/* Atlas do Mundo: modo celular ("mundo em tabelas"). Só em tela estreita (até 760 px) e fora de mapa embutido.
   Não muda dado nem mapa: reaproveita o ranking (#rankBox) e a ficha (#region) em tela cheia, com navegação própria.
   Telas: home, temas, paises, rank, ficha, mapa. Pilha própria + history.pushState (o voltar do aparelho funciona). Corre por último. */
(function(){
  if(window.ATLAS_MOB || typeof st==='undefined' || typeof rank!=='function' || typeof select!=='function') return;
  let emb=false; try{ emb= window.top!==window || /[?&](limpo|embed)=1/.test(location.search); }catch(e){ emb=true; }
  if(emb) return;
  const narrow=()=> innerWidth/(typeof FZ==='number'&&FZ>0? FZ : 1) <= 760;
  if(!narrow()) return;
  window.ATLAS_MOB=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const T6={
    home:['Início','Home','Inicio','Accueil','Start','Inizio'], rk:['Rankings','Rankings','Rankings','Classements','Ranglisten','Classifiche'],
    ct:['Países','Countries','Países','Pays','Länder','Paesi'], cmp:['Comparar','Compare','Comparar','Comparer','Vergleichen','Confronta'],
    map:['Mapa','Map','Mapa','Carte','Karte','Mappa'], back:['Voltar','Back','Volver','Retour','Zurück','Indietro'],
    share:['Compartilhar','Share','Compartir','Partager','Teilen','Condividi'], copied:['Link copiado','Link copied','Enlace copiado','Lien copié','Link kopiert','Link copiato'],
    h1:['O mundo em números','The world in numbers','El mundo en números','Le monde en chiffres','Die Welt in Zahlen','Il mondo in numeri'],
    h2:['Países, rankings e comércio, com o ano de cada dado.','Countries, rankings and trade, with the year of each figure.','Países, rankings y comercio, con el año de cada dato.','Pays, classements et commerce, avec l’année de chaque donnée.','Länder, Ranglisten und Handel, mit dem Jahr jeder Zahl.','Paesi, classifiche e commercio, con l’anno di ogni dato.'],
    sr:['Buscar país, cidade ou mapa','Search country, city or map','Buscar país, ciudad o mapa','Chercher un pays, une ville ou une carte','Land, Stadt oder Karte suchen','Cerca paese, città o mappa'],
    feat:['Rankings em destaque','Featured rankings','Rankings destacados','Classements à la une','Ranglisten im Fokus','Classifiche in evidenza'],
    all:['Ver todos','See all','Ver todos','Tout voir','Alle ansehen','Vedi tutti'],
    world:['Mundo','World','Mundo','Monde','Welt','Mondo'], inw:['no mundo','in the world','en el mundo','dans le monde','weltweit','nel mondo'],
    sct:['Buscar país','Search country','Buscar país','Chercher un pays','Land suchen','Cerca paese'],
    year:['Ano','Year','Año','Année','Jahr','Anno'], leg:['Legenda','Legend','Leyenda','Légende','Legende','Legenda'],
    full:['Ficha completa','Full profile','Ficha completa','Fiche complète','Vollständiges Profil','Scheda completa'],
    rk1:['Ranking','Ranking','Ranking','Classement','Rangliste','Classifica'],
    info:['Fonte e definição','Source and definition','Fuente y definición','Source et définition','Quelle und Definition','Fonte e definizione'],
    blocs:['Blocos','Blocs','Bloques','Blocs','Bündnisse','Blocchi'],
    sells:['Para quem vende','Who it sells to','A quién vende','À qui il vend','An wen es verkauft','A chi vende']
  };
  const T=k=>T6[k][LI];
  const CN6=[['África','Africa','África','Afrique','Afrika','Africa'],['Américas','Americas','Américas','Amériques','Amerika','Americhe'],['Ásia','Asia','Asia','Asie','Asien','Asia'],['Europa','Europe','Europa','Europe','Europa','Europa'],['Oceania','Oceania','Oceanía','Océanie','Ozeanien','Oceania']];
  const CONT=[
   'DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COG COD CIV DJI EGY GNQ ERI SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SDS SSD SDN TZA TGO TUN UGA ZMB ZWE SAH ESH REU MYT SHN',
   'ATG ARG BHS BRB BLZ BOL BRA CAN CHL COL CRI CUB DMA DOM ECU SLV GRD GTM GUY HTI HND JAM MEX NIC PAN PRY PER KNA LCA VCT SUR TTO USA URY VEN PRI GRL BMU CYM ABW CUW SXM VGB VIR TCA AIA MSR GLP MTQ GUF BES FLK SPM MAF BLM SGS',
   'AFG ARM AZE BHR BGD BTN BRN KHM CHN CYP GEO IND IDN IRN IRQ ISR JPN JOR KAZ KWT KGZ LAO LBN MYS MDV MNG MMR NPL PRK OMN PAK PSE PSX PHL QAT SAU SGP KOR LKA SYR TWN TJK THA TLS TUR TKM ARE UZB VNM YEM HKG MAC IOT',
   'ALB AND AUT BLR BEL BIH BGR HRV CZE DNK EST FIN FRA DEU GRC HUN ISL IRL ITA KOS XKX LVA LIE LTU LUX MLT MDA MCO MNE NLD MKD NOR POL PRT ROU RUS SMR SRB SVK SVN ESP SWE CHE UKR GBR VAT FRO GIB IMN JEY GGY ALA SJM',
   'AUS FJI KIR MHL FSM NRU NZL PLW PNG WSM SLB TON TUV VUT NCL PYF GUM ASM MNP COK NIU TKL WLF PCN NFK CXR CCK ATF HMD UMI ATA BVT'
  ].map(s=>new Set(s.split(' ')));
  const contOf=iso=>CONT.findIndex(s=>s.has(iso));
  const $=id=>document.getElementById(id), esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const isoOfRow=row=>{ try{ const r=R[row.dataset.id]; return r? r.iso : null; }catch(e){ return null; } };
  const mainId=iso=>{ try{ return (MAINREG[iso]||CREG[iso][0]).id; }catch(e){ return null; } };
  const flag=iso=>{ try{ return typeof flagImg==='function'? flagImg(iso,'sm') : ''; }catch(e){ return ''; } };
  const mlabel=k=>{ try{ const m=MODE(k); return (m&&m.label)||k; }catch(e){ return k; } };
  const HOMEC=['BRA','USA','ESP','FRA','DEU','ITA'][LI];
  const ic=p=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC={home:"<path d='M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'/>", rk:"<path d='M4 6h16M4 12h11M4 18h7'/>", ct:"<circle cx='12' cy='12' r='9'/><path d='M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'/>", cmp:"<path d='M6 20V10M12 20V4M18 20v-7'/>", back:"<path d='M15 5l-7 7 7 7'/>", share:"<circle cx='18' cy='5' r='3'/><circle cx='6' cy='12' r='3'/><circle cx='18' cy='19' r='3'/><path d='M8.6 10.5l6.8-4M8.6 13.5l6.8 4'/>", sr:"<circle cx='11' cy='11' r='7'/><path d='M20 20l-4-4'/>", map:"<path d='M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14'/>"};

  // ---------- plano de temas: as 9 abas do nav.js (ATLAS_SUP), com os grupos antigos como subgrupos
  const plan=()=>{ const SUP=window.ATLAS_SUP||[], used=new Set(), out=[];
    SUP.forEach(s=>{ const gs=[]; for(const k of s[1]){ const i=GROUPS.findIndex(g=>g[1].includes(k)); if(i>=0&&!used.has(i)){ used.add(i); gs.push(i); } } if(gs.length) out.push({n:s[0][LI], gs}); });
    GROUPS.forEach((g,i)=>{ if(!used.has(i)&&g[1].length) out.push({n:g[0], gs:[i]}); }); return out; };

  // ---------- estilos
  const css=`
body.mob{--mnh:64px;--mbh:56px}
body.mob #ola,body.mob #top,body.mob #chips,body.mob #timeline,body.mob #cards,body.mob #dvbar,body.mob #whatif,body.mob #cmpbar,body.mob #tools,body.mob #langMenu,body.mob #blocMenu,body.mob #cmd,body.mob #cmdOut{display:none!important}
body.mob:not(.mob-mapa) #legend,body.mob.mob-mapa:not(.lgopen) #legend{display:none!important}
body.mob.mob-mapa.lgopen #legend{display:block!important;position:fixed;left:8px;right:8px;top:auto;bottom:calc(var(--mnh) + 8px);width:auto;max-height:50%;overflow:auto;z-index:70}
#mobBg{position:fixed;inset:0;background:#11151b;z-index:50;display:none}
body.mob:not(.mob-mapa) #mobBg{display:block}
#mobNav{position:fixed;left:0;right:0;bottom:0;height:var(--mnh);z-index:80;display:none;grid-template-columns:repeat(4,minmax(0,1fr));background:#0b0e12;border-top:1px solid #262a31;padding:4px 6px calc(6px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
body.mob #mobNav{display:grid}
#mobNav button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:11px;color:#8f887a;min-height:48px}
#mobNav button.on{color:#f2d48f;font-weight:600}
#mobBar{position:fixed;left:0;right:0;top:0;z-index:80;display:none;background:#11151b;border-bottom:1px solid #23272e;padding:6px 8px 8px;box-sizing:border-box}
body.mob.mob-rank #mobBar,body.mob.mob-ficha #mobBar,body.mob.mob-mapa #mobBar,body.mob.mob-leg #mobBar{display:block}
#mobBar .sg3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:6px 6px 0;padding:4px;border-radius:12px;background:#1a1d23}
#mobBar .sg3 button{all:unset;cursor:pointer;height:38px;border-radius:9px;text-align:center;font-size:14px;font-weight:500;color:#a99f8c}
#mobBar .sg3 button.on{background:#3a2f18;color:#f2d48f;font-weight:600}
#mobBar .sg3 button:disabled{color:#4a4436;cursor:default}
body.mob.mob-mapa #mobBar{background:rgba(17,21,27,.92)}
#mobBar .r1{display:flex;align-items:center;gap:2px}
#mobBar .ib{all:unset;cursor:pointer;flex:none;width:44px;height:44px;display:grid;place-items:center;color:#d9b56a;border-radius:10px}
#mobBar .mtt{flex:1;min-width:0}
#mobBar .mtt small{display:block;font-size:12px;color:#8f887a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#mobBar .mtt b{display:block;font-size:17px;font-weight:700;line-height:1.2;color:#ece6d8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#mobBar .pill{all:unset;cursor:pointer;flex:none;height:36px;padding:0 12px;border-radius:18px;border:1px solid #3a3326;color:#d9b56a;font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:6px}
#mobBar .yr{display:flex;align-items:center;gap:8px;margin:6px 6px 0}
#mobBar .yr button{all:unset;cursor:pointer;flex:none;width:48px;height:42px;border-radius:12px;border:1px solid #3a3326;background:#1c1a16;color:#d9b56a;font-size:17px;text-align:center}
#mobBar .yr button:disabled{color:#4a4436}
#mobBar .yr label{flex:1;height:42px;border-radius:12px;border:1px solid #6b5a35;background:#1c1a16;display:flex;align-items:center;justify-content:center;gap:8px}
#mobBar .yr input{width:74px;text-align:center;background:transparent;border:0;outline:none;color:#f2d48f;font:700 21px Cinzel,serif;-moz-appearance:textfield;appearance:textfield}
#mobBar .yr input::-webkit-outer-spin-button,#mobBar .yr input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
#mobBar .yr span{font-size:11px;color:#8f887a}
#mobBar .ch{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none;margin:8px -8px 0;padding:0 14px}
#mobBar .ch::-webkit-scrollbar{display:none}
#mobBar .ch button{all:unset;cursor:pointer;flex:none;height:36px;padding:0 14px;border-radius:18px;border:1px solid #3a3326;color:#cfc6b3;font-size:13px;font-weight:500;white-space:nowrap;display:flex;align-items:center}
#mobBar .ch button.on{border-color:#d9b56a;background:#3a2f18;color:#f2d48f;font-weight:600}
#mobBar .ch i{flex:none;width:1px;background:#3a3326;margin:6px 2px}
.mobScr{position:fixed;left:0;right:0;top:0;bottom:var(--mnh);z-index:60;overflow-y:auto;-webkit-overflow-scrolling:touch;display:none;color:#ece6d8;padding:18px 18px 28px;box-sizing:border-box;font-size:15px}
body.mob-home #mobHome,body.mob-temas #mobTemas,body.mob-paises #mobPaises{display:block}
.mobScr h1{font-family:Cinzel,serif;font-weight:600;font-size:25px;line-height:1.2;color:#ece6d8;margin:0 0 6px}
.mobScr h2{font-family:Cinzel,serif;font-size:13.5px;letter-spacing:.14em;color:#d9b56a;margin:0;text-transform:uppercase}
.mobScr .brand{font-family:Cinzel,serif;font-weight:700;font-size:17px;letter-spacing:.18em;color:#d9b56a;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center}
.mobScr .lg{all:unset;cursor:pointer;height:36px;padding:0 12px;border-radius:18px;border:1px solid #3a3326;color:#d9b56a;font:600 13px Inter,sans-serif;letter-spacing:0}
.mobSr{all:unset;cursor:pointer;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;height:52px;padding:0 16px;border-radius:14px;background:#1c1a16;border:1px solid #4a3f2a;color:#a99f8c;font-size:15px}
.mobSr svg{color:#d9b56a;flex:none}
.mobCard{all:unset;cursor:pointer;box-sizing:border-box;width:100%;display:flex;flex-direction:column;gap:5px;padding:13px 16px;border-radius:14px;background:#1a1d23;border:1px solid #2a2e36;margin-top:10px}
.mobCard .a{display:flex;justify-content:space-between;font-size:12px;color:#a99f8c}
.mobCard .b{font-size:16px;font-weight:600}
.mobCard .c{display:flex;justify-content:space-between;gap:10px;font-size:14px;color:#cfc6b3}.mobCard .c b{color:#f2d48f;white-space:nowrap}
.mobChips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.mobChips button{all:unset;cursor:pointer;height:40px;padding:0 14px;display:flex;align-items:center;gap:7px;border-radius:20px;background:#1a1d23;border:1px solid #2a2e36;font-size:14px}
.mobChips img.flag,.mobRow img.flag{width:22px;height:auto;border-radius:2px;flex:none;margin:0}
.mobSec{display:flex;align-items:baseline;justify-content:space-between;margin-top:24px}
.mobSec button{all:unset;cursor:pointer;font-size:13px;color:#a99f8c;padding:8px 0}
.mobAcc{border-bottom:1px solid #23272e}
.mobAcc>button{all:unset;cursor:pointer;box-sizing:border-box;width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:52px;font-size:16px;font-weight:600}
.mobAcc>button small{font-size:12.5px;font-weight:400;color:#8f887a;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mobAcc.open>button{color:#f2d48f}
.mobAcc .in{display:none;padding-bottom:10px}.mobAcc.open .in{display:block}
.mobAcc .sg{font-size:11px;letter-spacing:.12em;color:#8f887a;text-transform:uppercase;margin:8px 0 6px}
.mobRow{all:unset;cursor:pointer;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;min-height:46px;padding:6px 12px;border-radius:10px;background:#1a1d23;margin-bottom:6px;font-size:15px}
.mobRow span{flex:1;min-width:0}.mobRow em{font-style:normal;color:#8f887a}
.mobIn{box-sizing:border-box;width:100%;height:46px;padding:0 14px;border-radius:12px;background:#1c1a16;border:1px solid #4a3f2a;color:#ece6d8;font:400 15px Inter,sans-serif;outline:none;margin:10px 0 12px}
/* ranking e ficha em tela cheia */
body.mob.mob-rank #side,body.mob.mob-ficha #side,body.mob.mob-leg #side{display:block!important;overflow-y:auto;-webkit-overflow-scrolling:touch;position:fixed!important;left:0!important;right:0!important;top:var(--mbh)!important;bottom:var(--mnh)!important;width:auto!important;max-height:none!important;z-index:60!important;pointer-events:auto;gap:0}
body.mob:not(.mob-rank):not(.mob-ficha):not(.mob-leg) #side{display:none!important}
body.mob #rankBox,body.mob #region{background:#11151b!important;border:0!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
body.mob.mob-rank #region,body.mob.mob-ficha #rankBox,body.mob.mob-leg #region,body.mob.mob-leg #rankBox{display:none!important}
body.mob.mob-rank #rankBox{display:block!important;overflow:visible!important;max-height:none!important;height:auto!important;padding:10px 16px 76px}
body.mob.mob-rank #rankBox>h4:first-child,body.mob.mob-rank #rankBox .rkt:has([data-pot]){display:none}
body.mob #rkList{max-height:none!important;overflow:visible!important;min-height:0;padding-right:0}
body.mob .rk{grid-template-columns:26px 1fr auto auto;gap:10px;padding:9px 0;font-size:15px;border-bottom:1px solid #1f232a;border-radius:0}
body.mob .rk .n{font:600 14px Cinzel,serif;color:#a99f8c}
body.mob .rk .v{font-weight:600;color:#f2d48f;font-size:14.5px}
body.mob .rk .m{font-size:11.5px;min-width:0}
body.mob .rk .mw{display:block;font-size:11px;color:#a99f8c;margin-top:1px}
body.mob .rk.mobHide,body.mob .rkc2.mobHide,body.mob .bkr.mobHide,body.mob .rkc2.mobF small{display:none}
body.mob .rk>:nth-child(2){min-width:0}
body.mob .rk .v{max-width:46vw;white-space:normal;text-align:right;overflow-wrap:anywhere}
body.mob .rkc2{min-height:44px;font-size:15px}body.mob .rkcl .bkr{min-height:40px;font-size:14.5px;align-items:center}
body.mob.mob-rank.mobNoPick #rankBox,body.mob.mobNoPick #mobBar .ch{display:none!important}
body.mob #region button.lnk{display:inline-block;padding:9px 2px;min-height:0}body.mob #region button:not(.lnk):not(.x){min-height:36px}body.mob #region select{min-height:42px;font-size:15px}
body.mob #rkQ{height:44px;font-size:15px;border-radius:12px}
body.mob #rankBox .rkt button{min-height:38px;padding:0 14px;font-size:13.5px}
body.mob.mob-ficha #region{display:block!important;transform:none!important;transition:none;max-height:none!important;height:auto!important;overflow:visible!important;padding:14px 16px 40px!important;width:auto!important;left:auto!important;top:auto!important;position:static!important;font-size:15px}
body.mob #region .wh,body.mob #region .rh>button.x{display:none!important}
body.mob #region .relr{font-size:14.5px;padding:11px 0;min-height:44px}
body.mob #region .totsw button{min-height:38px;padding:0 14px;font-size:13.5px}
/* opções do mapa (o que no computador fica na legenda): produto, país, visão, mês… */
#legend>.mobTg{display:none}
body.mob #side>#legend{display:block!important;position:static!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;width:auto!important;max-width:none!important;max-height:none!important;transform:none!important;opacity:1!important;margin:0!important;padding:10px 16px 0!important;background:#11151b!important;border:0!important;border-bottom:1px solid #23272e!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;overflow:visible!important;font-size:14px;pointer-events:auto}
body.mob #side>#legend:not(.mobFull)>:not(.mobKeep):not(.mobTg){display:none!important}
body.mob #side>#legend.mobFull>.wh,body.mob #side>#legend.mobFull>.lgx,body.mob #side>#legend.mobFull>.mobTg{display:none!important}
body.mob #side>#legend.mobFull{border-bottom:0!important;padding-bottom:40px!important;font-size:14.5px}
body.mob #side>#legend:not(.mobFull).mobMore>.mobInfo{display:block!important}
body.mob.mob-ficha #side>#legend:not(.mobSel){display:none!important}
body.mob #side>#legend>.mobTg{all:unset;display:block;cursor:pointer;font-size:12.5px;color:#a99f8c;padding:9px 0 11px}
body.mob #side>#legend button:not(.mobTg){min-height:36px;font-size:13.5px}
body.mob #side>#legend select{width:100%;height:44px;font-size:15px;border-radius:10px}
body.mob #side>#legend .totsw,body.mob #side>#legend .pxpick{margin:0 0 8px}
body.mob #side>#legend:not(.mobFull) .fxt,body.mob #side>#legend:not(.mobFull) .pxw,body.mob #side>#legend:not(.mobFull) .pxnt{display:none!important}
body.mob #side>#legend .xmon{display:flex;flex-wrap:wrap;gap:4px}
#mobPin{position:fixed;left:10px;right:10px;bottom:calc(var(--mnh) + 8px);z-index:70;display:none;align-items:center;gap:9px;height:50px;padding:0 14px;border-radius:14px;background:#2a2416;border:1px solid #6b5a35;box-sizing:border-box;color:#ece6d8;cursor:pointer;font-size:14.5px;box-shadow:0 6px 20px rgba(0,0,0,.5)}
body.mob.mob-rank #mobPin.on{display:flex}
#mobPin img.flag{width:22px;height:auto;margin:0}#mobPin b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mobPin span{color:#f2d48f;font-weight:600;white-space:nowrap}#mobPin em{font-style:normal;font:600 14px Cinzel,serif;color:#d9b56a}
body.mob #search{z-index:95!important;top:10px!important;width:calc(100% - 16px)!important;max-height:calc(100% - 20px);overflow:auto}
body.mob #stats,body.mob #about{z-index:96!important}
body.mob #langMenu.mobOpen{display:flex!important;position:fixed!important;left:12px;right:12px;top:64px!important;bottom:auto!important;z-index:97}
`;
  const stl=document.createElement('style'); stl.textContent=css; document.head.appendChild(stl);

  // ---------- esqueleto
  const mk=(tag,id,cls)=>{ const e=document.createElement(tag); if(id) e.id=id; if(cls) e.className=cls; document.body.appendChild(e); return e; };
  mk('div','mobBg');
  const elHome=mk('div','mobHome','mobScr'), elTemas=mk('div','mobTemas','mobScr'), elPaises=mk('div','mobPaises','mobScr'), bar=mk('div','mobBar'), pin=mk('div','mobPin'), nav=mk('nav','mobNav');
  nav.setAttribute('aria-label','Menu');
  nav.innerHTML=[['home','home'],['temas','rk'],['paises','ct'],['cmp','cmp']].map(([s,k])=>`<button data-s="${s}">${ic(IC[k])}<span>${T(k)}</span></button>`).join('');

  // ---------- opções do mapa: a legenda vai para o topo do ranking e da ficha, só com os controles
  const LG_DROP='.wh,.lgx,.lvlsw,.lgsw,.airf,.lugf,.ramp,.ticks,.xticks,.cats,.fxt';
  function markLegend(){ const L=$('legend'); if(!L) return; const kids=[...L.children].filter(c=>!c.classList.contains('mobTg')); let sel=false;
    kids.forEach(c=>{ c.classList.remove('mobKeep','mobInfo'); if(c.matches(LG_DROP) || c.tagName==='H3') return;
      if(c.matches('.dcl,details,.src,p')){ c.classList.add('mobInfo'); return; }
      if(!(c.matches('select') || c.querySelector('button,select,input'))) return; if(c.querySelector('[data-auto],[data-tt],[data-ta]')) return;
      c.classList.add('mobKeep'); if(c.matches('select') || c.querySelector('select')) sel=true; });
    kids.forEach((c,i)=>{ if(c.tagName==='DIV' && !c.className && (c.textContent||'').length<60 && kids[i+1] && kids[i+1].classList.contains('mobKeep')) c.classList.add('mobKeep'); });
    L.classList.toggle('mobSel', sel);
    let tg=L.querySelector(':scope>.mobTg'); if(!tg){ tg=document.createElement('button'); tg.type='button'; tg.className='mobTg'; tg.onclick=()=>{ L.classList.toggle('mobMore'); tg.textContent=T('info')+(L.classList.contains('mobMore')? ' ▴' : ' ▾'); }; L.appendChild(tg); }
    tg.textContent=T('info')+(L.classList.contains('mobMore')? ' ▴' : ' ▾'); }
  function placeLegend(){ const L=$('legend'), side=$('side'), s=cur().s; if(!L||!side) return; L.classList.remove('mobMore');
    L.classList.toggle('mobFull', s==='leg');
    if(s==='rank'||s==='ficha'||s==='leg'){ if(L.parentElement!==side || side.firstElementChild!==L) side.insertBefore(L, side.firstChild); markLegend(); }
    else if(L.parentElement!==document.body){ const c=$('cards'); document.body.insertBefore(L, c||null); } }
  if(typeof legend==='function'){ const lg0=legend; legend=function(){ const r=lg0.apply(this,arguments); try{ if(document.body.classList.contains('mob') && $('legend').parentElement===$('side')) markLegend(); }catch(e){} return r; }; }

  // ---------- pilha de telas
  const stack=[]; let busy=0, filt='', framed=0;   // filt: '' mundo | 'c0'..'c4' continente | 'b:chave' bloco
  const cur=()=>stack[stack.length-1]||{s:'home'};
  const inner=f=>{ busy++; try{ return f(); } finally{ busy--; } };
  const SCR=['home','temas','paises','rank','ficha','mapa','leg'];
  function show(){ const e=cur(), b=document.body; b.classList.add('mob'); ['region','legend'].forEach(i=>{ const w=$(i); if(w) w.classList.remove('wmin'); });   /* janela recolhida no modo antigo deixava a ficha em branco */ SCR.forEach(s=>b.classList.toggle('mob-'+s, s===e.s)); b.classList.remove('lgopen');
    nav.querySelectorAll('button').forEach(x=>x.classList.toggle('on', x.dataset.s===(e.s==='rank'||e.s==='mapa'||e.s==='leg'? 'temas' : e.s==='ficha'? (e.from||'paises') : e.s)));
    inner(()=>{
      if(e.s==='rank'||e.s==='mapa'||e.s==='leg'){ if(e.mode && st.mode!==e.mode) setMode(e.mode); if(st.sel||st.tp||st.city){ try{ select(null); }catch(_){} } }
      if(e.s==='rank'){ st.rank=true; rank(); }
      if(e.s==='ficha'){ if(e.mode && st.mode!==e.mode) setMode(e.mode); if(e.tp){ if(!st.tp) try{ selectTp(e.tp[0], e.tp[1]); }catch(_){} } else if(e.sel && (st.sel!==e.sel || st.tp || st.city)){ try{ CL.nextC=true; }catch(_){} select(e.sel); } }
    });
    if(e.s!=='rank') b.classList.remove('mobNoPick');
    if(e.s==='mapa'){ try{ if(e.at && R[e.at] && st.view==='plano'){ const r=R[e.at]; e.at=null; framed=1; if(isFinite(r.lng) && isFinite(r.lat)){ vs=clampView({...vs, longitude:r.lng, latitude:r.lat, zoom:Math.max(vs.zoom,2.6)}, 'plano'); deckgl.setProps({initialViewState:{...vs, transitionDuration:0}}); } } else if(!framed && st.view==='plano'){ framed=1; const r=R[mainId(HOMEC)]; if(r){ vs=clampView({...vs, longitude:r.lng, latitude:Math.max(-20,Math.min(45,r.lat)), zoom:0.8}, 'plano'); deckgl.setProps({initialViewState:{...vs, transitionDuration:0}}); } } }catch(_){} }
    placeLegend(); drawBar(); if(e.s==='home') drawHome(); if(e.s==='temas') drawTemas(); if(e.s==='paises') drawPaises();
    if(e.s==='ficha'||e.s==='rank'||e.s==='leg'){ const r=$('side'); if(r && !e.keep) r.scrollTop=0; }
    if(e.s==='rank') setTimeout(()=>{ try{ const l=$('rkList'), L=$('legend'); if(cur()===e && l && !l.children.length && !(L&&L.querySelector('select.xpass'))){ e.s='mapa'; e.norank=1; show(); } }catch(_){} }, 1800);   /* mapa sem ranking por país (clima, rios): abre direto no mapa */
    try{ if(typeof hashSync==='function') hashSync(); }catch(_){}
  }
  function push(e){ stack.push(e); try{ history.pushState({mob:stack.length}, ''); }catch(_){} show(); }
  function back(){ if(stack.length>1) history.back(); else { stack.length=0; stack.push({s:'home'}); show(); } }
  addEventListener('popstate', ()=>{ if(!document.body.classList.contains('mob')) return; if(stack.length>1){ stack.pop(); show(); } });
  nav.addEventListener('click', ev=>{ const b=ev.target.closest('button'); if(!b) return; const s=b.dataset.s;
    if(s==='cmp'){ const a=[...document.querySelectorAll('#brand a')].find(x=>/compar|vergleich|confront/i.test(x.getAttribute('href')||'')); location.href= a? a.href : ['/comparar','/compare','/es/comparar','/fr/comparer','/de/vergleichen','/it/confronta'][LI]; return; }
    if(cur().s===s) return; push({s}); });

  // ---------- barra do topo (voltar, título, mapa, compartilhar, ano, filtros)
  const tabOf=k=>{ const P=plan(), gi=GROUPS.findIndex(g=>g[1].includes(k)); return P.findIndex(p=>p.gs.includes(gi)); };
  function drawBar(){ const e=cur(); if(!['rank','ficha','mapa','leg'].includes(e.s)){ bar.innerHTML=''; return; }
    const P=plan(), ti=tabOf(st.mode), gi=GROUPS.findIndex(g=>g[1].includes(st.mode)), t= (typeof tlOf==='function')? tlOf() : null;
    let ttl=mlabel(st.mode); try{ const m=MODE(st.mode); if(e.s==='rank' && m && m.title) ttl=m.title; }catch(_){}
    let h=`<div class="r1"><button class="ib" data-a="back" aria-label="${T('back')}">${ic(IC.back)}</button><div class="mtt"><small>${esc((P[ti]||{}).n||'')}${gi>=0&&P[ti]&&P[ti].gs.length>1? ' › '+esc(GROUPS[gi][0]) : ''}</small><b>${esc(ttl)}</b></div>`;
    if(e.s==='ficha') h+=`<button class="pill" data-a="map">${ic(IC.map).replace(/22/g,'16')}${T('map')}</button>`;
    h+=`<button class="ib" data-a="share" aria-label="${T('share')}">${ic(IC.share).replace(/22/g,'20')}</button></div>`;
    if(e.s!=='ficha') h+=`<div class="sg3">`+[['rank','rk1'],['mapa','map'],['leg','leg']].map(([v,k])=>`<button data-v="${v}"${e.s===v?' class="on"':''}${v==='rank'&&e.norank?' disabled':''}>${T(k)}</button>`).join('')+'</div>';
    if(t && e.s!=='ficha' || (t && e.s==='ficha' && !e.tp)) h+=`<div class="yr"><button data-a="y-" aria-label="−"${st.year<=t[0]?' disabled':''}>◀</button><label><input type="number" inputmode="numeric" min="${t[0]}" max="${t[1]}" value="${st.year}" aria-label="${T('year')}"><span>${t[0]}–${t[1]}</span></label><button data-a="y+" aria-label="+"${st.year>=t[1]?' disabled':''}>▶</button></div>`;
    if(e.s==='rank'){ const B=window.BLOCS||{}; h+=`<div class="ch"><button data-f=""${filt===''?' class="on"':''}>${T('world')}</button>`+CN6.map((c,i)=>`<button data-f="c${i}"${filt==='c'+i?' class="on"':''}>${c[LI]}</button>`).join('')+'<i></i>'+Object.keys(B).map(k=>`<button data-f="b:${k}"${filt==='b:'+k?' class="on"':''}>${esc(String(B[k][0]).split(' (')[0])}</button>`).join('')+'</div>'; }
    if(e.s==='ficha' && !e.tp && st.sel){ h+=`<div class="ch">`+P.map((p,i)=>`<button data-t="${i}"${i===ti?' class="on"':''}>${esc(i===0? T('full') : p.n)}</button>`).join('')+'</div>'; }
    bar.innerHTML=h; const on=bar.querySelector('.ch .on'), chb=bar.querySelector('.ch'); if(on&&chb) chb.scrollLeft=Math.max(0,on.offsetLeft-60);
    document.body.style.setProperty('--mbh', bar.offsetHeight+'px'); }
  const goYear=y=>{ const t=tlOf(); if(!t||!isFinite(y)) return; y=Math.max(t[0],Math.min(t[1],Math.round(y))); if(y!==st.year) inner(()=>setYear(y)); drawBar(); if(cur().s==='rank') afterRank(); };
  bar.addEventListener('click', ev=>{ const b=ev.target.closest('[data-a],[data-f],[data-t],[data-v]'); if(!b) return; const a=b.dataset.a;
    if(b.dataset.v){ const e=cur(); if(b.disabled || e.s===b.dataset.v) return; e.s=b.dataset.v; e.mode=st.mode; return show(); }   /* troca de visão no mesmo lugar: o voltar continua indo para a lista de temas */
    if(a==='back') return back(); if(a==='y-') return goYear(st.year-1); if(a==='y+') return goYear(st.year+1);
    if(a==='map') return push({s:'mapa', mode:st.mode, at:st.sel||null}); if(a==='leg') return document.body.classList.toggle('lgopen');
    if(a==='share'){ const u=location.href, tt=document.title; if(navigator.share) navigator.share({title:tt,url:u}).catch(()=>{}); else if(navigator.clipboard) navigator.clipboard.writeText(u).then(()=>{ try{ toast(T('copied')); }catch(_){} }); return; }
    if(b.dataset.f!=null){ filt=b.dataset.f; drawBar(); afterRank(); const rb=$('side'); if(rb) rb.scrollTop=0; return; }
    if(b.dataset.t!=null){ const p=plan()[+b.dataset.t]; if(!p) return; const k=GROUPS[p.gs[0]][1][0], e=cur(); inner(()=>{ try{ if(k==='rel' && st.sel && R[st.sel]) st.relC=R[st.sel].iso; }catch(_){} setMode(k); }); e.mode=k; drawBar(); const r=$('side'); if(r) r.scrollTop=0; } });
  bar.addEventListener('change', ev=>{ if(ev.target.matches('.yr input')) goYear(+ev.target.value); });
  bar.addEventListener('keydown', ev=>{ if(ev.key==='Enter' && ev.target.matches('.yr input')) ev.target.blur(); });

  // ---------- ranking: filtro por continente ou bloco, posição nos dois recortes, país fixo
  function afterRank(){ if(cur().s!=='rank') return; const rb=$('rankBox'); if(!rb) return; const rows=[...rb.querySelectorAll('#rkList .rk[data-id]')];
    const set0= filt.startsWith('c')? CONT[+filt.slice(1)] : filt.startsWith('b:')? ((window.BLOCS||{})[filt.slice(2)]||[])[1] : null, set= set0 && typeof set0.has!=='function'? new Set(set0) : set0; let k=0;
    let isCat=false; try{ const m=MODE(st.mode); isCat= !!(m && m.type==='cat'); if(isCat){ const C={}; if(set) for(const iso in CREG){ if(!DATA.names[iso] || !set.has(iso)) continue; const v=val(mainId(iso), m.k); if(v!=null) C[v]=(C[v]||0)+1; }
        rb.querySelectorAll('.rkc2').forEach(row=>{ const b=row.querySelector(':scope>b'); if(!b) return; if(row._n==null) row._n=b.textContent; const c= set? (C[row.dataset.rkc]||0) : null; b.textContent= set? c : row._n; row.classList.toggle('mobF', !!set); row.classList.toggle('mobHide', !!set && !c); });
        rb.querySelectorAll('.rkcl .bkr[data-rkiso]').forEach(x=>x.classList.toggle('mobHide', !!set && !set.has(x.dataset.rkiso))); } }catch(_){}
    try{ const L=$('legend'), sx=L&&L.querySelector('select.xpass'), np= !!(sx && !sx.value && !rows.length && !isCat && !rb.querySelector('#rkList .rk')); if(document.body.classList.contains('mobNoPick')!==np){ document.body.classList.toggle('mobNoPick', np); document.body.style.setProperty('--mbh', bar.offsetHeight+'px'); } }catch(_){}
    rows.forEach(row=>{ const n=row.querySelector('.n'); if(!n) return; if(row._w==null) row._w=n.textContent; const iso=isoOfRow(row), okk= !set || (iso && set.has(iso)); row.classList.toggle('mobHide', !okk);
      let mw=row.querySelector('.mw'); if(set && okk){ k++; n.textContent=k; if(!mw){ mw=document.createElement('span'); mw.className='mw'; const d=row.children[1]; if(d) d.appendChild(mw); } mw.textContent=row._w+'º '+T('inw'); } else { n.textContent=row._w; if(mw) mw.remove(); } });
    const mine=rows.find(r=>isoOfRow(r)===HOMEC && !r.classList.contains('mobHide'));
    if(mine){ const v=mine.querySelector('.v'); pin.innerHTML=`<em>${esc(mine.querySelector('.n').textContent)}º</em>${flag(HOMEC)}<b>${esc(DATA.names[HOMEC]||'')}</b><span>${esc(v? v.textContent : '')}</span>`; pin.classList.add('on'); pin.onclick=()=>mine.click(); } else pin.classList.remove('on'); }
  // no ranking de Relações, tocar num parceiro abre o par (o que vai e o que volta)
  document.addEventListener('click', ev=>{ try{ if(!document.body.classList.contains('mob-rank') || st.mode!=='rel' || !window.ATLAS_RELOPEN) return; const row=ev.target.closest('#rkList .rk[data-id]'); if(!row) return; const iso=isoOfRow(row); if(!iso || iso===st.relC) return; ev.stopPropagation(); ev.preventDefault(); window.ATLAS_RELOPEN(st.relC, iso); }catch(e){} }, true);
  const rank0=rank; rank=function(){ const r=rank0.apply(this,arguments); try{ if(document.body.classList.contains('mob')) afterRank(); }catch(e){ console.warn('mob',e); } return r; };

  // ---------- seleção: qualquer ficha (país, par, cidade, porto) vira tela
  const toFicha=extra=>{ if(busy || !document.body.classList.contains('mob')) return; const e=cur(); if(e.s==='ficha'){ if(extra.tp && !e.tp) push(Object.assign({s:'ficha', from:e.from, mode:st.mode}, extra)); else { Object.assign(e, extra); drawBar(); const r=$('side'); if(r) r.scrollTop=0; } return; }
    push(Object.assign({s:'ficha', from: e.s==='paises'||e.s==='home'? 'paises' : 'temas', mode:st.mode}, extra)); };
  const sel0=select; select=function(id){ const r=sel0.apply(this,arguments); try{ if(!busy && document.body.classList.contains('mob')){ if(id) setTimeout(()=>{ if(st.sel && !st.tp && !st.city) toFicha({sel:st.sel, tp:null}); },0); else if(cur().s==='ficha' && !st.tp && !st.city) back(); } }catch(e){} return r; };
  if(typeof selectTp==='function'){ const tp0=selectTp; selectTp=function(k,o){ const r=tp0.apply(this,arguments); try{ if(!busy) toFicha({tp:[k,o], sel:null}); }catch(e){} return r; }; }
  if(typeof selectCity==='function'){ const c0=selectCity; selectCity=function(){ const r=c0.apply(this,arguments); try{ if(!busy) toFicha({city:1, sel:null, tp:null}); }catch(e){} return r; }; }
  const mode0=setMode; setMode=function(k){ const r=mode0.apply(this,arguments); try{ if(!busy && document.body.classList.contains('mob')){ const s=cur().s; if(s==='home'||s==='temas'||s==='paises') setTimeout(()=>push({s:'rank', mode:st.mode}),0); else { cur().mode=st.mode; if(s!=='ficha') cur().norank=0; drawBar(); } } }catch(e){} return r; };
  const year0=setYear; setYear=function(){ const r=year0.apply(this,arguments); try{ if(!busy && document.body.classList.contains('mob')) drawBar(); }catch(e){} return r; };

  // ---------- telas próprias
  const openRank=k=>{ if(k==='paises') return push({s:'paises'}); filt=''; push({s:'rank', mode:k}); };
  const openCountry=(iso,mode)=>{ const id=mainId(iso); if(!id) return; push({s:'ficha', from:'paises', mode:mode||'paises', sel:id}); };
  const FEAT=['pibtot','popt','pib','vida','infl','desemp'];
  function drawHome(){ let cards='';
    FEAT.forEach(k=>{ try{ const m=MODE(k); if(!m) return; const t=tlOf(k), y= t? Math.max(t[0], Math.min(t[1], st.year)) : st.year, l=rankList(k,'c',st.scen,y), a=l[0]; if(!a) return; const ti=tabOf(k);
        cards+=`<button class="mobCard" data-k="${k}"><span class="a"><span>${esc((plan()[ti]||{}).n||'')}</span><span>${t? y : ''}</span></span><span class="b">${esc(m.label)}</span><span class="c"><span>1º ${esc(a.name)}</span><b>${esc(typeof m.fmt==='function'? m.fmt(a.v) : a.v)}</b></span></button>`; }catch(_){} });
    try{ if(MODE('rel')) cards+=`<button class="mobCard" data-rel="1"><span class="a"><span>${esc(mlabel('rel'))}</span><span></span></span><span class="b">${esc(DATA.names[HOMEC]||'')}: ${T('sells').toLowerCase()}</span></button>`; }catch(_){}
    const CS=[...new Set([HOMEC,'BRA','USA','CHN','PRT','ARG','PRY','DEU','ITA','ESP','FRA','JPN'])].filter(i=>DATA.names[i]).slice(0,10);
    elHome.innerHTML=`<div class="brand"><span>${esc((document.querySelector('#brand h1')||{}).textContent||'ATLAS')}</span><button class="lg" data-lang="1">${['PT','EN','ES','FR','DE','IT'][LI]}</button></div><h1>${T('h1')}</h1><p style="margin:0 0 16px;font-size:14px;color:#a99f8c">${T('h2')}</p><button class="mobSr" data-sr="1">${ic(IC.sr)}<span>${T('sr')}</span></button>
      <div class="mobSec"><h2>${T('feat')}</h2><button data-go="temas">${T('all')}</button></div>${cards}
      <div class="mobSec"><h2>${T('ct')}</h2><button data-go="paises">${T('all')}</button></div><div class="mobChips">${CS.map(i=>`<button data-c="${i}">${flag(i)}${esc(DATA.names[i])}</button>`).join('')}</div>`; }
  elHome.addEventListener('click', ev=>{ const b=ev.target.closest('button'); if(!b) return;
    if(b.dataset.sr){ try{ srOpen(); }catch(_){} return; } if(b.dataset.go) return push({s:b.dataset.go}); if(b.dataset.k) return openRank(b.dataset.k);
    if(b.dataset.rel){ try{ st.relC=HOMEC; }catch(_){} return openRank('rel'); } if(b.dataset.c) return openCountry(b.dataset.c);
    if(b.dataset.lang){ const m=$('langMenu'); if(m){ m.classList.toggle('mobOpen'); if(m.classList.contains('mobOpen')) setTimeout(()=>addEventListener('click', function f(e){ if(!e.target.closest('#langMenu')){ m.classList.remove('mobOpen'); removeEventListener('click', f, true); } }, true),0); } } });
  let openTab=-1;
  function drawTemas(){ const P=plan(); if(openTab<0) openTab=Math.max(1, tabOf(st.mode));
    elTemas.innerHTML=`<h1>${T('rk')}</h1><button class="mobSr" data-sr="1" style="height:46px;margin:8px 0 10px">${ic(IC.sr)}<span>${T('sr')}</span></button>`+P.map((p,i)=>{ const ks=p.gs.flatMap(g=>GROUPS[g][1]);
      return `<div class="mobAcc${i===openTab?' open':''}"><button data-tab="${i}"><span>${esc(p.n)}</span><small>${i===openTab? '' : esc(ks.slice(0,3).map(mlabel).join(', '))+' ›'}</small></button><div class="in">${i!==openTab? '' : p.gs.map(g=>(p.gs.length>1? `<div class="sg">${esc(GROUPS[g][0])}</div>` : '')+GROUPS[g][1].map(k=>`<button class="mobRow" data-k="${k}"><span>${esc(mlabel(k))}</span><em>›</em></button>`).join('')).join('')}</div></div>`; }).join(''); }
  elTemas.addEventListener('click', ev=>{ const b=ev.target.closest('button'); if(!b) return; if(b.dataset.sr){ try{ srOpen(); }catch(_){} return; }
    if(b.dataset.tab!=null){ const i=+b.dataset.tab; if(i===0 && plan()[0].gs.length===1 && GROUPS[plan()[0].gs[0]][1].length===1) return push({s:'paises'}); openTab= openTab===i? -2 : i; drawTemas(); const o=elTemas.querySelector('.mobAcc.open'); if(o) o.scrollIntoView({block:'nearest'}); return; }
    if(b.dataset.k) openRank(b.dataset.k); });
  let ctQ='';
  function drawPaises(){ if(!elPaises.firstChild){ elPaises.innerHTML=`<h1>${T('ct')}</h1><input class="mobIn" placeholder="${T('sct')}" aria-label="${T('sct')}"><div class="ls"></div>`; elPaises.querySelector('input').addEventListener('input', e=>{ ctQ=e.target.value; listP(); }); } listP(); }
  const nrm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  function listP(){ const q=nrm(ctQ.trim()); let L=[]; try{ L=Object.keys(CREG).filter(i=>DATA.names[i]).map(i=>[i,DATA.names[i]]); }catch(_){}
    L.sort((a,b)=>a[1].localeCompare(b[1], document.documentElement.lang||'pt')); if(q) L=L.filter(x=>nrm(x[1]).includes(q));
    elPaises.querySelector('.ls').innerHTML=L.map(x=>`<button class="mobRow" data-c="${x[0]}">${flag(x[0])}<span>${esc(x[1])}</span><em>›</em></button>`).join(''); }
  elPaises.addEventListener('click', ev=>{ const b=ev.target.closest('button[data-c]'); if(b) openCountry(b.dataset.c); });

  // ---------- entrada: link com mapa ou lugar abre direto no ranking ou na ficha
  const boot=()=>{ let e={s:'home'}; try{ const m=location.hash.match(/^#([a-z0-9]+)-(\d{4}|foto)-(.+?)-z\d+/); if(m){ if(st.sel) e={s:'ficha', from:'temas', mode:st.mode, sel:st.sel}; else if(st.mode && st.mode!=='paises') e={s:'rank', mode:st.mode}; } }catch(_){}
    stack.length=0; stack.push({s:'home'}); if(e.s!=='home'){ stack.push(e); try{ history.pushState({mob:2}, ''); }catch(_){} } show(); };
  boot();
  setTimeout(()=>{ if(cur().s==='home') drawHome(); }, 5000);
  // se a tela ficar larga (tablet deitado), o modo celular sai; se voltar a ficar estreita, entra de novo
  addEventListener('resize', ()=>{ const on=narrow(), b=document.body; if(on && !b.classList.contains('mob')) show(); else if(!on && b.classList.contains('mob')){ const L=$('legend'); if(L && L.parentElement!==b) b.insertBefore(L, $('cards')||null); b.classList.remove('mob'); SCR.forEach(s=>b.classList.remove('mob-'+s)); } });
  window.ATLAS_MOBGO=push;
})();
