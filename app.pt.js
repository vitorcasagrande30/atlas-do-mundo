window.ATLAS_H0=location.hash;window.ATLAS_LANG="pt";window.ATLAS_LOCALE="pt-BR";window.ATLAS_LANGS=[["en","English"],["pt","Português"],["es","Español"],["fr","Français"],["de","Deutsch"],["it","Italiano"]];
window.L10N=null;
// Atlas do Mundo — custo de vida "na mesma situação" (foto dos preços; sem projeção).
// Mesmas regras da versão anterior, sem o motor de cenários: perfis, cesta por perfil e renda da situação.
(function (root) {
  const clip = (v, a, b) => Math.max(a, Math.min(b, v));
  const LINES = [8.3, 25, 120]; // US$ PPP por pessoa por dia: pobreza (linha do Banco Mundial), classe média, alta
  const PROFILES = {
    popular: { label: 'Trabalhador mediano · família', tier: 'k50', fam: true, desc: 'Dois adultos e dois filhos, aluguel fora do centro, transporte público, escola pública. Renda: dois salários medianos locais.' },
    casal: { label: 'Profissional qualificado · família', tier: 'k10', fam: true, desc: 'Casal com criança pequena, apartamento de 3 quartos no centro, creche em período integral, saúde coberta, ajuda em casa, restaurantes e uma viagem por ano. Renda: um salário entre os 10% mais altos do lugar e um salário médio.' },
    solteiro: { label: 'Profissional qualificado · solteiro', tier: 'k10', fam: false, desc: 'Apartamento de 1 quarto no centro, transporte público, restaurantes. Renda: um salário entre os 10% mais altos do lugar.' },
    alto: { label: 'Executivo · família', tier: 'k1', fam: true, desc: 'Casal com criança, apartamento grande no centro, escola internacional, saúde privada completa, ajuda diária em casa, viagens. Renda: um salário do topo local (limitado a 8 vezes a média) e um salário médio.' },
    aposentado: { label: 'Casal aposentado · renda de fora', tier: null, fam: false, desc: 'Apartamento de 1 quarto fora do centro, mais saúde e ajuda em casa. A renda não muda com o lugar: é a que paga este mesmo padrão na cidade de referência.' },
  };
  const COMPS = [['moradia', 'Moradia'], ['alim', 'Alimentação'], ['transp', 'Transporte'], ['educ', 'Creche e escola'], ['saude', 'Saúde'], ['serv', 'Serviços em casa'], ['contas', 'Contas da casa'], ['lazer', 'Lazer, viagens e outros']];
  // "jeito local" de resolver cada necessidade (julgamento deste projeto, declarado): onde se vive sem carro, onde creche e saúde são públicas
  const TRANSIT_ISO = new Set('JPN KOR SGP HKG TWN CHN CHE AUT DEU NLD BEL DNK SWE NOR FIN FRA GBR ESP PRT ITA CZE HUN POL RUS'.split(' '));
  const TRANSIT_CITY = new Set(['New York', 'Nova York', 'Boston', 'Washington', 'San Francisco', 'Chicago', 'Toronto', 'Montreal', 'Istanbul', 'Istambul']);
  const PUBLIC_ISO = new Set('GBR CAN JPN KOR AUS NZL ITA ESP PRT FRA DEU AUT BEL NLD DNK SWE NOR FIN ISL IRL CHE CZE SVN EST ISR TWN'.split(' '));
  function cityCtx(city, C, sal) {
    const iso = C ? C.iso : null, s = sal || {}, rev = C && C.fis && C.fis.rev != null ? C.fis.rev : 28;
    return { transit: TRANSIT_ISO.has(iso) || TRANSIT_CITY.has(city.name), pub: PUBLIC_ISO.has(iso), k50: s.k50 || .75, k10: s.k10 || 2.9, k1: Math.min(s.k1 || 8, 8),
      t10: 1 - .12 * clip(rev / 35, .3, 1.4), t1: 1 - .2 * clip(rev / 35, .3, 1.4) };          // imposto adicional sobre o topo: aproximação pela arrecadação do país
  }
  const CX0 = { transit: false, pub: false, k50: .75, k10: 2.9, k1: 8, t10: .9, t1: .84 };
  function income0(p, prof, cx) {
    const pr = PROFILES[prof]; if (!pr.tier) return null;
    const own = p.salary * (pr.tier === 'k50' ? cx.k50 : pr.tier === 'k10' ? cx.k10 * cx.t10 : cx.k1 * cx.t1);
    return own * (prof === 'popular' ? 2 : 1) + (pr.fam && prof !== 'popular' ? p.salary : 0);   // famílias: dois adultos trabalham
  }
  // compras de mercado por adulto por mês (quantidades fixas) × 1,9 para cobrir o que não está na lista
  const groc = p => 1.9 * (8 * p.milk + 4 * p.bread + 2 * p.rice + 3 * p.eggs + 1 * p.cheese + 3 * p.chicken + 2 * (p.beef || p.chicken * 1.8) + 3 * p.apples + 3 * p.bananas + 3 * p.tomatoes + 3 * p.potatoes);
  function basket0(p, prof, cx, fixed) {
    cx = cx || CX0; const s = p.salary, G = groc(p), inc = income0(p, prof, cx) || 3 * s, car = .012 * p.car + 100 * p.gas;
    const tr = !fixed && cx.transit, pb = !fixed && cx.pub, hrs = (h, sh) => (fixed ? h : Math.min(h, sh * inc / p.clean));
    if (prof === 'casal') return { moradia: p.rent3c, alim: 2.4 * G + 4 * p.meal2 + 8 * p.meal, transp: tr ? 2 * p.pass + .25 * car : car, educ: pb ? .3 * p.presch : p.presch, saude: pb ? .08 * s + 60 : .25 * s + 150, serv: hrs(40, .05) * p.clean,
      contas: 1.3 * p.util + p.net + 2 * p.mobile, lazer: 2 * p.gym + 4 * p.cinema + 3 * p.haircut + .2 * s + 250 };
    if (prof === 'alto') return { moradia: 1.6 * p.rent3c, alim: 1.4 * (2.4 * G + 4 * p.meal2 + 8 * p.meal), transp: (tr ? 1 : 2) * car + (tr ? 2 * p.pass : 0), educ: 2.2 * p.presch, saude: pb ? .15 * s + 150 : .35 * s + 300, serv: hrs(80, .06) * p.clean,
      contas: 1.8 * p.util + p.net + 2 * p.mobile, lazer: 2.5 * (2 * p.gym + 4 * p.cinema + 3 * p.haircut + .2 * s + 250) };
    if (prof === 'popular') return { moradia: .75 * p.rent3o, alim: 3.2 * .85 * G + 4 * p.meal, transp: 2 * p.pass, educ: .03 * s, saude: .08 * s, serv: 0, contas: p.util + p.net + 2 * p.mobile, lazer: 2 * p.cinema + 2 * p.haircut + .08 * s };
    if (prof === 'solteiro') return { moradia: p.rent1c, alim: G + 12 * p.meal + 2 * p.meal2, transp: p.pass + .03 * s, educ: 0, saude: pb ? .04 * s + 30 : .1 * s + 50, serv: hrs(8, .03) * p.clean, contas: .6 * p.util + p.net + p.mobile, lazer: p.gym + 4 * p.cinema + p.haircut + .2 * s + 150 };
    return { moradia: p.rent1o, alim: 2 * G + 4 * p.meal, transp: 2 * p.pass, educ: 0, saude: pb ? .12 * s + 100 : .3 * s + 200, serv: 16 * p.clean, contas: p.util + p.net + 2 * p.mobile, lazer: 2 * p.cinema + 2 * p.haircut + .1 * s + 100 };
  }
  function cityCost(city, prof, S, i, P, fixed) {
    const cx = city.ctx || CX0, b = basket0(city.p, prof, cx, fixed), o = {}; let tot = 0;
    for (const [k] of COMPS) { o[k] = b[k]; tot += o[k]; }
    const inc = income0(city.p, prof, cx);
    o.total = tot; o.wage = city.p.salary; o.income = inc == null ? null : inc;
    o.buyYears = city.p.m2c * 90 / (2 * o.wage * 12);
    return o;
  }
  const API = { PRESETS: { base: { key: 'base' } }, SHOCKS: {}, CAL: {}, PROFILES, COMPS, cityCost, cityCtx, basket0, LINES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ENGINE = API;
})(typeof window !== 'undefined' ? window : globalThis);
// Atlas do Mundo — monta as séries usadas pelos mapas a partir de dados observados e de projeções oficiais.
// Nada aqui é simulado: população e idosos vêm da ONU (WPP 2024) e do IBGE; PIB e dívida até 2031 vêm do FMI (WEO);
// todo o resto é o retrato do ano-base, repetido em todos os passos (os modos de foto travam a linha do tempo).
function ATLAS_SIM(DATA){
  const N=DATA.steps.length, C={}; DATA.countries.forEach(c=>C[c.iso]=c);
  const fill=v=>Array(N).fill(v), regions={}, FIX=['heat','clima','trade','need','stab','econ','bloc','dep','pl','adopt','mid','gini','clean','dem','reg'];
  for(const r of DATA.regions){ const q=DATA.snap[r.id], c=C[r.iso]||{}, o={};
    for(const k of FIX) o[k]=fill(q[k]);
    o.cls=fill(q.cls); o.age=q.age; o.ai=fill(0); o.aig=fill(0); o.cs=fill(0); o.cf=fill(0); o.col=fill(100);
    let f5=1; if(c.imf) for(let i=0;i<5;i++) f5*=1+c.imf[i];
    o.pc=fill(Math.round(r.x0*f5)); o.pc[0]=Math.round(r.x0);
    o.pop=DATA.steps.map((y,i)=> Math.round((c.pop? c.pop[y-2025] : 0)*(r.psh? r.psh[i] : r.pshare)));
    const d=c.fis&&c.fis.debt; o.debt= d? fill(d[6]) : fill(q.debt); if(d){ o.debt[0]=d[0]; o.debt[1]=d[5]; }
    regions[r.id]=o; }
  const net={}; for(const iso in C) if(C[iso].mig) net[iso]=DATA.steps.map(y=>C[iso].mig[y-2025]);
  const tot={}; for(const r of DATA.regions){ const o=regions[r.id], a=(tot[r.iso]=tot[r.iso]||fill(0)); for(let i=0;i<N;i++) a[i]+=o.pc[i]*o.pop[i]/1e12; }
  const rank=DATA.steps.map((_,i)=>Object.keys(tot).map(iso=>[iso, +tot[iso][i].toFixed(2)]).sort((a,b)=>b[1]-a[1]).slice(0,12));
  const flows=(DATA.flows0||[]).map(f=>({o:f[0], d:f[1], stock:f[2], v:fill(f[3]), push:fill(false)}));
  return {regions, rank, flows, crises:{}, policy:{}, polY:{}, regY:{}, net, gxRec:{}};
}
// ---- linha do tempo por modo: TLR[modo] = [primeiro ano, último ano, último ano observado ou null]. Modo sem entrada = foto.
var TLR = {};
function tlOf(k){ return TLR[k || st.mode] || null; }
// ano de comparação do ranking: o começo da série, enquanto se está nos anos observados; 2025 nas projeções oficiais
function RK0(){ const t=tlOf(); return !t? 2025 : (t[2] && st.year<=t[2])? t[0] : Math.max(t[0], Math.min(2025, t[1])); }
function tlLabel(){ return tlOf()? st.year : (typeof dclFoto==='function'? dclFoto(st.mode, st.sel) : ''); }
// ---- dados pesados (pontos e linhas de cada grupo de mapas) chegam em arquivos separados, só quando o mapa pede
var CHUNK_BASE = (window.ATLAS_ROOT||'')+'d/', CHUNK_DATA = {}, CHUNK_P = {}, CHUNK_OK = {};
function L10N_WALK(o){ const L=window.L10N; if(!L||!o||typeof o!=='object') return o; if(Array.isArray(o)){ for(let i=0;i<o.length;i++){ const v=o[i]; if(typeof v==='string'){ const t=L[v]; if(t!==undefined) o[i]=t; } else if(v&&typeof v==='object') L10N_WALK(v); } } else for(const k in o){ const v=o[k]; if(typeof v==='string'){ const t=L[v]; if(t!==undefined) o[k]=t; } else if(v&&typeof v==='object') L10N_WALK(v); } return o; }
function ATLAS_CHUNK(name, data){ CHUNK_DATA[name] = (name==='base'||name==='flags'||name==='hist'||name==='pyr')? data : L10N_WALK(data); }
function loadChunk(name){ if(CHUNK_P[name]) return CHUNK_P[name];
  return CHUNK_P[name] = new Promise((res, rej)=>{
    const done = () => { try{ applyChunk(name, CHUNK_DATA[name]); CHUNK_OK[name]=1; delete CHUNK_DATA[name]; res(); }catch(e){ delete CHUNK_P[name]; rej(e); } };
    if(CHUNK_DATA[name]){ done(); return; }
    const add=fin=>{ const s=document.createElement('script'); s.src=CHUNK_BASE+name+'.js'+(window.ATLAS_B? '?v='+window.ATLAS_B : '');
    s.onload=()=>{ fin(); if(CHUNK_DATA[name]) done(); else { delete CHUNK_P[name]; rej(new Error('arquivo vazio: '+name)); } if(name==='flagmap0') setTimeout(()=>window.ATLAS_OPEN&&ATLAS_OPEN(),300); };
    s.onerror=()=>{ fin(); delete CHUNK_P[name]; s.remove(); rej(new Error('sem rede: '+name)); if(name==='flagmap0' && window.ATLAS_OPEN) ATLAS_OPEN(); };
    document.head.appendChild(s); }; if(window.ATLAS_WAIT) ATLAS_WAIT(name, add); else add(()=>{}); }); }
function loadChunks(names){ const need=names.filter(n=>!CHUNK_OK[n]); return need.length? Promise.all(need.map(loadChunk)) : null; }
// ---- v0.41
// contorno da seleção: o país inteiro quando o indicador aberto só existe para o país
function selFeat(){ const r=R[st.sel]; if(!r) return []; if(r.sub && uniform(r.iso)){ const c=COUNTRIES.features.filter(f=>f.properties.iso===r.iso); if(c.length) return c; } return REGIONS.features.filter(f=>f.properties.id===st.sel); }
// rotas aéreas à mostra: filtro escolhido na legenda, ou o padrão por nível de zoom
function airShow(d, zm, mn, sel){ if(sel) return d[5]===sel || d[6]===sel;
  if(st.airIntl){ const a=AIRBY[d[5]], b=AIRBY[d[6]]; if(a&&b&&a[5]===b[5]) return false; }
  if(st.airMin!=null) return st.airMin<0? (!d[8] && d[4]>=mn) : !!(d[8] && d[8]>=st.airMin);
  return !!(d[8] && d[8]>=(zm<2.4? 1500 : zm<3.2? 700 : zm<4? 300 : zm<5? 100 : 15)) || (!d[8] && d[4]>=mn); }
// ---- v0.42: família de um produto pelo capítulo do Sistema Harmonizado
function hsFam(h){ const c=+String(h).slice(0,2); return c<=5?'Animais':c<=15?'Vegetais':c<=24?'Alimentos processados':c<=26?'Minérios':c===27?'Combustíveis':c<=38?'Químicos':c<=40?'Plásticos e borracha':c<=43?'Couros':c<=49?'Madeira':c<=63?'Têxteis e vestuário':c<=67?'Calçados':c<=71?'Pedras e vidro':c<=83?'Metais':c<=85?'Máquinas e eletrônicos':c<=89?'Veículos e transporte':'Diversos'; }

window.ATLAS_V='0.68';
L10N_WALK(DATA); L10N_WALK(V31D); L10N_WALK(V32D); L10N_WALK(window.ATLDATA); for(const f of REGIONS.features) L10N_WALK(f.properties); for(const f of COUNTRIES.features) L10N_WALK(f.properties);


const {Deck, MapView, _GlobeView: GlobeView, COORDINATE_SYSTEM, BitmapLayer, GeoJsonLayer, TextLayer, ScatterplotLayer, PathLayer, ArcLayer, TripsLayer, FlyToInterpolator, LinearInterpolator, CollisionFilterExtension} = deck;

const TR = DATA.transp||{ports:[],chk:[],air:[],cab:[],lanes:[],c:{}};
const MIGD = DATA.migd||{}, CONF = DATA.conf||{c:{},r:{},pts:[]}, HAZ = DATA.haz||{r:{},c:{},eq:[],vol:[],trk:[]};
const STEPS = DATA.steps, NI = STEPS.length-1, END = STEPS[NI], SPAN = END-2025, DEMO = DATA.demo||{}, GOV = DATA.gov||{}, PROD = DATA.prod||{}, HIST = DATA.hist||{years:[],ind:{},c:{},rank:{}};
const CTRY = {}; DATA.countries.forEach(c=>CTRY[c.iso]=c);
{ const RISO={}; DATA.regions.forEach(r=>RISO[r.id]=r.iso); DATA.cities.forEach(c=>{ c.key=c.name+'|'+c.region; c.ctx=ENGINE.cityCtx(c, CTRY[RISO[c.region]], (DATA.sal||{})[RISO[c.region]]); }); }
// moeda de exibição do custo de vida: câmbio médio de 2024 (Banco Mundial), valores em dinheiro de 2025
const CUR = {USD:['US$',1], BRL:['R$',5.39], EUR:['€',0.924]};
const money = v => { const [s,k]=CUR[st.cur], x=v*k; return s+' '+nf(Math.abs(x)>=1000? Math.round(x/10)*10 : Math.round(x)); };
const REFC = () => DATA.cities.find(c=>c.key===st.ref);
const R = {}; DATA.regions.forEach(r=>{ r.expoPct=Math.round(r.expo*100); R[r.id]=r; });
const PARAMS = {base:ENGINE.PRESETS.base};
const FLOW_EST=new Set(DATA.flowEst||[]);
const FLOW_BIG = 0.66;   // corredores menores que isso (em milhões de migrantes) só aparecem com zoom ou com o país selecionado
const SIM = {base: ATLAS_SIM(DATA)};
const scKey = () => PARAMS[st.scen].key;
const EVC = {}; let EVTOP = 0;
const nf = (v, d=0) => new Intl.NumberFormat('pt-BR', {maximumFractionDigits:d, minimumFractionDigits:d}).format(v);
const hex = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];

// ---------------- ícones
const IC = {
  pib:'<path d="M12 3v18M16.5 7.5c-1-1.2-2.6-2-4.5-2-2.5 0-4.5 1.3-4.5 3.2 0 4.3 9 2.3 9 6.6 0 1.9-2 3.2-4.5 3.2-2 0-3.7-.8-4.7-2.1"/>',
  cresc:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  pop:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
  ia:'<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  ajuda:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  estab:'<path d="M12 3l8 3v6c0 4.6-3.4 8-8 9-4.6-1-8-4.4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  custo:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M12 13v5M10 14.5h3.2a1.2 1.2 0 0 1 0 2.4h-2.4"/>',
  econ:'<path d="M3 21V10l5 3V10l5 3V6l8 5v10z"/><path d="M7 17h2M12 17h2M17 17h2"/>',
  classe:'<path d="M4 20h16M6 20V10M12 20V4M18 20v-7"/>',
  tec:'<path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  divida:'<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5"/>',
  clima:'<path d="M12 3v10.5a3.5 3.5 0 1 1-4 0V5a2 2 0 0 1 4 0"/><path d="M16 6h4M16 10h3M16 14h4"/>',
  parceiro:'<path d="M3 8h13l-3-3M21 16H8l3 3"/>',
  energia:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  idade:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  dep:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  bloco:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
};
const EV_IC = {
  tech:'<rect x="16" y="16" width="32" height="32" rx="4"/><rect x="25" y="25" width="14" height="14"/><path d="M24 6v10M40 6v10M24 48v10M40 48v10M6 24h10M6 40h10M48 24h10M48 40h10"/>',
  crise:'<path d="M32 6L60 56H4z"/><path d="M32 24v14M32 46v2"/>',
  conflito:'<path d="M10 54L46 18M46 18l6-8 2 2-8 6M18 18l36 36M18 18l-6-8-2 2 8 6"/>',
  politica:'<path d="M8 56h48M12 50h40M16 26v24M28 26v24M36 26v24M48 26v24M6 26h52L32 8z"/>',
  economia:'<path d="M6 54V30l12 8V30l12 8V18l16 12v24z"/><path d="M46 14c0-4 4-6 8-6"/>',
  clima:'<circle cx="32" cy="26" r="11"/><path d="M32 4v6M32 42v6M10 26h6M48 26h6M16 10l4 4M44 38l4 4M48 10l-4 4M20 38l-4 4M10 58c6-4 10 4 16 0s10 4 16 0 10 4 16 0"/>',
  social:'<circle cx="22" cy="20" r="7"/><circle cx="44" cy="22" r="6"/><path d="M8 54c0-8 6-14 14-14s14 6 14 14M34 42c2-3 6-6 10-6 7 0 12 6 12 14"/>',
};
Object.assign(IC, {
  mediana:'<circle cx="12" cy="7" r="3"/><path d="M6 21v-4a6 6 0 0 1 12 0v4M3 12h3M18 12h3"/>',
  fec:'<circle cx="12" cy="8" r="3.2"/><path d="M8 21c0-4 1.5-7 4-7s4 3 4 7M9.5 6.5h.01M14.5 6.5h.01"/>',
  vida:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  regime:'<path d="M4 21h16M6 21V10M10 21V10M14 21V10M18 21V10M3 10l9-6 9 6z"/>',
  democ:'<rect x="5" y="10" width="14" height="10" rx="1.5"/><path d="M9 10V6h6v4M9.5 15l2 2 3.5-4"/>',
  sistema:'<path d="M5 18l-1-9 4.5 4L12 6l3.5 7L20 9l-1 9z"/><path d="M5 21h14"/>',
  produto:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  conc:'<circle cx="12" cy="12" r="9"/><path d="M12 12V3M12 12l7.5 5"/>',
});
const EV_COL = {tech:['#3e2f73','#7a5fc4'], crise:['#6b1d1d','#c4513a'], conflito:['#4a1414','#9c2c2c'], politica:['#1d3a5c','#3f6fb5'], economia:['#5c4214','#c79a3d'], clima:['#5c3a12','#d07a2c'], social:['#1d4a44','#3fa39b']};

// ---------------- modos de mapa
const MODES = [
  {k:'pib', src:'2025: Banco Mundial (FMI onde falta). 2026–2031: projeção do FMI (WEO) no Base. Depois: projetado. Regiões dentro de países: OCDE.', label:'Economia', title:'PIB per capita', unit:'US$ PPP', desc:'Renda média por pessoa, em dólares de paridade de poder de compra (preços de 2025).', type:'num', log:true, dom:[2000,150000], stops:['#2b1d3a','#5b2a5c','#9c3d5c','#d06a4c','#eba64b','#f6e3a1'], fmt:v=>'US$ '+nf(v), tick:v=>v>=1000?nf(v/1000)+' mil':nf(v)},
  {k:'cresc', src:'2025: média do crescimento do PIB per capita de 2020 a 2024 (Banco Mundial), igual para todas as regiões de um país. 2026–2031 segue a projeção do FMI no cenário Base; depois é projetado.', label:'Crescimento', title:'Crescimento da renda por pessoa', unit:'% ao ano', desc:'Média anual dos cinco anos anteriores ao ano mostrado. Em 2025 é o observado de 2020 a 2024, que inclui a queda e a retomada da pandemia.', type:'div', dom:[-3,0,7], stops:['#8e2a2a','#d9734e','#efe2c6','#8cc584','#2e8b57','#0d4f3a'], fmt:v=>(v>0?'+':'')+nf(v,1)+'% ao ano', tick:v=>(v>0?'+':'')+v+'%'},
  {k:'popt', src:'ONU, World Population Prospects 2024 (variante média); migração ajustada nos outros cenários. Estados do Brasil: IBGE, Projeções da População (revisão 2024), até 2070; depois, participação congelada. Regiões dos outros países divididos: participação de 2025 mantida.', label:'População', title:'População', unit:'milhões de habitantes', desc:'Quantas pessoas vivem em cada país ou região no ano mostrado.', type:'num', log:true, dom:[0.5,1500], stops:['#232a3a','#3c4f7a','#5f7fb0','#a9b98a','#e9c46a','#f6e8b0'], fmt:v=> v>=1? nf(v, v<10?1:0)+' milhões' : nf(v*1000)+' mil', tick:v=> v>=1? nf(v) : nf(v,1)},
  {k:'dens', src:'População: ONU e IBGE (como no modo População). Área: calculada do contorno do mapa, aproximada.', label:'Densidade', title:'Densidade populacional', unit:'habitantes por km²', desc:'Habitantes por quilômetro quadrado no ano mostrado.', type:'num', log:true, dom:[1,1200], stops:['#1f2a33','#2f5a5f','#4f8f7a','#c9c46a','#e9813a','#a8322b'], fmt:v=>nf(v, v<10?1:0)+' hab./km²', tick:v=>nf(v)},
  {k:'pop', src:'ONU, World Population Prospects 2024 (projeção oficial, variante média); migração ajustada nos outros cenários. Estados do Brasil: IBGE (revisão 2024).', label:'Variação da população', title:'Variação da população desde 2025', unit:'%', desc:'Crescimento ou encolhimento populacional desde 2025, incluindo migração. Em 2025 tudo é zero: avance o ano.', type:'div', dom:[-35,0,80], stops:['#2e3f7a','#8ea6d6','#efe6d0','#e9a25a','#b4492b','#6e2416'], fmt:v=>(v>0?'+':'')+nf(v,1)+'%', tick:v=>(v>0?'+':'')+v+'%'},
  {k:'classe', src:'Modelo: distribuição de renda ajustada ao Gini e à pobreza do Banco Mundial em 2025; depois projetado (a desigualdade sobe com o deslocamento pela IA).', label:'Classes', title:'Classe média', unit:'% da população', desc:'Pessoas com renda entre US$ 25 e US$ 120 por dia (PPP). A ficha da região mostra as quatro classes.', type:'num', dom:[0,80], stops:['#3a1a2e','#7a3550','#c26a4f','#e6b25a','#cfe08a','#6fbf8f'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%'},
  {k:'ia', auto:true, src:'Projetado. Exposição dos empregos e parcela pouco complementar à IA: FMI (2024); emprego em serviços: OIT. Referências de tamanho: Goldman Sachs (2025) estima 6% a 7% da força de trabalho dos EUA deslocada com adoção ampla, com intervalo de 3% a 14%; o Fórum Econômico Mundial (2025) estima 8% dos postos atuais eliminados até 2030 por todas as causas.', label:'Trabalho e IA', title:'Postos de trabalho eliminados pela IA desde 2025', unit:'% dos empregos de hoje', desc:'Parcela dos postos de trabalho de hoje que a IA e a automação já eliminaram até o ano mostrado, somando tudo desde 2025. Inclui quem perdeu o posto e achou outro trabalho; a caixa de cada região mostra quantos continuam sem recolocação.', type:'num', dom:[0,30], stops:['#f0e9d6','#e7b98b','#d4785f','#a8405e','#5e1f4f','#2a0f2e'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%'},
  {k:'tec', auto:true, src:'Projetado: curva de adoção por cenário, mais lenta e mais baixa onde internet, ensino superior e renda são menores (Banco Mundial).', label:'Adoção de IA', title:'Adoção de IA na economia', unit:'% do potencial', desc:'Quanto da economia já usa IA de forma ampla. Define o ganho de produtividade e o deslocamento de empregos.', type:'num', dom:[0,95], stops:['#14121f','#2d2a5c','#5545a8','#8a6ad6','#c59be8','#f6e3ff'], fmt:v=>nf(v)+'%', tick:v=>v+'%'},
  {k:'ajuda', src:'2025: pobreza, desemprego e Gini do Banco Mundial. Depois: projetado.', label:'Ajuda', title:'População que precisa de ajuda', unit:'% da população', desc:'Parcela que depende de transferência de renda para ter um padrão de vida digno.', type:'num', dom:[0,70], stops:['#1f6b4e','#7fb77e','#efe2a8','#e59a4f','#b9372e','#6b1424'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%'},
  {k:'estab', src:'2025: indicadores de governança do Banco Mundial (WGI 2024). Depois: projetado.', label:'Estabilidade', title:'Estabilidade política', unit:'índice 0–100', desc:'Combina capacidade do Estado, pressão social, choques econômicos e polarização.', type:'num', dom:[10,90], stops:['#5e1414','#b43a2e','#e3a24f','#d9d17a','#7cb46b','#1f6b4e'], fmt:v=>nf(v), tick:v=>v},
  {k:'custo', src:'Preços e salário médio líquido: Numbeo (nov/2026). Posição na escada de salários: World Inequality Database e Gini (Banco Mundial). Regiões com cidade: mediana das cidades; sem cidade: estimativa pela renda da região. Depois de 2025: projetado.', label:'Custo de vida', title:'O que o salário local compra', unit:'% da renda', desc:'A mesma situação em cada lugar: a pessoa ganha o salário local dessa posição e paga o custo local do mesmo padrão de vida. Verde: sobra renda. Vermelho: falta. Ligue “Cidades” para ver cada cidade.', type:'div', dom:[-100,0,60], stops:['#7a1f2b','#cf7a3c','#efe6d0','#9ccf8f','#2e8b57','#0d4f3a'], fmt:v=>(v>=0?'sobra ':'falta ')+nf(Math.abs(v))+'%', tick:v=>(v>0?'+':'')+v+'%'},
  {k:'idade', src:'ONU, World Population Prospects 2024 (projeção oficial; igual nos três cenários).', label:'Idosos', title:'População com 65 anos ou mais', unit:'% da população', desc:'Parcela de idosos na população. Pressiona previdência, saúde e a oferta de trabalhadores.', type:'num', dom:[2,40], stops:['#f3ecd8','#d9c9a0','#c9a06a','#b06a55','#7a3a5e','#3a1a48'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%'},
  {k:'energia', src:'2024: Our World in Data (Ember / Energy Institute). Depois: projetado por ritmo de transição do cenário.', label:'Energia', title:'Eletricidade de baixo carbono', unit:'% da geração', desc:'Parcela da eletricidade vinda de hidrelétrica, solar, eólica, nuclear e outras fontes limpas.', type:'num', dom:[0,100], stops:['#2b2622','#5e4a33','#a8843f','#d8c95a','#8fcf7a','#2e9e7a'], fmt:v=>nf(v)+'%', tick:v=>v+'%'},
  {k:'clima', src:'Temperatura: WorldClim 2.1 (normais 1970–2000) mais aquecimento do cenário. Vulnerabilidade: ND-GAIN. Água: Banco Mundial (FAO). O índice combinado é cálculo deste projeto.', label:'Clima', title:'Risco climático', unit:'índice 0–100', desc:'Combina vulnerabilidade do país, calor do mês mais quente na região e estresse hídrico. A ficha mostra cada parte.', type:'num', dom:[0,80], stops:['#1f5c6b','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], fmt:v=>nf(v), tick:v=>v},
  {k:'divida', src:'2025–2031: FMI (WEO). Depois: projetado com juro real de 1,2% mais prêmio de risco, custo do envelhecimento e da ajuda, e reação dos governos. Hipóteses na aba Regras.', label:'Dívida', title:'Dívida pública bruta', unit:'% do PIB', desc:'Dívida do governo em relação à economia. Quando passa do limite assumido para o país, o motor força um ajuste com recessão.', type:'num', dom:[0,220], stops:['#1f5c4a','#7fb77e','#efe2a8','#e59a4f','#b9372e','#5e1424'], fmt:v=>nf(v)+'%', tick:v=>v+'%'},
  {k:'dep', src:'2025: Banco Mundial (rendas de recursos naturais, remessas, turismo, exportação de serviços de TI). Depois: projetado.', label:'Dependência', title:'Dependência de fontes voláteis', unit:'% do PIB', desc:'Peso de petróleo, gás, mineração, remessas, turismo e serviços de TI exportados na economia.', type:'num', dom:[0,45], stops:['#1f5c5a','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%'},
  {k:'econ', src:'Países: calculado com dados do Banco Mundial. Regiões do Brasil, EUA, México, Canadá e Austrália: valor adicionado por setor (OCDE). Demais regiões: estimativa.', label:'Do que vive', title:'Atividade dominante da economia', desc:'O setor que mais sustenta PIB, arrecadação e emprego. Muda com o tempo.', type:'cat'},
  {k:'parceiro', src:'Banco Mundial (WITS), exportações de bens por destino, último ano disponível.', label:'Comércio', title:'Principal destino das exportações', desc:'Para quem cada país mais vende. Na Fragmentação, quem depende do bloco rival perde mais.', type:'cat'},
  {k:'bloco', src:'Votos: Bailey, Strezhnev e Voeten, votações da Assembleia Geral da ONU, 2020–2024 (Harvard Dataverse). Comércio: Banco Mundial (WITS). Tratados e blocos: lista deste projeto, situação de 2025. Os pesos são escolha do projeto; mudanças por cenário são hipóteses.', label:'Geopolítica', title:'Alinhamento geopolítico', desc:'De que lado cada país está na disputa entre Estados Unidos e aliados, de um lado, e China e Rússia, do outro. Azul-escuro: aliado dos EUA por tratado de defesa. Azul-claro: próximo do Ocidente, sem tratado. Creme: equilibrista, que negocia com os dois lados (Brasil, Índia, Arábia Saudita). Laranja: próximo da China e da Rússia. Vermelho: eixo ou órbita. A ficha mostra o índice e do que ele é feito.', type:'cat'},
  {k:'mediana', src:'ONU, World Population Prospects 2024 (variante média; igual nos três cenários). Estados do Brasil: diferença para a média nacional pelo IBGE (revisão 2024).', label:'Idade mediana', title:'Idade mediana da população', unit:'anos', desc:'Metade da população é mais nova e metade é mais velha que esta idade.', type:'num', dom:[15,55], stops:['#2c6e63','#7fb38a','#e9e2b0','#e0a25a','#b5523a','#5b1830'], fmt:v=>nf(v,1)+' anos', tick:v=>v},
  {k:'fec', src:'ONU, World Population Prospects 2024 (variante média; igual nos três cenários). Estados do Brasil: diferença para a média nacional pelo IBGE (revisão 2024).', label:'Fecundidade', title:'Filhos por mulher', unit:'filhos', desc:'Número médio de filhos por mulher. Creme: perto de 2,1, a taxa que mantém a população estável. Azul: abaixo disso, a população envelhece e encolhe sem imigração. Laranja e vermelho: acima, população jovem que cresce rápido, o que em geral acompanha pobreza, pouca escola para as meninas e mortalidade infantil alta.', type:'div', dom:[0.8,2.1,6], stops:['#1f3f7a','#5f8fcf','#b9cfe6','#efe6d0','#e9a25a','#b4492b','#6e2416'], fmt:v=>nf(v,2), tick:v=>nf(v,1)},
  {k:'vida', src:'ONU, World Population Prospects 2024 (variante média; igual nos três cenários). Estados do Brasil: diferença para a média nacional pelo IBGE (revisão 2024).', label:'Expectativa de vida', title:'Expectativa de vida ao nascer', unit:'anos', desc:'Quantos anos vive, em média, quem nasce no ano mostrado.', type:'num', dom:[50,95], stops:['#5e1424','#b84a33','#e3a455','#eee3b8','#6fae9a','#1f5c5a'], fmt:v=>nf(v,1)+' anos', tick:v=>v},
  {k:'regime', src:'2025: V-Dem v16 (Regimes of the World). Depois: projetado; o índice de democracia cai com instabilidade e sobe com renda e estabilidade. Hipótese sem calibração.', label:'Regime', title:'Regime político', desc:'Classificação do V-Dem: de autocracia fechada a democracia liberal. Muda com o tempo.', type:'cat'},
  {k:'democ', src:'2025: V-Dem v16 (índice de democracia eleitoral). Depois: projetado por regra declarada. Hipótese sem calibração.', label:'Democracia', title:'Índice de democracia eleitoral', unit:'índice 0–100', desc:'Eleições livres, liberdade de expressão e de associação, voto universal.', type:'num', dom:[0,100], stops:['#5e1424','#b84a33','#e3a455','#eee3b8','#7fb0d0','#2f6db3'], fmt:v=>nf(v), tick:v=>v},
  {k:'sistema', src:'CIA World Factbook (arquivo público), revisado.', label:'Sistema de governo', title:'Sistema de governo', desc:'Como o poder é organizado: república ou monarquia, presidencialismo ou parlamentarismo, partido único, governo militar.', type:'cat'},
  {k:'produto', src:'Banco Mundial (WITS), exportações de bens por grupo de produto, último ano disponível.', label:'O que exporta', title:'Principal grupo de produtos exportado', desc:'O grupo de bens que mais pesa nas exportações de cada país.', type:'cat'},
  {k:'conc', src:'Banco Mundial (WITS). Soma dos quadrados das parcelas dos 16 grupos de produtos, × 100.', label:'Concentração', title:'Concentração das exportações', unit:'índice 0–100', desc:'Quanto as exportações dependem de poucos grupos de produtos. Acima de 40, um único grupo domina.', type:'num', dom:[5,80], stops:['#1f5c5a','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], fmt:v=>nf(v), tick:v=>v},
];
MODES.push(
  {k:'conflito', src:'Uppsala Conflict Data Program (UCDP), eventos georreferenciados; mortes em guerras, guerras civis, combates entre grupos armados e ataques a civis nos 12 meses mais recentes da base. Situação de hoje e frequência histórica.', label:'Conflitos', title:'Conflitos armados ativos', desc:'Guerra: mil mortes ou mais em 12 meses. Conflito menor: de 25 a 999. Os pontos vermelhos mostram onde houve mortes nos últimos dois anos; quanto maior o ponto, mais mortes. A base inclui violência entre grupos criminosos, por isso México, Colômbia e Brasil aparecem.', type:'cat'},
  {k:'sismo', src:'USGS, catálogo completo de terremotos (magnitude 4,5 ou mais desde 1980; 5,5 ou mais desde 1970; 6,5 ou mais desde 1900); Smithsonian (vulcões). Chance = frequência histórica na região ou a até 100 km dela. Tremores abaixo de 4,5 e os sentidos de longe não contam. Situação de hoje e frequência histórica.', label:'Terremotos e vulcões', title:'Chance anual de terremoto que causa dano', unit:'% ao ano', desc:'Chance, por ano, de um terremoto de magnitude 5,5 ou mais (capaz de causar dano) na região ou a até 100 km. Verde-escuro: nenhum registrado desde 1970. Cinza: sem dado. Pontos amarelos: terremotos de magnitude 6 ou mais. Pontos laranja: vulcões com erupção desde 1800. A caixa de cada região mostra também a chance de tremor sentido (4,5+) e de magnitude 7+.', type:'num', dom:[0,50], stops:['#2c4a47','#77693f','#a3553f','#d9813a','#f0c25a','#fff1b8'], fmt:v=>nf(v,1)+'% ao ano', tick:v=>v+'%'},
  {k:'ciclone', src:'NOAA IBTrACS, trajetórias desde 1980. Chance = frequência histórica de ciclones tropicais com vento de furacão (categoria 1 ou mais, acima de 119 km/h) a até 100 km da região. No litoral do Brasil e no Uruguai, o valor inclui também as tempestades tropicais e subtropicais nomeadas ou numeradas pela Marinha do Brasil de 2010 a 2026, mais fracas que um furacão (lista da Wikipedia a partir dos relatórios da Marinha; estados citados em cada evento). Ciclones extratropicais comuns, sem nome, não entram. Situação de hoje e frequência histórica.', label:'Furacões e tufões', title:'Chance anual de furacão ou tufão', unit:'% ao ano', desc:'Chance, por ano, de passar um ciclone tropical com vento de furacão. As linhas claras são as trajetórias dos mais fortes desde 2005 e do furacão Catarina (2004), o único registrado no Atlântico Sul. No litoral do Brasil entram também as tempestades tropicais e subtropicais nomeadas pela Marinha.', type:'num', dom:[0,50], stops:['#2a2f3a','#3f7fa3','#4a93b3','#56a6c0','#64b6c9','#78c4d0','#8fd0d6','#a8dcdc','#c2e8e6','#dcf3f0','#f2ffff'], fmt:v=>nf(v,1)+'% ao ano', tick:v=>v+'%'},
  {k:'agua', src:'Fora do Brasil: WRI Aqueduct 4.0, modelo global de 2023 (enchente de rio e seca, escala de 0 a 5, por país); onde falta, índice INFORM. Estados do Brasil: registro oficial de desastres de 1991 a 2025 (Atlas Digital de Desastres, Defesa Civil Nacional/UFSC) — enchente = desalojados e desabrigados por enchentes, enxurradas, alagamentos e chuvas intensas por 100 mil habitantes por ano, em escala logarítmica de 0 a 5; seca = registros de seca e estiagem por município por década, de 0 a 5. As duas escalas não são comparáveis entre o Brasil e os outros países. Situação de hoje e frequência histórica.', label:'Enchentes e secas', title:'Risco de enchente ou seca', unit:'índice 0–5', desc:'O maior entre o risco de enchente de rio e o de seca. A ficha mostra os dois separados. Nos estados do Brasil vem do histórico oficial de desastres desde 1991; nos outros países, de um modelo global.', type:'num', dom:[0,5], stops:['#2a2f3a','#3f5f6b','#5f9a8a','#d9c25a','#d9813a','#a3352f'], fmt:v=>nf(v,1)+' de 5', tick:v=>v});
const IC_EXTRA={conflito:'<path d="M5 19L19 5M15 5h4v4M19 19L5 5M5 9V5h4"/>', sismo:'<path d="M2 12h4l2-6 3 12 3-9 2 5 2-2h4"/>', ciclone:'<path d="M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M14.5 12c0-5-3-8-8-8M9.5 12c0 5 3 8 8 8"/>', agua:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'};
const hzv=(rid,k)=>{ const a=(HAZ.r[rid]||{})[k]; return a!=null? a : (HAZ.c[R[rid].iso]||{})[k]; };
function waterRisk(rid){ const v=['rfr','cfr','drr'].map(k=>hzv(rid,k)).filter(x=>x!=null&&x>=0); if(v.length) return Math.max(...v); const c=HAZ.c[R[rid].iso]||{}, w=[c.fl,c.dr].filter(x=>x!=null); return w.length? Math.max(...w)/2 : null; }
function riskRows(r){ const c=CONF.c[r.iso], hc=HAZ.c[r.iso]||{}, out=[], id=r.id, p=(k,l,x)=>{ const v=hzv(id,k); if(v!=null) out.push([l, nf(v,v<10?1:0)+'% ao ano'+(x||'')]); };
  if(Object.keys(CONF.c).length) out.push(['Conflito armado', c&&c.st!=='paz'? `<b style="color:${CATS.conflito[c.st][1]}">${c.st==='guerra'?'Guerra':'Conflito menor'}</b>${c.nome?' · '+c.nome:''} · ${cf(c.m12)} mortes em 12 meses` : 'nenhum registrado']);
  if(c&&c.prev12!=null) out.push(['Previsão de mortes em 12 meses', cf(c.prev12)+' (ViEWS, Uppsala)']);
  { const hr=HAZ.r[id]||{}, mx=hr.max, ul=hr.ult; p('p45','Tremor sentido (magnitude 4,5+)', hr.n45!=null? ` · ${nf(hr.n45)} desde 1980`:''); p('p55','Terremoto que causa dano (5,5+)', hr.n55!=null? ` · ${nf(hr.n55)} desde 1970`:''); p('p7','Terremoto de magnitude 7+', hr.n7? ` · ${hr.n7} desde 1900`:''); if(mx&&mx[0]) out.push(['Maior terremoto registrado', `magnitude ${nf(mx[0],1)} em ${mx[1]}`+(ul&&ul[0]? ` · último de 5+: ${nf(ul[0],1)} em ${ul[1]}`:'')]); }
  const nv=(HAZ.r[id]||{}).nv; if(nv) out.push(['Vulcões ativos desde 1800', nv]);
  { const hr=HAZ.r[id]||{}; if(hr.ns) out.push(['Tempestade tropical ou subtropical (Marinha, desde 2010)', `${nf(hr.ps,1)}% ao ano · ${hr.ns} sistemas: ${hr.sn.join(', ')}`]); }
  p('pc1','Furacão ou tufão (categoria 1+)'); p('pc3','Furacão ou tufão forte (categoria 3+)'); 
  const w=[['rfr','rio'],['cfr','costa'],['drr','seca']].map(([k,l])=>{ const v=hzv(id,k); return v!=null&&v>=0? `${l} ${nf(v,1)}` : null; }).filter(Boolean); if(w.length) out.push(['Enchente e seca (0 a 5)', w.join(' · ')]);
  { const hr=HAZ.r[id]||{}; if(hr.fl_n) out.push(['Enchentes e chuvas, 1991–2025 (Defesa Civil)', `${nf(hr.fl_n)} registros · ${nf(hr.fl_dead)} mortes · ${cf(hr.fl_disp)} desalojados ou desabrigados${hr.fl_worst&&hr.fl_worst[0]?` · pior ano: ${hr.fl_worst[0]} (${cf(hr.fl_worst[1])})`:''}`]); if(hr.dr_n) out.push(['Secas e estiagens, 1991–2025', `${nf(hr.dr_n)} registros em ${nf(hr.nm)} municípios`]); }
  if(hc.inf!=null) out.push(['Risco de desastre (INFORM, 0 a 10)', `${nf(hc.inf,1)}${hc.vu!=null?` · vulnerabilidade ${nf(hc.vu,1)}`:''}${hc.cc!=null?` · falta de capacidade ${nf(hc.cc,1)}`:''}`]);
  return out; }
function riskBlock(r){ const rows=riskRows(r); if(!rows.length) return ''; return `<div class="risk"><small>Riscos e conflitos · situação de hoje e frequência histórica</small>${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>`; }
MODES.push({k:'migr', src:'ONU, World Population Prospects 2024 em 2025; depois, projeção da ONU ajustada pelo cenário (ritmo da migração, saídas por instabilidade, portas abertas ou fechadas pelos governos).', label:'Migração', title:'Saldo migratório por ano', unit:'por mil habitantes', desc:'Quem chega menos quem sai, por ano, para cada mil habitantes. Azul ganha gente, vermelho perde. As linhas são os corredores com 150 mil migrantes ou mais; os menores (abaixo de 660 mil) aparecem ao aproximar o mapa ou ao selecionar o país: aponte numa delas para ver origem, destino e quantidade. Estados do Brasil: saldo próprio pela projeção do IBGE, que inclui quem se muda de um estado para outro.', type:'div', dom:[-8,0,8], stops:['#7a1f2b','#cf7a3c','#efe6d0','#7fb0d0','#2f6db3','#1c3f7a'], fmt:v=>(v>0?'+':'')+nf(v,1)+' por mil', tick:v=>(v>0?'+':'')+v});
IC_EXTRA.migr='<path d="M3 8h13M12 4l4 4-4 4M21 16H8M12 12l-4 4 4 4"/>';
const ENER = DATA.ener||{c:{},pl:[],fonte:{}}, FUEL = {coal:['Carvão','#9aa0aa'], gas:['Gás natural','#e0913a'], oil:['Petróleo','#b0643a'], nuclear:['Nuclear','#b58ae0'], hydro:['Hidrelétrica','#4a96dc'], wind:['Eólica','#6fd6c4'], solar:['Solar','#f2d04a'], other:['Biomassa e outras','#86c070']};
const REGDEMO = DATA.regdemo||{r:{},area:{}}, GEM2 = DATA.gem2||{fld:[],min:[],ct:[],stl:[],cem:[],ore:[],che:[],c:{},fonte:''};
const GEM = DATA.gem||{pl:[],cap:{},lng:[],lngc:{},oil:[],gas:[],fonte:{}}, PLANTS = GEM.pl.length? GEM.pl : ENER.pl;
const pipeFill = a => { let last=null; return a.map(p=>{ if(p[1]!=null) last=p; return {path:p[0].map(c=>[c[0],c[1],26000]), st:p[2], n:last[1], cap:last[3], km:last[4], cs:last[5], fu:last[6]}; }); }, GOIL = pipeFill(GEM.oil), GGAS = pipeFill(GEM.gas);
const CAPR = DATA.capr||{};
const ev=(rid,k)=>{ const c=ENER.c[R[rid].iso]; return c&&c[k]!=null? c[k] : null; };
MODES.push({k:'extra', src:'Campos, minas e terminais: Global Energy Monitor (CC BY 4.0), rastreadores de extração de petróleo e gás (mar/2026), minas de carvão (ago/2026) e terminais de carvão (dez/2024). Cor dos países: produção de petróleo, gás e carvão do Energy Institute (cerca de 80 países). Foto do dado mais recente.', label:'Extração', title:'Produção de petróleo, gás e carvão', unit:'TWh por ano', desc:'Cor: energia fóssil que o país produz por ano. Pontos laranja: campos de petróleo. Azul-claros: campos de gás. Cinza: minas de carvão com 1 milhão de toneladas por ano ou mais. Brancos: terminais de carvão. Anel: campo em desenvolvimento. Aponte para ver nome e produção.', type:'num', log:true, dom:[10,40000], stops:['#232a3a','#4a3f4a','#7a4f3a','#b8703a','#e9b24a','#fff1b8'], fmt:v=>nf(v)+' TWh', tick:v=>v>=1000? nf(v/1000)+' mil' : nf(v)},
 {k:'indus', src:'Global Energy Monitor (CC BY 4.0): rastreadores de siderurgia (set/2026), cimento (jul/2026), minas de ferro (set/2026) e químicos (nov/2026); só unidades em operação. Foto do dado mais recente.', label:'Indústria pesada', title:'Capacidade de produção de aço', unit:'milhões de toneladas por ano', desc:'Cor: capacidade das siderúrgicas em operação no país. Pontos vermelhos: siderúrgicas. Bege: cimenteiras com 1 milhão de toneladas por ano ou mais. Ferrugem: minas de ferro. Roxos: plantas químicas. Aponte para ver nome e capacidade.', type:'num', log:true, dom:[0.5,1200], stops:['#232a3a','#3f4a5a','#6a5a6a','#a8554a','#e0813a','#ffe0a0'], fmt:v=>nf(v, v<10?1:0)+' Mt por ano', tick:v=>nf(v)});
Object.assign(IC_EXTRA, {carga:'<path d="M3 17l2 4h14l2-4zM6 17V9h12v8M9 9V5h6v4M9 13h6"/>', extra:'<path d="M12 3v8M8 7l4-4 4 4M5 21l3-10h8l3 10zM7 16h10"/>', indus:'<path d="M3 21V10l6 4V10l6 4V4h4v17z"/>', popt:'<path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a2.5 2.5 0 1 0 0-5M21 20c0-2.5-1.5-4.6-3.6-5.5"/>', dens:'<path d="M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM4 16h4v4H4z"/>'});
MODES.push({k:'dutos', src:'Global Energy Monitor (CC BY 4.0): Global Oil Infrastructure Tracker (jun/2026), Global Gas Infrastructure Tracker (nov/2025) e terminais de GNL (out/2026). Oleodutos de 150 km ou mais e gasodutos de 300 km ou mais, com traçado simplificado. Cor dos países: Energy Institute (cerca de 80 países). Foto do dado mais recente.', label:'Dutos e GNL', title:'Oleodutos, gasodutos e terminais de GNL', unit:'% do consumo', desc:'Linhas laranja: oleodutos. Linhas azul-claras: gasodutos. Linha mais fina e clara: em construção. Círculos: terminais de gás liquefeito (verde importa, rosa exporta). Aponte para ver nome, capacidade e países. A cor dos países é a dependência de petróleo, gás e carvão importados: vermelho importa, azul exporta.', type:'div', dom:[-100,0,100], stops:['#1c4f7a','#3f8fb0','#e8e2cf','#e0a25a','#c9523a','#7a1f2b'], fmt:v=> v<0? 'exporta o equivalente a '+nf(-v)+'% do consumo' : 'importa '+nf(v)+'% do consumo', tick:v=>(v>0?'+':'')+v+'%'});
IC_EXTRA.dutos='<path d="M2 9h6v6H2zM16 9h6v6h-6zM8 12h8M5 9V5M19 15v4"/>';
MODES.push({k:'matriz', src:'Our World in Data (Ember e Energy Institute), último ano disponível de cada país. Usinas: Global Energy Monitor, Global Integrated Power Tracker (set/2026, CC BY 4.0), 300 MW ou mais, em operação (ponto cheio) ou em construção (anel). Foto do dado mais recente.', label:'Matriz elétrica', title:'Principal fonte de eletricidade', desc:'A fonte que mais gera eletricidade em cada país. Os pontos são as grandes usinas, na cor da fonte: aponte numa para ver nome e potência. A ficha do país mostra a matriz inteira. Nos países divididos em regiões (Brasil, Estados Unidos, China, Índia e outros), a cor de cada região é a fonte com mais capacidade instalada nela.', type:'cat'},
 {k:'carbel', src:'Ember, via Our World in Data, último ano disponível. Foto do dado mais recente.', label:'Carbono da eletricidade', title:'Carbono por kWh de eletricidade', unit:'gCO₂ por kWh', desc:'Quanto CO₂ é emitido para gerar um quilowatt-hora. Baixo onde a geração é hídrica, nuclear, eólica ou solar; alto onde é a carvão.', type:'num', dom:[0,800], stops:['#2f8f6b','#8fbf6a','#e6d98a','#d9813a','#8a4a3a','#3d2a2a'], fmt:v=>nf(v)+' g/kWh', tick:v=>v},
 {k:'depen', src:'Energy Institute, Statistical Review (via Our World in Data): produção e consumo de petróleo, gás e carvão somados em energia. Cobre cerca de 80 países; os demais ficam sem dado. Foto do dado mais recente.', label:'Dependência de energia', title:'Importação líquida de petróleo, gás e carvão', unit:'% do consumo', desc:'Quanto do petróleo, gás e carvão que o país consome vem de fora. Vermelho: depende de importação. Azul: produz mais do que consome e exporta. É a medida de quem sofre com um choque de preço ou de rota.', type:'div', dom:[-100,0,100], stops:['#1c4f7a','#3f8fb0','#e8e2cf','#e0a25a','#c9523a','#7a1f2b'], fmt:v=> v<0? 'exporta o equivalente a '+nf(-v)+'% do consumo' : 'importa '+nf(v)+'% do consumo', tick:v=>(v>0?'+':'')+v+'%'},
 {k:'kwh', src:'Ember, via Our World in Data, último ano disponível. Foto do dado mais recente.', label:'Eletricidade por pessoa', title:'Eletricidade gerada por pessoa', unit:'kWh por ano', desc:'Eletricidade gerada no país dividida pela população. Uma casa brasileira média gasta cerca de 2.000 kWh por ano; abaixo de 500 kWh por pessoa, falta eletricidade para o básico.', type:'num', log:true, dom:[100,20000], stops:['#2a2f3a','#4a3f6a','#7a4f9a','#c9623a','#f0b24a','#fff1b8'], fmt:v=>nf(v)+' kWh', tick:v=>v>=1000? nf(v/1000)+' mil' : v});
Object.assign(IC_EXTRA, {matriz:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', carbel:'<path d="M6 19a4 4 0 0 1 0-8 6 6 0 0 1 11.5-1.5A4.5 4.5 0 0 1 18 19z"/>', depen:'<path d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"/>', kwh:'<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>'});
Object.assign(IC, IC_EXTRA);
const RAILS = (TR.rail||[]).map(r=> Array.isArray(r[0])&&Array.isArray(r[0][0])? {path:r[0], iso:r[1], km:r[2]} : {path:r});
const CABLES = []; (TR.cab||[]).forEach((c,i)=>{ if(Array.isArray(c[0])&&Array.isArray(c[0][0])&&Array.isArray(c[0][0][0])) c[0].forEach(p=>CABLES.push({path:p, c})); else CABLES.push({path:c}); });
const AIRBY = {}; (TR.air||[]).forEach(a=>AIRBY[a[2]]=a);
const LANES = []; (TR.lanes||[]).forEach(([tp,paths])=>paths.forEach(p=>{ const near=(TR.chk||[]).filter(c=>p.some(q=>Math.abs(q[1]-c[1])<1.6 && Math.abs(((q[0]-c[0]+540)%360)-180)<2.2)).sort((a,b)=>b[3]-a[3]).slice(0,4); LANES.push({path:p, tp, near}); }));
const CARGO = TR.cargo || (()=>{ const r={}, c={}; (TR.ports||[]).forEach((p,i)=>{ const v=(p[16]||0)+(p[17]||0); if(!v) return; c[p[3]]=(c[p[3]]||0)+v; const g=(TR.preg||[])[i]; if(g) r[g]=(r[g]||0)+v; }); return {r, c}; })();
const tv=(rid,k)=>{ const c=TR.c[R[rid].iso], v=c&&c[k]; return v==null? null : Array.isArray(v)? v[0] : v; };
MODES.push(
  {k:'logist', src:'Banco Mundial, Logistics Performance Index 2022 (pesquisa com operadores de carga). Foto do dado mais recente.', label:'Logística', title:'Qualidade da logística', unit:'índice 1–5', desc:'Quão fácil e confiável é mover carga pelo país. Linhas douradas: rodovias principais. Linhas claras: ferrovias. Pontos azuis: maiores portos. Pontos lilás: maiores aeroportos. Toque num ponto para detalhar.', type:'num', dom:[1.8,4.3], stops:['#5e1424','#b84a33','#e3a455','#eee3b8','#6fae9a','#1f5c5a'], fmt:v=>nf(v,1)+' de 5', tick:v=>v},
  {k:'carga', src:'FMI PortWatch: toneladas desembarcadas e embarcadas em cada porto, somadas de novembro de 2025 a outubro de 2026 (estimativa do PortWatch pelo rastreamento dos navios). Cada porto conta na região onde fica. Foto do dado mais recente.', label:'Carga nos portos', title:'Carga movimentada nos portos', unit:'milhões de toneladas em 12 meses', desc:'Soma do que os portos da região ou do país desembarcam e embarcam em um ano. Nos países divididos em regiões, cada estado mostra os seus portos; cinza é quem não tem porto marítimo no banco. Os pontos são os portos: aponte para ver o detalhe.', type:'num', log:true, dom:[0.5,3000], stops:['#1f2a3a','#27506a','#2f8f9a','#7fc4a0','#e9d27a','#fff1c8'], fmt:v=>nf(v, v<10?1:0)+' Mt', tick:v=>nf(v)},
  {k:'mar', src:'Portos e gargalos: FMI PortWatch (escalas de navios; média de nov/2025 a out/2026 nos gargalos). Contêineres por país: Banco Mundial. Rotas: newzealandpaul/Shipping-Lanes. Foto do dado mais recente.', label:'Portos e rotas', title:'Movimento de contêineres', unit:'milhões de TEU por ano', desc:'Cor: contêineres movimentados nos portos do país. Pontos: os portos do banco do FMI (quase 2 mil; os menores aparecem ao aproximar), azuis onde predominam contêineres, laranja petroleiros, amarelos granéis. Círculos vermelhos: gargalos, com navios por dia. Linhas: rotas principais. Toque num porto ou gargalo para detalhar; o Ranking lista portos e gargalos. Aponte numa rota para ver por quais gargalos ela passa; os portos menores aparecem ao aproximar.', type:'num', log:true, dom:[0.1,300], stops:['#1b2433','#22405c','#2f6f93','#4aa3b5','#9ad6cf','#f2ffe8'], fmt:v=>nf(v,v<10?1:0)+' mi TEU', tick:v=>v},
  {k:'aereo', src:'Passageiros por aeroporto: FAA (Estados Unidos, 2025), Eurostat (Europa, 2024), ANAC (Brasil, 12 meses até setembro de 2026) e a lista dos 50 maiores do mundo; fora dessas áreas, a maioria dos aeroportos fica sem número. Rotas com origem ou destino no Brasil: ANAC, com passageiros e decolagens. Aeroportos: OurAirports; passageiros dos 50 maiores: ACI 2025 (via Wikipedia). Passageiros por país: Banco Mundial. Foto do dado mais recente.', label:'Aeroportos', title:'Passageiros aéreos', unit:'milhões por ano', desc:'Cor: passageiros transportados por empresas aéreas do país. Pontos: aeroportos grandes. Arcos: ligações servidas por mais companhias. Toque num aeroporto para ver destinos e ligações. Aponte numa rota para ver os aeroportos, a distância e quantas companhias voam; toque num aeroporto para destacar as rotas dele.', type:'num', log:true, dom:[0.2,900], stops:['#1f1b33','#3a2f6b','#6a4fa8','#a57fd6','#d9b6ee','#fff0ff'], fmt:v=>nf(v,v<10?1:0)+' mi', tick:v=>v},
  {k:'trilho', src:'Banco Mundial (UIC), extensão da rede ferroviária, último ano disponível (em alguns países o dado é antigo; a ficha mostra o ano). Foto do dado mais recente.', label:'Ferrovias', title:'Ferrovias por habitante', unit:'km por milhão de habitantes', desc:'Cor: extensão da rede ferroviária dividida pela população de 2025. Linhas: a malha ferroviária (Natural Earth). Aponte numa linha para ver o país e a extensão do trecho.', type:'num', dom:[0,900], stops:['#2a2f3a','#4a4a55','#7a6a55','#b08f5a','#e0bb6a','#fff1b8'], fmt:v=>nf(v)+' km', tick:v=>v},
  {k:'cabos', src:'TeleGeography, Submarine Cable Map (714 cabos; trajetos simplificados). Foto do dado mais recente.', label:'Cabos de internet', title:'Cabos submarinos de internet', unit:'pontos de chegada', desc:'Cor: número de pontos onde cabos submarinos chegam ao país. Linhas: os cabos, por onde passa quase todo o tráfego internacional de dados. Aponte num cabo para ver nome, ano, extensão, donos e onde ele chega.', type:'num', dom:[0,60], stops:['#1b2433','#1f4a5c','#2f8f93','#5fd0c5','#a8f0e0','#f2fff8'], fmt:v=>nf(v), tick:v=>v});
Object.assign(IC,{logist:'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>', mar:'<path d="M12 3v6M8 9h8l-1 6H9zM3 17c2 2 4 2 6 0 2 2 4 2 6 0 2 2 4 2 6 0"/>', aereo:'<path d="M12 3c1 0 1.5 2 1.5 4v3l7 4v2l-7-2v4l2 1.5V21l-3.5-1L8.5 21v-1.5l2-1.5v-4l-7 2v-2l7-4V7c0-2 .5-4 1.5-4z"/>', trilho:'<path d="M7 3h10v12H7zM7 9h10M9 18l-2 3M15 18l2 3M9.5 12.5h.01M14.5 12.5h.01"/>', cabos:'<path d="M3 12c3-6 6-6 9 0s6 6 9 0M3 18h18"/>'});
const FIXED = new Set(['carga','extra','indus','dutos','matriz','carbel','depen','kwh','conflito','sismo','ciclone','agua','conc','produto','sistema','logist','mar','aereo','trilho','cabos']);
const SHIP = [['Contêiner',7,'#5abeeb'],['Granel sólido',8,'#c8c878'],['Carga geral',9,'#a3a7ad'],['Veículos (ro-ro)',10,'#c47a8e'],['Petroleiros e gás',11,'#f09646']];
const shipMix = o => { const tot=SHIP.reduce((s,[,i])=>s+(o[i]||0),0)||1; return SHIP.map(([l,i])=>[l,(o[i]||0)/tot]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([l,v])=>`${l.toLowerCase()} ${nf(v*100)}%`).join(' · '); };
function selectTp(layer, o){ if(!o) return; st.tp={k:layer, o}; st.sel=null; st.city=null; document.getElementById('region').classList.add('open'); panel(); }
function tpPanel(){ const el=document.getElementById('region'), {k,o}=st.tp, nm=x=>DATA.names[x]||x||''; let h='';
  const bars=(rows)=>{ const mx=Math.max(...rows.map(r=>r[1]))||1; return rows.map(([l,v,c,f])=>`<div class="hb" style="grid-template-columns:118px 1fr 56px"><span>${l}</span><div class="tr"><i style="width:${Math.max(1,v/mx*100)}%;background:${c}"></i></div><b>${f}</b></div>`).join(''); };
  if(k==='portpts'){ const i=TR.ports.indexOf(o), same=TR.ports.filter(p=>p[3]===o[3]);
    h=`<div class="rh"><div><h2>Porto de ${o[2]}</h2><div class="sub">${nm(o[3])}</div></div><button class="x">✕</button></div>
     <div class="big"><strong>${cf(o[4])}</strong><em>escalas de navios por ano</em></div><div class="pos">Posição no mundo: <b>${i+1}º</b> de ${TR.ports.length} portos · no país: <b>${same.indexOf(o)+1}º</b> de ${same.length}</div>
     <h4>Que navios usam o porto</h4>${bars(SHIP.map(([l,ix,c])=>[l,o[ix]||0,c,cf(o[ix]||0)]))}
     <h4>Cargas principais</h4><p style="font-size:13.5px;color:var(--ink2);line-height:1.5">${[o[5],o[12],o[13]].filter(Boolean).map((x,j)=>`${j+1}. ${x}`).join('<br>')||'Sem dado.'}</p>
     <div class="kv">${o[6]?`<div><small>Contêineres</small><b>${nf(o[6],1)} mi TEU</b></div>`:''}${o[14]!=null?`<div><small>Das importações marítimas do país</small><b>${nf(o[14],1)}%</b></div>`:''}${o[15]!=null?`<div><small>Das exportações marítimas do país</small><b>${nf(o[15],1)}%</b></div>`:''}</div>
     ${same.length>1? `<h4>Outros portos de ${nm(o[3])}</h4>`+same.filter(p=>p!==o).slice(0,6).map(p=>`<div class="evli tpgo" data-i="${TR.ports.indexOf(p)}"><span class="y" style="width:auto">${TR.ports.indexOf(p)+1}º</span><p>${p[2]} · ${cf(p[4])} escalas</p></div>`).join(''):''}
     <div class="warn">FMI PortWatch: escalas estimadas por rastreamento de navios (AIS). TEU: Wikipedia, lista dos maiores portos de contêineres. Dado de hoje, fora da projeção.</div>`; }
  else if(k==='chkpts'){ const s=o[8]||[], y0=o[7]? o[7][0]+(o[7][1]-1)/12 : 2019, pts=s.map((v,i)=>[y0+i/12, v]), last=s.slice(-12), prev=s.slice(0,48), avg=a=>a.length? a.reduce((x,y)=>x+y,0)/a.length : 0;
    h=`<div class="rh"><div><h2>${o[2]}</h2><div class="sub">Gargalo marítimo</div></div><button class="x">✕</button></div>
     <div class="big"><strong>${nf(o[3])}</strong><em>navios por dia · últimos 12 meses</em></div>
     ${o[4]!=null?`<span class="delta" style="color:${o[4]<-15?'#ff8a7a':o[4]>15?'#8fd6a0':'var(--ink2)'}">${o[4]>0?'▲':'▼'} ${nf(Math.abs(o[4]))}% contra a média de 2019–2022 (${nf(avg(prev))} por dia)</span>`:''}
     <h4>Navios por dia, mês a mês</h4>${pts.length>3? chart({W:308,H:130,L:30, x:[pts[0][0], pts[pts.length-1][0]], xt:[2019,2021,2023,2025].filter(v=>v>=pts[0][0]), zero:true, fmt:v=>nf(v), series:[{pts, col:'#ff7a66', w:1.8}]}) : '<div class="nodata">Sem série.</div>'}
     <h4>Que navios passam</h4>${bars(SHIP.map(([l,ix,c],j)=>[l,(o[5]||[])[j]||0,c,nf((o[5]||[])[j]||0)+'%']))}
     <h4>Cargas principais</h4><p style="font-size:13.5px;color:var(--ink2);line-height:1.5">${(o[6]||[]).filter(Boolean).map((x,j)=>`${j+1}. ${x}`).join('<br>')||'Sem dado.'}</p>
     <div class="warn">FMI PortWatch, contagem diária por rastreamento de navios. Quedas fortes em Ormuz, Bab el-Mandeb e Suez refletem os conflitos de 2024 a 2026. A base não informa a parcela do comércio mundial de cada passagem.</div>`; }
  else { const i=TR.air.indexOf(o), same=TR.air.filter(p=>p[5]===o[5]), rts=(TR.routes||[]).filter(r=>r[5]===o[2]||r[6]===o[2]).sort((a,b)=>(b[8]||0)-(a[8]||0)||(b[4]||0)-(a[4]||0)).slice(0,10);
    h=`<div class="rh"><div><h2>${o[3]}</h2><div class="sub">${o[4]||''} · ${nm(o[5])} · ${o[2]}</div></div><button class="x">✕</button></div>
     ${o[6]? `<div class="big"><strong>${nf(o[6],1)} mi</strong><em>passageiros por ano</em></div><div class="pos">${o[9]||''}${o[8]? ', '+o[8] : ''} · posição entre os aeroportos com dado: <b>${i+1}º</b></div>` : '<div class="pos">Sem dado público de passageiros para este aeroporto.</div>'}
     <div class="kv"><div><small>Rotas no Atlas</small><b>${o[7]||'—'}</b></div><div><small>Aeroportos grandes no país</small><b>${same.length}</b></div></div>
     ${rts.length? '<h4>Maiores ligações</h4>'+rts.map(r=>{ const ot=r[5]===o[2]? r[6] : r[5], a=TR.air.find(x=>x[2]===ot); return `<div class="evli tpgo2" data-c="${ot}"><span class="y" style="width:auto">${r[8]? (r[8]>=1000? nf(r[8]/1000,1)+' mi' : nf(r[8])+' mil') : (r[4]||'?')+' cias.'}</span><p>${a? (a[4]||a[3])+' ('+ot+')' : ot}</p></div>`; }).join(''):''}
     <div class="warn">Local: OurAirports. Passageiros do aeroporto: ${o[9]||'sem dado'}${o[8]? ' ('+o[8]+')' : ''}. Rotas com passageiros: BTS T-100 (Estados Unidos, 2025), Eurostat (Europa, 2024) e ANAC (Brasil, 12 meses até set/2026), ida e volta somadas. As demais vêm do OpenFlights (2014), sem número.</div>`; }
  el.innerHTML=h; el.querySelector('.x').onclick=()=>select(null);
  el.querySelectorAll('.tpgo').forEach(b=>b.onclick=()=>{ const p=TR.ports[+b.dataset.i]; selectTp('portpts',p); deckgl.setProps({initialViewState:{...vs, longitude:p[0], latitude:p[1], zoom:Math.max(vs.zoom,4), transitionDuration:700}}); });
  el.querySelectorAll('.tpgo2').forEach(b=>b.onclick=()=>{ const p=TR.air.find(x=>x[2]===b.dataset.c); if(p){ selectTp('airpts',p); deckgl.setProps({initialViewState:{...vs, longitude:p[0], latitude:p[1], zoom:Math.max(vs.zoom,3.5), transitionDuration:700}}); } });
}
function transpRows(iso){ const c=TR.c[iso]; if(!c) return []; const o=[], a=(k,l,f)=>{ if(c[k]) o.push([l, f(c[k][0])+` <span style="color:var(--mute)">(${c[k][1]})</span>`]); };
  a('lpi','Qualidade da logística (1 a 5)',v=>nf(v,1)); a('lpi_infra','Infraestrutura (1 a 5)',v=>nf(v,1)); a('teu','Contêineres nos portos',v=>nf(v,v<10?2:1)+' mi TEU'); a('airpax','Passageiros aéreos',v=>nf(v,1)+' mi'); a('aircargo','Carga aérea',v=>cf(v*1e6)+' t-km'); a('railkm','Ferrovias',v=>nf(v)+' km'); a('railcargo','Carga por ferrovia',v=>cf(v*1e6)+' t-km');
  if(c.nports) o.push(['Portos entre os 400 maiores', c.nports]); if(c.nair) o.push(['Aeroportos grandes', c.nair]); if(c.ncab) o.push(['Chegadas de cabos submarinos', c.ncab]); return o; }
function transpReg(r){ const ps=(TR.preg||[]).map((x,i)=>x===r.id? i : -1).filter(i=>i>=0), as=(TR.areg||[]).map((x,i)=>x===r.id? i : -1).filter(i=>i>=0); if(!TR.preg) return '';
  const tot=ps.reduce((s,i)=>s+TR.ports[i][4],0), imp=ps.reduce((s,i)=>s+(TR.ports[i][16]||0),0), exp=ps.reduce((s,i)=>s+(TR.ports[i][17]||0),0), nat=TR.ports.filter(p=>p[3]===r.iso).reduce((s,p)=>s+(p[16]||0)+(p[17]||0),0);
  let h=`<div class="sub2" style="margin:0 0 2px;color:#8fe6dc">Em ${r.name}</div>`;
  h+= ps.length? `<div class="risk" style="border:0;padding:0;margin:0"><div><span>Portos</span><span>${ps.length} · ${cf(tot)} escalas por ano</span></div>${imp+exp? `<div><span>Carga em 12 meses</span><span>${nf(imp,1)} Mt desembarcadas · ${nf(exp,1)} Mt embarcadas${nat? ` · ${nf((imp+exp)/nat*100)}% do país`:''}</span></div>`:''}</div>`+ps.slice(0,8).map(i=>{ const p=TR.ports[i]; return `<div class="evli tpgo2" data-i="${i}"><span class="y" style="width:auto">${i+1}º</span><p>${p[2]} · ${cf(p[4])} escalas${p[16]||p[17]? ` · ${nf((p[16]||0)+(p[17]||0),1)} Mt`:''}${p[5]? ' · '+p[5].toLowerCase():''}</p></div>`; }).join('') : `<p style="font-size:13px;color:var(--ink2)">Nenhum porto marítimo no banco do FMI PortWatch.</p>`;
  if(as.length) h+=`<div class="sub2" style="margin:8px 0 2px;color:var(--ink2)">Aeroportos</div><p style="font-size:13px;color:var(--ink2);line-height:1.5">${as.slice(0,6).map(i=>{ const a=TR.air[i]; return `${a[4]||a[3]} (${a[2]})${a[6]? ` · ${nf(a[6],1)} mi passageiros` : a[7]? ` · ${a[7]} destinos`:''}`; }).join('<br>')}</p>`;
  return h+`<div class="sub2" style="margin:10px 0 2px;color:#8fe6dc">No país</div>`; }
function transpBlock(iso){ const rows=transpRows(iso); if(!rows.length) return ''; const ps=TR.ports.map((p,i)=>[p,i]).filter(([p])=>p[3]===iso).slice(0,4), as=TR.air.map((p,i)=>[p,i]).filter(([p])=>p[5]===iso&&p[6]).slice(0,4);
  return `<div class="risk" style="border:0;padding:0;margin:0">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>`+
   (ps.length? `<div class="sub2" style="margin:8px 0 2px;color:var(--ink2)">Maiores portos (posição no mundo)</div><p style="font-size:13px;color:var(--ink2);line-height:1.5">${ps.map(([p,i])=>`${p[2]} <b style="color:var(--ink)">${i+1}º</b> · ${cf(p[4])} escalas`).join('<br>')}</p>`:'')+
   (as.length? `<div class="sub2" style="margin:8px 0 2px;color:var(--ink2)">Maiores aeroportos (posição entre os que têm dado)</div><p style="font-size:13px;color:var(--ink2);line-height:1.5">${as.map(([p,i])=>`${p[4]} (${p[2]}) <b style="color:var(--ink)">${i+1}º</b> · ${nf(p[6],1)} mi passageiros`).join('<br>')}</p>`:''); }
const GROUPS = [['Economia',['pib','cresc','classe','custo','divida','dep','econ','indus']],['População',['popt','dens','pop','migr','idade','mediana','fec','vida','ajuda']],['Política',['regime','democ','sistema','estab','bloco']],['Trabalho e IA',['ia','tec']],['Ambiente',['clima']],['Energia',['energia','matriz','carbel','depen','dutos','extra','kwh']],['Comércio',['parceiro','produto','conc']],['Riscos',['conflito','sismo','ciclone','agua']],['Transportes',['logist','mar','carga','aereo','trilho','cabos']]];
const CATS = {
  conflito:{guerra:['Guerra (mil mortes ou mais em 12 meses)','#b3261e'], menor:['Conflito menor (25 a 999 mortes)','#e08a3c'], paz:['Sem conflito armado registrado','#3a4656']},
  regime:{r0:['Autocracia fechada','#7a1f2b'], r1:['Autocracia eleitoral','#cf7a3c'], r2:['Democracia eleitoral','#7fb0d0'], r3:['Democracia liberal','#2f6db3']},
  sistema:{rep_pres:['República presidencialista','#3b6db3'], rep_semi:['República semipresidencialista','#6b8fd0'], rep_parl:['República parlamentarista','#3fa39b'], mon_parl:['Monarquia parlamentar','#d1a443'], mon_exec:['Monarquia em que o monarca governa','#b0702c'], partido:['Estado de partido único','#c9423a'], militar:['Governo militar','#5c6b3a'], teocracia:['Teocracia','#7a4fa0'], transicao:['Transição ou sem governo efetivo','#8d8370'], dependencia:['Território dependente','#a3a7ad']},
  produto:{'Combustíveis':['Combustíveis','#3b3f4c'], 'Minérios':['Minérios','#9a6b44'], 'Metais':['Metais','#b08f6a'], 'Vegetais':['Vegetais e grãos','#7fa650'], 'Animais':['Carnes e animais','#c47a8e'], 'Alimentos processados':['Alimentos processados','#c9b34a'], 'Máquinas e eletrônicos':['Máquinas e eletrônicos','#5b84b1'], 'Veículos e transporte':['Veículos e transporte','#3f6fb5'], 'Químicos':['Químicos e fármacos','#8a6ad6'], 'Têxteis e vestuário':['Têxteis e vestuário','#e07b3c'], 'Pedras e vidro':['Pedras, ouro e joias','#d6c36a'], 'Madeira':['Madeira e papel','#6b8f5a'], 'Plásticos e borracha':['Plásticos e borracha','#3fb6b0'], 'Couros':['Couros','#8a5a3a'], 'Calçados':['Calçados','#b5a273'], 'Diversos':['Diversos (instrumentos, aeronaves, outros)','#a3a7ad']},
  econ:{oil:['Petróleo e gás','#3b3f4c'], mining:['Mineração','#9a6b44'], agro:['Agro e alimentos','#7fa650'], manuf:['Indústria','#5b84b1'], services:['Serviços e finanças','#d1a443'], tech:['Tecnologia e IA','#8a6ad6'], tourism:['Turismo','#3fb6b0'], remit:['Remessas e ajuda','#c47a8e'], bpo:['TI e atendimento (BPO)','#e07b3c'], subsist:['Agricultura de subsistência','#b5a273'], diverse:['Diversificada','#a3a7ad']},
  parceiro:{chn:['China','#c9423a'], usa:['Estados Unidos','#3b6db3'], eu:['União Europeia','#d1a443'], out:['Diversificado (nenhum acima de 20%)','#9aa39a']},
  bloco:{ocidente:['Aliado dos EUA por tratado','#2f5fb0'], ocid2:['Próximo do Ocidente','#86aee0'], equil:['Equilibrista: negocia com os dois lados','#e3d7a8'], prox_cr:['Próximo da China e da Rússia','#e08f5a'], eixo:['Eixo ou órbita da China e da Rússia','#b8332e'], nao:['Sem dado de alinhamento','#7a7f88']},
};
const SCEN = [{k:'base',label:'Atlas',col:'#e3b75a'}];
const VIEWS = [{k:'plano',label:'Mapa'},{k:'globo',label:'Globo'}];

// ---------------- estado
const st = {dv:'cen', ref:null, cur:'USD', fixa:false, unit:'din', ref:'São Paulo|br-sp', auto:{}, profile:'casal', city:null, cmp:null, mode:'pib', scen:'base', year:2025, view:'plano', sel:null, flows:true, cities:false, labels:true, rank:false, playing:false, t:0};
const shownEvents = new Set();

CATS.matriz = Object.fromEntries(Object.entries(FUEL));
const ALINH = DATA.alinh||{c:{},fonte:''}, BLOCN = {ocidente:'Ocidente (EUA e aliados)', china:'Órbita da China', russia:'Eixo Rússia–Irã', nao:'Não alinhados'};
// o grau mostrado vem dos dados de hoje; quando o cenário muda o bloco do país no motor, o grau anda um passo nessa direção
function alinCat(rid, s){ const a=ALINH.c[R[rid].iso], b0=s.bloc[0], base= a? a.c : ({ocidente:'ocid2', china:'prox_cr', russia:'prox_cr', nao:'nao'})[b0];
  return s.bloc.map(b=> b===b0? base : b==='ocidente'? (base==='ocidente'?'ocidente':'ocid2') : (b==='china'||b==='russia')? (base==='eixo'?'eixo':'prox_cr') : 'equil'); }
// ---------------- valores
function stepPos(y){ y=Math.max(2025,Math.min(END,y)); const p=(y-2025)/5; const i=Math.min(NI-1,Math.floor(p)); return [i, p-i]; }
function rawSeries(rid, mode, sc){
  const s = SIM[sc].regions[rid];
  switch(mode){
    case 'pib': return s.pc;
    case 'cresc': { const h=(HIST.c[R[rid].iso]||{}).cresc, a=[]; if(h) HIST.years.forEach((y,i)=>{ if(y>=2020&&h[i]!=null) a.push(h[i]); }); const g=s.pc.map((v,i)=> i? (Math.pow(v/s.pc[i-1],1/5)-1)*100 : 0); g[0]= a.length? a.reduce((x,y)=>x+y,0)/a.length : g[1]; return g; }
    case 'pop': return s.pop.map(v=>(v/s.pop[0]-1)*100);
    case 'ia': return s.aig || s.ai; case 'ianet': return s.ai; case 'ajuda': return s.need; case 'estab': return s.stab; case 'custo': return costSeries(sc)[rid];
    case 'econ': return s.econ; case 'bloco': return alinCat(rid, s); case 'idade': return s.age; case 'dep': return s.dep; case 'classe': return s.mid; case 'tec': return s.adopt; case 'clima': return s.clima; case 'parceiro': return s.trade; case 'heat': return s.heat; case 'divida': return s.debt; case 'energia': return s.clean;
    case 'popabs': return s.pop;
    case 'popt': return s.pop.map(v=>Math.max(.001, v/1e6));
    case 'dens': { const a=(REGDEMO.area||{})[rid]; return a? s.pop.map(v=>Math.max(.05, v/a)) : null; }
    case 'logist': { const v=tv(rid,'lpi'); return v==null? null : Array(NI+1).fill(v); }
    case 'mar': { const v=tv(rid,'teu'); return v==null||v<=0? null : Array(NI+1).fill(Math.max(.1,v)); }
    case 'aereo': { const v=tv(rid,'airpax'); return v==null||v<=0? null : Array(NI+1).fill(Math.max(.2,v)); }
    case 'trilho': { const v=tv(rid,'railkm'), c=CTRY[R[rid].iso]; return v==null||!c? null : Array(NI+1).fill(v/(c.pop[0]/1e6)); }
    case 'cabos': { const v=tv(rid,'ncab'); return Array(NI+1).fill(v||0); }
    case 'conflito': { if(!Object.keys(CONF.c).length) return null; const c=CONF.c[R[rid].iso]; return Array(NI+1).fill(c? c.st : 'paz'); }
    case 'carga': { const r=R[rid], v= r.sub? CARGO.r[rid] : CARGO.c[r.iso]; return v? Array(NI+1).fill(Math.max(.05,v)) : null; }
    case 'matriz': { const cr=CAPR[rid]; let v=ev(rid,'top'); if(cr){ const k=Object.keys(cr).sort((a,b)=>cr[b]-cr[a])[0]; if(k) v=k; } return v? Array(NI+1).fill(v) : null; }
    case 'carbel': { const v=ev(rid,'ci'); return v==null? null : Array(NI+1).fill(v); }
    case 'extra': { const p=ev(rid,'prod'); if(!p) return null; const v=(p.oil||0)+(p.gas||0)+(p.coal||0); return v>0? Array(NI+1).fill(Math.max(1,v)) : null; }
    case 'indus': { const v=(GEM2.c[R[rid].iso]||{}).steel; return v? Array(NI+1).fill(Math.max(.1,v)) : null; }
    case 'dutos': case 'depen': { const v=ev(rid,'depf'); return v==null? null : Array(NI+1).fill(Math.max(-100,Math.min(100,v))); }
    case 'kwh': { const v=ev(rid,'kwh'); return v==null||v<=0? null : Array(NI+1).fill(Math.max(20,v)); }
    case 'sismo': { const v=hzv(rid,'p55'); return v==null? null : Array(NI+1).fill(v); }
    case 'ciclone': { const v0=hzv(rid,'pc1'), ps=(HAZ.r[rid]||{}).ps, v= v0==null&&ps==null? null : Math.max(v0||0, ps||0); return v==null? null : Array(NI+1).fill(v); }
    case 'agua': { const v=waterRisk(rid); return v==null? null : Array(NI+1).fill(v); }
    case 'migr': { const iso=R[rid].iso, n=(SIM[sc].net||{})[iso], c=CTRY[iso], off=(REGDEMO.mig||{})[rid]; return n&&c? n.map((v,i)=>v/Math.max(1,c.pop[i*5])*1000+(off? off[i]||0 : 0)) : null; }   // estados do Brasil: saldo do país mais a diferença do estado (IBGE), que inclui migração entre estados
    case 'regime': return s.reg.map(v=>v==null?null:'r'+v); case 'democ': return s.dem;
    case 'mediana': return (REGDEMO.r[rid]||DEMO[R[rid].iso]||{}).med; case 'fec': return (REGDEMO.r[rid]||DEMO[R[rid].iso]||{}).tfr; case 'vida': return (REGDEMO.r[rid]||DEMO[R[rid].iso]||{}).e0;
    case 'sistema': { const g=GOV[R[rid].iso]; return g&&g.sis&&CATS.sistema[g.sis]? Array(NI+1).fill(g.sis) : null; }
    case 'produto': { const q=(DATA.prodx||{c:{}}).c[R[rid].iso], f=q&&q.x&&q.x[0]? hsFam(q.x[0][0]) : null; return f? Array(NI+1).fill(f) : null; }
    case 'conc': { const p=PROD[R[rid].iso]; return p? Array(NI+1).fill(p.hhi*100) : null; }
  }
}
function val(rid, mode, sc=st.scen, y=st.year){
  const ser = rawSeries(rid, mode, sc); if(!ser) return null;
  const [i,f] = stepPos(y);
  if(ser[i]==null) return null;
  if(typeof ser[0] === 'string') return ser[f>0.999?i+1:i];
  if(f===0) return ser[i];
  return ser[i] + (ser[i+1]-ser[i])*f;
}
function lerp3(a,b,t){return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];}
function ramp(stops, t){ t=Math.max(0,Math.min(1,t)); const n=stops.length-1; const i=Math.min(n-1,Math.floor(t*n)); return lerp3(hex(stops[i]),hex(stops[i+1]),t*n-i); }
const autoOn = m => m.type==='num' && !m.log && ((st.auto||{})[m.k]!=null ? st.auto[m.k] : !!m.auto);
function domOf(m){ if(!autoOn(m)) return m.dom;
  return memoize('dom', [m.k,st.scen,st.year,SIMV].join('|'), ()=>{ const v=DATA.regions.map(r=>val(r.id,m.k)).filter(x=>x!=null&&isFinite(x)).sort((a,b)=>a-b); if(v.length<10) return m.dom; const lo=v[Math.floor(v.length*.04)], hi=v[Math.floor(v.length*.96)]; return hi-lo<1e-6? m.dom : [lo,hi]; }); }
function norm(m, v){
  if(m.type==='div'){ const [a,z,b]=m.dom; return v<z ? 0.5*(v-a)/(z-a) : 0.5+0.5*(v-z)/(b-z); }
  if(m.log) return (Math.log(v)-Math.log(m.dom[0]))/(Math.log(m.dom[1])-Math.log(m.dom[0]));
  const d=domOf(m); return (v-d[0])/(d[1]-d[0]);
}
const MODE = k => MODES.find(m=>m.k===k);
const INFRA = new Set(['logist','mar','aereo','trilho','cabos','dutos','extra','indus']);   // modos em que o que importa são linhas e pontos: o fundo fica esmaecido
const dimc = c => [Math.round(c[0]*.34+26*.66), Math.round(c[1]*.34+32*.66), Math.round(c[2]*.34+44*.66), c[3]];
function colorOf(rid){
  if(st.dv==='dif' && st.scen!=='base'){ const c=difColor(rid); if(c) return c; }
  const m = MODE(st.mode), v = val(rid, st.mode, viewSc());
  if(v==null) return [90,90,90,120];
  const a = st.view==='plano' ? 212 : 255;
  if(m.type==='cat') return [...hex(CATS[m.k][v][1]), a];
  const c=[...ramp(m.stops, norm(m,v)), a]; return INFRA.has(m.k)? dimc(c) : c;
}
function heightOf(rid){
  const m = MODE(st.mode);
  if(st.view==='globo') return 25000;
  if(m.type==='cat'){ const p = val(rid,'popabs'); return Math.sqrt(p/1e6)*38000; }
  const hv = val(rid, st.mode); if(hv==null) return 20000;
  const t = Math.max(0, Math.min(1, norm(m, hv)));
  return 20000 + t*650000;
}

// ---------------- geometria
const centroid = {}; for(const id in R) centroid[id]=[R[id].lng,R[id].lat];
function curve(a, b, n=48){
  let [x1,y1]=a, [x2,y2]=b; if(x2-x1>180) x2-=360; if(x1-x2>180) x2+=360;
  const mx=(x1+x2)/2, my=(y1+y2)/2, dx=x2-x1, dy=y2-y1, d=Math.hypot(dx,dy);
  const cx=mx - dy*0.22, cy=my + dx*0.22 + d*0.08;
  const pts=[]; for(let i=0;i<=n;i++){const t=i/n; pts.push([(1-t)*(1-t)*x1+2*(1-t)*t*cx+t*t*x2, (1-t)*(1-t)*y1+2*(1-t)*t*cy+t*t*y2, Math.sin(Math.PI*t)*d*9000+20000]);}
  return pts;
}
const FLOW_COL = {econ:[246,217,143], talento:[160,200,255], clima:[255,150,80], conflito:[255,95,85], crise:[230,140,200]};
const MAINREG = {}; DATA.regions.forEach(r=>{ if(!MAINREG[r.iso] || r.pshare>MAINREG[r.iso].pshare) MAINREG[r.iso]=r; });
const FLOWC = {};
function flowVis(){ const iso=st.sel? R[st.sel].iso : null, z=vs.zoom>=2.8; return memoize('flowvis', [st.scen,SIMV,iso,z].join('|'), ()=>flowList().filter(f=>f.stock>=FLOW_BIG || !f.stock || z || f.o===iso || f.d===iso)); }
function flowList(){ const k=st.scen+'|'+SIMV; if(!FLOWC[k]) FLOWC[k]=SIM[st.scen].flows.filter(f=>MAINREG[f.o]&&MAINREG[f.d]).map((f,i)=>{ const a=MAINREG[f.o], b=MAINREG[f.d], path=curve([a.lng,a.lat],[b.lng,b.lat]), o=(i*53)%240; return {...f, path, ts:path.map((_,j)=>j*10+o)}; }); return FLOWC[k]; }

// ---------------- dados memorizados das camadas
const SPLITS = new Set(['USA','CHN','IND','RUS','IDN','CAN','AUS','BRA','MEX']);
const LAB_SMALL = DATA.labels.filter(d=>d.area>4), LAB_BIG = DATA.labels.filter(d=>d.area>0.4 && !SPLITS.has(d.iso));
const REG_LAB = Object.values(R).filter(r=>r.id!==r.iso.toLowerCase());
const memo = {};
function memoize(key, sig, fn){ if(!memo[key] || memo[key].sig!==sig){ memo[key]={sig, v:fn()}; } return memo[key].v; }
// ---------------- declutter de rótulos (evita sobreposição)
// tamanho do texto: FZ multiplica painéis (zoom), tooltips e rótulos do mapa; fica guardado no navegador
const FZS=[0.85,1,1.15,1.3,1.5,1.75];
let FZ=(()=>{ let v=null; try{ v=parseFloat(localStorage.getItem('m2100_fz')); }catch(e){} return FZS.includes(v)? v : FZS.reduce((b,x)=>x<=Math.max(1,Math.min(1.3,window.innerWidth/1340,window.innerHeight/700))+1e-9? x : b, 1); })();
function applyFz(){ document.documentElement.style.setProperty('--fz', FZ); const w=window.innerWidth/FZ; [760,800,900,1100].forEach(n=>document.body.classList.toggle('mw'+n, w<=n && window.innerWidth>n)); const e=document.getElementById('fzv'); if(e) e.textContent=Math.round(FZ*100)+'%'; }
function setFz(d){ const i=Math.max(0, Math.min(FZS.length-1, FZS.indexOf(FZ)+d)); FZ=FZS[i]; try{ localStorage.setItem('m2100_fz', FZ); }catch(e){} applyFz(); recomputeLabels(); }
applyFz(); window.addEventListener('resize', applyFz);
const LZ = () => FZ*Math.max(.8, Math.min(1.45, .8+(vs.zoom-Z0)*0.16))*(st.view==='globo'? .85 : 1)*(INFRA.has(st.mode)? .8 : 1);   // rótulos crescem com o zoom do mapa
const cSize0 = d => Math.max(12.5, Math.min(25, 9+Math.sqrt(d.area)*1.15))*Math.min(1, Math.sqrt(15/Math.max(8,d.name.length)));
const cSize = d => cSize0(d)*LZ();
function visibleOnGlobe(lng, lat){
  const r=Math.PI/180, c=Math.sin(lat*r)*Math.sin(vs.latitude*r)+Math.cos(lat*r)*Math.cos(vs.latitude*r)*Math.cos((lng-vs.longitude)*r);
  return c > 0.5;   // esconde rótulos perto da borda do globo, onde eles saíam para fora da esfera
}
function declutter(list, size, text, prio){
  let vp=null; try{ vp = deckgl.getViewports()[0]; }catch(e){ setTimeout(recomputeLabels, 250); return []; } if(!vp) return [];
  const boxes=[], out=[]; const W=vp.width, H=vp.height;
  const sorted=[...list].sort((a,b)=>prio(b)-prio(a));
  for(const d of sorted){
    if(st.view==='globo' && !visibleOnGlobe(d.lng,d.lat)) continue;
    const p = vp.project([d.lng,d.lat]); if(!p || isNaN(p[0])) continue;
    const sz=size(d), lines=text(d).split('\n'), w=Math.max(...lines.map(l=>l.length))*sz*0.66+6, h=sz*1.25*lines.length+4;
    const b=[p[0]-w/2, p[1]-h/2, p[0]+w/2, p[1]+h/2];
    if(b[2]<0||b[0]>W||b[3]<0||b[1]>H) continue;
    if(boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1])) continue;
    boxes.push(b); out.push(d);
  }
  return out;
}
let declutterTimer=null, LBL={c:[], r:[], city:[]};
function recomputeLabels(){
  const big = vs.zoom>3.1;
  const uniC = big? DATA.labels.filter(d=>d.area>0.4 && SPLITS.has(d.iso) && uniform(d.iso)) : [];
  const base = big?LAB_BIG.concat(uniC):LAB_SMALL;
  const cityTxt = d=>d.name+'\nUS$ 00.000/mês';
  const all = declutter([...base.map(d=>({...d,_k:'c'})), ...(big?REG_LAB.filter(d=>!uniform(d.iso)).map(d=>({...d,_k:'r',area:0})):[]), ...((st.cities||st.mode==='custo')?DATA.cities.map(d=>({...d,_k:'city'})):[])],
    d=>d._k==='c'?cSize(d):(d._k==='r'?12.5:12)*LZ(),
    d=>d._k==='c'?d.name.toUpperCase():(d._k==='r'?d.name:cityTxt(d)),
    d=>d._k==='city'?2000+(d.idx?0:400)+d.p.rent3c/10:(d._k==='c'?d.area*3+ (big?0:0):Math.log10(SIM.base.regions[d.id].pop[0]+1)*100));
  LBL={c:all.filter(d=>d._k==='c'), r:all.filter(d=>d._k==='r'), city:all.filter(d=>d._k==='city')};
  render();
}
function scheduleDeclutter(){ clearTimeout(declutterTimer); declutterTimer=setTimeout(recomputeLabels, 120); }
// ---------------- deck
let baseImgEl = new Image(); baseImgEl.src = BASE_IMG;
const makeBase = () => new BitmapLayer({id:'base', image:baseImgEl.complete&&baseImgEl.naturalWidth>1?baseImgEl:BASE_IMG, bounds:[-180,-90,180,90], _imageCoordinateSystem: COORDINATE_SYSTEM.LNGLAT});
window.addEventListener('resize', ()=>{ if(typeof deckgl!=='undefined'){ vs=clampView(vs, st.view); deckgl.setProps({initialViewState:{...vs}}); } });
function viewFor(k){ return k==='globo' ? new GlobeView({id:'g', resolution:5}) : new MapView({id:'m', repeat:false}); }
const Z0 = Math.max(1.2, Math.log2(window.innerWidth/512)+0.08);
let SIMV = 0;
// o mapa plano sempre preenche a largura da tela e não passa dos polos (a Antártida fica fora)
function clampView(v, view){
  if(view==='globo') return v; const W=window.innerWidth, H=window.innerHeight, minZ=Math.max(0.6, Math.log2(W/512)), z=Math.max(minZ, v.zoom), ws=512*Math.pow(2,z);
  if(view!=='plano') return {...v, zoom:z, minZoom:minZ};
  const my=lat=>ws*(0.5-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/(2*Math.PI)), ilat=y=>(2*Math.atan(Math.exp((0.5-y/ws)*2*Math.PI))-Math.PI/2)*180/Math.PI;
  const top=my(84), bot=my(-58), hh=H/2; let cy=my(Math.max(-80,Math.min(84,v.latitude))); cy = bot-top<=H ? (top+bot)/2 : Math.max(top+hh, Math.min(bot-hh, cy));
  const hw=W/2/ws*360, lng = hw>=180? 0 : Math.max(-180+hw, Math.min(180-hw, v.longitude));
  return {...v, zoom:z, minZoom:minZ, latitude:ilat(cy), longitude:lng};
}
let vs = clampView({longitude:12, latitude:28, zoom:Z0, pitch:0, bearing:0, minZoom:0.6, maxZoom:7}, 'plano');
const deckgl = new Deck({
  parent: document.getElementById('map'),
  views: viewFor('plano'),
  initialViewState: vs,
  controller: {doubleClickZoom:true, inertia:true},
  onViewStateChange: ({viewState}) => { vs = clampView(viewState, st.view); scheduleDeclutter(); updateGlow(); return vs; },
  getTooltip: tipAbove,
  onClick: info => { if(!info.object){ select(null); } },
  layers: [],
  useDevicePixels: Math.min(window.devicePixelRatio||1, 2),
});

function layers(){
  const m = MODE(st.mode), ext = st.view!=='plano', glob = st.view==='globo';
  const L = [];
  if(glob){
    L.push(new BitmapLayer({id:'globetex', image:globeTexture(), bounds:[-180,-90,180,90], _imageCoordinateSystem: COORDINATE_SYSTEM.LNGLAT, pickable:true,
      onClick: info=>{ const id=pickGlobe(info); if(id){ select(id); return true; } }}));
  } else L.push(makeBase());
  if(!glob) L.push(new GeoJsonLayer({
    id:'regions'+(ext?'3d':''), data:REGIONS, pickable:true, autoHighlight:true, highlightColor:[255,244,210,70],
    filled:true, stroked:!ext, extruded:ext, wireframe:false, _full3d:glob,
    getFillColor:f=>colorOf(f.properties.id), getLineColor:f=>uniform(f.properties.iso)? colorOf(f.properties.id) : [28,20,14,110], lineWidthMinPixels:0.5, lineWidthUnits:'pixels', getLineWidth:0.6,
    getElevation:f=>heightOf(f.properties.id), material:{ambient:.55, diffuse:.55, shininess:18, specularColor:[60,50,40]},
    updateTriggers:{getFillColor:[st.mode,st.scen,st.year,SIMV,st.dv], getLineColor:[st.mode,st.scen,st.year,SIMV,st.dv], getElevation:[st.mode,st.scen,st.year,SIMV,st.dv]},
    transitions:{getFillColor:{duration:450}, getLineColor:{duration:450}, getElevation:{duration:450}},
    onClick: info => { select(info.object.properties.id); return true; },
  }));
  if(st.view==='plano') L.push(new GeoJsonLayer({id:'countries', data:COUNTRIES, filled:false, stroked:true, getLineColor:[22,15,10,215], lineWidthUnits:'pixels', getLineWidth:1.3, lineWidthMinPixels:1}));
  if(st.sel && !glob){
    const f = memoize('sel', st.sel+'|'+st.mode+'|'+st.year, ()=>selFeat());
    L.push(new GeoJsonLayer({id:'selglow', data:f, filled:false, stroked:true, getLineColor:[246,217,143,70], lineWidthUnits:'pixels', getLineWidth:9}));
    L.push(new GeoJsonLayer({id:'sel', data:f, filled:false, stroked:true, getLineColor:[250,226,160,255], lineWidthUnits:'pixels', getLineWidth:2.4}));
  }
  if(st.mode==='migr'){
    const [i] = stepPos(st.year);
    L.push(new PathLayer({id:'flowbed', data:flowVis(), getPath:d=>d.path, getColor:d=>{ const c=flowCol(d); return [c[0],c[1],c[2],c[3]*.18]; }, widthUnits:'pixels',
      getWidth:d=>0.6+Math.sqrt(val0(d))*3, updateTriggers:{getWidth:[st.scen,st.year,SIMV], getColor:[st.scen,st.year,SIMV,st.sel]}, capRounded:true}));
    L.push(new PathLayer({id:'flowpick', data:flowVis(), getPath:d=>d.path, getColor:[0,0,0,1], widthUnits:'pixels', getWidth:20, pickable:true, capRounded:true}));
    L.push(new TripsLayer({id:'flows', data:flowVis(), getPath:d=>d.path, getTimestamps:d=>d.ts, getColor:d=>flowCol(d),
      widthUnits:'pixels', getWidth:d=>0.8+Math.sqrt(val0(d))*4.2, capRounded:true, jointRounded:true, trailLength:170, currentTime:st.t, fadeTrail:true,
      updateTriggers:{getWidth:[st.scen,st.year,SIMV], getColor:[st.scen,st.year,SIMV,st.sel]}}));
  }
  const dot=(id,data,o)=>new ScatterplotLayer({id, data, pickable:true, onClick:info=>{ selectTp(id, info.object); return true; }, getPosition:d=>[d[0],d[1],22000], radiusUnits:'pixels', stroked:true, lineWidthUnits:'pixels', getLineWidth:.7, parameters:{depthTest:glob}, ...o});
  const line=(id,data,col,w)=>new PathLayer({id, data, getPath:d=>d, getColor:col, widthUnits:'pixels', getWidth:w, wrapLongitude:true});
  const pline=(id,data,col,w)=>new PathLayer({id, data, pickable:true, getPath:d=>d.path, getColor:col, widthUnits:'pixels', getWidth:w, widthMinPixels:1, wrapLongitude:true, autoHighlight:true, highlightColor:[255,240,190,230]});
  const lab=(id,data,txt,size,col)=>new TextLayer({id, data, getPosition:d=>[d[0],d[1],40000], getText:txt, getSize:size, sizeScale:1.12*FZ, getColor:col, fontFamily:'Inter, sans-serif', fontWeight:700, characterSet:'auto', getPixelOffset:[0,-13], outlineWidth:3, outlineColor:[10,12,18,230], fontSettings:{sdf:true}, parameters:{depthTest:glob}});
  const zm=vs.zoom;
  if(st.mode==='carga') L.push(dot('portpts', zm<2.6? TR.ports.filter(d=>d[4]>=600) : zm<3.6? TR.ports.filter(d=>d[4]>=150) : TR.ports, {getRadius:d=>(1.5+Math.sqrt((d[16]||0)+(d[17]||0))*.55)*(zm>5?1.5:1), getFillColor:[255,245,215,215], getLineColor:[10,30,45,230]}));
  if(st.mode==='mar'){ L.push(pline('lanes', LANES, d=>d.tp==='Major'?[235,245,255,170]:d.tp==='Middle'?[190,225,255,110]:[170,210,245,70], d=>(d.tp==='Major'?2.6:d.tp==='Middle'?1.6:1.1)*Math.sqrt(FZ)));
    L.push(dot('portpts', zm<2.6? TR.ports.filter(d=>d[4]>=600) : zm<3.6? TR.ports.filter(d=>d[4]>=150) : TR.ports, {getRadius:d=>(1.4+Math.sqrt(d[4])/22)*(zm>5?1.7:zm>4?1.3:1), getFillColor:d=>{ const mx=Math.max(d[7]||0,d[8]||0,d[11]||0); return mx===d[7]? [90,190,235,200] : mx===d[11]? [240,150,70,200] : [200,200,120,200]; }, getLineColor:[10,30,45,220]}));
    L.push(dot('chkpts', TR.chk, {getRadius:d=>5+Math.sqrt(d[3])/3, getFillColor:[255,90,70,210], getLineColor:[255,230,200,255], getLineWidth:1.4}));
    L.push(lab('portlab', TR.ports.slice(0, zm>5.2?2000:zm>4.4?400:zm>4?140:zm>3?60:zm>2.2?25:10), d=>d[2], 10.5, [200,235,255,235]));
    L.push(lab('chklab', zm>2.6? TR.chk : TR.chk.filter(d=>d[3]>60||/Suez|Panam|Ormuz|Bab|Malaca|Boa Esp|Bósforo|Gibraltar/.test(d[2])), d=>d[2]+'\n'+nf(d[3])+' navios/dia', 10.5, [255,210,195,245])); }
  if(st.mode==='logist'){ L.push(line('roads', TR.roads||[], [240,170,90,150], 1.1)); L.push(pline('rails', RAILS, [235,235,245,120], .9));
    L.push(dot('portpts', TR.ports.slice(0,250), {getRadius:d=>1.4+Math.sqrt(d[4])/26, getFillColor:[90,190,235,190], getLineColor:[10,30,45,220]}));
    L.push(dot('airpts', TR.air.filter(d=>d[6]), {getRadius:d=>2.5+Math.sqrt(d[6])/1.6, getFillColor:[205,160,255,200], getLineColor:[40,20,70,220]})); }
  if(st.mode==='trilho') L.push(pline('rails', RAILS, [255,200,90,235], (zm>4? 1.9 : 1.3)*Math.sqrt(FZ)));
  if(st.mode==='aereo'){ { const mn= zm<2.4? 7 : zm<3.2? 4 : zm<4? 3 : 2, sel= st.tp&&st.tp.k==='airpts'? st.tp.o[2] : null; L.push(new ArcLayer({id:'airroutes', data:(TR.routes||[]).filter(d=>airShow(d, zm, mn, sel)), pickable:true, autoHighlight:true, highlightColor:[255,240,190,230], getSourcePosition:d=>[d[0],d[1]], getTargetPosition:d=>[d[2],d[3]], getSourceColor:d=>d[5]===sel||d[6]===sel? [255,255,255,235] : (d[8]? [255,245,215,sel? 60 : 190] : [255,205,110,sel? 40 : 120]), getTargetColor:d=>d[5]===sel||d[6]===sel? [255,255,255,235] : (d[8]? [255,245,215,sel? 60 : 190] : [255,205,110,sel? 40 : 120]), getWidth:d=>(d[8]? 1+Math.sqrt(d[8])/9 : .8+d[4]/5)*Math.sqrt(FZ), greatCircle:true, getHeight:.25, updateTriggers:{getSourceColor:[sel], getTargetColor:[sel]}})); }
    L.push(dot('airpts', TR.air.filter(d=> zm>=4.4 || (st.tp&&st.tp.k==='airpts'&&st.tp.o===d) || (d[6]||0)>=(zm<2.6? 5 : zm<3.4? 2 : .5)), {getRadius:d=>d[6]? 2.5+Math.sqrt(d[6])/1.3 : 1.2+Math.sqrt(d[7]||0)/5, getFillColor:d=>d[6]?[255,240,200,240]:[255,215,140,170], getLineColor:[30,22,8,235]}));
    L.push(lab('airlab', TR.air.slice(0, zm>4?50:zm>3?35:zm>2.2?22:10), d=>d[2]+(d[6]?' · '+nf(d[6])+' mi':''), 10.5, [235,215,255,240])); }
  if(st.mode==='cabos') L.push(pline('cables', CABLES, d=>d.c&&d.c[7]? [90,235,225,95] : [90,240,228,215], (zm>4? 2 : 1.5)*Math.sqrt(FZ)));
  if(st.mode==='conflito') L.push(new ScatterplotLayer({id:'confpts', data:CONF.pts, pickable:true, getPosition:d=>[d[0],d[1],20000], getRadius:d=>Math.min(20,2+Math.sqrt(d[2])*.33), radiusUnits:'pixels', getFillColor:[255,70,55,150], stroked:true, getLineColor:[90,10,5,200], lineWidthUnits:'pixels', getLineWidth:.6, parameters:{depthTest:glob}}));
  if(['matriz','energia'].includes(st.mode) && PLANTS.length){ const mn= vs.zoom<2.6? 2000 : vs.zoom<3.6? 1000 : vs.zoom<4.4? 500 : 300;
    L.push(new ScatterplotLayer({id:'plpts', data:PLANTS.filter(d=>d[2]>=mn), pickable:true, getPosition:d=>[d[0],d[1],24000], getRadius:d=>(1.6+Math.sqrt(Math.min(d[2],25000)/1000)*2.2)*Math.sqrt(FZ), radiusUnits:'pixels', getFillColor:d=>[...hex(FUEL[d[3]][1]), d[7]? 45 : 215], stroked:true, getLineColor:d=>d[7]? [...hex(FUEL[d[3]][1]),255] : [20,14,8,230], lineWidthUnits:'pixels', getLineWidth:d=>d[7]? 1.6 : .8, parameters:{depthTest:glob}})); }
  { const pt=(id,data,o)=>new ScatterplotLayer({id, data, pickable:true, getPosition:d=>[d[0],d[1],24000], radiusUnits:'pixels', stroked:true, lineWidthUnits:'pixels', getLineWidth:.8, getLineColor:[20,14,8,220], parameters:{depthTest:glob}, ...o}), zf=Math.sqrt(FZ), far=vs.zoom<3;
    if(st.mode==='extra'){ const FC={oil:[240,140,50],gas:[110,205,235],both:[235,200,90]};
      L.push(pt('minpts', GEM2.min.filter(d=>d[4]>=(far?10:1)), {getRadius:d=>(1.5+Math.sqrt(d[4])*.55)*zf, getFillColor:[165,170,180,200]}));
      L.push(pt('fldpts', GEM2.fld.filter(d=>(d[6]||0)>=(far?20:0)), {getRadius:d=>(1.6+Math.sqrt(d[6]||2)*.42)*zf, getFillColor:d=>[...FC[d[4]], d[5]? 40 : 210], getLineColor:d=>d[5]? [...FC[d[4]],255] : [20,14,8,220], getLineWidth:d=>d[5]? 1.5 : .8}));
      L.push(pt('ctpts', GEM2.ct.filter(d=>d[4]>=(far?20:0)), {getRadius:d=>(2+Math.sqrt(d[4])*.45)*zf, getFillColor:[245,245,240,225], getLineColor:[30,30,30,255], getLineWidth:1.2})); }
    if(st.mode==='indus'){
      L.push(pt('cempts', GEM2.cem.filter(d=>d[4]>=(far?4:1)), {getRadius:d=>(1.4+Math.sqrt(d[4])*.9)*zf, getFillColor:[215,200,160,180]}));
      L.push(pt('orepts', GEM2.ore.filter(d=>d[4]>=(far?5:0)), {getRadius:d=>(1.8+Math.sqrt(d[4])*.75)*zf, getFillColor:[176,88,52,225]}));
      if(!far) L.push(pt('chepts', GEM2.che, {getRadius:2.6*zf, getFillColor:[170,125,225,210]}));
      L.push(pt('stlpts', GEM2.stl.filter(d=>d[4]>=(far?3:0)), {getRadius:d=>(1.8+Math.sqrt(d[4])*1.25)*zf, getFillColor:[230,70,60,225]})); } }
  if(st.mode==='dutos'){ const pth=(id,data,col)=>new PathLayer({id, data, pickable:true, getPath:d=>d.path, getColor:d=>d.st? [...col.map(c=>Math.min(255,c+50)),150] : [...col,225], widthUnits:'pixels', getWidth:d=>(d.st? 1.1 : 1.9)*Math.sqrt(FZ), widthMinPixels:1, jointRounded:true, capRounded:true, wrapLongitude:!glob, parameters:{depthTest:glob}});
    L.push(pth('gaspipe', GGAS, [110,205,235]), pth('oilpipe', GOIL, [240,140,50]));
    L.push(new ScatterplotLayer({id:'lngpts', data:GEM.lng, pickable:true, getPosition:d=>[d[0],d[1],24000], getRadius:d=>(3+Math.sqrt(d[2]+d[3])*.9)*Math.sqrt(FZ), radiusUnits:'pixels', getFillColor:d=>d[4]==='exp'? [240,110,170,d[2]?225:70] : [120,220,150,d[2]?225:70], stroked:true, getLineColor:d=>d[2]? [20,14,8,240] : (d[4]==='exp'? [240,110,170,255] : [120,220,150,255]), lineWidthUnits:'pixels', getLineWidth:1.2, parameters:{depthTest:glob}})); }
  if(st.mode==='sismo'){ L.push(new ScatterplotLayer({id:'eqpts', data:HAZ.eq, pickable:true, getPosition:d=>[d[0],d[1],20000], getRadius:d=>(1.1+Math.pow(Math.max(0,d[2]-5.9),1.5)*1.7)*Math.sqrt(FZ), radiusUnits:'pixels', getFillColor:d=>[255,225,120,d[2]>=7?170:95], stroked:true, getLineColor:[90,60,10,200], lineWidthUnits:'pixels', getLineWidth:.6, parameters:{depthTest:glob}}));
    L.push(new ScatterplotLayer({id:'volpts', data:HAZ.vol, pickable:true, getPosition:d=>[d[0],d[1],25000], getRadius:3, radiusUnits:'pixels', getFillColor:[255,110,40,230], stroked:true, getLineColor:[60,15,0], lineWidthUnits:'pixels', getLineWidth:1, parameters:{depthTest:glob}})); }
  if(st.mode==='ciclone') L.push(new PathLayer({id:'cyctrk', data:HAZ.trk, getPath:d=>d, getColor:[200,235,255,70], widthUnits:'pixels', getWidth:1.1, wrapLongitude:true}));
  if(st.labels){
    const big = vs.zoom>3.1;
    L.push(new TextLayer({id:'clabels', data: LBL.c, getPosition:d=>[d.lng,d.lat], getText:d=>d.name.toUpperCase(),
      getSize:cSize0, sizeScale:LZ(), sizeUnits:'pixels', fontFamily:'Cinzel, Georgia, serif', fontWeight:800, characterSet:'auto',
      getColor:INFRA.has(st.mode)? [225,220,205,150] : [255,248,230,255], outlineWidth:5, outlineColor:[10,7,4,235], fontSettings:{sdf:true, fontSize:64, buffer:8}, getTextAnchor:'middle', getAlignmentBaseline:'center',
      billboard:true, parameters:{depthTest:false}}));
    if(big) L.push(new TextLayer({id:'rlabels', data:LBL.r, getPosition:d=>[d.lng,d.lat], getText:d=>d.name,
      getSize:12.5, sizeScale:LZ(), sizeUnits:'pixels', fontFamily:'Inter, sans-serif', fontWeight:700, characterSet:'auto', getColor:[255,248,232,250], outlineWidth:4, outlineColor:[10,7,4,235],
      fontSettings:{sdf:true, fontSize:48, buffer:6}, parameters:{depthTest:false}}));
  }
  if(st.cities || st.mode==='custo'){
    const [i,f]=stepPos(st.year);
    L.push(new ScatterplotLayer({id:'cityglow', data:DATA.cities, getPosition:d=>[d.lng,d.lat,30000], getRadius:d=>(vs.zoom>3?9:5)+Math.min(vs.zoom>3?12:5,cityCost(d)/1500), radiusUnits:'pixels',
      getFillColor:[246,217,143,40], updateTriggers:{getRadius:[st.scen,st.year,st.profile,SIMV]}, parameters:{depthTest:glob}}));
    L.push(new ScatterplotLayer({id:'cities', data:DATA.cities, pickable:true, getPosition:d=>[d.lng,d.lat,30000], getRadius:4.2, radiusUnits:'pixels',
      getFillColor:[255,236,190], stroked:true, getLineColor:[40,26,10], lineWidthUnits:'pixels', getLineWidth:1.5, parameters:{depthTest:glob}, onClick:info=>{ selectCity(info.object.name); return true; }}));
    L.push(new TextLayer({id:'citylab', data:LBL.city, getPosition:d=>[d.lng,d.lat], getText:d=>d.name+'\n'+money(cityCost(d))+'/mês',
      getSize:12, sizeScale:LZ(), sizeUnits:'pixels', getPixelOffset:[0,-19*LZ()], fontFamily:'Inter, sans-serif', fontWeight:700, characterSet:'auto', lineHeight:1.15,
      getColor:[255,246,226,240], outlineWidth:3, outlineColor:[14,10,6,220], fontSettings:{sdf:true, fontSize:48, buffer:6}, parameters:{depthTest:false},
      updateTriggers:{getText:[st.scen,st.year,st.profile,st.cur,st.fixa,SIMV]}}));
  }
  const evs = activeEvents();
  if(evs.length){
    const pulse = (Math.sin(st.t/18)+1)/2;
    L.push(new ScatterplotLayer({id:'evring', data:evs, getPosition:d=>[d.lng,d.lat,40000], getRadius:12+pulse*10, radiusUnits:'pixels', filled:false, stroked:true,
      getLineColor:d=>[...hex(EV_COL[d.kind][1]), 230-pulse*180], lineWidthUnits:'pixels', getLineWidth:2, updateTriggers:{getRadius:pulse, getLineColor:pulse}, parameters:{depthTest:glob}}));
    L.push(new ScatterplotLayer({id:'evdot', data:evs, pickable:true, getPosition:d=>[d.lng,d.lat,40000], getRadius:7, radiusUnits:'pixels', getFillColor:d=>hex(EV_COL[d.kind][1]),
      stroked:true, getLineColor:[255,240,210], lineWidthUnits:'pixels', getLineWidth:1.5, parameters:{depthTest:glob}, onClick:info=>{openCard(info.object,true);return true;}}));
  }
  return L;
}
function val0(d){ const v=d.v, [i,f]=stepPos(st.year); return Math.max(0, f? v[i]+(v[i+1]-v[i])*f : v[i]); }
function flowCol(d){ const [i]=stepPos(st.year), iso=st.sel&&R[st.sel]? R[st.sel].iso : null;
  if(iso) return d.d===iso? [95,208,197,255] : d.o===iso? [255,150,80,255] : [200,190,170,38];
  return [...(d.push[Math.min(NI,i+1)]||d.push[i] ? FLOW_COL.conflito : FLOW_COL.econ), 255]; }
function flowTip(d){ const [i]=stepPos(st.year), v=val0(d)/5*1e6, end=d.v[NI]/5*1e6, now0=d.v[0]/5*1e6, nm=k=>DATA.names[k]||k, sc=SCEN.find(s=>s.k===st.scen).label;
  const tr= end>now0*1.25? 'cresce' : end<now0*0.75? 'encolhe' : 'fica parecida';
  return {html:`<b>${nm(d.o)} → ${nm(d.d)}</b><span class="v">cerca de ${cf(v)} pessoas a mais por ano</span><br><small>${st.year} · cenário ${sc} · saldo estimado pelo crescimento do número de migrantes<br>${d.stock? `${cf(d.stock*1e6)} pessoas desta origem já vivem no destino (ONU, 2024)<br>`:'Rota nova, criada por instabilidade na origem<br>'}${FLOW_EST.has(d.o+'>'+d.d)? 'Sem dado da variação recente deste corredor: o fluxo por ano é um piso, 0,8% de quem já vive lá, e pode estar bem abaixo do real<br>':''}Até ${END} a rota ${tr}: ${cf(end)} por ano${d.push[i]||d.push[Math.min(NI,i+1)]?'<br>Inclui saída por instabilidade':''}</small>`, className:'tt'}; }
function cityAt(d, sc=st.scen, y=st.year, prof=st.profile, noref){
  const S=SIM[sc].regions[d.region], P=PARAMS[sc], [i,f]=stepPos(y); let o=ENGINE.cityCost(d,prof,S,i,P,st.fixa);
  if(f){ const b=ENGINE.cityCost(d,prof,S,i+1,P,st.fixa), q={}; for(const k in o) q[k]= o[k]==null? null : o[k]+(b[k]-o[k])*f; o=q; }
  if(o.income==null){ const rc=noref? null : REFC(); o.income = rc && rc!==d ? cityAt(rc,sc,y,prof,true).total : o.total; }   // aposentado: a renda é a que paga o mesmo padrão na cidade de referência
  o.sobra=o.income-o.total; o.pct=Math.max(-150, o.sobra/o.income*100); return o; }
// série por região de "quanto sobra da renda": mediana das cidades da região; sem cidade, estimativa pela renda da região com o desvio do país
function costSeries(sc){ return memoize('cost_'+sc, [st.profile,st.fixa,st.ref,SIMV].join('|'), ()=>{
  const S=SIM[sc].regions, out={}, byR={}, byC={}; DATA.regions.forEach(r=>out[r.id]=[]);
  DATA.cities.forEach(c=>{ (byR[c.region]=byR[c.region]||[]).push(c); const iso=R[c.region].iso; (byC[iso]=byC[iso]||[]).push(c); });
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length, med=a=>{ a=a.slice().sort((x,y)=>x-y); return a[a.length>>1]; };
  for(let i=0;i<=NI;i++){ const xs=[], ys=[];
    for(const c of DATA.cities){ c._p=cityAt(c,sc,STEPS[i]).pct; xs.push(Math.log(S[c.region].pc[i])); ys.push(c._p); }
    const mx=mean(xs), my=mean(ys); let sxy=0, sxx=0; xs.forEach((x,k)=>{ sxy+=(x-mx)*(ys[k]-my); sxx+=(x-mx)*(x-mx); }); const b=sxy/sxx, a=my-b*mx, res={};
    for(const iso in byC) res[iso]=mean(byC[iso].map(c=>c._p-(a+b*Math.log(S[c.region].pc[i]))));
    for(const r of DATA.regions) out[r.id][i]= byR[r.id]? med(byR[r.id].map(c=>c._p)) : Math.max(-150, Math.min(90, a+b*Math.log(S[r.id].pc[i])+(res[r.iso]||0))); }
  return out; }); }
function cityCost(d){ return Math.round(cityAt(d).total/50)*50; }
function activeEvents(){ return memoize('ev', st.scen+st.year+'|'+SIMV, ()=>EVS().filter(e=>st.year>=e.year && st.year<e.year+(e.gen?2:4))); }
function render(){ deckgl.setProps({layers: layers()}); }
// textura pintada para o globo (regiões desenhadas em equiretangular sobre o relevo)
let idCanvas=null, idCtx=null;
const REG_INDEX = REGIONS.features.map(f=>f.properties.id);
function tracePoly(ctx, f, W, H){
  const g=f.geometry, polys = g.type==='Polygon'?[g.coordinates]:g.coordinates;
  ctx.beginPath();
  for(const poly of polys) for(const ring of poly){ ring.forEach(([x,y],i)=>{ const px=(x+180)/360*W, py=(90-y)/180*H; i?ctx.lineTo(px,py):ctx.moveTo(px,py); }); ctx.closePath(); }
}
function globeTexture(){
  return memoize('gtex', [st.mode,st.scen,st.year,st.sel,SIMV].join('|'), ()=>{
    const W=4096,H=2048, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
    if(baseImgEl.complete) x.drawImage(baseImgEl,0,0,W,H);
    REGIONS.features.forEach(f=>{ const col=colorOf(f.properties.id); x.fillStyle=`rgba(${col[0]|0},${col[1]|0},${col[2]|0},0.8)`; tracePoly(x,f,W,H); x.fill('evenodd'); });
    x.lineJoin='round'; x.strokeStyle='rgba(28,20,14,.45)'; x.lineWidth=1.1; REGIONS.features.forEach(f=>{ if(uniform(f.properties.iso)) return; tracePoly(x,f,W,H); x.stroke(); });
    x.strokeStyle='rgba(20,14,9,.9)'; x.lineWidth=2.2; COUNTRIES.features.forEach(f=>{ tracePoly(x,f,W,H); x.stroke(); });
    if(st.sel){ x.strokeStyle='rgba(250,226,160,1)'; x.lineWidth=6; selFeat().forEach(f=>{ tracePoly(x,f,W,H); x.stroke(); }); }
    if(!idCanvas){ idCanvas=document.createElement('canvas'); idCanvas.width=2048; idCanvas.height=1024; idCtx=idCanvas.getContext('2d',{willReadFrequently:true});
      REGIONS.features.forEach((f,i)=>{ idCtx.fillStyle=`rgb(${(i+1)&255},${((i+1)>>8)*40},77)`; tracePoly(idCtx,f,2048,1024); idCtx.fill('evenodd'); }); }
    return c;
  });
}
function pickGlobe(info){
  if(!info.bitmap || !idCtx) return null;
  const [px,py]=info.bitmap.pixel; const d=idCtx.getImageData(Math.floor(px/2),Math.floor(py/2),1,1).data;
  if(d[2]!==77) return null; const i=d[0]+(d[1]/40)*256-1; return REG_INDEX[i]||null;
}
baseImgEl.onload=()=>{ delete memo.gtex; render(); };
const glowEl=document.createElement('div'); glowEl.id='glow'; document.body.insertBefore(glowEl, document.getElementById('map'));
function updateGlow(){
  if(st.view!=='globo'){ glowEl.style.display='none'; return; }
  const r = 512*Math.pow(2,vs.zoom)/(2*Math.PI);
  Object.assign(glowEl.style,{display:'block', width:2*r+'px', height:2*r+'px', left:`calc(50% - ${r}px)`, top:`calc(50% - ${r}px)`});
}

// ---------------- tooltip
// a caixa aparece acima do ponto apontado (caneta e dedo não a cobrem); perto do topo da tela, desce; perto das bordas, encosta para dentro
function tipAbove(info){
  const tp=tooltip(info); if(!tp) return null;
  const x=info.x, y=info.y, W=window.innerWidth, e=170*FZ, hx= x<e? '-14px' : x>W-e? 'calc(-100% + 14px)' : '-50%', vy= y<230*FZ? '30px' : 'calc(-100% - 26px)';
  return Object.assign({}, tp, {style:Object.assign({}, tp.style||{}, {transform:`translate(${x}px, ${y}px) translate(${hx}, ${vy})`, pointerEvents:'none', maxWidth:Math.round(Math.min(320*FZ, W-28))+'px'})});
}
function tooltip(info){
  const o = info.object; if(!o && !(info.layer && info.layer.id==='globetex')) return null;
  if(info.layer.id.startsWith('regions') || info.layer.id==='globetex'){
    const id = info.layer.id==='globetex' ? pickGlobe(info) : o.properties.id; if(!id) return null; r=R[id], m=MODE(st.mode), v=val(id, st.mode, viewSc()); if(st.dv==='dif' && st.scen!=='base'){ const dt=difTip(id); if(dt) return dt; }
    const un=uniform(r.iso), sub = !un && r.id!==r.iso.toLowerCase() ? `<small>${DATA.names[r.iso]||''}</small><br>` : '';
    const vv = v==null ? 'sem dado' : (m.type==='cat' ? CATS[m.k][v][0] : m.fmt(v));
    const fixed=FIXED.has(m.k), cc=CONF.c[r.iso], mx=(HAZ.r[id]||{}).max;
    const ex= m.k==='conflito'&&cc&&cc.st!=='paz'? `<br><small>${cc.nome||''} · ${cf(cc.m12)} mortes em 12 meses</small>` : m.k==='sismo'? (()=>{ const hr=HAZ.r[id]||{}; return (v===0? '<br><small>nenhum de magnitude 5,5+ desde 1970</small>':'')+(hr.p45!=null? `<br><small>tremor sentido (4,5+): ${nf(hr.p45,hr.p45<10?1:0)}% ao ano · magnitude 7+: ${nf(hr.p7,1)}%</small>`:'')+(mx&&mx[0]? `<br><small>maior registrado: ${nf(mx[0],1)} em ${mx[1]}</small>`:''); })() : '';
    return {html:`<b>${un? DATA.names[r.iso] : r.name}</b>${sub}<span class="v">${m.k==='conflito'&&v? (v==='guerra'?'Guerra':v==='menor'?'Conflito menor':'Sem conflito') : vv}</span><br><small>${m.title}${fixed?'':' · '+st.year}</small>${ex}`, className:'tt', style:{}};
  }
  if(info.layer.id==='flowpick') return flowTip(o);
  if(info.layer.id==='lanes') return {html:`<b>Rota marítima ${o.tp==='Major'?'principal':o.tp==='Middle'?'secundária':'de menor tráfego'}</b><small>corredor por onde os navios de carga costumam passar</small>${o.near.length? `<br><small>Passa por:<br>${o.near.map(c=>`${c[2]} · <b style="color:var(--ink)">${nf(c[3])} navios por dia</b>`).join('<br>')}</small>` : '<br><small>Não cruza nenhum dos 28 gargalos medidos.</small>'}<br><small>Traçado: newzealandpaul/Shipping-Lanes. Tráfego nos gargalos: FMI PortWatch.</small>`, className:'tt'};
  if(info.layer.id==='airroutes'){ const a=AIRBY[o[5]]||[], b=AIRBY[o[6]]||[], nm=x=>x[4]||x[3]||''; return {html:`<b>${o[5]} ↔ ${o[6]}</b><small>${nm(a)} (${DATA.names[a[5]]||a[5]||''})<br>${nm(b)} (${DATA.names[b[5]]||b[5]||''})</small><br><span class="v">${o[8]? (o[8]>=1000? nf(o[8]/1000,2)+' milhões de passageiros' : nf(o[8])+' mil passageiros')+' em 12 meses' : o[4]+' companhias na rota'}</span>${o[8]? `<br><small>${nf(o[9])} decolagens (${nf(o[9]/365,1)} por dia)${o[10]? ' · '+nf(o[10]*1000)+' t de carga':''} · ${o[4]} companhias · ANAC</small>`:''}${o[7]? `<br><small>${nf(o[7])} km em linha reta · cerca de ${nf(o[7]/800+.5,1)} h de voo</small>`:''}${o[8]? '' : '<br><small>OpenFlights, 2014: sem número de voos nem de passageiros</small>'}`, className:'tt'}; }
  if(info.layer.id==='rails'){ const c=TR.c[o.iso]||{}, rk=c.railkm; return o.iso? {html:`<b>Ferrovia</b><small>${DATA.names[o.iso]||o.iso}</small><br><span class="v">trecho de ${nf(o.km)} km</span>${rk? `<br><small>Rede do país: ${nf(Array.isArray(rk)? rk[0] : rk)} km${Array.isArray(rk)&&rk[1]? ' ('+rk[1]+')':''}</small>`:''}<br><small>Natural Earth: linhas principais, sem nome nem bitola</small>`, className:'tt'} : null; }
  if(info.layer.id==='cables'){ const c=o.c; return c? {html:`<b>${c[1]}</b><small>cabo submarino de internet${c[7]?' · planejado':''}${c[2]? ' · '+(c[7]?'previsto para ':'em serviço desde ')+c[2] : ''}</small>${c[3]? `<br><span class="v">${nf(c[3])} km</span>`:''}${c[5]? `<br><small>${c[5]} pontos de chegada${c[6]&&c[6].length? ': '+c[6].slice(0,8).join(', ')+(c[6].length>8?' e outros':'') : ''}</small>`:''}${c[4]? `<br><small>Donos: ${c[4]}${c[4].length>=110?'…':''}</small>`:''}<br><small>TeleGeography</small>`, className:'tt'} : null; }
  if(info.layer.id==='portpts') return {html:`<b>Porto de ${o[2]}</b><small>${DATA.names[o[3]]||o[3]||''} · ${TR.ports.indexOf(o)+1}º do mundo em escalas</small><br><span class="v">${cf(o[4])} escalas de navios por ano</span><br><small>${o[16]||o[17]? `desembarca <b style="color:var(--ink)">${nf(o[16],1)} Mt</b> · embarca <b style="color:var(--ink)">${nf(o[17],1)} Mt</b> em 12 meses<br>`:''}${shipMix(o)}${o[6]?`<br>${nf(o[6],1)} milhões de TEU em contêineres`:''}${o[15]!=null?`<br>${nf(o[15])}% das exportações marítimas do país`:''}<br>toque para detalhar</small>`, className:'tt'};
  if(info.layer.id==='chkpts') return {html:`<b>${o[2]}</b><small>gargalo marítimo</small><br><span class="v">${nf(o[3])} navios por dia</span>${o[4]!=null?`<br><small>${o[4]>0?'+':''}${nf(o[4])}% contra a média de 2019–2022<br>toque para ver a série desde 2019</small>`:''}`, className:'tt'};
  if(info.layer.id==='airpts') return {html:`<b>${o[3]}</b><small>${o[4]||''} · ${DATA.names[o[5]]||o[5]} · ${o[2]}</small>${o[6]?`<br><span class="v">${o[6]>=1? nf(o[6],1)+' milhões de passageiros' : nf(o[6]*1000)+' mil passageiros'}</span><br><small>${TR.air.indexOf(o)+1}º entre os ${TR.air.filter(a=>a[6]).length} aeroportos com dado · ${o[9]||''}${o[8]? ', '+o[8] : ''}</small>`:'<br><small>sem dado público de passageiros</small>'}${o[7]?`<br><small>${o[7]} destinos diretos (OpenFlights, 2014)</small>`:''}<br><small>toque para destacar as rotas</small>`, className:'tt'};
  if(info.layer.id==='confpts') return {html:`<b>${cf(o[2])} mortes</b><small>em conflito armado nesta área, em dois anos<br>inclui guerra entre países, guerra civil, combates entre grupos armados e ataques a civis · UCDP</small>`, className:'tt'};
  if(info.layer.id==='plpts') return {html:`<b>${o[4]}</b><small>${DATA.names[o[5]]||o[5]||''} · usina ${FUEL[o[3]][0].toLowerCase()}${o[7]? ' · em construção'+(o[6]?', prevista para '+o[6]:'') : (o[6]?' · desde '+o[6]:'')}</small><br><span class="v">${nf(o[2])} MW</span><br><small>${GEM.pl.length? 'Global Energy Monitor, set/2026' : 'WRI, banco de usinas de 2021'}</small>`, className:'tt'};
  { const nmc=i=>DATA.names[i]||i||'', G='<br><small>Global Energy Monitor</small>', id=info.layer.id;
    if(id==='fldpts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · campo de ${o[4]==='gas'?'gás':o[4]==='oil'?'petróleo':'petróleo e gás'}${o[8]?' no mar':''} · ${o[5]?'em desenvolvimento':'em operação'}${o[7]?' · desde '+o[7]:''}</small>${o[6]? `<br><span class="v">${nf(o[6]/365*1000)} mil barris equivalentes por dia</span>`:''}${G}`, className:'tt'};
    if(id==='minpts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · mina de carvão${o[5]?' · '+o[5].toLowerCase():''}</small><br><span class="v">${nf(o[4],1)} Mt por ano</span>${G}`, className:'tt'};
    if(id==='ctpts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · terminal de carvão${o[5]?' ('+o[5].toLowerCase()+')':''}</small>${o[4]? `<br><span class="v">${nf(o[4],1)} Mt por ano</span>`:''}${G}`, className:'tt'};
    if(id==='stlpts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · siderúrgica${o[5]?' · '+o[5]:''}</small><br><span class="v">${nf(o[4],1)} Mt de aço por ano</span>${G}`, className:'tt'};
    if(id==='cempts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · fábrica de cimento</small><br><span class="v">${nf(o[4],1)} Mt por ano</span>${G}`, className:'tt'};
    if(id==='orepts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · mina de ferro</small><br><span class="v">${nf(o[4],1)} Mt de minério por ano</span>${G}`, className:'tt'};
    if(id==='chepts') return {html:`<b>${o[2]}</b><small>${nmc(o[3])} · planta química</small>${o[4]? `<br><small>produz: ${o[4]}</small>`:''}${G}`, className:'tt'}; }
  if(info.layer.id==='oilpipe' || info.layer.id==='gaspipe'){ const gas=info.layer.id==='gaspipe'; return {html:`<b>${o.n}</b><small>${gas? 'gasoduto' : (o.fu==='NGL'? 'duto de líquidos de gás' : 'oleoduto')} · ${o.st? 'em construção' : 'em operação'}</small><br><span class="v">${nf(o.km)} km</span>${o.cap? `<br><small>capacidade: ${gas? nf(o.cap,1)+' bilhões de m³ por ano' : nf(o.cap/1000)+' mil barris por dia'}</small>`:''}<br><small>${o.cs||''}<br>Global Energy Monitor</small>`, className:'tt'}; }
  if(info.layer.id==='lngpts') return {html:`<b>${o[5]}</b><small>${DATA.names[o[6]]||o[6]||''} · terminal de GNL de ${o[4]==='exp'?'exportação':'importação'}${o[7]?' · desde '+o[7]:''}</small><br><span class="v">${o[2]? nf(o[2],1)+' Mt por ano' : 'em construção'}</span>${o[3]? `<br><small>${o[2]?'mais ':''}${nf(o[3],1)} Mt por ano em construção</small>`:''}<br><small>Global Energy Monitor, out/2026</small>`, className:'tt'};
  if(info.layer.id==='eqpts') return {html:`<b>Terremoto de magnitude ${nf(o[2],1)}</b><small>${o[3]} · USGS</small>`, className:'tt'};
  if(info.layer.id==='volpts') return {html:`<b>${o[2]}</b><small>vulcão · última erupção ${o[3]==null?'sem data':o[3]}</small>`, className:'tt'};
  if(info.layer.id==='cities'){
    return {html:`<b>${o.name}</b><small>${ENGINE.PROFILES[st.profile].label}</small><br><span class="v">${money(cityCost(o))}/mês</span><br><small>renda da situação: ${money(cityAt(o).income)} · ${cityAt(o).pct>=0?'sobra':'falta'} ${nf(Math.abs(cityAt(o).pct))}%<br>preços de nov/2026 · clique para detalhar</small>`, className:'tt'};
  }
  if(info.layer.id==='evdot') return {html:`<b>${o.title}</b><small>${o.year} · ${o.prob!=null? 'probabilidade '+o.prob+'%' : o.shock? 'choque escolhido no “E se?”' : 'resultado da projeção'}</small>`, className:'tt'};
  return null;
}

// ---------------- UI: modos, cenários, vistas
const modesEl = document.getElementById('modes');
function drawModes(){
  let gi=GROUPS.findIndex(g=>g[1].includes(st.mode)); if(gi<0) gi=0;
  modesEl.innerHTML=`<div class="grps">${GROUPS.map((g,i)=>`<button class="grp${i===gi?' on':''}" data-i="${i}">${g[0]}</button>`).join('')}</div><div class="mrow">${GROUPS[gi][1].map(k=>{ const m=MODE(k); return `<div class="mode${k===st.mode?' on':''}" data-k="${k}"><svg viewBox="0 0 24 24">${IC[k]||IC.pib}</svg><span>${m.label}</span></div>`; }).join('')}</div>`;
  modesEl.querySelectorAll('.grp').forEach(b=>b.onclick=()=>{ const g=GROUPS[+b.dataset.i]; setMode(g[1][0]); });
  modesEl.querySelectorAll('.mode').forEach(b=>b.onclick=()=>setMode(b.dataset.k));
  (st.last=st.last||{})[gi]=st.mode;
}
drawModes();
modesEl.addEventListener('wheel', e=>{ const el=e.target.closest('.mrow,.grps'); if(el && Math.abs(e.deltaY)>Math.abs(e.deltaX)){ el.scrollLeft+=e.deltaY; e.preventDefault(); } }, {passive:false});
function seg(el, items, cur, fn){ el.innerHTML=''; items.forEach(it=>{const b=document.createElement('button'); b.textContent=it.label; b.className=it.k===cur?'on':''; b.onclick=()=>fn(it.k); el.appendChild(b);}); }
function drawSegs(){ seg(document.getElementById('scen'), SCEN, st.scen, setScen); seg(document.getElementById('view'), VIEWS, st.view, setView); }
drawSegs();
function setMode(k){ if(k==='ia' && st.year===2025){ st.mode=k; setYear(2035); } if(k==='pop' && st.year===2025){ st.mode=k; setYear(2050); } st.mode=k; recomputeLabels(); scheduleDeclutter(); drawModes(); legend(); render(); panel(); rank(); }
function setScen(k){
  if(k==='custom' && !PARAMS.custom){ PARAMS.custom=JSON.parse(JSON.stringify(PARAMS[st.scen==='custom'?'base':st.scen])); WHATIF.from=PARAMS.custom.key; recompute(false); }
  st.scen=k; if(k==='base') st.dv='cen'; if(st.ref===k) st.ref=null; drawSegs(); marks(); whatifPanel(); dvBar(); legend(); render(); panel(); rank();
}
const WHATIF = {from:'base'}; function recompute(){} function whatifPanel(){}
function setView(k){
  const prev=st.view; st.view=k; drawSegs();
  if(k==='globo'){ vs={longitude:vs.longitude, latitude:Math.max(-50,Math.min(60,vs.latitude)), zoom:Math.max(2.15,Math.min(vs.zoom,4)), minZoom:0.8, maxZoom:7}; }
  else { vs=clampView({...vs, pitch:k==='3d'?52:0, bearing:k==='3d'?-12:0, minZoom:0.6, maxZoom:7}, k); }
  deckgl.setProps({views:viewFor(k), initialViewState:{...vs, transitionDuration: prev===k?0:700, transitionInterpolator: k==='globo'? undefined : new LinearInterpolator(['pitch','bearing'])}});
  render(); updateGlow(); setTimeout(recomputeLabels, 750);
}
document.querySelectorAll('#fzc button').forEach(b=>b.onclick=()=>setFz(+b.dataset.fz));
document.querySelectorAll('.chip[data-k]').forEach(c=>c.onclick=()=>{ const k=c.dataset.k; st[k]=!st[k]; c.classList.toggle('on',st[k]); if(k==='rank') rank(); recomputeLabels(); });

// ---------------- legenda
// ---------------- o que é cada indicador: definição, cálculo, faixas e exemplo
const IDX = {
  pib:{d:'Tudo o que a região produz em um ano, dividido pela população, em dólares ajustados pelo poder de compra (um dólar compra o mesmo em qualquer lugar).', c:'2025: Banco Mundial e FMI. Depois: valor de 2025 multiplicado pelo crescimento projetado ano a ano.', f:'Abaixo de US$ 5 mil: baixa renda. US$ 5 a 20 mil: renda média. Acima de US$ 40 mil: rico.'},
  cresc:{d:'Velocidade com que a renda por pessoa aumenta, já descontada a inflação.', c:'Média anual dos cinco anos anteriores. No motor: projeção do FMI até 2031; depois, aproximação gradual dos países ricos, mais ou menos conforme idade da população, adoção de IA, instabilidade, calor e choques.', f:'Negativo: a população empobrece. 1 a 2%: ritmo de país rico. Acima de 4%: a renda dobra em menos de 18 anos.'},
  classe:{d:'Parcela da população com renda entre US$ 25 e US$ 120 por dia por pessoa (dólares de poder de compra).', c:'Distribuição de renda ajustada ao Gini e à pobreza de 2025 (Banco Mundial), deslocada pela renda média projetada e alargada quando a IA desloca empregos.', f:'Abaixo de 15%: maioria pobre ou vulnerável. Acima de 60%: sociedade de classe média.'},
  custo:{d:'Quanto sobra (ou falta) da renda de uma família depois de pagar um padrão de vida definido, quando ela ganha o salário local da sua posição e paga os preços locais.', c:'Renda = salário médio líquido da cidade × posição na escada local (mediano, 10% mais altos, topo), e, nas famílias, um segundo salário (dois medianos, ou o da posição mais um salário médio). Custo = moradia, alimentação, transporte, creche, saúde, serviços, contas e lazer aos preços locais, resolvidos do jeito local (ou cesta idêntica, à sua escolha). Indicador = (renda − custo) ÷ renda.', f:'Acima de +30%: folga grande. Em torno de 0: a renda só cobre o padrão. Negativo: esse padrão não cabe nessa renda naquele lugar.'},
  divida:{d:'Tudo o que o governo deve, como percentual do que o país produz em um ano.', c:'FMI até 2031. Depois: dívida anterior × (1 + juro real − crescimento) − saldo do governo, com o custo do envelhecimento, da ajuda social e da queda do petróleo. Acima de um limite por país ocorre um ajuste forçado.', f:'Abaixo de 60%: confortável. 60 a 100%: pesada. Acima de 100%: depende da confiança dos credores.'},
  dep:{d:'Quanto da economia vem de fontes que oscilam muito e que o país não controla.', c:'Soma, em % do PIB, de rendas de petróleo, gás e mineração, remessas de emigrantes, receita de turismo e exportação de serviços de TI. Cada parcela muda com o cenário.', f:'Abaixo de 5%: diversificada. 5 a 15%: exposta. Acima de 25%: um choque externo vira crise interna.'},
  pop:{d:'Variação do número de habitantes em relação a 2025.', c:'Projeção média da ONU (WPP 2024), com a migração ajustada pelo cenário.', f:'Negativo: a população encolhe.'},
  migr:{d:'Pessoas que chegam menos pessoas que saem, por ano, para cada mil habitantes.', c:'Projeção da ONU ajustada pelo cenário: ritmo geral da migração, saídas por instabilidade e portas abertas ou fechadas pelos governos.', f:'Acima de +5: forte entrada. Abaixo de −5: forte saída.'},
  idade:{d:'Parcela da população com 65 anos ou mais.', c:'Projeção média da ONU (WPP 2024).', f:'Abaixo de 7%: país jovem. 14 a 20%: envelhecido. Acima de 28%: muito envelhecido.'},
  mediana:{d:'Idade que divide a população ao meio: metade é mais nova, metade é mais velha.', c:'Calculada da pirâmide etária da ONU.', f:'Abaixo de 20: muito jovem. 30 a 40: madura. Acima de 45: envelhecida.'},
  fec:{d:'Número médio de filhos que uma mulher tem ao longo da vida.', c:'Projeção média da ONU. Estados do Brasil: diferença para a média nacional pelo IBGE.', f:'2,1 mantém a população estável sem imigração. Abaixo de 1,5: encolhimento rápido e envelhecimento. Acima de 4: população dobra em uma geração, quase sempre em países pobres. Nenhum dos dois extremos é bom; a cor mostra para que lado o país está.'},
  vida:{d:'Quantos anos vive, em média, quem nasce no ano mostrado, se as condições daquele ano se mantiverem.', c:'Projeção média da ONU.', f:'Abaixo de 65: baixa. Acima de 80: alta.'},
  ajuda:{d:'Parcela da população que depende de transferência de renda para ter um padrão de vida digno.', c:'Pobreza (cai quando a renda sobe) + desemprego estrutural + 70% dos trabalhadores deslocados pela IA que não estão cobertos por renda básica.', f:'Abaixo de 15%: pressão baixa. 15 a 35%: pressão alta sobre o orçamento. Acima de 35%: o Estado não dá conta.'},
  estab:{d:'Capacidade de um país de funcionar sem ruptura: governo que governa, lei que vale e ausência de violência política.', c:'Parte de 2025 (média dos indicadores de governança do Banco Mundial, em escala 0–100). Depois: −0,7 ponto para cada ponto a mais de população que precisa de ajuda; + até 8 pontos quando a renda dobra; − aumento do risco climático × 0,15; − choques e fragmentação; países em guerra voltam aos poucos para 30.', f:'Abaixo de 25: guerra ou colapso. 25 a 40: frágil. 40 a 60: instável mas funcional. Acima de 70: sólido.',
    ex:id=>{ const r=R[id], s=val(id,'estab'), dn=val(id,'ajuda')-val(id,'ajuda',st.scen,2025), lr=Math.log(val(id,'pib')/val(id,'pib',st.scen,2025)), e1=-(dn>0?.7:.25)*dn, e2= lr<=.7? 8*lr : 5.6+3*(lr-.7); return `${r.name}, ${st.year}: <b>${nf(s)}</b> = ${nf(r.stab0)} em 2025 ${e1>=0?'+':'−'} ${nf(Math.abs(e1),1)} (ajuda) ${e2>=0?'+':'−'} ${nf(Math.abs(e2),1)} (renda) ${s-r.stab0-e1-e2>=0?'+':'−'} ${nf(Math.abs(s-r.stab0-e1-e2),1)} (clima, choques e cenário)`; }},
  regime:{d:'Tipo de regime segundo o V-Dem: autocracia fechada (sem eleições com mais de um partido), autocracia eleitoral (há eleições, mas não são livres), democracia eleitoral (eleições livres) e democracia liberal (eleições livres mais limites efetivos ao governo).', c:'2025: classificação do V-Dem. Depois: a classe muda quando o índice de democracia cruza 25, 50 ou 72.', f:''},
  democ:{d:'Quanto o poder é de fato decidido em eleições livres. É o índice de democracia eleitoral do V-Dem, um projeto acadêmico sueco que reúne notas de mais de 3 mil especialistas por país.', c:'Em 2025 é o valor do V-Dem, que junta cinco partes: eleições limpas (sem fraude nem intimidação), direito de voto para todos os adultos, cargos de governo preenchidos por eleição, liberdade de formar partidos e associações, e liberdade de expressão e de imprensa. Se uma parte falha muito, o índice todo cai. Depois de 2025 é projeção deste projeto: cai até 1,2 ponto por ano quando a estabilidade fica abaixo de 35, cai 1 ponto por ano durante crise fiscal, cai um pouco no cenário de Fragmentação; sobe até 0,6 ponto por ano em país com renda acima de US$ 12 mil, estabilidade acima de 55 e pouco petróleo. A regra de projeção é hipótese, sem calibração.', f:'Abaixo de 25: autocracia fechada. 25 a 50: autocracia eleitoral. 50 a 72: democracia com falhas. Acima de 72: democracia plena.',
    ex:id=>{ const r=R[id], g=GOV[r.iso]||{}, v=val(id,'democ'); return g.poly==null? '' : `${DATA.names[r.iso]}: <b>${nf(g.poly*100)}</b> no V-Dem de ${g.ano}${st.year>2025?`; projetado em ${st.year}: <b>${nf(v)}</b>`:''}. Liberdade de expressão ${nf(g.exp*100)}, liberdades civis ${nf(g.civ*100)}, Estado de direito ${nf(g.rule*100)} (índices vizinhos do V-Dem, de 0 a 100).`; }},
  ia:{d:'Parcela dos postos de trabalho de hoje que a IA eliminou desde 2025, acumulada. Quem perdeu o posto e mudou de trabalho também conta.', c:'Empregos expostos à IA (FMI) × parte pouco complementar, em que a IA substitui em vez de ajudar (cerca de 55% dos expostos nos países ricos) × adoção de IA no país × parcela dessas funções que de fato desaparece no cenário (60% no Base, 85% na IA acelerada). O número de quem continua sem recolocação é menor e cai depois de 2050, quando os deslocados se aposentam ou são reabsorvidos.', f:'Até 5%: rotatividade que o mercado absorve. 10% a 20%: uma em cada cinco a dez funções de hoje deixou de existir. Acima de 20%: transformação profunda do trabalho. Para o impacto social, olhe o número sem recolocação: acima de 10% é crise.'},
  tec:{d:'Quanto da economia já usa IA de forma ampla, em relação ao máximo possível.', c:'Curva em S por cenário, atrasada e mais baixa onde internet, ensino superior e renda são menores.', f:'Abaixo de 20%: uso pontual. 50%: metade das empresas. Acima de 80%: uso generalizado.'},
  clima:{d:'Risco de o clima prejudicar a vida e a economia da região.', c:'50% vulnerabilidade do país (ND-GAIN: exposição, sensibilidade e capacidade de adaptação) + 35% calor do mês mais quente na região (de 28 °C a 42 °C) + 15% estresse hídrico. O calor sobe com o aquecimento do cenário.', f:'Abaixo de 25: baixo. 25 a 50: moderado. Acima de 60: severo.'},
  energia:{d:'Parcela da eletricidade gerada sem combustíveis fósseis (hidrelétrica, nuclear, eólica, solar e outras).', c:'2025: Our World in Data. Depois: avanço anual definido pelo cenário.', f:''},
  conc:{d:'Quanto as exportações dependem de poucos tipos de produto.', c:'Soma dos quadrados das parcelas dos 16 grupos de produtos (índice Herfindahl) × 100.', f:'Abaixo de 15: diversificadas. 15 a 40: concentradas. Acima de 40: um grupo domina.'},
  matriz:{d:'Qual fonte gera a maior parte da eletricidade do país.', c:'Parcela de cada fonte na geração do último ano disponível (Ember). O mapa pinta a maior; a ficha mostra todas.', f:'A cor diz a fonte dominante, não que ela seja a única: no Brasil a hídrica domina, mas eólica e solar já passam de um quarto.'},
  carbel:{d:'Emissão de CO₂ para gerar um quilowatt-hora de eletricidade.', c:'Emissões da geração divididas pela eletricidade gerada (Ember), contando o ciclo de vida de cada fonte.', f:'Abaixo de 100: rede quase limpa. 300 a 500: mistura com muito gás ou carvão. Acima de 600: carvão ou óleo dominam.'},
  depen:{d:'Quanto do petróleo, gás e carvão consumidos precisa ser importado.', c:'(consumo − produção) ÷ consumo, somando os três combustíveis em energia (Energy Institute). O mapa limita a escala em −100% e +100%; a ficha mostra o valor por combustível.', f:'+100%: importa tudo. 0: produz o que consome. Negativo: exporta. Só cobre combustíveis fósseis: um país pode importar quase todo o petróleo e ter eletricidade própria e limpa.'},
  dutos:{d:'Por onde petróleo e gás chegam e saem: dutos de longa distância e terminais de gás liquefeito (GNL).', c:'Traçados e capacidades do Global Energy Monitor, em operação ou em construção. A cor do país é (consumo − produção) ÷ consumo de petróleo, gás e carvão (Energy Institute).', f:'País vermelho com poucos dutos e terminais depende de poucas portas de entrada. Dutos que cruzam vários países criam dependência entre eles.'},
  extra:{d:'Quanta energia fóssil o país tira do chão por ano.', c:'Produção de petróleo, gás e carvão somada em energia (Energy Institute). Os pontos são campos, minas e terminais do Global Energy Monitor.', f:'Quem produz muito e consome pouco exporta: compare com o modo Dependência de energia.'},
  indus:{d:'Capacidade instalada de produzir aço bruto.', c:'Soma da capacidade nominal das siderúrgicas em operação (Global Energy Monitor).', f:'Aço, cimento e químicos são a base da construção e da indústria, e os setores mais difíceis de descarbonizar.'},
  kwh:{d:'Eletricidade gerada por habitante em um ano.', c:'Geração total dividida pela população (Ember).', f:'Abaixo de 500: pobreza energética. 2.000 a 6.000: renda média. Acima de 10.000: países ricos, frios ou com indústria pesada.'},
  popt:{d:'Número de habitantes no ano mostrado.', c:'País: projeção da ONU, com a migração ajustada pelo cenário. Estados do Brasil: participação de cada estado na população pela projeção do IBGE até 2070.', f:'A escala é logarítmica: cada faixa de cor vale cerca de quatro vezes a anterior.'},
  dens:{d:'Habitantes por quilômetro quadrado.', c:'População do ano dividida pela área da região, medida no contorno do mapa.', f:'Abaixo de 10: quase vazio. 100 a 300: Europa ocidental. Acima de 500: muito adensado.'},
  bloco:{d:'Posição do país na disputa entre os Estados Unidos e seus aliados e o par China e Rússia.', c:'Índice de −100 a +100 com três partes: posição nas votações da ONU (45%), destino das exportações, EUA e Europa contra China (25%), e tratados e blocos formais como OTAN, aliados extra-OTAN, BRICS, Organização de Xangai e sanções (30%). As cinco faixas saem do índice.', f:'É uma medida de hoje e simplifica: um país pode ser aliado militar dos EUA e ter a China como maior cliente. Olhe as três partes na ficha. Nos cenários, quando um país muda de bloco, a cor anda um passo.'},
  carga:{d:'Toneladas que passam pelos portos em um ano, somando o que chega e o que sai.', c:'Estimativa do FMI PortWatch a partir do tamanho e do calado de cada navio rastreado; soma dos portos dentro da região.', f:'Mostra onde a carga pesada entra e sai: minério, grãos e petróleo pesam muito mais que contêineres. Estado sem litoral fica cinza.'},
  logist:{d:'Facilidade de mover carga para dentro, para fora e através do país.', c:'Índice de Desempenho Logístico do Banco Mundial (2022): média das notas de operadores de carga para alfândega, infraestrutura, embarques internacionais, qualidade dos serviços, rastreamento e pontualidade.', f:'Abaixo de 2,5: gargalo sério. 3 a 3,5: médio. Acima de 3,8: entre os melhores.'},
  mar:{d:'Quantidade de contêineres que passa pelos portos do país em um ano. Um TEU é um contêiner de 20 pés.', c:'Banco Mundial (UNCTAD). Os pontos usam o número de escalas de navios do FMI PortWatch.', f:'Acima de 10 milhões de TEU: grande polo marítimo.'},
  aereo:{d:'Passageiros transportados em um ano pelas empresas aéreas registradas no país, em voos domésticos e internacionais.', c:'Banco Mundial (OACI).', f:''},
  trilho:{d:'Extensão da rede ferroviária em relação à população.', c:'Quilômetros de ferrovia (Banco Mundial/UIC) ÷ milhões de habitantes em 2025.', f:'Países grandes e pouco povoados ficam altos mesmo com rede modesta.'},
  cabos:{d:'Quantos pontos de chegada de cabos submarinos de internet o país tem.', c:'Contagem dos pontos de aterragem no mapa da TeleGeography.', f:'Um só ponto: a conexão do país com o mundo é frágil.'},
  sismo:{d:'Chance, em um ano qualquer, de um terremoto de magnitude 5,5 ou mais (capaz de causar dano) na região ou a até 100 km dela.', c:'Frequência dos terremotos registrados pelo USGS desde 1970: 1 − exp(−número de eventos ÷ anos). A ficha mostra a mesma conta para magnitude 4,5+ (desde 1980) e 7+ (desde 1900).', f:'É frequência do passado, não previsão. Zero quer dizer nenhum registro no período, não risco nulo: regiões de sismicidade baixa têm tremores raros que um catálogo de 50 anos pode não ter pego.'},
  ciclone:{d:'Chance, em um ano qualquer, de passar um ciclone tropical com vento de furacão a até 100 km da região.', c:'Frequência nas trajetórias da NOAA desde 1980.', f:'É frequência do passado, não previsão.'},
  agua:{d:'Risco de enchente ou de seca, o que for maior.', c:'Fora do Brasil: WRI Aqueduct 4.0, modelo global de 0 a 5 ponderado pela população exposta. Estados do Brasil: histórico oficial de 1991 a 2025 (Atlas Digital de Desastres) — pessoas desalojadas ou desabrigadas por enchentes e chuvas, por 100 mil habitantes por ano, e registros de seca por município.', f:'Abaixo de 1: baixo. 2 a 3: médio a alto. Acima de 4: extremo.'},
};
function IDXINFO(k){ const x=IDX[k]; if(!x) return ''; let ex=''; try{ if(x.ex){ const id=st.sel||(MAINREG.BRA||{}).id; if(id) ex=x.ex(id); } }catch(e){}
  return `<details class="idx" ${st.idxClosed?'':'open'}><summary>O que é e como é calculado</summary><p><b>O que mede.</b> ${x.d}</p><p><b>Como é calculado.</b> ${x.c}</p>${x.f?`<p><b>Como ler.</b> ${x.f}</p>`:''}${ex?`<p><b>Exemplo.</b> ${ex}</p>`:''}</details>`; }
function legendKey(k){ const ln=(c,l,dash)=>`<div class="cat"><b style="background:${c};height:3px;border-radius:2px;width:22px;${dash?'opacity:.5':''}"></b>${l}</div>`, pt=(c,l)=>`<div class="cat"><b style="background:${c};border-radius:50%"></b>${l}</div>`;
  const K={logist:[ln('#f0aa5a','Rodovias principais'),ln('#ebebf5','Ferrovias'),pt('#5abeeb','Portos'),pt('#cda0ff','Aeroportos com dado de passageiros')], mar:[ln('#ebf5ff','Rota principal'),ln('#bee1ff','Rota secundária',1),pt('#5abeeb','Porto de contêineres'),pt('#f09646','Porto de petroleiros'),pt('#c8c878','Porto de granéis'),pt('#ff5a46','Gargalo (navios por dia)')], aereo:[ln('#fff5d7','Rota com passageiros medidos (BTS, Eurostat, ANAC)'),ln('#ffcd6e','Rota sem número (OpenFlights, 2014)'),pt('#fff0c8','Aeroporto com dado de passageiros'),pt('#ffd78c','Outros aeroportos')], trilho:[ln('#ffc85a','Ferrovia')], cabos:[ln('#5af0e4','Cabo em serviço'),ln('#5aebe1','Cabo planejado',1)],
   dutos:[ln('#f08c32','Oleoduto'),ln('#6ecdeb','Gasoduto'),pt('#78dc96','Terminal de GNL de importação'),pt('#f06eaa','Terminal de GNL de exportação')], extra:[pt('#f08c32','Campo de petróleo'),pt('#6ecdeb','Campo de gás'),pt('#a5aab4','Mina de carvão'),pt('#f5f5f0','Terminal de carvão')], indus:[pt('#e6463c','Siderúrgica'),pt('#d7c8a0','Cimenteira'),pt('#b05834','Mina de ferro'),pt('#aa7de1','Planta química')]}[k];
  return K? `<div class="cats" style="margin:8px 0 2px">${K.join('')}</div><p style="font-size:12px;color:var(--mute);margin-top:4px">As cores dos países ficam esmaecidas neste modo para as linhas e os pontos aparecerem; a escala abaixo é a cor cheia.</p>` : ''; }
function legend(){
  const m=MODE(st.mode), el=document.getElementById('legend');
  if(st.scen!=='base' && st.dv==='dif' && difable(m)){ el.innerHTML=dvCtl()+difLegend(m); return; }
  let h=dvCtl()+`<h3>${m.title}</h3><p>${m.desc}</p>`+legendKey(m.k);
  if(m.type==='cat'){
    h+='<div class="cats">'+Object.entries(CATS[m.k]).map(([k,[l,c]])=>`<div class="cat"><b style="background:${c}"></b>${l}</div>`).join('')+'</div>';
  } else {
    h+=`<div class="ramp" style="background:linear-gradient(90deg,${m.stops.join(',')})"></div>`;
    let t;
    if(m.type==='div'){ const [a,z,b]=m.dom, r=v=>+v.toFixed(Math.abs(b-a)<12?1:0); t=[a, r((a+z)/2), z, r((z+b)/2), b]; }
    else if(m.log){ const [a,b]=m.dom; t=[0,.25,.5,.75,1].map(q=>Math.exp(Math.log(a)+q*(Math.log(b)-Math.log(a)))).map(v=>v>1000?Math.round(v/1000)*1000: v>=10? Math.round(v/5)*5 : +v.toFixed(1)); }
    else { const d=domOf(m), dec=d[1]-d[0]<8?1:0; t=[0,.25,.5,.75,1].map(q=>+(d[0]+q*(d[1]-d[0])).toFixed(dec)); }
    h+=`<div class="ticks">${t.map(v=>`<span>${m.tick(v)}</span>`).join('')}</div>`;
  }
  if(m.k==='custo') h+=costControls()+`<div style="color:var(--mute);font-size:11.5px;margin-top:4px">A situação vale para o mapa e para as cidades. Clique numa cidade para ver renda, custo e sobra.</div>`;
  if(m.type==='num' && !m.log) h+=`<div class="rkt" style="margin:8px 0 0"><button data-auto="0" class="${autoOn(m)?'':'on'}">Escala fixa</button><button data-auto="1" class="${autoOn(m)?'on':''}">Escala ajustada ao ano</button></div>`;
  if(m.k==='ia' && st.year<2030) h+=`<div style="color:#e0a25a;font-size:12px;margin-top:6px">Em 2025 quase nenhum emprego foi deslocado ainda. <button class="lnk" id="go35">Ir para 2035</button></div>`;
  h+=IDXINFO(m.k);
  h+=`<div class="src">Fonte: ${m.src}</div>`;
  el.innerHTML=h;
  const dx=el.querySelector('details.idx'); if(dx) dx.addEventListener('toggle', ()=>{ st.idxClosed=!dx.open; });
  costBind(el);
  el.querySelectorAll('[data-auto]').forEach(b=>b.onclick=()=>{ st.auto[m.k]=b.dataset.auto==='1'; SIMV++; legend(); render(); if(st.rank) rank(); });
  const g=el.querySelector('#go35'); if(g) g.onclick=()=>setYear(2035);
}
function costControls(){ const tabs=(items,cur,name)=>`<div class="rkt" style="margin:6px 0 0">${items.map(([k,l])=>`<button data-${name}="${k}" class="${String(k)===String(cur)?'on':''}">${l}</button>`).join('')}</div>`;
  return `<div class="prof">${Object.entries(ENGINE.PROFILES).map(([k,p])=>`<button class="${k===st.profile?'on':''}" data-k="${k}">${p.label}</button>`).join('')}</div>`+
   tabs([[false,'Jeito local'],[true,'Cesta idêntica']],st.fixa,'fixa')+tabs([['din','Em dinheiro'],['dias','Em dias de trabalho']],st.unit,'unit')+tabs([['USD','US$'],['BRL','R$'],['EUR','€']],st.cur,'cur'); }
function costBind(el){
  el.querySelectorAll('.prof button').forEach(b=>b.onclick=()=>setProfile(b.dataset.k));
  el.querySelectorAll('[data-fixa]').forEach(b=>b.onclick=()=>{ st.fixa=b.dataset.fixa==='true'; setProfile(st.profile); });
  el.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{ st.unit=b.dataset.unit; setProfile(st.profile); });
  el.querySelectorAll('[data-cur]').forEach(b=>b.onclick=()=>{ st.cur=b.dataset.cur; setProfile(st.profile); });
}
function setProfile(k){ st.profile=k; legend(); recomputeLabels(); render(); panel(); if(st.rank) rank(); }
legend();

// ---------------- linha do tempo
const yr=document.getElementById('yr'), yearBig=document.getElementById('yearBig');
document.getElementById('ticks').innerHTML = STEPS.filter(y=>y===2025||y%10===0).map(y=>`<span style="left:${(y-2025)/SPAN*100}%">${y}</span>`).join('');
function marks(){
  document.getElementById('evmarks').innerHTML = EVS().map((e,i)=>
    `<b data-i="${i}" title="${e.year} · ${e.title}" style="left:${(e.year-2025)/SPAN*100}%;background:${EV_COL[e.kind][1]};${e.gen?'width:6px;height:6px;top:2px;opacity:.85':''}${e.shock?'width:12px;height:12px;top:-2px;box-shadow:0 0 10px #fff':''}"></b>`).join('');
  document.querySelectorAll('#evmarks b').forEach(b=>b.onclick=()=>{ const e=EVS()[+b.dataset.i]; setYear(e.year); openCard(e,true); });
}
marks();
function setYear(y, fromPlay){
  const prev=st.year; st.year=y; yr.value=y; yr.style.setProperty('--p', ((y-2025)/SPAN*100)+'%'); yearBig.textContent=y;
  EVS().filter(e=>!e.gen || e.w>=EVTOP).forEach(e=>{ if(e.year>prev && e.year<=y && !shownEvents.has(e.title+st.scen)){ shownEvents.add(e.title+st.scen); openCard(e,false);} });
  render(); panel(); rank(); if(st.scen!=='base'){ legend(); whatifDv(); dvBar(); } if(document.getElementById('stats').classList.contains('open')) statsCards();
}
yr.oninput=()=>setYear(+yr.value);
let playTimer=null;
document.getElementById('play').onclick=()=>{
  if(playTimer){ clearInterval(playTimer); playTimer=null; document.getElementById('playIco').setAttribute('d','M7 4l13 8-13 8z'); return; }
  if(st.year>=END) setYear(2025);
  document.getElementById('playIco').setAttribute('d','M6 4h4v16H6zM14 4h4v16h-4z');
  playTimer=setInterval(()=>{ if(st.year>=END){ document.getElementById('play').click(); return;} setYear(st.year+1,true); }, 360);
};

// ---------------- animação contínua (fluxos e pulsos)
(function loop(){ st.t=(st.t+2.2)%720; if(st.mode==='migr' || activeEvents().length) render(); requestAnimationFrame(loop); })();

function iaBlock(){ return ''; }
// ---------------- alinhamento geopolítico: bloco da ficha
function alinhBlock(iso){ const a=ALINH.c[iso], pos=v=>(v+100)/2, bar=(l,v,w)=> v==null? `<div class="ib"><span>${l}</span><div class="tr"></div><b style="color:var(--mute)">s/d</b></div>` : `<div class="ib"><span>${l}${w?` <small style="color:var(--mute)">${w}</small>`:''}</span><div class="tr" style="position:relative"><i style="position:absolute;left:${Math.min(50,pos(v))}%;width:${Math.abs(v)/2}%;background:${v>=0?'#86aee0':'#e08f5a'}"></i><i style="position:absolute;left:50%;width:1px;height:100%;background:var(--ink2)"></i></div><b>${v>0?'+':v<0?'−':''}${Math.abs(v)}</b></div>`;
  let h=`<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mute);margin-bottom:2px"><span>China e Rússia −100</span><span>0</span><span>+100 EUA e aliados</span></div>`+bar('<b style="color:var(--ink)">Índice</b>', a.s)+`<div class="sub2" style="margin:8px 0 2px">Do que o índice é feito</div>`+bar('Votos na ONU', a.v, '45%')+bar('Destino das exportações', a.t, '25%')+bar('Tratados e blocos', a.k, '30%');
  if(a.ag) h+=`<div class="sub2" style="margin:8px 0 2px">Vota igual na Assembleia Geral da ONU (2020–2024)</div><div class="risk"><div><span>com os Estados Unidos</span><span>${a.ag.usa!=null? a.ag.usa+'% das votações':'—'}</span></div><div><span>com a China</span><span>${a.ag.chn!=null? a.ag.chn+'%':'—'}</span></div><div><span>com a Rússia</span><span>${a.ag.rus!=null? a.ag.rus+'%':'—'}</span></div></div>`;
  return h+`<div class="sub2" style="margin-top:6px">Quase todo o Sul Global vota mais com a China do que com os EUA na ONU; por isso o voto entra como posição relativa entre os países, não como porcentagem bruta. Aliado exige tratado de defesa ou União Europeia; eixo exige pacto, sanção ocidental ampla ou ser China ou Rússia.</div>`; }
// ---------------- indústria pesada e extração: blocos da ficha
function topRows(arr, iso, i, f, n=4){ return arr.filter(p=>p[3]===iso).slice(0,n).map(p=>`<div class="evli" style="cursor:default"><span class="y" style="width:auto">${f(p[i])}</span><p>${p[2]}</p></div>`).join(''); }
function indusBlock(iso){ const c=GEM2.c[iso]; if(!c) return '<p style="font-size:13px;color:var(--ink2)">Nenhuma unidade registrada pelo Global Energy Monitor neste país.</p>'; const mt=v=>nf(v, v<10?1:0)+' Mt por ano', rows=[];
  if(c.steel) rows.push(['Aço: capacidade das siderúrgicas', mt(c.steel)]); if(c.cement) rows.push(['Cimento: capacidade', mt(c.cement)]); if(c.ore) rows.push(['Minério de ferro: produção', mt(c.ore)]); if(c.chem) rows.push(['Plantas químicas em operação', nf(c.chem)]);
  let h=`<div class="risk">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>`; const s=topRows(GEM2.stl,iso,4,v=>nf(v,1)+' Mt'), o=topRows(GEM2.ore,iso,4,v=>nf(v,1)+' Mt',3);
  if(s) h+=`<div class="sub2" style="margin:8px 0 2px">Maiores siderúrgicas</div>`+s; if(o) h+=`<div class="sub2" style="margin:8px 0 2px">Maiores minas de ferro</div>`+o;
  return h+`<div class="sub2" style="margin-top:6px">Global Energy Monitor (CC BY 4.0), unidades em operação. Dados de hoje; não entram na projeção.</div>`; }
function extraBlock(iso){ const c=GEM2.c[iso]||{}; let h=''; if(c.boe) h+=`<div class="risk" style="margin-top:6px"><div><span>Petróleo e gás dos campos rastreados</span><span>${nf(c.boe/365*1000)} mil barris equivalentes por dia</span></div></div>`;
  const f=topRows(GEM2.fld.filter(p=>p[6]),iso,6,v=>nf(v/365*1000)+' mil b/d'), m=topRows(GEM2.min,iso,4,v=>nf(v,1)+' Mt',3);
  if(f) h+=`<div class="sub2" style="margin:8px 0 2px">Maiores campos de petróleo e gás</div>`+f; if(m) h+=`<div class="sub2" style="margin:8px 0 2px">Maiores minas de carvão</div>`+m; return h; }
// ---------------- energia: bloco da ficha
function capRegBlock(r){ const cr=CAPR[r.id]; if(!cr) return ''; const ks=Object.keys(FUEL).filter(k=>cr[k]).sort((a,b)=>cr[b]-cr[a]), tot=ks.reduce((s,k)=>s+cr[k],0), gw=v=> v>=1000? nf(v/1000, v<10000?1:0)+' GW' : nf(v)+' MW';
  return `<div class="sub2" style="margin:0 0 4px;color:#8fe6dc">Em ${r.name}: usinas em operação (${gw(tot)})</div><div style="display:flex;height:16px;border-radius:5px;overflow:hidden;margin-bottom:6px">${ks.map(k=>`<i title="${FUEL[k][0]}" style="width:${cr[k]/tot*100}%;background:${FUEL[k][1]}"></i>`).join('')}</div><div style="display:flex;flex-wrap:wrap;gap:3px 12px;font-size:12.5px;color:var(--ink2);margin-bottom:4px">${ks.filter(k=>cr[k]/tot>=.01).map(k=>`<span><b style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${FUEL[k][1]};margin-right:5px"></b>${FUEL[k][0]} <b style="color:var(--ink)">${nf(cr[k]/tot*100)}%</b> · ${gw(cr[k])}</span>`).join('')}</div><div class="sub2" style="margin:0 0 8px">É capacidade instalada, não energia gerada: solar e eólica geram menos por megawatt que hídrica ou nuclear. Global Energy Monitor.</div><div class="sub2" style="margin:0 0 4px;color:#8fe6dc">No país</div>`; }
function enerBlock(iso){ const e=ENER.c[iso]; if(!e) return '<p style="font-size:13px;color:var(--ink2)">Sem dado de energia para este país.</p>'; let h='';
  if(e.mix){ const ks=Object.keys(FUEL).filter(k=>e.mix[k]>0).sort((a,b)=>e.mix[b]-e.mix[a]);
    h+=`<div class="sub2" style="margin:0 0 4px">Matriz elétrica em ${e.y}</div><div style="display:flex;height:16px;border-radius:5px;overflow:hidden;margin-bottom:6px">${ks.map(k=>`<i title="${FUEL[k][0]} ${nf(e.mix[k],1)}%" style="width:${e.mix[k]}%;background:${FUEL[k][1]}"></i>`).join('')}</div>`+
      `<div style="display:flex;flex-wrap:wrap;gap:3px 12px;font-size:12.5px;color:var(--ink2);margin-bottom:8px">${ks.filter(k=>e.mix[k]>=.5).map(k=>`<span><b style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${FUEL[k][1]};margin-right:5px"></b>${FUEL[k][0]} <b style="color:var(--ink)">${nf(e.mix[k],e.mix[k]<10?1:0)}%</b></span>`).join('')}</div>`; }
  const rows=[]; if(e.gen!=null) rows.push(['Eletricidade gerada', nf(e.gen, e.gen<10?1:0)+' TWh por ano']); if(e.kwh!=null) rows.push(['Por pessoa', nf(e.kwh)+' kWh por ano']); if(e.ci!=null) rows.push(['Carbono da eletricidade', nf(e.ci)+' gCO₂ por kWh']); if(e.lc!=null) rows.push(['Fontes de baixo carbono', nf(e.lc,1)+'% da geração']);
  if(e.nimp!=null && Math.abs(e.nimp)>=.5) rows.push([e.nimp>0?'Eletricidade importada':'Eletricidade exportada', nf(Math.abs(e.nimp),1)+'% da demanda']);
  const dl={oil:'petróleo',gas:'gás',coal:'carvão'}, dp=Object.entries(e.dep||{}).map(([k,v])=>`${dl[k]} ${v>=0? 'importa '+nf(v)+'%' : 'exporta '+nf(-v)+'%'}`); if(dp.length) rows.push([`Dependência por combustível (${e.dy})`, dp.join(' · ')]);
  const pr=Object.entries(e.prod||{}).filter(([k,v])=>v>=1).map(([k,v])=>`${dl[k]} ${nf(v)} TWh`); if(pr.length) rows.push(['Produção própria', pr.join(' · ')]);
  if(e.epc!=null) rows.push([`Energia total por pessoa (${e.epy})`, nf(e.epc)+' kWh por ano']);
  h+=`<div class="risk">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>`;
  if(e.hist&&e.hist.length>3) h+=`<div class="sub2" style="margin:8px 0 2px">Fontes de baixo carbono na geração, desde ${e.hist[0][0]}</div>`+chart({W:308,H:84,L:30, x:[e.hist[0][0], e.hist[e.hist.length-1][0]], xt:[2000,2010,2020].filter(v=>v>=e.hist[0][0]), zero:true, fmt:v=>nf(v)+'%', series:[{pts:e.hist, col:'#6fd6c4', w:2}]});
  if(st.mode==='extra') h+=extraBlock(iso);
  const cp=GEM.cap[iso]; if(cp){ const gw=v=> v>=1000? nf(v/1000, v<10000?1:0)+' GW' : v>0? nf(v)+' MW' : '—', ks=Object.keys(FUEL).filter(k=>cp[k]).sort((a,b)=>cp[b][0]-cp[a][0]), tot=[0,1,2].map(i=>ks.reduce((s,k)=>s+cp[k][i],0));
    h+=`<div class="sub2" style="margin:8px 0 3px">Capacidade instalada das usinas</div><div style="display:grid;grid-template-columns:1fr auto auto auto;gap:2px 10px;font-size:12.5px;color:var(--ink2);font-variant-numeric:tabular-nums"><span></span><i style="font-style:normal;color:var(--mute)">operando</i><i style="font-style:normal;color:var(--mute)">em obra</i><i style="font-style:normal;color:var(--mute)">planejada</i>${ks.map(k=>`<span><b style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${FUEL[k][1]};margin-right:5px"></b>${FUEL[k][0]}</span><b style="color:var(--ink);text-align:right">${gw(cp[k][0])}</b><span style="text-align:right">${gw(cp[k][1])}</span><span style="text-align:right">${gw(cp[k][2])}</span>`).join('')}<span><b style="color:var(--ink)">Total</b></span><b style="color:var(--ink);text-align:right">${gw(tot[0])}</b><b style="color:var(--ink);text-align:right">${gw(tot[1])}</b><b style="color:var(--ink);text-align:right">${gw(tot[2])}</b></div><div class="sub2" style="margin-top:3px">Planejada = anunciada ou em pré-construção; parte não sai do papel.</div>`; }
  const lc=GEM.lngc[iso]; if(lc){ const f=(v,l)=> v[0]||v[1]? `${l} ${nf(v[0],1)} Mt por ano${v[1]? ` (+${nf(v[1],1)} em obra)`:''}` : ''; const s=[f(lc.imp,'importação'), f(lc.exp,'exportação')].filter(Boolean).join(' · '); if(s) h+=`<div class="risk" style="margin-top:6px"><div><span>Terminais de GNL</span><span>${s}</span></div></div>`; }
  const ps=PLANTS.filter(p=>p[5]===iso).slice(0,5); if(ps.length) h+=`<div class="sub2" style="margin:8px 0 2px">Maiores usinas</div>`+ps.map(p=>`<div class="evli" style="cursor:default"><span class="y" style="width:auto;color:${FUEL[p[3]][1]}">${nf(p[2])} MW</span><p>${p[4]} · ${FUEL[p[3]][0].toLowerCase()}${p[7]?' · em construção':''}</p></div>`).join('');
  return h+`<div class="sub2" style="margin-top:6px">Usinas, dutos e GNL: Global Energy Monitor (CC BY 4.0). Petróleo, gás e carvão: Energy Institute. Dados de hoje; não entram na projeção.</div>`; }
const SCINFO = {}; function openScn(){}
document.addEventListener('click', e=>{ const p=e.target.closest&&e.target.closest('.tpgo2'); if(p){ const o=TR.ports[+p.dataset.i]; if(st.mode!=='mar') setMode('mar'); selectTp('portpts', o); deckgl.setProps({initialViewState:{...vs, longitude:o[0], latitude:o[1], zoom:Math.max(vs.zoom,5), transitionDuration:700}}); } });
const refOf = () => 'base', viewSc = () => 'base', scLab = () => '', difable = () => false, GOOD = {pib:1,cresc:1,classe:1,estab:1,democ:1,energia:1,vida:1,divida:-1,dep:-1,clima:-1};
function difOf(){ return null; } function difColor(){ return null; } function difTip(){ return null; } function difLegend(){ return ''; } function dvCtl(){ return ''; } function dvBar(){} function setDv(){} function whatifDv(){} function dvRefresh(){} function refBlock(){ return ''; } function chanBlock(){ return ''; } function openChg(){}
function EVS(){ return []; }
// ---------------- cartas de evento
function openCard(e, focus){
  const box=document.getElementById('cards');
  [...box.children].filter(c=>c.dataset.t===e.title).forEach(c=>c.remove());
  while(box.children.length>=2) box.firstElementChild.remove();
  const [c1,c2]=EV_COL[e.kind];
  const d=document.createElement('div'); d.className='card'; d.dataset.t=e.title;
  d.innerHTML=`<div class="art" style="background:radial-gradient(circle at 80% 20%,${c2},${c1} 70%)"><svg viewBox="0 0 64 64">${EV_IC[e.kind]}</svg><h5>${e.title}</h5></div>
    <div class="body"><div class="meta"><span>${e.year} · ${R[e.region].name}</span><span>${e.shock?'Cisne negro ativado':e.gen?'Resultado da projeção':'Hipótese · probabilidade '+e.prob+'%'}</span></div>
    ${e.prob?`<div class="prob"><i style="width:${e.prob}%"></i></div>`:'<div style="height:6px"></div>'}<p>${e.text}</p><ul>${e.fx.map(x=>`<li>${x}</li>`).join('')}</ul>
    <div class="acts"><button class="btn">Ver no mapa</button><button class="btn ghost">Fechar</button></div></div>`;
  d.querySelector('.btn').onclick=()=>{ flyTo(e.region); select(e.region); };
  d.querySelector('.ghost').onclick=()=>d.remove();
  box.appendChild(d);
  if(!focus) setTimeout(()=>d.isConnected && d.remove(), 14000);
}
function flyTo(id){
  const r=R[id];
  vs={...vs, longitude:r.lng, latitude:r.lat, zoom:Math.max(vs.zoom,3.2)};
  deckgl.setProps({initialViewState:{...vs, transitionDuration:1300, transitionInterpolator: st.view==='globo'? new LinearInterpolator(['longitude','latitude','zoom']) : new FlyToInterpolator()}});
}

// ---------------- painel da região
function select(id){ st.sel=id; st.city=null; st.tp=null; document.getElementById('region').classList.toggle('open',!!id); render(); panel(); if(st.rank) rank(); }
function selectCity(name){ st.tp=null; st.city=name; st.sel=null; document.getElementById('region').classList.add('open'); render(); panel(); }
const CLS = [['Pobres (menos de US$ 8,30/dia)','#b9472e'],['Baixa (até US$ 25)','#e0a04f'],['Classe média (até US$ 120)','#8fcf7a'],['Alta (acima de US$ 120)','#5fa8d6']];
function clsBlock(id){
  const s=SIM[st.scen].regions[id], [i,f]=stepPos(st.year); const c=s.cls[i].map((v,k)=>f? v+(s.cls[i+1][k]-v)*f : v);
  return `<h4>Classes sociais · ${st.year}</h4><div class="clsbar">${c.map((v,k)=>`<i style="width:${v}%;background:${CLS[k][1]}" title="${CLS[k][0]}: ${nf(v,1)}%"></i>`).join('')}</div>
   <div class="clsleg">${c.map((v,k)=>`<span><i style="background:${CLS[k][1]}"></i>${CLS[k][0]}: <b style="color:var(--ink)">${nf(v,1)}%</b></span>`).join('')}</div>
   <div style="color:var(--mute);font-size:11.5px;margin-top:5px">Renda por pessoa por dia, em dólares PPP. Modelo ajustado ao Gini${R[id].giniEst?' (estimado)':''} e à pobreza de 2025.</div>`;
}
const CMP_ROWS = [['pib','PIB per capita'],['pop','População (var. desde 2025)'],['classe','Classe média'],['ia','Empregos deslocados (IA)'],['ajuda','Precisa de ajuda'],['estab','Estabilidade'],['custo','Custo de vida (SP=100)'],['divida','Dívida pública'],['idade','65 anos ou mais'],['dep','Dependência'],['energia','Eletricidade limpa']];
function cmpBlock(id){
  if(!st.cmp || st.cmp===id) return '';
  const f=(m,v)=>v==null?'—':MODE(m).fmt(v);
  return `<h4>Comparação · ${st.year}</h4><div class="cmp"><span></span><b>${R[id].name}</b><em>${R[st.cmp].name}</em>${CMP_ROWS.map(([m,l])=>`<span>${l}</span><b>${f(m,val(id,m))}</b><em>${f(m,val(st.cmp,m))}</em>`).join('')}</div>
   <div style="margin-top:6px"><button class="lnk" id="cmpoff">Encerrar comparação</button></div>`;
}
function cityPanel(){
  const el=document.getElementById('region'), c=DATA.cities.find(x=>x.name===st.city), r=R[c.region];
  const S0=SIM[st.scen].regions[c.region], pr=ENGINE.PROFILES[st.profile], rc=REFC();
  const now=cityAt(c), base=cityAt(c, st.scen, 2025), mx=Math.max(...ENGINE.COMPS.map(([k])=>Math.max(now[k],base[k])));
  const d=now.total/base.total-1, dias=st.unit==='dias', day=now.income/21.7, show=v=> dias? nf(v/day,1)+' dias' : money(v);
  const W=308,H=80,Pd=6, SC=SCEN.filter(s=>SIM[s.k]), ser=SC.map(s=>STEPS.map(y=>cityAt(c,s.k,y).pct));
  const all=ser.flat().concat([0]), lo=Math.min(...all)-4, hi=Math.max(...all)+4, X=i=>Pd+i*(W-2*Pd)/NI, Y=v=>H-Pd-(v-lo)/(hi-lo)*(H-2*Pd);
  const sp=`<svg class="spark" style="height:80px" viewBox="0 0 ${W} ${H}"><line x1="${Pd}" x2="${W-Pd}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(246,217,143,.35)" stroke-dasharray="3 3"/>${ser.map((q,k)=>`<path d="${q.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+','+Y(v).toFixed(1)).join('')}" fill="none" stroke="${SC[k].col}" stroke-width="${SC[k].k===st.scen?2.4:1.2}" stroke-opacity="${SC[k].k===st.scen?1:.55}"/>`).join('')}<circle cx="${Pd+(st.year-2025)/SPAN*(W-2*Pd)}" cy="${Y(now.pct)}" r="4" fill="#f6d98f" stroke="#3a2a0e" stroke-width="1.5"/></svg><div class="sleg">${SC.map(s=>`<span><i style="background:${s.col}"></i>${s.label}</span>`).join('')}<span style="color:var(--mute)">% da renda que sobra, 2025–${END}</span></div>`;
  const way = st.fixa? 'Cesta idêntica em todas as cidades: carro próprio, creche e saúde particulares, mesmas horas de ajuda em casa.' : `Jeito local de viver este padrão: ${c.ctx.transit?'transporte público no dia a dia':'carro próprio'}; ${c.ctx.pub?'creche e saúde em boa parte públicas':'creche e saúde particulares'}; ajuda em casa limitada pelo que a renda local paga.`;
  const ref= rc && rc!==c ? cityAt(rc) : null, eq= ref? ref.income*now.total/ref.total : null;
  const opts=DATA.cities.slice().sort((a,b)=>a.name.localeCompare(b.name,'pt')).map(x=>`<option value="${x.key}" ${x.key===st.ref?'selected':''}>${x.name}${R[x.region].iso!==R[c.region].iso?' · '+(DATA.names[R[x.region].iso]||''):''}</option>`).join('');
  el.innerHTML=`<div class="rh"><div><h2>${c.name}</h2><div class="sub">${r.name}${r.sub?' · '+(DATA.names[r.iso]||''):''}</div></div><button class="x" title="Fechar">✕</button></div>
   ${costControls()}
   <div style="color:var(--mute);font-size:12px;line-height:1.4;margin:8px 0 4px">${pr.desc}</div>
   <div style="color:var(--ink2);font-size:12px;line-height:1.4;margin:0 0 10px">${way}</div>
   <div class="kv" style="margin:0 0 6px"><div><small>Renda líquida</small><b>${money(now.income)}</b></div><div><small>Custo do padrão</small><b>${money(now.total)}</b></div><div><small>${now.sobra>=0?'Sobra':'Falta'} por mês</small><b style="color:${now.sobra>=0?'#8fd6a0':'#ff8a7a'}">${money(Math.abs(now.sobra))}</b></div></div>
   <div class="big"><strong style="color:${now.pct>=0?'#8fd6a0':'#ff8a7a'}">${now.pct>=0?'sobra':'falta'} ${nf(Math.abs(now.pct))}%</strong><em>da renda</em></div>
   <span style="color:var(--mute);font-size:12.5px">Por mês, a preços de novembro de 2026${pr.tier?'':' · renda igual ao custo deste padrão em '+(rc?rc.name:'referência')}.</span>
   <h4>Para onde vai a renda</h4>
   ${ENGINE.COMPS.filter(([k])=>base[k]>0).map(([k,l])=>`<div class="comp"><span>${l}</span><div class="bar"><i style="width:${now[k]/mx*100}%"></i></div><b>${show(now[k])}</b></div>`).join('')}
   <div style="color:var(--mute);font-size:11.5px;margin:-2px 0 4px">${dias?'Um dia de trabalho = renda do mês ÷ 21,7. O padrão inteiro custa '+nf(now.total/day,1)+' dias por mês.':''}</div>
   <h4>O mesmo padrão em outra cidade</h4>
   <select id="refSel" style="width:100%;background:rgba(0,0,0,.35);color:var(--ink);border:1px solid var(--line2);border-radius:8px;padding:6px 8px;font:inherit;font-size:13.5px;margin-bottom:6px">${opts}</select>
   <div style="color:var(--ink2);font-size:13.5px;line-height:1.5">${ref? `Em <b>${rc.name}</b>, a mesma situação tem renda de <b>${money(ref.income)}</b>, custo de <b>${money(ref.total)}</b> e ${ref.pct>=0?'sobra':'falta'} de <b>${nf(Math.abs(ref.pct))}%</b>.<br>Para viver em ${c.name} com a mesma folga de ${rc.name}, a renda teria de ser <b>${money(eq)}</b>${pr.tier?`; o mercado local paga <b>${money(now.income)}</b> a quem está nessa posição (${now.income>=eq?'acima':'abaixo'} do necessário em ${nf(Math.abs(now.income/eq-1)*100)}%)`:''}.` : 'Esta é a cidade de referência. Escolha outra na lista para comparar.'}</div>
   <div class="grid" style="margin-top:10px">
    <div class="kpi"><small>Salário líquido médio local</small><b>${money(now.wage)}</b><span style="color:var(--mute)">por mês</span></div>
    <div class="kpi"><small>Aluguel deste padrão</small><b>${nf(now.moradia/day,1)} dias</b><span style="color:var(--mute)">de trabalho por mês</span></div>
    <div class="kpi"><small>Comprar 90 m² no centro</small><b>${nf(now.buyYears,1)} anos</b><span style="color:var(--mute)">de dois salários médios</span></div>
    ${c.hot!=null?`<div class="kpi"><small>Mês mais quente</small><b>${nf(c.hot,1)} °C</b><span style="color:var(--mute)">máxima média, 1970–2000</span></div>`:''}
    <div class="kpi" data-r="${c.region}"><small>Região</small><b style="font-size:14px">${r.name}</b><span style="color:var(--gold)">ver ficha →</span></div>
   </div>
   <div class="warn">${c.idx?'Preços derivados dos índices do Numbeo para esta cidade (custo de vida, aluguel, mercado, restaurantes e poder de compra), aplicados aos preços de Nova York; nas cidades em que dá para conferir, o erro típico é de 10%. ':`Preços: Numbeo, nov/2026 (colaborativo; ${c.n||'?'} contribuidores nos últimos 12 meses). `}A cesta do perfil é uma hipótese de consumo com preços reais de aluguel, mercado, restaurante, carro, combustível, creche, faxina e contas; o plano de saúde não tem preço no Numbeo e é estimado a partir do salário local.  Renda: salário médio líquido do Numbeo multiplicado pela posição na distribuição de renda do país (World Inequality Database; mediana pelo Gini); o topo é renda antes do imposto, com desconto aproximado pela arrecadação do país. O “jeito local” (carro ou transporte público, creche e saúde públicas ou particulares) é julgamento deste projeto por país.</div>`;
  el.querySelector('.x').onclick=()=>select(null);
  costBind(el);
  el.querySelector('#refSel').onchange=e=>{ st.ref=e.target.value; setProfile(st.profile); };
  el.querySelector('.kpi[data-r]').onclick=()=>select(c.region);
}
function spark(){ return ''; } function narrative(){ return ''; } function bandOf(){ return null; } function bandTxt(){ return ''; }
function badge(cat, k){ const [l,c]=CATS[cat][k]; return `<span class="badge"><b style="background:${c}"></b>${l}</span>`; }
function panel(){}
const EST_LAB = {pib:'PIB', precos:'nível de preços', pop:'população', estab:'governança', pobreza:'pobreza', crescimento:'crescimento recente', regiao:'população e renda da região', vocacao:'composição setorial da região', setores:'composição setorial'};
function govLine(r){
  const g=GOV[r.iso]; if(!g) return '';
  const reg=val(r.id,'regime'), d=val(r.id,'democ');
  return `<div class="govl"><b>${g.txt}</b>${reg? ' · '+CATS.regime[reg][0]+(d!=null?` (democracia ${nf(d)} de 100)`:''):''}</div>`;
}
const NATIONAL = new Set(['extra','indus','dutos','matriz','carbel','depen','kwh','logist','mar','aereo','trilho','cabos','regime','democ','sistema','bloco','divida','idade','mediana','fec','vida','migr','energia','tec','parceiro','produto','conc','conflito','agua']);
const tagL = (r,k) => !r.sub? '' : `<span class="tagp">${NATIONAL.has(k)&&uniform(r.iso)? 'país' : 'região'}</span>`;
function countryBlock(r){ const d=demoAt(r.iso, st.year), mr=MAINREG[r.iso]||r, rows=[];
  if(d) rows.push(['População do país', cf(d.tot)], ['Idade mediana', nf(d.med,1)+' anos'], ['Filhos por mulher', nf(d.tfr,2)], ['Expectativa de vida', nf(d.e0,1)+' anos'], ['65 anos ou mais', nf(d.old,1)+'%']);
  const dv=val(mr.id,'divida'); if(dv!=null) rows.push(['Dívida pública', nf(dv)+'% do PIB']);
  const mg=val(mr.id,'migr'); if(mg!=null) rows.push(['Saldo migratório', (mg>0?'+':'')+nf(mg,1)+' por mil hab.']);
  return rows.length? `<div class="risk" style="margin-top:6px">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>` : ''; }
// bloco específico do que está aberto no mapa
function focusBlock(r){ const k=st.mode, m=MODE(k), id=r.id, g=GOV[r.iso]||{}, P=PROD[r.iso], M=MIGD[r.iso], nm=x=>DATA.names[x]||x; let h='';
  const bars=(arr,col,f)=>arr.map(([l,v])=>`<div class="hb" style="grid-template-columns:120px 1fr 52px"><span>${l}</span><div class="tr"><i style="width:${Math.max(2,v/arr[0][1]*100)}%;background:${col}"></i></div><b>${f(v)}</b></div>`).join('');
  if(k==='ia') h=iaBlock(r);
  else if(k==='bloco' && ALINH.c[r.iso]) h=alinhBlock(r.iso);
  else if(['regime','democ','sistema','estab','bloco'].includes(k) && g.poly!=null) h=[['poly','Democracia eleitoral'],['lib','Democracia liberal'],['civ','Liberdades civis'],['rule','Estado de direito'],['corr','Corrupção (mais = pior)']].filter(([x])=>g[x]!=null).map(([x,l])=>`<div class="ib"><span>${l}</span><div class="tr"><i style="width:${g[x]*100}%;background:#7fb0d0"></i></div><b>${nf(g[x],2)}</b></div>`).join('')+`<div class="sub2" style="margin-top:4px">V-Dem ${g.ano}, de 0 a 1.</div>`;
  else if(k==='migr' && M) h=`<div class="sub2" style="margin:0 0 2px">De onde vem quem chegou</div>${M.de&&M.de.length? bars(M.de.slice(0,4).map(([c,v])=>[nm(c),v]),'#5fd0c5',cf):''}<div class="sub2" style="margin:6px 0 2px">Para onde foi quem saiu</div>${M.para&&M.para.length? bars(M.para.slice(0,4).map(([c,v])=>[nm(c),v]),'#ff9650',cf):''}`;
  else if(['produto','conc','parceiro','dep','econ'].includes(k) && P) h=`<div class="sub2" style="margin:0 0 2px">Exportações de bens por grupo (${P.y})</div>`+bars(P.x.slice(0,5).map(([c,v])=>[CATS.produto[c][0],v]),'#d1a443',v=>nf(v*100,1)+'%')+((DATA.trade||{})[r.iso]? `<div class="sub2" style="margin:6px 0 2px">Principais destinos</div><p style="font-size:13px;color:var(--ink2)">${DATA.trade[r.iso].p.slice(0,5).map(([c,w])=>`${nm(c)} <b style="color:var(--ink)">${nf(w*100)}%</b>`).join(' · ')}</p>`:'');
  else if(['pop','idade','mediana','fec','vida','ajuda'].includes(k)) h=countryBlock(r);
  else if(['conflito','sismo','ciclone','agua','clima'].includes(k)) h=riskBlock(r);
  else if(['energia','matriz','carbel','depen','dutos','extra','kwh'].includes(k)) h=(r.sub? capRegBlock(r) : '')+enerBlock(r.iso);
  else if(k==='indus') h=indusBlock(r.iso);
  else if(['logist','mar','carga','aereo','trilho','cabos'].includes(k)) h=(r.sub? transpReg(r) : '')+transpBlock(r.iso);
  else if(k==='divida'){ const d=(CTRY[r.iso]||{}).fis; h= d&&d.debt? `<div class="risk" style="border:0;padding:0;margin:0">${d.debt.map((x,q)=>`<div><span>${2025+q}${q? ' · projeção do FMI':''}</span><span>${nf(x,1)}% do PIB</span></div>`).join('')}</div>${d.pb!=null? `<div class="sub2" style="margin-top:4px">Resultado primário médio de 2029 a 2031 (FMI): ${nf(d.pb,1)}% do PIB${d.rev!=null? ' · receita do governo: '+nf(d.rev,1)+'% do PIB':''}.</div>`:''}` : ''; }
  else if(k==='custo'){ const cs=DATA.cities.filter(c=>c.region===id).sort((a,b)=>cityAt(b).pct-cityAt(a).pct).slice(0,6); h= cs.length? cs.map(c=>{ const o=cityAt(c); return `<div class="evli" onclick="selectCity('${c.name.replace(/'/g,"\'")}')"><span class="y" style="width:auto;color:${o.pct>=0?'#8fd6a0':'#ff8a7a'}">${o.pct>=0?'+':'−'}${nf(Math.abs(o.pct))}%</span><p>${c.name} · renda ${money(o.income)} · custo ${money(o.total)}</p></div>`; }).join('') : '<p style="font-size:13px;color:var(--mute)">Sem cidade com preços nesta região: valor estimado pela renda.</p>'; }
  else if(k==='classe') h=clsBlock(id);
  else if(['ia','tec'].includes(k)) h=`<p style="font-size:13px;color:var(--ink2);line-height:1.45">${r.expoPct}% dos empregos atuais têm tarefas expostas à IA. Adoção em ${st.year}: <b style="color:var(--ink)">${nf(val(id,'tec'))}%</b> do potencial. Deslocados: <b style="color:var(--ink)">${nf(val(id,'ia'),1)}%</b> dos empregos.</p>`;
  const lv= !r.sub? '' : `<span class="tagp">${['custo','classe'].includes(k)? 'região' : ['sismo','ciclone','clima'].includes(k)? 'região e país' : 'país'}</span>`;
  return h? `<div class="focus"><small>Em foco · ${m.label} ${lv}</small>${h}</div>` : ''; }
function govBlock(r){
  const S=SIM[st.scen], pol=(S.policy||{})[r.iso]; if(!pol) return '';
  const i=Math.min(NI,Math.floor((st.year-2025)/5)), p=pol[i], y=(S.polY||{})[r.iso]||{}, out=[];
  if(p[0]>0) out.push(`renda básica cobre <b>${p[0]}%</b> dos deslocados pela IA${y.ubi&&y.ubi<=st.year?` (ganha escala em ${y.ubi})`:''}`);
  if(p[1]<97) out.push(`entrada de migrantes reduzida a <b>${p[1]}%</b> do ritmo previsto`);
  if(p[1]>103) out.push(`entrada de migrantes ampliada para <b>${p[1]}%</b> do ritmo previsto`);
  if(p[2]>0) out.push(`tarifas de proteção em <b>${p[2]}%</b> da intensidade máxima`);
  if(!out.length) return '';
  return `<div class="gov"><small>Reação do governo até ${STEPS[i]}</small>${out.join(' · ')}.</div>`;
}
function obsBlock(r){
  const o = DATA.obs[r.iso]; if(!o) return '';
  let reg='';
  if(r.reg){ const q=r.reg, rr=[`<span>PIB per capita (PPP)</span><b>US$ ${nf(q.pc)}</b>`,`<span>População</span><b>${nf(q.pop/1e6,1)} mi</b>`];
    if(q.agr!=null) rr.push(`<span>Agropecuária (% do valor adicionado)</span><b>${nf(q.agr,1)}%</b>`); if(q.ind!=null) rr.push(`<span>Indústria, mineração e energia</span><b>${nf(q.ind,1)}%</b>`); if(q.tec!=null) rr.push(`<span>Informação e serviços profissionais</span><b>${nf(q.tec,1)}%</b>`);
    reg=`<h4>Dados da região</h4><div class="obs">${rr.join('')}</div><div style="color:var(--mute);font-size:11.5px;margin-top:6px">OCDE, Regional Database (${q.y}), a partir dos institutos nacionais.</div>`; }
  const S5=SIM[st.scen].regions[r.id], cl=r.clim; let ex='';
  if(cl){ const h0=S5.heat[0], h=val(r.id,'heat'); const cr=[`<span>Máxima média do mês mais quente (2025)</span><b>${nf(h0,1)} °C</b>`];
    cr.push(`<span>Chuva anual (1970–2000)</span><b>${nf(cl.prec)} mm</b>`);
    if(o.water!=null) cr.push(`<span>Estresse hídrico (retirada ÷ água disponível)</span><b>${nf(o.water)}%</b>`); if(o.undern!=null) cr.push(`<span>Subnutrição</span><b>${nf(o.undern,1)}%</b>`);
    if(o.vuln!=null) cr.push(`<span>Vulnerabilidade climática (ND-GAIN, 0–1)</span><b>${nf(o.vuln,2)}</b>`); if(o.ready!=null) cr.push(`<span>Prontidão para adaptação (ND-GAIN, 0–1)</span><b>${nf(o.ready,2)}</b>`);
    ex+=`<h4>Clima e recursos</h4><div class="obs">${cr.join('')}</div><div style="color:var(--mute);font-size:11.5px;margin-top:6px">Temperatura e chuva: média da área da região (WorldClim). Água, subnutrição e ND-GAIN são do país.</div>`; }
  if(o.tr){ const q=o.tr; ex+=`<h4>Para quem vende${r.sub?' · '+(DATA.names[r.iso]||''):''}</h4><div class="obs"><span>China</span><b>${nf(q.chn,1)}%</b><span>Estados Unidos</span><b>${nf(q.usa,1)}%</b><span>União Europeia</span><b>${nf(q.eu,1)}%</b><span>Três maiores destinos</span><b>${q.top.map(x=>(DATA.names[x[0]]||x[0])+' '+nf(x[1])+'%').join(', ')}</b></div><div style="color:var(--mute);font-size:11.5px;margin-top:6px">Exportações de bens, ${q.y}. Banco Mundial (WITS).</div>`; }
  reg+=ex;
  const rows = [];
  const add = (l,v,u='%') => { if(v!=null) rows.push(`<span>${l}</span><b>${typeof v==='number'? nf(v, v%1?1:0)+u : v}</b>`); };
  if(o.agr!=null && o.ind!=null && o.srv!=null) rows.push(`<span>PIB: agro / indústria / serviços</span><b>${nf(o.agr)} / ${nf(o.ind)} / ${nf(o.srv)}%</b>`);
  add('Rendas de recursos naturais (% do PIB)', o.rent); add('Remessas recebidas (% do PIB)', o.remit); add('Turismo internacional (% do PIB)', o.tour);
  if(o.xtop) rows.push(`<span>Principal grupo exportado</span><b>${o.xtop[0]} (${o.xtop[1]}%)</b>`);
  add('Dívida pública (% do PIB, FMI 2025)', o.debt); add('Dívida projetada para 2031 (FMI)', o.debt31); add('Inflação (FMI 2025)', o.infl); add('Crescimento per capita 2026–31 (FMI)', o.g2631, '% a.a.');
  if(o.rev!=null) add('Receita do governo (% do PIB, FMI)', o.rev); if(o.pb!=null) add('Resultado primário 2029–31 (% do PIB, FMI)', o.pb);
  add('Desemprego', o.unemp); add('Gini', o.gini, ''); add('Pobreza (abaixo de US$ 8,30 por dia)', o.pov);
  add('Energia de fontes fósseis (% do consumo)', o.fossil); add('Solar e eólica (% da eletricidade)', o.solarwind);
  add('Gasto militar (% do PIB)', o.mil); add('Filhos por mulher', o.tfr, ''); add('Expectativa de vida', o.life, ' anos');
  if(o.regime) rows.push(`<span>Regime político (V-Dem)</span><b>${o.regime}</b>`);
  if(!rows.length) return reg;
  return reg+`<h4>Dados observados${r.sub?' · '+(DATA.names[r.iso]||''):''}</h4><div class="obs">${rows.join('')}</div><div style="color:var(--mute);font-size:11.5px;margin-top:6px">Banco Mundial, último ano disponível; dívida, inflação e projeção: FMI (WEO); energia: Our World in Data; regime: V-Dem 2025.</div>`;
}
// ---------------- painel de estatísticas por país: pirâmide etária, governo, séries históricas e projeções
const CREG = {}; DATA.regions.forEach(r=>(CREG[r.iso]=CREG[r.iso]||[]).push(r));
const sumA = a => a.reduce((s,v)=>s+v,0);
function cSer(iso, key, sc){ const rs=CREG[iso]||[], S=SIM[sc].regions;
  return STEPS.map((_,i)=>{ let p=0,s=0; for(const r of rs){ const o=S[r.id], w=o.pop[i], v=key==='pop'? 1 : o[key][i]; if(v==null) return null; p+=w; s+=v*w; } return !p? null : key==='pop'? p : s/p; }); }
function cCls(iso, sc){ const rs=CREG[iso]||[], S=SIM[sc].regions; return STEPS.map((_,i)=>{ const c=[0,0,0,0]; let p=0; for(const r of rs){ const o=S[r.id], w=o.pop[i]; p+=w; o.cls[i].forEach((v,k)=>c[k]+=v*w); } return c.map(v=>v/p); }); }
const cf = (v,d=1) => { const a=Math.abs(v); return a>=1e9? nf(v/1e9,d)+' bi' : a>=1e6? nf(v/1e6,d)+' mi' : a>=1e4? nf(v/1e3,0)+' mil' : a>=100? nf(v,0) : nf(v,d); };
function chart(o){
  const W=o.W||340, H=o.H||150, L=o.L||40, Rm=10, T=8, B=18;
  const all=o.series.flatMap(s=>s.pts.map(p=>p[1])).concat(o.band? o.band.lo.concat(o.band.hi).map(p=>p[1]) : []).filter(v=>v!=null&&isFinite(v));
  if(!all.length) return '<div class="nodata">Sem dado para este país.</div>';
  let lo=o.y?o.y[0]:Math.min(...all), hi=o.y?o.y[1]:Math.max(...all); if(!o.y){ const pd=(hi-lo)*.08||Math.abs(hi)*.1||1; lo= o.zero? Math.min(0,lo) : lo-pd; hi+=pd; }
  const X=x=>L+(x-o.x[0])/(o.x[1]-o.x[0])*(W-L-Rm), Y=v=>H-B-(v-lo)/(hi-lo)*(H-T-B), fmt=o.fmt||(v=>cf(v));
  let g=`<svg viewBox="0 0 ${W} ${H}" class="ch">`;
  for(let k=0;k<=3;k++){ const v=lo+(hi-lo)*k/3, y=Y(v).toFixed(1); g+=`<line x1="${L}" x2="${W-Rm}" y1="${y}" y2="${y}" class="gl"/><text x="${L-5}" y="${+y+3}" class="ax" text-anchor="end">${fmt(v)}</text>`; }
  (o.xt||[o.x[0],o.x[1]]).forEach(x=>g+=`<text x="${X(x).toFixed(1)}" y="${H-4}" class="ax" text-anchor="middle">${x}</text>`);
  (o.hl||[]).forEach(v=>{ if(v>lo&&v<hi) g+=`<line x1="${L}" x2="${W-Rm}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(246,217,143,.3)" stroke-dasharray="2 4"/>`; });
  if(o.split && o.split>o.x[0] && o.split<o.x[1]) g+=`<line x1="${X(o.split)}" x2="${X(o.split)}" y1="${T}" y2="${H-B}" class="sp"/>`;
  if(o.band){ const up=o.band.hi.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(Math.min(hi,p[1])).toFixed(1)).join(''), dn=o.band.lo.slice().reverse().map(p=>'L'+X(p[0]).toFixed(1)+','+Y(Math.max(lo,p[1])).toFixed(1)).join(''); g+=`<path d="${up}${dn}Z" fill="${o.band.col}" fill-opacity=".13"/>`; }
  for(const s of o.series){ let d='', pen=false; for(const [x,v] of s.pts){ if(v==null||!isFinite(v)){ pen=false; continue; } d+=(pen?'L':'M')+X(x).toFixed(1)+','+Y(Math.max(lo,Math.min(hi,v))).toFixed(1); pen=true; }
    if(d) g+=`<path d="${d}" fill="none" stroke="${s.col}" stroke-width="${s.w||1.8}" stroke-opacity="${s.op||1}" ${s.dash?`stroke-dasharray="${s.dash}"`:''} stroke-linejoin="round"/>`; }
  if(o.now!=null && o.now>=o.x[0] && o.now<=o.x[1]) g+=`<line x1="${X(o.now)}" x2="${X(o.now)}" y1="${T}" y2="${H-B}" class="now"/>`;
  return g+'</svg>';
}
const lgd = items => `<div class="lg">${items.map(([c,l,d])=>`<span><i style="background:${d?`repeating-linear-gradient(90deg,${c} 0 4px,transparent 4px 7px)`:c}"></i>${l}</span>`).join('')}</div>`;
const AGE_LAB = ['0–4','5–9','10–14','15–19','20–24','25–29','30–34','35–39','40–44','45–49','50–54','55–59','60–64','65–69','70–74','75–79','80–84','85–89','90–94','95–99','100+'];
function demoAt(iso, y){ const d=DEMO[iso]; if(!d||!d.pm) return null; y=Math.max(2025,Math.min(END,y)); const p=(y-2025)/5, i=Math.min(NI-1,Math.floor(p)), f=p-i, mix=a=>a[i].map((v,k)=>v+(a[i+1][k]-v)*f), one=a=>a[i]+(a[i+1]-a[i])*f;
  const m=mix(d.pm), w=mix(d.pf), tot=sumA(m)+sumA(w), g=(a,b)=>(sumA(m.slice(a,b))+sumA(w.slice(a,b)))/tot*100;
  return {m, w, tot:tot*1000, young:g(0,3), work:g(3,13), old:g(13,21), med:one(d.med), tfr:one(d.tfr), e0:one(d.e0)}; }
function pyramid(iso, y, pct, cmp){
  const d=DEMO[iso], a=demoAt(iso,y); if(!a) return '<div class="nodata">Sem pirâmide da ONU para este país.</div>';
  const W=340, H=318, mid=W/2, gap=19, bw=W/2-gap-8, rh=(H-22)/21, tot=a.tot/1000;
  const nz=(arr,t)=>pct? arr.map(v=>v/t*100) : arr, m=nz(a.m,tot), w=nz(a.w,tot), t0=sumA(d.pm[0])+sumA(d.pf[0]), m0=nz(d.pm[0],t0), w0=nz(d.pf[0],t0);
  let mx=pct? 0 : Math.max(...d.pm.flat(), ...d.pf.flat()); const c2=cmp&&demoAt(cmp,y); let cm, cw;
  if(pct){ mx=Math.max(...d.pm.map((r,i)=>{ const tt=sumA(r)+sumA(d.pf[i]); return Math.max(...r, ...d.pf[i])/tt*100; })); if(c2){ cm=c2.m.map(v=>v/(c2.tot/1000)*100); cw=c2.w.map(v=>v/(c2.tot/1000)*100); mx=Math.max(mx, ...cm, ...cw); } }
  const yy=k=>H-20-(k+1)*rh, col=k=>k<3? ['#6fae9a','#8fc8b4'] : k<13? ['#5b84b1','#c47a8e'] : ['#d1a443','#e3c06a'];
  let g=`<svg viewBox="0 0 ${W} ${H}" class="ch">`;
  for(let k=0;k<21;k++){ const lm=m[k]/mx*bw, lw=w[k]/mx*bw, c=col(k);
    g+=`<rect x="${(mid-gap-lm).toFixed(1)}" y="${yy(k).toFixed(1)}" width="${lm.toFixed(1)}" height="${(rh-1.5).toFixed(1)}" rx="1.5" fill="${k<3?c[0]:k<13?'#5b84b1':c[0]}"><title>Homens ${AGE_LAB[k]}: ${pct? nf(m[k],2)+'%' : cf(a.m[k]*1000)}</title></rect>`;
    g+=`<rect x="${mid+gap}" y="${yy(k).toFixed(1)}" width="${lw.toFixed(1)}" height="${(rh-1.5).toFixed(1)}" rx="1.5" fill="${k<3?c[1]:k<13?'#c47a8e':c[1]}"><title>Mulheres ${AGE_LAB[k]}: ${pct? nf(w[k],2)+'%' : cf(a.w[k]*1000)}</title></rect>`;
    if(k%2===0) g+=`<text x="${mid}" y="${(yy(k)+rh*.72).toFixed(1)}" class="ax" text-anchor="middle">${AGE_LAB[k]}</text>`; }
  const outline=(arr,sgn,colr,dash)=>{ let p=''; for(let k=0;k<21;k++){ const x=mid+sgn*(gap+arr[k]/mx*bw); p+=(k?'L':'M')+x.toFixed(1)+','+(yy(k)+rh-1.5).toFixed(1)+'L'+x.toFixed(1)+','+yy(k).toFixed(1); } return `<path d="${p}" fill="none" stroke="${colr}" stroke-width="1.3" ${dash?'stroke-dasharray="3 2"':''}/>`; };
  if(y>2025) g+=outline(m0,-1,'#f6d98f',true)+outline(w0,1,'#f6d98f',true);
  if(cm) g+=outline(cm,-1,'#5fd0c5')+outline(cw,1,'#5fd0c5');
  g+=`<text x="${mid-gap-4}" y="11" class="ax" text-anchor="end">Homens</text><text x="${mid+gap+4}" y="11" class="ax">Mulheres</text>`;
  g+=`<text x="8" y="${H-4}" class="ax">${pct? nf(mx,1)+'%' : cf(mx*1000)}</text><text x="${W-8}" y="${H-4}" class="ax" text-anchor="end">${pct? nf(mx,1)+'%' : cf(mx*1000)}</text><text x="${mid}" y="${H-4}" class="ax" text-anchor="middle">0</text>`;
  return g+'</svg>'+lgd([['#8fc8b4','0–14 anos'],['#5b84b1','15–64 (homens)'],['#c47a8e','15–64 (mulheres)'],['#d1a443','65 ou mais']].concat(y>2025?[['#f6d98f','2025',1]]:[]).concat(cm?[['#5fd0c5',DATA.names[cmp]||cmp]]:[]));
}
const SS = {iso:null, cmp:'', ind:'pib_pc', pct:false, y:2025};
let WMED = {};
function worldMed(k){ if(WMED[k]) return WMED[k]; const out=HIST.years.map((_,i)=>{ const v=[]; for(const c in HIST.c){ const a=HIST.c[c][k]; if(a&&a[i]!=null) v.push(a[i]); } v.sort((a,b)=>a-b); return v.length>=30? v[v.length>>1] : null; }); return WMED[k]=out; }
function lastOf(a){ if(!a) return null; for(let i=a.length-1;i>=0;i--) if(a[i]!=null) return [a[i], HIST.years[i]]; return null; }
function openStats(iso){ if(!iso){ iso = st.sel? R[st.sel].iso : 'BRA'; } SS.y=Math.round(Math.max(2025,Math.min(END,st.year))/5)*5; SS.iso=iso; document.getElementById('stats').classList.add('open'); statsRender();
  const gn=(GROUPS.find(g=>g[1].includes(st.mode))||[''])[0], want= st.mode==='migr'? 'Migração' : ['classe','gini','pobreza'].includes(st.mode)? 'Renda, pobreza' : ['dep','econ'].includes(st.mode)? 'Estrutura' : ({'Economia':'Renda por pessoa','Economia global':'Comércio exterior','População':'Pirâmide','Sociedade':'Renda, pobreza','Política':'Governo','Comércio':'Comércio exterior','Riscos':'Riscos e conflitos','Transportes':'Transportes'})[gn]||'Governo';
  const card=[...document.querySelectorAll('#stCards .sc')].find(c=>c.querySelector('h4').textContent.startsWith(want)); if(card){ document.getElementById('statsBox').scrollTop=Math.max(0, card.offsetTop-90); card.style.borderColor='rgba(227,183,90,.7)'; } }
function statsRender(){
  const box=document.getElementById('statsBox'), iso=SS.iso, g=GOV[iso]||{};
  const names=Object.keys(CREG).filter(k=>DATA.names[k]).sort((a,b)=>DATA.names[a].localeCompare(DATA.names[b],'pt')), opt=(sel,none)=>(none?'<option value="">ninguém</option>':'')+names.map(k=>`<option value="${k}" ${k===sel?'selected':''}>${DATA.names[k]}</option>`).join('');
  box.innerHTML=`<div id="stHead"><h2>${DATA.names[iso]||iso}<small>${g.txt||''}</small></h2>
    <label>País<select id="stIso">${opt(iso)}</select></label><label>Comparar com<select id="stCmp">${opt(SS.cmp,true)}</select></label>
    <div id="stYr" title="Ano da pirâmide etária (ONU)"><small style="color:var(--mute);font-size:11.5px">pirâmide</small><b id="stY">${SS.y}</b><input type="range" id="stR" min="2025" max="${END}" step="5" value="${SS.y}"></div>
    <button class="x" id="stX" title="Fechar">✕</button></div><div id="stCards"></div><div class="sc" style="margin-top:12px"><h4>Indicadores observados · 1960 a 2025</h4><div class="sub2">Banco Mundial (WDI). Clique numa linha para ver a série inteira, comparada com a mediana mundial. A posição no ranking vai do maior para o menor valor.</div><div id="stDet"></div><div id="stTab" class="stt" style="overflow-x:auto"></div></div>`;
  box.querySelector('#stX').onclick=()=>document.getElementById('stats').classList.remove('open');
  box.querySelector('#stIso').onchange=e=>{ SS.iso=e.target.value; statsRender(); };
  box.querySelector('#stCmp').onchange=e=>{ SS.cmp=e.target.value; statsRender(); };
  box.querySelector('#stR').oninput=e=>{ SS.y=+e.target.value; statsCards(); };
  statsCards(); statsTable();
}
function statsCards(){}
function statsTable(){
  const el=document.getElementById('stTab'); if(!el) return; const iso=SS.iso, cmp=SS.cmp, H=HIST.c[iso]||{}, Hc=HIST.c[cmp]||{}, I=HIST.ind, GR=['Economia','Trabalho e renda','Saúde e população','Educação e tecnologia','Estado e segurança','Comércio e energia','Ambiente'];
  const fmtI=(k,v)=>{ const m=I[k]; return (m.unit==='US$'?'US$ ':'')+(Math.abs(v)>=1e4? cf(v,0) : nf(v,m.dec))+(m.unit==='%'?'%':''); };
  const sp=a=>{ const v=a.filter(x=>x!=null); if(v.length<2) return ''; const lo=Math.min(...v), hi=Math.max(...v), n=a.length; let d='', pen=false; a.forEach((x,i)=>{ if(x==null){ pen=false; return; } d+=(pen?'L':'M')+(i/(n-1)*108+1).toFixed(1)+','+(20-(x-lo)/((hi-lo)||1)*18).toFixed(1); pen=true; }); return `<svg viewBox="0 0 110 22"><path d="${d}" fill="none" stroke="#e3b75a" stroke-width="1.4"/></svg>`; };
  let h=`<table><tr><th>Indicador</th><th class="n">Valor</th><th>Ano</th><th>Posição no mundo</th><th>1960–2025</th>${cmp?`<th class="n">${DATA.names[cmp]}</th>`:''}<th>Unidade</th></tr>`;
  for(const gname of GR){ const ks=Object.keys(I).filter(k=>I[k].grupo===gname && H[k]); if(!ks.length) continue; h+=`<tr class="g"><td colspan="${cmp?7:6}">${gname}</td></tr>`;
    for(const k of ks){ const l=lastOf(H[k]), rk=(HIST.rank[k]||{})[iso], lc=lastOf(Hc[k]);
      h+=`<tr class="r${k===SS.ind?' on':''}" data-k="${k}"><td>${I[k].label}</td><td class="n"><b>${l?fmtI(k,l[0]):'—'}</b></td><td>${l?l[1]:''}</td><td>${rk? rk[2]+'º de '+rk[3] : ''}</td><td>${sp(H[k])}</td>${cmp?`<td class="n">${lc?fmtI(k,lc[0]):'—'}</td>`:''}<td style="color:var(--mute)">${I[k].unit}</td></tr>`; } }
  el.innerHTML=h+'</table>'; el.querySelectorAll('tr.r').forEach(r=>r.onclick=()=>{ SS.ind=r.dataset.k; statsTable(); });
  const k=H[SS.ind]? SS.ind : Object.keys(I).find(x=>H[x]), det=document.getElementById('stDet'); if(!k){ det.innerHTML='<div class="nodata">Sem séries do Banco Mundial para este território.</div>'; return; }
  const ser=a=>(a||[]).map((v,i)=>[HIST.years[i],v]);
  det.innerHTML=`<div class="sub2" style="color:var(--ink);font-size:14px;margin-bottom:4px"><b>${I[k].label}</b> · ${I[k].unit} · código ${I[k].code}</div>`+chart({W:1100,H:200,L:54, x:[HY0,2025], xt:[1960,1970,1980,1990,2000,2010,2020], fmt:v=>Math.abs(v)>=1e4? cf(v,0) : nf(v,I[k].dec), series:[{pts:ser(worldMed(k)), col:'#8d8370', w:1.4, dash:'3 3'},{pts:ser(H[k]), col:'#f6d98f', w:2.4}].concat(cmp&&Hc[k]?[{pts:ser(Hc[k]), col:'#5fd0c5', w:1.8}]:[])})+lgd([['#f6d98f',DATA.names[iso]||iso],['#8d8370','Mediana mundial',1]].concat(cmp&&Hc[k]?[['#5fd0c5',DATA.names[cmp]]]:[]));
}
document.getElementById('statsBtn').onclick=()=>openStats();
document.getElementById('stats').addEventListener('click', e=>{ if(e.target.id==='stats') e.currentTarget.classList.remove('open'); });
const NUM_MODES = MODES.filter(m=>m.type!=='cat').map(m=>m.k);
function howItWorks(){ return ''; }
function glossary(){ return `<h4>O que é cada indicador</h4><div class="gloss">${MODES.filter(m=>IDX[m.k]).map(m=>`<p><b>${m.title}.</b> ${IDX[m.k].d} <span style="color:var(--mute)">${IDX[m.k].f||''}</span></p>`).join('')}</div>`; }
document.getElementById('aboutBtn').onclick=()=>{ aboutPanel(); document.getElementById('about').classList.add('open'); };
document.getElementById('about').onclick=e=>{ if(e.target.id==='about') e.target.classList.remove('open'); };
// ---------------- ranking de potências
// ---------------- ranking do modo aberto: países ou regiões, maiores ou menores, com movimento desde 2025
const RK = {unit:'c', ord:'top', q:'', pot:false};
// rolagem por arrasto para caneta (e mouse): alguns navegadores não rolam painéis com a caneta
function penScroll(el){ if(el._ps) return; el._ps=true; let y0=null, s0=0, moved=false; const box=document.getElementById('rankBox');
  el.addEventListener('pointerdown', e=>{ if(e.pointerType==='touch') return; y0=e.clientY; s0=el.scrollTop; moved=false; });
  window.addEventListener('pointermove', e=>{ if(y0==null) return; const d=(e.clientY-y0)/FZ; if(Math.abs(d)>6){ moved=true; box._drag=true; } if(moved) el.scrollTop=s0-d; });
  window.addEventListener('pointerup', ()=>{ y0=null; setTimeout(()=>{ box._drag=false; },60); }); }
const POPMIN = 3e5; function rkMin(mode){ return (typeof RKABS==='function' && RKABS(mode))? 0 : POPMIN; }   // v0.52: mapas de total não cortam países pequenos
function cval(iso, mode, sc=st.scen, y=st.year){ const rs=CREG[iso]||[]; if(rs.length===1) return val(rs[0].id, mode, sc, y); let p=0, s=0; for(const r of rs){ const v=val(r.id, mode, sc, y), w=val(r.id,'popabs',sc,y); if(v==null||typeof v!=='number') return v; p+=w; s+=v*w; } return p? s/p : null; }
function cpop(iso, sc=st.scen, y=st.year){ let p=0; for(const r of (CREG[iso]||[])) p+=val(r.id,'popabs',sc,y)||0; return p; }
function rankList(mode, unit, sc=st.scen, y=st.year){
  const out=[]; if(unit==='c'){ for(const iso in CREG){ if(!DATA.names[iso] || cpop(iso,sc,2025)<rkMin(mode)) continue; const v=cval(iso,mode,sc,y); if(v!=null&&isFinite(v)) out.push({k:iso, name:DATA.names[iso], v, id:(MAINREG[iso]||CREG[iso][0]).id}); } }
  else for(const r of DATA.regions){ if((val(r.id,'popabs',sc,2025)||0)<rkMin(mode)) continue; const v=val(r.id,mode,sc,y); if(v!=null&&isFinite(v)) out.push({k:r.id, name:r.name, sub:r.sub?DATA.names[r.iso]:'', v, id:r.id}); }
  return out.sort((a,b)=>b.v-a.v); }
const RKC = {};
const UNI = {};
function uniform(iso){ const rs=CREG[iso]; if(!rs||rs.length<2) return false; const k=[st.mode,st.scen,SIMV].join('|'); if(UNI._k!==k){ for(const x in UNI) delete UNI[x]; UNI._k=k; }
  if(UNI[iso]==null){ const ys=[2025,2050,END]; UNI[iso]=ys.every(y=>{ const a=val(rs[0].id,st.mode,st.scen,y); return rs.every(r=>{ const b=val(r.id,st.mode,st.scen,y); return b===a || (typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<1e-9); }); }); }
  return UNI[iso]; }
function rankPos(key, mode, unit, sc=st.scen, y=st.year){ const ck=[mode,unit,sc,y,SIMV].join('|'); if(!RKC[ck]){ const l=rankList(mode,unit,sc,y), m={}; l.forEach((x,i)=>m[x.k]=i+1); RKC[ck]={m, n:l.length}; } return [RKC[ck].m[key], RKC[ck].n]; }
function posLine(r){ const m=MODE(st.mode); if(m.type==='cat') return ''; const sub=CREG[r.iso].length>1 && !uniform(r.iso), unit=sub?'r':'c', key=sub?r.id:r.iso, [p,n]=rankPos(key,m.k,unit); if(!p) return '';
  const fx=FIXED.has(m.k), more= fx||!(TLR[m.k]&&TLR[m.k][1]>=2100)? '' : [2050,2100].filter(y=>y!==st.year).map(y=>{ const [q]=rankPos(key,m.k,unit,st.scen,y); return q? ` · ${y}: <b>${q}º</b>`:''; }).join('');
  return `<div class="pos">Posição${fx?'':' em '+st.year}: <b>${p}º</b> de ${n} ${sub?'regiões':'países'}${more} <span style="color:var(--mute)">(do maior para o menor)</span></div>`; }
function rank(){
  const el=document.getElementById('rankBox'); el.classList.toggle('open',st.rank); if(!st.rank) return;
  const anyReg=Object.keys(CREG).some(c=>CREG[c].length>1&&!uniform(c)); if(!anyReg) RK.unit='c';
  const m=MODE(st.mode), [i]=stepPos(st.year), selK= st.sel? (RK.unit==='c'? R[st.sel].iso : st.sel) : null;
  const tabs=(items,cur,name)=>`<div class="rkt">${items.map(([k,l])=>`<button data-${name}="${k}" class="${String(k)===String(cur)?'on':''}">${l}</button>`).join('')}</div>`;
  let h=`<h4 style="margin-top:0">Ranking · ${RK.pot?'Maiores economias':m.label} · ${RK.pot?2025:tlLabel()}</h4>`+tabs([[false,'Modo do mapa'],[true,'Maiores economias (PIB total)']],RK.pot,'pot');
  const INF={mar:[['portos','Portos'],['garg','Gargalos']], logist:[['portos','Portos'],['aeros','Aeroportos']], aereo:[['aeros','Aeroportos']]}[st.mode];
  if(!RK.pot && INF){ if(RK.inf && !INF.some(x=>x[0]===RK.inf)) RK.inf=INF[0][0]; h+=tabs([['','Países']].concat(INF), RK.inf||'', 'inf'); }
  if(!RK.pot && INF && RK.inf){ const rows= RK.inf==='portos'? TR.ports.slice(0,150).map((p,k)=>[k+1, p[2], DATA.names[p[3]]||'', cf(p[4]), 'portpts', p, p[4]]) : RK.inf==='garg'? TR.chk.slice().sort((a,b)=>b[3]-a[3]).map((p,k)=>[k+1, p[2], p[4]!=null? (p[4]>0?'+':'')+nf(p[4])+'% vs 2019–22':'', nf(p[3])+'/dia', 'chkpts', p, p[3]]) : TR.air.slice(0,150).map((p,k)=>[k+1, (p[4]||p[3])+' ('+p[2]+')', DATA.names[p[5]]||'', p[6]? nf(p[6],1)+' mi' : (p[7]||0)+' dest.', 'airpts', p, p[6]||0]);
    const mx=Math.max(...rows.map(r=>r[6]))||1;
    h+=`<div style="color:var(--mute);font-size:12px;margin:0 0 6px">${RK.inf==='portos'?'Escalas de navios por ano (FMI PortWatch).':RK.inf==='garg'?'Navios por dia, últimos 12 meses.':'Passageiros por ano (a ficha de cada aeroporto mostra a fonte e o ano).'} Toque para ver no mapa.</div><div id="rkList">`+rows.map((r,k)=>`<div class="rk" data-tp="${k}"><span class="n">${r[0]}</span><div>${r[1]} <small style="color:var(--mute)">${r[2]}</small><div class="bar" style="width:${r[6]/mx*100}%"></div></div><span class="v">${r[3]}</span><span class="m"></span></div>`).join('')+'</div>';
    el.innerHTML=h; const nl=document.getElementById('rkList'); penScroll(nl);
    el.querySelectorAll('[data-pot]').forEach(b=>b.onclick=()=>{ RK.pot=b.dataset.pot==='true'; rank(); });
    el.querySelectorAll('[data-inf]').forEach(b=>b.onclick=()=>{ RK.inf=b.dataset.inf; rank(); });
    el.querySelectorAll('[data-tp]').forEach(b=>b.onclick=()=>{ if(el._drag) return; const r=rows[+b.dataset.tp]; selectTp(r[4], r[5]); deckgl.setProps({initialViewState:{...vs, longitude:r[5][0], latitude:r[5][1], zoom:Math.max(vs.zoom,3.6), transitionDuration:700}}); });
    return; }
  if(RK.pot){ const cur=SIM.base.rank[0], first=cur.map(x=>x[0]), max=cur[0][1];
    h+=`<div style="color:var(--mute);font-size:12px;margin:-2px 0 8px">PIB total em paridade de poder de compra, 2025 (US$ trilhões). Banco Mundial e FMI.</div>`+cur.slice(0,12).map(([iso,v],k)=>{ const p0=first.indexOf(iso); const mv = p0<0?'<span class="up">novo</span>': p0>k?`<span class="up">▲${p0-k}</span>`: p0<k?`<span class="down">▼${k-p0}</span>`:'<span style="color:var(--mute)">=</span>';
      return `<div class="rk${iso===(st.sel&&R[st.sel].iso)?' sel':''}" data-id="${(MAINREG[iso]||{}).id||''}"><span class="n">${k+1}</span><div>${DATA.names[iso]||iso}<div class="bar" style="width:${v/max*100}%"></div></div><span class="v">${nf(v,1)}</span><span class="m">${mv}</span></div>`; }).join('');
  } else if(m.type==='cat'){ const cnt={}, pp={}; for(const iso in CREG){ if(!DATA.names[iso]) continue; const v=val((MAINREG[iso]||CREG[iso][0]).id, m.k); if(v==null) continue; cnt[v]=(cnt[v]||0)+1; pp[v]=(pp[v]||0)+cpop(iso); } const tot=Object.values(pp).reduce((a,b)=>a+b,0)||1;
    h+=`<div style="color:var(--mute);font-size:12px;margin:-2px 0 8px">Este modo é uma classificação: contagem de países e parcela da população mundial em cada categoria.</div>`+Object.entries(CATS[m.k]).filter(([k])=>cnt[k]).sort((a,b)=>cnt[b[0]]-cnt[a[0]]).map(([k,[l,c]])=>`<div class="rkc"><i style="background:${c}"></i><span>${l}<br><small style="color:var(--mute)">${nf(pp[k]/tot*100)}% da população</small></span><b>${cnt[k]}</b></div>`).join('');
  } else { const list=rankList(m.k,RK.unit), l0=rankList(m.k,RK.unit,st.scen,RK0()), p0={}; l0.forEach((x,k)=>p0[x.k]=k); const n=list.length, fx=FIXED.has(m.k);
    const q=RK.q.trim().toLowerCase(); let rows=list.map((x,k)=>({...x,pos:k}));
    rows = q? rows.filter(x=>x.name.toLowerCase().includes(q)||(x.sub||'').toLowerCase().includes(q)) : RK.ord==='top'? rows : rows.slice().reverse();   // lista inteira, com rolagem
    const mx=Math.max(...list.map(x=>Math.abs(x.v)))||1;
    h+=(anyReg? tabs([['c','Países'],['r','Regiões']],RK.unit,'unit') : '')+tabs([['top','Maiores'],['bot','Menores']],RK.ord,'ord')+`<input id="rkQ" placeholder="${'Buscar país ou região'}" value="${RK.q.replace(/"/g,'')}">`+
     `<div style="color:var(--mute);font-size:12px;margin:0 0 6px">${m.title}${m.unit?' · '+m.unit:''}. ${fx?'Foto: um valor por lugar, sem série no tempo.':'Setas: posições ganhas ou perdidas desde '+RK0()+'.'}</div>`+
     '<div id="rkList">'+rows.map(x=>{ const d=p0[x.k]==null? null : p0[x.k]-x.pos, mv= fx||st.year===RK0()? '' : d==null? '' : d>0? `<span class="up">▲${d}</span>` : d<0? `<span class="down">▼${-d}</span>` : '<span style="color:var(--mute)">=</span>';
       return `${x.extra?'<div style="border-top:1px dashed var(--line2);margin:4px 0"></div>':''}<div class="rk${x.k===selK?' sel':''}" data-id="${x.id}"><span class="n">${x.pos+1}</span><div>${x.name}${x.sub?` <small style="color:var(--mute)">${x.sub}</small>`:''}<div class="bar" style="width:${Math.abs(x.v)/mx*100}%"></div></div><span class="v">${m.fmt(x.v).replace(' ao ano','').replace(' por mil','‰').replace(' anos','')}</span><span class="m">${mv}</span></div>`; }).join('')+'</div>'+
     `<div style="color:var(--mute);font-size:11.5px;margin-top:6px">${n} ${RK.unit==='c'?'países':'regiões'} com dado e mais de 300 mil habitantes.${RK.unit==='c' && !TBASE[st.mode]?' Países divididos em regiões entram pela média ponderada pela população.':''}</div>`; }
  const keep=(document.getElementById('rkList')||{}).scrollTop||0, same=el.dataset.key===[st.mode,RK.unit,RK.ord,RK.pot].join('|'); el.dataset.key=[st.mode,RK.unit,RK.ord,RK.pot].join('|');
  el.innerHTML=h; const nl=document.getElementById('rkList'); if(nl){ if(same) nl.scrollTop=keep; penScroll(nl); }
  el.querySelectorAll('[data-pot]').forEach(b=>b.onclick=()=>{ RK.pot=b.dataset.pot==='true'; rank(); });
  el.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{ RK.unit=b.dataset.unit; rank(); });
  el.querySelectorAll('[data-inf]').forEach(b=>b.onclick=()=>{ RK.inf=b.dataset.inf; rank(); });
  el.querySelectorAll('[data-ord]').forEach(b=>b.onclick=()=>{ RK.ord=b.dataset.ord; rank(); });
  el.querySelectorAll('.rk').forEach(b=>b.onclick=()=>{ if(el._drag) return; const id=b.dataset.id; if(id&&R[id]){ select(id); flyTo(id); } });
  const qi=document.getElementById('rkQ'); if(qi) qi.oninput=()=>{ RK.q=qi.value; rank(); const n=document.getElementById('rkQ'); n.focus(); n.setSelectionRange(n.value.length,n.value.length); };
}

document.fonts && document.fonts.ready.then(()=>recomputeLabels());
setTimeout(recomputeLabels, 300);

const V31 = V31D;

// ======================= v0.31: classes de dado, Turismo, Povos e cultura, transportes projetados =======================
const TUR = V31, REL = V31.rel, IconLayer = deck.IconLayer;
st.turF = null; st.whc = false; st.relG = 'chr'; st.divK = 'rel';

// ---------------- classes de dado: observado, projeção oficial, projetado pelo motor
const DCL = {
  obs:  {l:'Observado', c:'#b9c4d6', t:'Dado medido e publicado por uma fonte oficial ou acadêmica. Onde há série, a linha do tempo anda para trás; onde não há, é uma foto com o ano escrito.'},
  ofi:  {l:'Projeção oficial', c:'#6fb6e0', t:'Projeção publicada por um órgão oficial: ONU (população, até 2100), IBGE (estados do Brasil, até 2070) ou FMI (PIB e dívida, até 2031). O Atlas só repete o número publicado.'},
  est:  {l:'Estimativa publicada', c:'#c9a0f0', t:'Estimativa de um estudo ou de um índice publicado por terceiros. Não é dado medido: é o cálculo de quem publicou.'},
  calc: {l:'Cálculo do Atlas', c:'#e3b75a', t:'Índice ou classificação montado pelo Atlas a partir de dados observados, com o método escrito na legenda. Não é projeção: descreve o presente.'},
};
const trY = k => rid => { const c=TR.c[R[rid].iso], v=c&&c[k]; return Array.isArray(v)&&v[1]? String(v[1]) : null; };
const DCM = {};   // preenchido em atlas.js (uma linha por modo)
const dclOf = k => DCM[k]||['obs','2025'];
const dclFoto = (k, rid) => { const d=dclOf(k); if(typeof d[1]==='function'){ const v=rid&&R[rid]? d[1](rid) : null; return v||d[2]; } return d[1]; };
function dclTag(k, rid){ const d=dclOf(k), c=DCL[d[0]], f=dclFoto(k,rid), t=TLR[k];
  let txt = d[0]==='calc'? `cálculo do Atlas · dados de ${f}` : d[0]==='est'? `estimativa publicada · ${f}` : d[0]==='ofi'? (t&&t[2]&&st.year<=t[2]? `observado · ${st.year}` : st.year>2025? `projeção oficial · ${ofiSrc(k)}` : `estimativa oficial de 2025 · ${ofiSrc(k)}`) : (t? `observado · ${st.year}` : `observado · ${f}`);
  return `<span class="dtag" style="--dc:${c.c}"><i></i>${txt}</span>`; }
function tlLock(){}

// ---------------- Turismo: projeção das chegadas
const TTYPE = [['hist','Histórico e cultural','#c98b4a','M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M3 10l9-6 9 6z'],
  ['relig','Religioso e peregrinação','#b58ae0','M12 2.5l.9 1.9 2.1.3-1.5 1.4.4 2L12 7.2l-1.9.9.4-2L9 4.7l2.1-.3zM5 21v-7a7 7 0 0114 0v7M3 21h18'],
  ['praia','Praia','#42c3d6','M12 21V10M3 10a9 9 0 0118 0zM7 21h10'],
  ['natur','Natureza e parques','#5fbf6b','M2.5 20l6.5-11 4 6.5 2.2-3.2L21.5 20z'],
  ['safari','Vida selvagem','#b9a13c','M12 12.5c-3 0-5 2.6-5 5 0 1.6 1.6 2.2 5 2.2s5-.6 5-2.2c0-2.4-2-5-5-5zM4.6 9.6a1.5 2 0 103 0 1.5 2 0 10-3 0M8.6 5.8a1.5 2 0 103 0 1.5 2 0 10-3 0M12.4 5.8a1.5 2 0 103 0 1.5 2 0 10-3 0M16.4 9.6a1.5 2 0 103 0 1.5 2 0 10-3 0'],
  ['avent','Aventura e mergulho','#e8743a','M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z'],
  ['neve','Neve e montanha','#9fd3f5','M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2'],
  ['cidade','Cidade e lifestyle','#f0c44f','M4 21V8l6-3v16M10 21V11l10 3v7M3 21h18M7 10v.5M7 14v.5M14 16v.5M17 17v.5'],
  ['gastro','Gastronomia e vinho','#e05a6e','M7 3v8a2 2 0 004 0V3M9 3v18M17 3c-2 2-3 5-3 8h3zM17 11v10'],
  ['bem','Bem-estar e termas','#6fd0b0','M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z'],
  ['parque','Parques temáticos','#f08ac0','M12 4a7 7 0 100 14 7 7 0 000-14zM12 4v14M5 11h14M7 6l10 10M17 6L7 16M9 21.5l3-3.5 3 3.5'],
  ['evento','Eventos e festivais','#ff9f43','M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z'],
  ['cruz','Cruzeiros','#5b8fe8','M3 15l2 5h14l2-5-9-3zM6 14V8h12v6M12 4v4']];
const WHCC = [['Cultural','#d9a066'],['Natural','#6fbf7a'],['Misto','#c9b3ee']];
const TURM = new Set(['tur','turpc','turpib']);
const DEST = TUR.dest.map((d,i)=>({i, lng:d[0], lat:d[1], name:d[2], iso:d[3], t:d[4], sec:d[5], ep:d[6], desc:d[7], rid:d[8], top:d[9]}));
let TATLAS=null;
function turAtlas(){ if(TATLAS) return TATLAS; const S=64, n=TTYPE.length+3, cv=document.createElement('canvas'); cv.width=S*n; cv.height=S; const c=cv.getContext('2d'), map={};
  TTYPE.forEach((t,i)=>{ const x=i*S; c.beginPath(); c.arc(x+32,32,28,0,7); c.fillStyle=t[2]; c.fill(); c.lineWidth=4; c.strokeStyle='rgba(18,13,8,.95)'; c.stroke();
    c.save(); c.translate(x+11,11); c.scale(1.75,1.75); c.lineWidth=2.3; c.lineCap='round'; c.lineJoin='round'; c.strokeStyle='#1a120a'; c.stroke(new Path2D(t[3])); c.restore(); map[t[0]]={x, y:0, width:S, height:S, mask:false}; });
  WHCC.forEach((w,i)=>{ const x=(TTYPE.length+i)*S; c.save(); c.translate(x+32,32); c.rotate(Math.PI/4); c.fillStyle=w[1]; c.fillRect(-17,-17,34,34); c.lineWidth=4; c.strokeStyle='rgba(18,13,8,.95)'; c.strokeRect(-17,-17,34,34); c.restore(); map['w'+i]={x, y:0, width:S, height:S, mask:false}; });
  return TATLAS={cv, map}; }
const turOn = d => !st.turF || st.turF.has(d.t) || d.sec.some(s=>st.turF.has(s));
const turKey = () => (st.turF? [...st.turF].sort().join('.') : 'all');
// listas memorizadas: o mesmo array entre quadros, para o mapa não refazer ícones e letras a cada movimento
const turVis = () => { const near=vs.zoom>=2.5, iso= !near&&st.sel&&R[st.sel]? R[st.sel].iso : ''; return memoize('turvis', [near, iso, turKey()].join('|'), ()=>DEST.filter(d=>turOn(d) && (d.top || near || d.iso===iso))); };
const turLab = () => { const all=vs.zoom>=4.3; return memoize('turlab', [all, turKey()].join('|'), ()=>DEST.filter(d=>turOn(d) && (all || d.top))); };
const whcVis = () => { const far=vs.zoom<2.6; return memoize('whcvis', String(far), ()=> far? TUR.whc.filter(d=>d[4]>0||d[6]) : TUR.whc); };
const TUR_CHARS = [...new Set(DEST.map(d=>d.name).join('')+' ')];
const hav = (a,b,c,d) => { const r=Math.PI/180, x=Math.sin((c-a)*r/2), y=Math.sin((d-b)*r/2), h=x*x+Math.cos(a*r)*Math.cos(c*r)*y*y; return 12742*Math.asin(Math.sqrt(h)); };
const ISO_LL = {}; for(const iso in MAINREG){ const m=MAINREG[iso]; ISO_LL[iso]=[m.lat, m.lng]; }
function turSer(iso){ const a=TUR.arr[iso]; return a&&a[0]? Array(NI+1).fill(Math.max(.001, a[0])) : null; }

// ---------------- Povos e cultura
const RELG = [['chr','Cristãos','#5b84c9'],['mus','Muçulmanos','#c0624a'],['hin','Hindus','#e8853a'],['bud','Budistas','#e2c044'],['jew','Judeus','#4fc4d6'],['folk','Religiões tradicionais','#7d7a3a'],['east','Xintoísmo, taoismo e afins','#e58fb4'],['oth','Outras religiões','#c9b3ee'],['none','Sem religião','#8d96a3'],['unk','Não informado','#565d68']];
const RELB = {cat:'católicos', pro:'protestantes e evangélicos', ort:'ortodoxos', chx:'outros cristãos ou igreja não informada', sun:'sunitas', shi:'xiitas', mux:'ramo não informado'};
const relOf = rid => REL.r[rid] || REL.c[R[rid].iso] || null;
const LFAM = {rom:['Românicas (português, espanhol, francês)','#d9694c'], ger:['Germânicas (inglês, alemão)','#5b84c9'], esl:['Eslavas','#8f6fd1'], ie:['Outras indo-europeias (grego, albanês, armênio, bálticas)','#b9a0e6'], iir:['Indo-iranianas (hindi, persa, bengali)','#e8a03a'],
  afa:['Afro-asiáticas (árabe, hebraico, hauçá)','#3f9d6b'], tur:['Túrquicas','#49b8a8'], sin:['Sino-tibetanas (mandarim, birmanês)','#d6475f'], aus:['Austronésias (malaio, tagalo)','#4fc4d6'], nc:['Nigero-congolesas (suaíli, zulu)','#a8734a'],
  ura:['Urálicas (húngaro, finlandês)','#7fb06a'], jk:['Japonês e coreano','#e58fb4'], tk:['Tai-kadai (tailandês, laosiano)','#e2c044'], aa:['Austro-asiáticas (vietnamita, khmer)','#c98b4a'], cri:['Crioulos e pidgins','#8d96a3'], out:['Outras famílias','#c9bc9f']};
CATS.relig = {cat:['Católicos','#3f6fc0'], pro:['Protestantes e evangélicos','#7fb0e6'], ort:['Cristãos ortodoxos','#7a5fc4'], chx:['Cristãos de várias igrejas','#a9b8e8'], sun:['Muçulmanos sunitas','#b8513a'], shi:['Muçulmanos xiitas','#eaa892'], mux:['Muçulmanos, ramo não informado ou misto','#d07a62'],
  hin:['Hindus','#e8853a'], bud:['Budistas','#e2c044'], jew:['Judeus','#4fc4d6'], folk:['Religiões tradicionais','#7d7a3a'], east:['Xintoísmo, taoismo e afins','#e58fb4'], oth:['Outras religiões','#c9b3ee'], none:['Sem religião','#8d96a3']};
CATS.lingua = LFAM;

Object.assign(IC, {
  tur:'<path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
  turpc:'<circle cx="8" cy="8" r="3"/><path d="M2.5 20c.5-3.5 2.8-5.5 5.5-5.500s5 2 5.5 5.500M17 4v8M13 8h8"/>',
  turpib:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  relig:'<path d="M5 21v-7a7 7 0 0114 0v7M3 21h18M12 3v4M10 5h4"/>',
  religp:'<path d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 3v9l6.5 6.2"/>',
  lingua:'<path d="M4 5h9M8.5 3v2M6 5c.5 4 3 7 7 8.500M11 5c-.5 4-3 7-7 8.500M13 21l4-9 4 9M14.5 18h5"/>',
  divers:'<circle cx="8" cy="9" r="4.5"/><circle cx="16" cy="9" r="4.5"/><circle cx="12" cy="15.5" r="4.5"/>',
});
const relTitle = () => (RELG.find(g=>g[0]===st.relG)||RELG[0])[1];
MODES.push(
  {k:'tur', src:'Chegadas: UN Tourism (via Our World in Data) e Banco Mundial, último ano disponível de cada país, entre 2019 e 2024. Depois: projetado pelo motor por regra deste projeto, sem calibração. Destinos e descrições: seleção editorial deste projeto. Patrimônio Mundial: UNESCO.', label:'Destinos', title:'Chegadas de turistas internacionais', unit:'milhões por ano', desc:'Turistas vindos de fora que passam ao menos uma noite no país, por ano. Os ícones marcam destinos por tipo de turismo: toque para ler sobre o lugar e use os filtros abaixo.', type:'num', log:true, dom:[0.05,120], stops:['#1c2433','#2f4a6b','#3f7f8f','#7fbf8f','#e9d27a','#f6efc4'], fmt:v=> v>=1? nf(v, v<10?1:0)+' milhões' : nf(v*1000)+' mil', tick:v=> v>=1? nf(v) : nf(v,2)},
  {k:'turpc', src:'Chegadas: UN Tourism (via Our World in Data) e Banco Mundial. População: ONU. Depois do ano do dado: projetado pelo motor.', label:'Turistas por habitante', title:'Turistas internacionais por 100 habitantes', unit:'chegadas por 100 habitantes, por ano', desc:'Quantos turistas estrangeiros o país recebe por ano para cada 100 moradores. Mede a pressão do turismo sobre o lugar.', type:'num', log:true, dom:[1,1000], stops:['#1c2433','#3a3f6b','#7a4f8f','#c9607a','#f0a05a','#f6e3a1'], fmt:v=>nf(v, v<10?1:0)+' por 100 hab.', tick:v=>nf(v)},
  {k:'turpib', src:'Banco Mundial: receitas do turismo internacional (inclui passagens pagas a empresas do país) divididas pelo PIB, em 2019, último ano antes da pandemia com cobertura ampla; onde falta, o ano mais recente desde 2015. Em 20 países sem essa série (entre eles Espanha, Reino Unido, China e Canadá), entram só os gastos de viagem, sem passagens.', label:'Peso do turismo', title:'Receitas do turismo internacional', unit:'% do PIB', desc:'Quanto os gastos dos turistas estrangeiros representam na economia do país. Acima de 10%, o país depende do turismo.', type:'num', dom:[0,20], stops:['#1f2a33','#2f5a5f','#4f8f7a','#c9c46a','#e9813a','#a8322b'], fmt:v=>nf(v,1)+'% do PIB', tick:v=>v+'%'},
  {k:'relig', src:'CIA World Factbook (arquivo público, edição de 2026), que reúne censos e pesquisas de anos diferentes; o ano de cada país aparece na ficha. Estados do Brasil: IBGE, Censo 2022, pessoas de 10 anos ou mais. A classificação em grupos é deste projeto.', label:'Religião predominante', title:'Religião com mais adeptos', desc:'O grupo religioso com mais adeptos em cada país. Entre cristãos e muçulmanos, mostra o ramo quando a fonte informa. “Sem religião” reúne ateus, agnósticos e quem não declara religião. A ficha traz a composição completa.', type:'cat'},
  {k:'religp', src:'CIA World Factbook (arquivo público, edição de 2026); Estados do Brasil: IBGE, Censo 2022.', label:'Peso de cada religião', get title(){ return relTitle()+' na população'; }, unit:'% da população', desc:'Parcela da população em cada grande grupo religioso. Escolha o grupo abaixo.', type:'num', dom:[0,100], stops:['#1c2029','#2c3a55','#3f5f8f','#6f93c9','#b9cfee','#f3f6ff'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%'},
  {k:'lingua', src:'CIA World Factbook (arquivo público, edição de 2026): primeira língua citada para cada país, que é a oficial ou a mais falada. Nome em português e família linguística: classificação deste projeto.', label:'Língua principal', title:'Família da língua principal', desc:'A língua oficial ou mais usada em cada país, agrupada por família linguística. A ficha mostra o nome da língua. Países com várias línguas grandes, como a Índia, aparecem só pela primeira.', type:'cat'},
  {k:'divers', src:'Cálculo deste projeto sobre as parcelas do CIA World Factbook (religião e grupos étnicos declarados por cada país): 1 menos a soma dos quadrados das parcelas, × 100. Os países definem grupos étnicos de jeitos diferentes, por isso a comparação entre eles é aproximada.', label:'Diversidade', get title(){ return st.divK==='eth'? 'Diversidade étnica' : 'Diversidade religiosa'; }, unit:'índice 0–100', desc:'Chance, em %, de duas pessoas sorteadas ao acaso no país pertencerem a grupos diferentes. Zero: todos do mesmo grupo. Não é medida de bom ou ruim.', type:'num', dom:[0,90], stops:['#1c2029','#33405f','#4f6f8f','#6fa8a0','#b9d6a0','#f3f0c4'], fmt:v=>nf(v), tick:v=>v},
);
GROUPS.push(['Turismo',['tur','turpc','turpib']], ['Povos e cultura',['relig','religp','lingua','divers']]);
['turpib','relig','religp','lingua','divers'].forEach(k=>FIXED.add(k));
['tur','turpc','turpib','lingua'].forEach(k=>NATIONAL.add(k));
NUM_MODES.push('tur','turpc','turpib','religp','divers');
Object.assign(IDX, {
  tur:{d:'Chegadas de turistas internacionais: visitantes de outros países que passam ao menos uma noite. Uma pessoa que viaja duas vezes conta duas vezes.', c:'Ano de partida: o último publicado para cada país, de 2019 a 2024 (a ficha mostra qual). Depois, o motor multiplica esse número por dois fatores. Demanda: a população de classe média e alta dos outros países, com peso maior para os mais próximos, elevada a 0,85. Atratividade: a estabilidade política do destino (raiz quadrada da variação) e o índice de risco climático (cada ponto a mais tira 0,6%). Há ainda um freio de lotação: quanto mais turistas por morador o país já recebe, menos o número cresce (300 turistas por 100 habitantes cortam o crescimento pela metade). São regras deste projeto, sem calibração histórica.', f:'Acima de 30 milhões: grande potência do turismo. Compare com “Turistas por habitante” para ver onde o turismo pesa mais sobre o lugar.'},
  turpc:{d:'Turistas internacionais por ano para cada 100 moradores.', c:'Chegadas de turistas divididas pela população do país no mesmo ano, × 100.', f:'Acima de 100: o país recebe por ano mais turistas do que tem moradores.'},
  turpib:{d:'Quanto os turistas estrangeiros gastam no país, em relação ao tamanho da economia.', c:'Receitas do turismo internacional divididas pelo PIB, as duas séries do Banco Mundial, em dólares correntes de 2019.', f:'Abaixo de 2%: turismo pesa pouco. Acima de 10%: economia dependente do turismo, sensível a crises, pandemias e desastres.'},
  relig:{d:'O grupo religioso com mais adeptos declarados.', c:'Parcelas do CIA World Factbook agrupadas em dez grupos. Entre cristãos e muçulmanos, mostra o ramo quando ele soma 55% ou mais do grupo; senão, a categoria mista. Onde a fonte não traz percentuais, usa a religião citada primeiro.', f:'É uma foto de adesão declarada, não de prática. Em países como China, Vietnã e Tchéquia, o maior grupo é o dos sem religião.'},
  religp:{d:'A parcela da população em um grande grupo religioso.', c:'Soma das parcelas do CIA World Factbook que pertencem ao grupo escolhido. Estados do Brasil: Censo 2022.', f:'Os anos das fontes variam de país para país; diferenças pequenas entre vizinhos podem ser só de data ou de método.'},
  lingua:{d:'A língua oficial ou de uso geral e a família a que ela pertence.', c:'Primeira língua citada pelo CIA World Factbook, classificada por família linguística.', f:'Línguas da mesma família têm origem comum. Muitos países africanos aparecem como inglês ou francês porque essa é a língua oficial, mesmo sem ser a mais falada em casa.'},
  divers:{d:'Quão misturada é a população em religião ou em grupos étnicos.', c:'Um menos a soma dos quadrados das parcelas de cada grupo, × 100 (índice de fracionamento). Na religião, os ramos cristãos e muçulmanos contam como grupos separados.', f:'Perto de zero: quase todos no mesmo grupo. Acima de 60: nenhum grupo domina. Não mede conflito nem convivência.'},
});

// ---------------- séries dos modos novos
const _rawSeries = rawSeries;
rawSeries = function(rid, mode, sc){
  const r=R[rid], iso=r.iso;
  switch(mode){
    case 'tur': return turSer(iso, sc);
    case 'turpc': { const s=turSer(iso, sc), p=cSer(iso,'pop',sc); return s&&p&&p[0]? s.map((v,i)=>Math.max(.05, v*1e6/p[i]*100)) : null; }
    case 'turpib': { const o=TUR.rcp[iso]; return o? Array(NI+1).fill(o[0]) : null; }
    case 'relig': { const x=relOf(rid); return x&&x.d&&CATS.relig[x.d]? Array(NI+1).fill(x.d) : null; }
    case 'religp': { const x=relOf(rid); if(!x||!x.g) return null; const i=RELG.findIndex(g=>g[0]===st.relG); return Array(NI+1).fill(x.g[i]||0); }
    case 'lingua': { const l=TUR.lang[iso]; return l&&LFAM[l[1]]? Array(NI+1).fill(l[1]) : null; }
    case 'divers': { const x= st.divK==='eth'? TUR.eth[iso] : relOf(rid); return x&&x.dv!=null? Array(NI+1).fill(x.dv) : null; }
  }
  return _rawSeries(rid, mode, sc);
};

// ---------------- camadas do mapa
const _layers = layers;
layers = function(){ const L=_layers(), glob=st.view==='globo', zm=vs.zoom;
  if(TURM.has(st.mode) && IconLayer){ const A=turAtlas(), sel= st.tp&&st.tp.k==='turpts'? st.tp.o.i : -1, vis=turVis(), at=L.findIndex(l=>l.id==='clabels'), add=[];
    if(st.whc) add.push(new IconLayer({id:'whcpts', data: whcVis(), pickable:true, iconAtlas:A.cv, iconMapping:A.map, getIcon:d=>'w'+d[4], getPosition:d=>[d[0],d[1],23000], getSize:d=>(zm>4? 15 : zm>3? 12 : 9)*Math.sqrt(FZ), sizeUnits:'pixels', parameters:{depthTest:glob}, onClick:info=>{ selectTp('whcpts', info.object); return true; }, updateTriggers:{getSize:[zm>4, zm>3, FZ]}}));
    add.push(new IconLayer({id:'turpts', data:vis, pickable:true, iconAtlas:A.cv, iconMapping:A.map, getIcon:d=>TTYPE[d.t][0], getPosition:d=>[d.lng,d.lat,26000], getSize:d=>(d.i===sel? 40 : zm>4? 32 : zm>2.8? 28 : 24)*Math.sqrt(FZ), sizeUnits:'pixels', parameters:{depthTest:glob}, onClick:info=>{ selectTp('turpts', info.object); return true; }, updateTriggers:{getSize:[sel, zm>4, zm>2.8, FZ]}}));
    if(zm>=3.3) add.push(new TextLayer({id:'turlab', data:turLab(), getPosition:d=>[d.lng,d.lat,40000], getText:d=>d.name.replace(/ \(.*\)$/,''), getSize:11.5, sizeScale:1.12*FZ, getColor:[255,244,222,245], fontFamily:'Inter, sans-serif', fontWeight:700, characterSet:TUR_CHARS, getPixelOffset:[0,-21*Math.sqrt(FZ)], outlineWidth:3, outlineColor:[10,12,18,230], fontSettings:{sdf:true}, parameters:{depthTest:glob}}));
    if(at>=0) L.splice(at, 0, ...add); else L.push(...add); }
  return L; };

// ---------------- tooltip
const _tooltip = tooltip;
tooltip = function(info){ const o=info.object, id=info.layer&&info.layer.id;
  if(id==='turpts') return {html:`<b>${o.name}</b><small>${TTYPE[o.t][1]} · ${DATA.names[o.iso]||o.iso}</small><br><small>${o.desc.split('. ')[0].replace(/\.$/,'')}.<br>toque para ler mais</small>`, className:'tt'};
  if(id==='whcpts') return {html:`<b>${o[2]}</b><small>Patrimônio Mundial da UNESCO · ${WHCC[o[4]][0].toLowerCase()} · inscrito em ${o[5]}${o[6]?' · em perigo':''}</small><br><small>${DATA.names[o[3]]||o[3]||''}${o[7]?' e outros países':''} · ${o[8]? 'nome em português: Wikidata' : 'nome oficial em inglês'}</small>`, className:'tt'};
  const tp=_tooltip(info); if(!tp || !tp.html) return tp;
  if(id && (id.startsWith('regions') || id==='globetex') && !(st.dv==='dif' && st.scen!=='base')){ const rid= id==='globetex'? pickGlobe(info) : o.properties.id; if(rid){ let ex='';
      if(st.mode==='lingua'){ const l=TUR.lang[R[rid].iso]; if(l) ex=`<br><small>língua: <b style="color:var(--ink)">${l[0]}</b></small>`; }
      if(TURM.has(st.mode)){ const a=TUR.arr[R[rid].iso]; if(a) ex=`<br><small>dado: ${nf(a[0], a[0]<10?1:0)} mi em ${a[1]}</small>`; }
      tp.html+=ex+'<br>'+dclTag(st.mode, rid); } }
  return tp; };

// ---------------- menu de modos: selo por classe de dado
const _drawModes = drawModes;
drawModes = function(){ _drawModes(); modesEl.querySelectorAll('.mode').forEach(b=>{ const d=dclOf(b.dataset.k), c=DCL[d[0]]; b.insertAdjacentHTML('beforeend', `<i class="dcd dcd-${d[0]}"></i>`); b.title=`${c.l}. ${c.t}`; }); };

// ---------------- legenda
const _legend = legend;
legend = function(){ _legend(); const el=document.getElementById('legend'), m=MODE(st.mode), d=dclOf(m.k), c=DCL[d[0]], h3=el.querySelector('h3'); if(!h3) return;
  const f0=dclFoto(m.k), tr=TLR[m.k], foto = tr? (tr[2]? (tr[1]>tr[2]? `observado até ${tr[2]} · ${ofiSrc(m.k)} depois` : `série de ${tr[0]} a ${tr[1]}`) : `${ofiSrc(m.k)} · ${tr[0]} a ${tr[1]}`) : (/^\d{4}|^nov|^jan/.test(f0)? `foto de ${f0}` : f0);
  h3.insertAdjacentHTML('beforebegin', `<div class="dcl" style="--dc:${c.c}" title="${c.t}"><i class="dcd dcd-${d[0]}"></i><b>${tr&&tr[2]&&tr[1]>tr[2]? 'Observado e projeção oficial' : c.l}</b><span>${foto}</span></div>`);
  const src=el.querySelector('.src'); let x='';
  if(TURM.has(m.k)){ const cnt=TTYPE.map((t,i)=>DEST.filter(d=>d.t===i||d.sec.includes(i)).length);
    x+=`<div style="margin:9px 0 5px;font-size:12.5px;color:var(--ink2)">Tipos de turismo · ${DEST.filter(turOn).length} de ${DEST.length} destinos</div><div class="tchips">${TTYPE.map((t,i)=>`<button data-tt="${i}" class="${!st.turF||st.turF.has(i)?'on':''}" title="${cnt[i]} destinos"><b style="background:${t[2]}"></b>${t[1]}</button>`).join('')}</div>
    <div class="rkt" style="margin:7px 0 0"><button data-ta="1">Todos</button><button data-ta="0">Nenhum</button><button data-whc="1" class="${st.whc?'on':''}">Patrimônio Mundial (UNESCO): ${TUR.whc.length}</button></div>
    ${st.whc? `<div class="cats" style="margin:6px 0 0">${WHCC.map(w=>`<div class="cat"><b style="background:${w[1]};transform:rotate(45deg) scale(.8)"></b>${w[0]}</div>`).join('')}</div>`:''}
    <p style="font-size:12px;color:var(--mute);margin-top:5px">${vs.zoom<2.5? 'De longe aparecem só os destinos mais conhecidos; aproxime o mapa para ver todos. ' : ''}Destinos: seleção editorial do Atlas. A cor do país é o dado do último ano publicado.</p>`; }
  if(m.k==='religp') x+=`<div class="tchips" style="margin-top:8px">${RELG.slice(0,9).map(g=>`<button data-rg="${g[0]}" class="${st.relG===g[0]?'on':''}"><b style="background:${g[2]}"></b>${g[1]}</button>`).join('')}</div>`;
  if(m.k==='divers') x+=`<div class="rkt" style="margin:8px 0 0"><button data-dk="rel" class="${st.divK==='rel'?'on':''}">Religiosa</button><button data-dk="eth" class="${st.divK==='eth'?'on':''}">Étnica</button></div>`;
  if(x){ const ix=el.querySelector('details.idx'); (ix||src||h3).insertAdjacentHTML(ix||src? 'beforebegin' : 'afterend', x); }
  const re=()=>{ SIMV++; delete memo.gtex; legend(); render(); panel(); if(st.rank) rank(); if(window.tlDraw) tlDraw(); }, soft=()=>{ legend(); render(); };
  el.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{ const i=+b.dataset.tt; if(!st.turF) st.turF=new Set(TTYPE.map((_,k)=>k)); st.turF.has(i)? st.turF.delete(i) : st.turF.add(i); if(st.turF.size===TTYPE.length) st.turF=null; soft(); });
  el.querySelectorAll('[data-ta]').forEach(b=>b.onclick=()=>{ st.turF= b.dataset.ta==='1'? null : new Set(); soft(); });
  el.querySelectorAll('[data-whc]').forEach(b=>b.onclick=()=>{ st.whc=!st.whc; soft(); });
  el.querySelectorAll('[data-rg]').forEach(b=>b.onclick=()=>{ st.relG=b.dataset.rg; re(); });
  el.querySelectorAll('[data-dk]').forEach(b=>b.onclick=()=>{ st.divK=b.dataset.dk; re(); });
};

// ---------------- fichas
const flyLL = (lng, lat, z) => deckgl.setProps({initialViewState:{...vs, longitude:lng, latitude:lat, zoom:Math.max(vs.zoom,z), transitionDuration:700}});
const destRow = d => `<div class="tdgo" data-i="${d.i}" style="cursor:pointer"><b style="background:${TTYPE[d.t][2]}"></b><span>${d.name}</span><small>${TTYPE[d.t][1]}</small></div>`;
function turBlock(r){ const iso=r.iso, a=TUR.arr[iso], rc=TUR.rcp[iso], here=DEST.filter(d=> r.sub? d.rid===r.id : d.iso===iso), rest= r.sub? DEST.filter(d=>d.iso===iso && d.rid!==r.id) : [], w=TUR.whc.filter(x=>x[3]===iso); let h='';
  if(a){ const s=turSer(iso, viewSc()), [i,f]=stepPos(st.year), now= s? (f? s[i]+(s[i+1]-s[i])*f : s[i]) : null, p=cSer(iso,'pop',viewSc());
    h+=`<div class="risk"><small>Turismo em ${DATA.names[iso]||iso}${r.sub?' (país inteiro)':''}</small>
      <div class="ib"><span>Chegadas medidas</span><b style="grid-column:2/4;text-align:right">${nf(a[0], a[0]<10?1:0)} mi em ${a[1]}</b></div>
      ${now&&p&&p[i]? `<div class="ib"><span>Por 100 habitantes</span><b style="grid-column:2/4;text-align:right">${nf(now*1e6/p[i]*100, 0)}</b></div>`:''}
      ${rc? `<div class="ib"><span>Receitas (${rc[1]})</span><b style="grid-column:2/4;text-align:right">${nf(rc[0],1)}% do PIB</b></div>`:''}
      <div class="sub2" style="margin-top:4px">Fonte das chegadas: ${a[2]? 'Banco Mundial' : 'UN Tourism, via Our World in Data'}.</div></div>`; }
  else h+=`<p style="font-size:13px;color:var(--ink2)">Sem dado de chegadas de turistas para este país.</p>`;
  if(here.length) h+=`<div class="sub2" style="margin:8px 0 2px">Destinos ${r.sub?'nesta região':'no país'} (${here.length})</div>`+here.map(destRow).join('');
  if(rest.length) h+=`<div class="sub2" style="margin:8px 0 2px">No restante do país (${rest.length})</div>`+rest.slice(0,8).map(destRow).join('');
  if(!here.length && !rest.length) h+=`<div class="sub2" style="margin-top:8px">Nenhum destino da seleção deste projeto fica aqui.</div>`;
  if(w.length) h+=`<div class="sub2" style="margin-top:8px">Patrimônio Mundial da UNESCO no país: ${w.length} sítios (${w.filter(x=>x[4]===0).length} culturais, ${w.filter(x=>x[4]===1).length} naturais, ${w.filter(x=>x[4]===2).length} mistos)${w.some(x=>x[6])? `, ${w.filter(x=>x[6]).length} em perigo`:''}.</div>`;
  return h; }
function cultBlock(r){ const iso=r.iso, x=relOf(r.id), l=TUR.lang[iso], e=TUR.eth[iso], reg=!!REL.r[r.id]; let h='';
  const bars=rows=>rows.map(([lb,v,c])=>`<div class="hb" style="grid-template-columns:150px 1fr 52px"><span>${lb}</span><div class="tr"><i style="width:${Math.max(1,v)}%;background:${c}"></i></div><b>${nf(v,1)}%</b></div>`).join('');
  if(x&&x.g){ const rows=RELG.map((g,i)=>[g[1],x.g[i],g[2]]).filter(q=>q[1]>=0.1).sort((a,b)=>b[1]-a[1]), b=x.b||{}, br=Object.keys(b).filter(k=>b[k]>=0.5).sort((p,q)=>b[q]-b[p]);
    h+=`<div class="sub2" style="margin:0 0 2px">Religião ${reg?'no estado':'no país'} (${x.y||'ano não informado'})</div>`+bars(rows);
    if(br.length) h+=`<p style="font-size:12.500px;color:var(--ink2);margin-top:4px">Ramos: ${br.map(k=>`${RELB[k]} <b style="color:var(--ink)">${nf(b[k],1)}%</b>`).join(' · ')}</p>`;
    if(x.x) h+=`<p style="font-size:12.500px;color:var(--ink2)">Dentro de “outras” e “tradicionais”: espíritas ${nf(x.x.esp,1)}%, umbanda e candomblé ${nf(x.x.umb,1)}%, tradições indígenas ${nf(x.x.ind,1)}%.</p>`;
    if(iso==='RUS') h+=`<p style="font-size:12px;color:var(--mute)">A fonte só conta praticantes (2006); o restante aparece como não informado.</p>`;
    if(x.dv!=null) h+=`<div class="ib" style="margin-top:4px"><span>Diversidade religiosa</span><div class="tr"><i style="width:${x.dv}%;background:#6fa8a0"></i></div><b>${x.dv}</b></div>`; }
  else if(x&&x.d) h+=`<div class="sub2">Religião</div><p style="font-size:13px;color:var(--ink2)">${CATS.relig[x.d][0]}. A fonte não traz percentuais para este país.</p>`;
  else h+=`<p style="font-size:13px;color:var(--ink2)">Sem dado de religião para este país.</p>`;
  if(l) h+=`<div class="sub2" style="margin:8px 0 2px">Língua principal</div><p style="font-size:13.500px;color:var(--ink)"><b>${l[0]}</b>${l[2]? ` <span style="color:var(--ink2)">· ${nf(l[2],l[2]<10?1:0)}% da população, segundo a fonte</span>`:''}<br><span style="color:var(--ink2);font-size:12.500px">${LFAM[l[1]][0]}</span></p>`;
  if(e){ h+=`<div class="sub2" style="margin:8px 0 2px">Grupos étnicos declarados pelo país (${e.y||'ano não informado'})</div>`+bars(e.t.map(([n,v])=>[ETN[n.toLowerCase()]||n,v,'#c9bc9f']))+`<p style="font-size:12px;color:var(--mute);margin-top:3px">Parte dos nomes está em inglês, como na fonte.</p><div class="ib"><span>Diversidade étnica</span><div class="tr"><i style="width:${e.dv}%;background:#6fa8a0"></i></div><b>${e.dv}</b></div>`; }
  return h+`<div class="sub2" style="margin-top:6px">Fonte: CIA World Factbook, edição de 2026${reg?'; religião do estado: IBGE, Censo 2022':''}.</div>`; }
const ETN = {white:'Brancos', black:'Negros', mixed:'Pardos ou mestiços', indigenous:'Indígenas', asian:'Asiáticos', other:'Outros', unspecified:'Não informado', mestizo:'Mestiços', mulatto:'Mulatos', european:'Europeus', african:'Africanos', arab:'Árabes', chinese:'Chineses', indian:'Indianos', amerindian:'Ameríndios', 'non-nationals':'Estrangeiros', 'han chinese':'Chineses han', russian:'Russos', german:'Alemães', turkish:'Turcos', french:'Franceses', italian:'Italianos', polish:'Poloneses', ukrainian:'Ucranianos', japanese:'Japoneses', korean:'Coreanos', kurdish:'Curdos', persian:'Persas', malay:'Malaios', none:'Nenhum', 'other and unspecified':'Outros e não informado', 'two or more races':'Duas ou mais raças', 'black or african american':'Negros ou afro-americanos', 'ethnic minorities':'Minorias étnicas'};
const _focusBlock = focusBlock;
focusBlock = function(r){ const k=st.mode; if(TURM.has(k)) return turBlock(r); if(['relig','religp','lingua','divers'].includes(k)) return cultBlock(r); return _focusBlock(r); };
const _tpPanel = tpPanel;
tpPanel = function(){ const {k,o}=st.tp, el=document.getElementById('region');
  if(k==='turpts'){ const near=DEST.filter(d=>d.i!==o.i).map(d=>[hav(o.lat,o.lng,d.lat,d.lng),d]).sort((a,b)=>a[0]-b[0]).slice(0,4), a=TUR.arr[o.iso];
    el.innerHTML=`<div class="rh"><div><h2>${o.name}</h2><div class="sub">${DATA.names[o.iso]||o.iso}${o.rid&&R[o.rid]&&R[o.rid].sub? ' · '+R[o.rid].name : ''}</div></div><button class="x">✕</button></div>
      <div class="ttypes"><span style="--tc:${TTYPE[o.t][2]}" class="main"><b></b>${TTYPE[o.t][1]}</span>${o.sec.map(s=>`<span style="--tc:${TTYPE[s][2]}"><b></b>${TTYPE[s][1]}</span>`).join('')}</div>
      <p class="tdesc">${o.desc}</p>
      <div class="ib"><span>Melhor época</span><b style="grid-column:2/4;text-align:right">${o.ep||'o ano todo'}</b></div>
      ${a? `<div class="ib"><span>Turistas no país</span><b style="grid-column:2/4;text-align:right">${nf(a[0], a[0]<10?1:0)} mi em ${a[1]}</b></div>`:''}
      <div class="sub2" style="margin:8px 0 2px">Destinos mais próximos</div>${near.map(([km,d])=>`<div class="tdgo" data-i="${d.i}" style="cursor:pointer"><b style="background:${TTYPE[d.t][2]}"></b><span>${d.name}</span><small>${nf(Math.round(km/10)*10)} km</small></div>`).join('')}
      ${o.rid? `<button class="lnk" id="tdreg" style="margin-top:8px">Ver a ficha de ${R[o.rid].sub? R[o.rid].name : (DATA.names[o.iso]||o.iso)}</button>`:''}
      <div class="sub2" style="margin-top:8px"><span class="dtag" style="--dc:${DCL.obs.c}"><i></i>observado · seleção de 2026</span> Seleção e texto deste projeto. Sem número de visitantes por destino: não há base mundial comparável.</div>`;
    el.querySelector('.x').onclick=()=>{ st.tp=null; el.classList.remove('open'); render(); };
    el.querySelectorAll('.tdgo').forEach(b=>b.onclick=()=>{ const d=DEST[+b.dataset.i]; selectTp('turpts', d); flyLL(d.lng, d.lat, 3.4); });
    const tr=el.querySelector('#tdreg'); if(tr) tr.onclick=()=>select(o.rid); render(); return; }
  if(k==='whcpts'){ el.innerHTML=`<div class="rh"><div><h2>${o[2]}</h2><div class="sub">${DATA.names[o[3]]||o[3]||''}${o[7]?' e outros países':''}</div></div><button class="x">✕</button></div>${o[9]? `<p class="tdesc">${o[9]}</p>`:''}
      <div class="ttypes"><span style="--tc:${WHCC[o[4]][1]}" class="main"><b></b>Patrimônio Mundial ${WHCC[o[4]][0].toLowerCase()}</span>${o[6]?'<span style="--tc:#e0553f"><b></b>Na lista de patrimônio em perigo</span>':''}</div>
      <div class="ib"><span>Inscrito em</span><b style="grid-column:2/4;text-align:right">${o[5]}</b></div>
      <p style="font-size:12.500px;color:var(--ink2);margin-top:6px">Sítio reconhecido pela UNESCO como de valor universal excepcional. ${o[8]? 'Nome na lista da UNESCO: '+o[8]+'. Nome em português e descrição curta: Wikidata (CC0).' : 'O nome está como na lista oficial, em inglês.'}</p>
      <div class="sub2" style="margin-top:6px">Fonte: UNESCO, Lista do Patrimônio Mundial (dados abertos, 2026).</div>`;
    el.querySelector('.x').onclick=()=>{ st.tp=null; el.classList.remove('open'); render(); }; return; }
  return _tpPanel(); };



const V32 = V32D;

// ======================= v0.32: Economia global (visão geral num mapa só, peso no mundo, fluxos de comércio, abertura, conta corrente, painel) =======================
const EG = V32, EGM = new Set(['eg','peso','fluxo','abert','saldo']);
st.egL = new Set(['mar','cab']);
const EGL = [['mar','Rotas marítimas e gargalos','#bfe3ff'],['cab','Cabos de internet','#5af0e4'],['fer','Ferrovias','#ffc85a'],['dut','Oleodutos e gasodutos','#f08c32'],['com','Fluxos de comércio','#e3b75a']];
// grandes regiões do mundo: classificação do Banco Mundial; territórios que o banco não lista entram pela vizinhança
const EG_MRX = {TWN:'EAS', KOS:'ECS', PSX:'MEA', SAH:'MEA', SDS:'SSF', SOL:'SSF', CYN:'ECS', ALD:'ECS', KAS:'SAS', ATC:'EAS', IOA:'EAS', VAT:'ECS', COK:'EAS', NIU:'EAS', WLF:'EAS', FLK:'LCN', SHN:'SSF', SPM:'NAC', JEY:'ECS', GGY:'ECS', BLM:'LCN', MSR:'LCN', AIA:'LCN', NFK:'EAS', PCN:'EAS', TKL:'EAS', ESH:'MEA'};
const egMr = iso => EG.mr[iso] || EG_MRX[iso] || null;
const EG_MRC = {EAS:'#e06a55', ECS:'#6b8fd0', NAC:'#3f6fb5', LCN:'#7fa650', SAS:'#e3b75a', MEA:'#c47a8e', SSF:'#3fb6b0'};
const EG_LL = {}; DATA.labels.forEach(l=>EG_LL[l.iso]=[l.lng,l.lat]); for(const iso in MAINREG) if(!EG_LL[iso]) EG_LL[iso]=[MAINREG[iso].lng, MAINREG[iso].lat];
const egNm = iso => DATA.names[iso]||iso;
const egUsd = v => v==null? '—' : Math.abs(v)>=1000? 'US$ '+nf(v/1000, Math.abs(v)>=10000?1:2)+' tri' : 'US$ '+nf(v, Math.abs(v)<10?1:0)+' bi';   // v em bilhões
const egPct = v => v>=10? nf(v,1)+'%' : v>=1? nf(v,2)+'%' : v>=0.01? nf(v,2)+'%' : nf(v,3)+'%';
const egAt = (a, y=2025) => { const [i,f]=stepPos(y); return f&&a[i+1]!=null? a[i]+(a[i+1]-a[i])*f : a[i]; };

// ---------------- PIB total (PPP) por país, por grande região e do mundo, em cada passo do motor
const EGC = {};
function egG(sc){ if(EGC[sc] && EGC[sc].sig===SIMV) return EGC[sc]; const S=SIM[sc].regions, w=Array(NI+1).fill(0), c={}, m={};
  for(const r of DATA.regions){ const o=S[r.id]; if(!o) continue; const a=(c[r.iso]=c[r.iso]||Array(NI+1).fill(0)), mk=egMr(r.iso), b= mk? (m[mk]=m[mk]||Array(NI+1).fill(0)) : null;
    for(let i=0;i<=NI;i++){ const g=o.pc[i]*o.pop[i]; if(!isFinite(g)) continue; w[i]+=g; a[i]+=g; if(b) b[i]+=g; } }
  return EGC[sc]={sig:SIMV, w, c, m}; }
function egRankC(sc, y){ const G=egG(sc); return memoize('egrk_'+sc, [y,SIMV].join('|'), ()=>Object.keys(G.c).filter(iso=>DATA.names[iso]).map(iso=>[iso, egAt(G.c[iso], y)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1])); }

// ---------------- fluxos de comércio de bens entre dois países: valor declarado pelo exportador (WITS / UN Comtrade); quem não declara entra pelo que os compradores declararam
const EGF = (EG.fl||[]).filter(f=>EG_LL[f[0]]&&EG_LL[f[1]]).map(f=>({o:f[0], d:f[1], v:f[2], m:f[3], s:f[4]}));
const EG_XW = Object.values(EG.xm).reduce((s,x)=>s+(x[0]||0),0);   // exportações mundiais de bens, soma dos países com dado
function egFlowN(){ return vs.zoom<2.4? 30 : vs.zoom<3.2? 60 : 120; }
function egFlowVis(){ const iso= st.sel&&R[st.sel]? R[st.sel].iso : null, n=egFlowN();
  return memoize('egfl', [iso,n].join('|'), ()=> iso? EGF.filter(f=>f.o===iso || f.d===iso).slice(0,80) : EGF.slice(0,n)); }

// ---------------- modos
CATS.eg = CATS.econ;
Object.assign(IC, {
  eg:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  peso:'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M14.5 2.6a9 9 0 0 1 6.9 6.9h-6.9z"/>',
  fluxo:'<path d="M3 8h13M12 4l4 4-4 4M21 16H8M12 12l-4 4 4 4"/>',
  abert:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  saldo:'<path d="M12 4v16M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5zM8 20h8"/>',
});
MODES.push(
  {k:'eg', src:'Cor: como no modo “Do que vive”. Rotas marítimas: newzealandpaul/Shipping-Lanes. Portos e gargalos: FMI PortWatch. Rotas aéreas: OpenFlights (2014) e ANAC. Cabos: TeleGeography. Ferrovias: Natural Earth. Dutos: Global Energy Monitor. Fluxos de comércio: WITS (UN Comtrade).', label:'Visão geral', title:'A economia global num mapa só', desc:'Cor: do que cada região vive. Por cima, as redes que ligam as economias: mar, ar, dados, trilhos, dutos e comércio. Ligue e desligue cada rede abaixo e aponte numa linha ou num ponto para ver o detalhe.', type:'cat'},
  {k:'peso', src:'PIB em paridade de poder de compra. 2025: Banco Mundial (FMI onde falta). 2026–2031: projeção do FMI no Base. Depois: projetado pelo motor (renda por pessoa × população). O total do mundo é a soma das regiões do mapa.', label:'Peso no mundo', title:'Fatia do PIB mundial', unit:'% do PIB do mundo (PPP)', desc:'Quanto da produção do mundo sai de cada país ou região no ano mostrado. Nos países divididos, cada região mostra a sua própria fatia; a ficha traz também a do país.', type:'num', log:true, dom:[0.1,25], stops:['#1d1a2b','#3b2f5c','#7a4a7a','#c96f55','#ecb04f','#fbeeb0'], fmt:v=>egPct(v), tick:v=>nf(v, v<1?1:0)+'%'},
  {k:'fluxo', src:'Cor: exportações de bens por país, Banco Mundial (OMC), 2024. Arcos: valor que cada país declarou exportar para cada parceiro, WITS (UN Comtrade), 2023 na maioria dos países (2021 ou 2022 em dez). Países que não declaram (Taiwan, Iraque, Bangladesh, Argélia, Líbia e outros) entram pelo que os compradores declararam importar. Serviços ficam de fora. Foto do dado mais recente.', label:'Fluxos de comércio', title:'Exportações de bens', unit:'US$ bilhões por ano', desc:'Cor: quanto o país exporta em bens. Arcos: os maiores fluxos entre dois países, do exportador (dourado) para o comprador (verde-água); a espessura é o valor. Toque num país para ver só os fluxos dele: laranja é o que ele vende, verde-água o que ele compra.', type:'num', log:true, dom:[1,3000], stops:['#1b2230','#27405a','#2f6f86','#59a99a','#d9c56a','#fff0c0'], fmt:v=>egUsd(v), tick:v=> v>=1000? nf(v/1000)+' tri' : nf(v)},
  {k:'abert', src:'Banco Mundial, exportações de bens e serviços em % do PIB, 2024 ou último ano disponível (a ficha mostra o ano). Foto do dado mais recente.', label:'Abertura', title:'Exportações em relação à economia', unit:'% do PIB', desc:'Quanto da economia do país depende de vender para fora. Entrepostos como Singapura e Luxemburgo passam de 100%, porque reexportam o que importam.', type:'num', dom:[0,100], stops:['#22262f','#2f4a5f','#3f7f8a','#7fbf9a','#e3cf7a','#fff1c8'], fmt:v=>nf(v,1)+'% do PIB', tick:v=>v+'%'},
  {k:'saldo', src:'Banco Mundial (FMI, Balanço de Pagamentos), saldo em conta corrente em % do PIB, 2024 ou último ano disponível. Foto do dado mais recente.', label:'Conta corrente', title:'Saldo em conta corrente', unit:'% do PIB', desc:'Verde: o país recebe do resto do mundo mais do que paga (comércio, juros, lucros e remessas somados), e empresta a diferença. Vermelho: paga mais do que recebe e depende de dinheiro de fora para fechar a conta.', type:'div', dom:[-15,0,15], stops:['#7a1f2b','#cf7a3c','#efe6d0','#9ccf8f','#2e8b57','#0d4f3a'], fmt:v=>(v>0?'+':'')+nf(v,1)+'% do PIB', tick:v=>(v>0?'+':'')+v+'%'},
);
GROUPS.splice(1, 0, ['Economia global', ['eg','peso','fluxo','abert','saldo']]);
if(st.last){ const nl={}; for(const k in st.last) nl[+k>=1? +k+1 : +k]=st.last[k]; st.last=nl; }
['fluxo','abert','saldo'].forEach(k=>{ FIXED.add(k); NATIONAL.add(k); });
INFRA.add('fluxo');
NUM_MODES.push('peso','fluxo','abert','saldo');
Object.assign(DCM, {
  eg:['proj','2025'], peso:['proj','2025'],
  fluxo:['obs', rid=>{ const x=EG.xm[R[rid].iso], b=EG.bx[R[rid].iso]; return x? String(x[1]) : b? String(b.y) : null; }, '2024'],
  abert:['obs', rid=>{ const x=EG.xs[R[rid].iso]; return x? String(x[1]) : null; }, '2024'],
  saldo:['obs', rid=>{ const x=EG.ca[R[rid].iso]; return x? String(x[1]) : null; }, '2024'],
});
Object.assign(IDX, {
  eg:{d:'A atividade que mais sustenta a economia de cada região, com as redes físicas e comerciais que ligam uma economia à outra desenhadas por cima.', c:'A cor é a do modo “Do que vive” e muda com o ano e o cenário. As redes são dados observados de hoje: não mudam com o ano.', f:'Use os botões da legenda para escolher as redes. Com muitas ligadas ao mesmo tempo o mapa fica carregado: aproxime ou desligue algumas.'},
  peso:{d:'A parcela do PIB mundial produzida em cada lugar, em dólares de paridade de poder de compra (um dólar compra o mesmo em qualquer país).', c:'PIB da região = renda por pessoa × população, os dois projetados pelo motor. Dividido pela soma de todas as regiões do mapa no mesmo ano e cenário.', f:'Acima de 10%: potência econômica de primeira linha. De 1% a 10%: economia grande. Abaixo de 0,1%: economia pequena para a escala do mundo.', e:'Em paridade de poder de compra a China já é maior que os Estados Unidos; em dólares de mercado, não. A ficha mostra os dois números.'},
  fluxo:{d:'O valor em dólares dos bens que um país vende a outro em um ano. Não inclui serviços (turismo, software, frete, finanças).', c:'Valor declarado pelo país exportador à base das Nações Unidas (UN Comtrade, via WITS), no último ano disponível, 2023 na maioria. Para quem não declara, vale o que os compradores declararam. O mapa mostra os fluxos de US$ 250 milhões ou mais.', e:'O que um país diz exportar e o que o outro diz importar nunca batem exatamente: frete, seguro, reexportação por entrepostos como Hong Kong e Países Baixos e diferenças de registro explicam a distância.', f:'Acima de US$ 300 bi: um dos grandes corredores do comércio mundial. Abaixo de US$ 1 bi: fluxo pequeno, que não aparece de longe.'},
  abert:{d:'Exportações de bens e serviços divididas pelo PIB. Mede quanto a economia depende da demanda de fora.', c:'Dado direto do Banco Mundial, último ano disponível de cada país.', f:'Abaixo de 20%: economia voltada para dentro (Estados Unidos, Brasil, Índia). De 20% a 50%: integrada. Acima de 80%: entreposto ou economia muito pequena e aberta.'},
  saldo:{d:'Tudo o que o país recebe do exterior menos tudo o que paga, em um ano: comércio de bens e serviços, juros, lucros, salários e remessas.', c:'Dado direto do Banco Mundial (FMI), em % do PIB, último ano disponível. A ficha mostra o valor em dólares, calculado com o PIB em dólares de mercado.', f:'Acima de +5%: grande poupador, que financia outros países. Entre −3% e +3%: perto do equilíbrio. Abaixo de −5%: depende de capital de fora, mais exposto a fuga de dinheiro e a salto do câmbio.'},
});

// ---------------- séries
const _rawSeries32 = rawSeries;
rawSeries = function(rid, mode, sc){
  if(!EGM.has(mode)) return _rawSeries32(rid, mode, sc);
  const iso=R[rid].iso;
  switch(mode){
    case 'eg': return SIM[sc].regions[rid].econ;
    case 'peso': { const s=SIM[sc].regions[rid], w=egG(sc).w; return s.pc.map((v,i)=>Math.max(.0002, v*s.pop[i]/w[i]*100)); }
    case 'fluxo': { const x=EG.xm[iso], b=EG.bx[iso], v= x&&x[0]>0? x[0] : b&&b.w>0? b.w : null; return v==null? null : Array(NI+1).fill(Math.max(.05,v)); }
    case 'abert': { const x=EG.xs[iso], t=DATA.trade[iso], v= x? x[0] : t&&t.open!=null? t.open*100 : null; return v==null? null : Array(NI+1).fill(v); }
    case 'saldo': { const x=EG.ca[iso]; return x? Array(NI+1).fill(Math.max(-40,Math.min(40,x[0]))) : null; }
  }
  return null;
};

// no ranking por país, fatia do mundo e população são a soma das regiões do país (a regra geral do ranking é a média ponderada pela população)
const _cval32 = cval;
cval = function(iso, mode, sc=st.scen, y=st.year){ if(mode==='popt'){ const p=cpop(iso, sc, y); return p? p/1e6 : null; }   // correção: a população do país é a soma das regiões
  if(mode!=='peso') return _cval32(iso, mode, sc, y); const G=egG(sc), a=G.c[iso]; return a? egAt(a, y)/egAt(G.w, y)*100 : null; };

// ---------------- camadas do mapa
const _layers32 = layers;
layers = function(){ const L=_layers32(); if(!EGM.has(st.mode)) return L;
  const glob=st.view==='globo', zm=vs.zoom, zf=Math.sqrt(FZ), add=[], on=k=> st.mode==='eg' && st.egL.has(k);
  const dot=(id,data,o)=>new ScatterplotLayer({id, data, pickable:true, onClick:info=>{ selectTp(id, info.object); return true; }, getPosition:d=>[d[0],d[1],22000], radiusUnits:'pixels', stroked:true, lineWidthUnits:'pixels', getLineWidth:.7, parameters:{depthTest:glob}, ...o});
  const pline=(id,data,col,w)=>new PathLayer({id, data, pickable:true, getPath:d=>d.path, getColor:col, widthUnits:'pixels', getWidth:w, widthMinPixels:1, wrapLongitude:true, autoHighlight:true, highlightColor:[255,240,190,230]});
  const lab=(id,data,txt,size,col)=>new TextLayer({id, data, getPosition:d=>[d[0],d[1],40000], getText:txt, getSize:size, sizeScale:1.12*FZ, getColor:col, fontFamily:'Inter, sans-serif', fontWeight:700, characterSet:'auto', getPixelOffset:[0,-13], outlineWidth:3, outlineColor:[10,12,18,230], fontSettings:{sdf:true}, parameters:{depthTest:glob}});
  if(on('fer')) add.push(pline('rails', RAILS, [255,200,90,170], (zm>4? 1.5 : 1)*zf));
  if(on('dut')){ const pth=(id,data,col)=>new PathLayer({id, data, pickable:true, getPath:d=>d.path, getColor:d=>d.st? [...col.map(c=>Math.min(255,c+50)),120] : [...col,200], widthUnits:'pixels', getWidth:d=>(d.st? .9 : 1.5)*zf, widthMinPixels:1, jointRounded:true, capRounded:true, wrapLongitude:!glob, parameters:{depthTest:glob}});
    add.push(pth('gaspipe', GGAS, [110,205,235]), pth('oilpipe', GOIL, [240,140,50])); }
  if(on('cab')) add.push(pline('cables', CABLES, d=>d.c&&d.c[7]? [90,235,225,zm>3.4? 60 : 28] : [90,240,228,zm>3.4? 150 : 95], (zm>4? 1.6 : zm>3? 1.1 : .8)*zf));
  if(on('mar')){ add.push(pline('lanes', LANES, d=>d.tp==='Major'?[235,245,255,190]:d.tp==='Middle'?[190,225,255,120]:[170,210,245,70], d=>(d.tp==='Major'?2.6:d.tp==='Middle'?1.6:1.1)*zf));
    add.push(dot('portpts', zm<2.6? TR.ports.slice(0,60) : zm<3.6? TR.ports.slice(0,220) : TR.ports.slice(0,700), {getRadius:d=>(1.4+Math.sqrt(d[4])/24)*(zm>4?1.3:1), getFillColor:[90,190,235,205], getLineColor:[10,30,45,220]}));
    add.push(dot('chkpts', TR.chk, {getRadius:d=>5+Math.sqrt(d[3])/3, getFillColor:[255,90,70,215], getLineColor:[255,230,200,255], getLineWidth:1.4})); }
  if(on('aer')){ const mn= zm<2.4? 8 : zm<3.2? 5 : zm<4? 3 : 2, sel= st.tp&&st.tp.k==='airpts'? st.tp.o[2] : null;
    add.push(new ArcLayer({id:'airroutes', data:(TR.routes||[]).filter(d=>d[4]>=mn || (d[8]&&d[8]>=(zm<3.2? 3000 : zm<4? 1200 : 400)) || d[5]===sel || d[6]===sel), pickable:true, autoHighlight:true, highlightColor:[255,240,190,230], getSourcePosition:d=>[d[0],d[1]], getTargetPosition:d=>[d[2],d[3]],
      getSourceColor:d=>d[5]===sel||d[6]===sel? [255,255,255,235] : [255,210,120,sel? 35 : 105], getTargetColor:d=>d[5]===sel||d[6]===sel? [255,255,255,235] : [255,210,120,sel? 35 : 105], getWidth:d=>(d[8]? 1+Math.sqrt(d[8])/11 : .7+d[4]/6)*zf, greatCircle:true, getHeight:.25, updateTriggers:{getSourceColor:[sel], getTargetColor:[sel]}}));
    add.push(dot('airpts', TR.air.filter(d=>d[6]).slice(0, zm<2.6? 40 : zm<3.6? 90 : 250), {getRadius:d=>2.2+Math.sqrt(d[6])/1.6, getFillColor:[255,236,190,235], getLineColor:[30,22,8,235]})); }
  if(on('com') || st.mode==='fluxo'){ const iso= st.sel&&R[st.sel]? R[st.sel].iso : null;
    const sc=(f)=> iso? (f.o===iso? [255,165,85,240] : f.d===iso? [95,208,197,240] : [200,190,170,26]) : [246,217,143,205], tc=(f)=> iso? (f.o===iso? [255,165,85,240] : f.d===iso? [95,208,197,240] : [200,190,170,26]) : [95,208,197,205];
    add.push(new ArcLayer({id:'egflows', data:egFlowVis(), pickable:true, autoHighlight:true, highlightColor:[255,255,255,235], getSourcePosition:f=>EG_LL[f.o], getTargetPosition:f=>EG_LL[f.d], getSourceColor:sc, getTargetColor:tc,
      getWidth:f=>(.7+Math.sqrt(f.v)/3.1)*zf, greatCircle:true, getHeight:.32, updateTriggers:{getSourceColor:[iso], getTargetColor:[iso], getWidth:[FZ]}})); }
  if(on('mar')) add.push(lab('chklab', zm>3.4? TR.chk : TR.chk.filter(d=>/Suez|Panam|Ormuz|Bab|Malaca|Boa Esp|Bósforo|Gibraltar|Taiwan|Dover/.test(d[2])), d=>d[2]+'\n'+nf(d[3])+' navios/dia', 10.5, [255,210,195,245]));
  if(on('aer')) add.push(lab('airlab', TR.air.filter(d=>d[6]).slice(0, zm>4?40:zm>3?24:zm>2.2?14:8), d=>d[2], 10.5, [245,225,255,240]));
  const at=L.findIndex(l=>l.id==='clabels'); if(at>=0) L.splice(at, 0, ...add); else L.push(...add);
  return L; };

// ---------------- tooltip
const _tooltip32 = tooltip;
tooltip = function(info){ const o=info.object, id=info.layer&&info.layer.id;
  if(id==='egflows' && o){ const b=EG.bx[o.o]||{};
    return {html:`<b>${egNm(o.o)} → ${egNm(o.d)}</b><span class="v">${egUsd(o.v)} em bens</span><br><small>${nf(o.s*100,1)}% das exportações de ${egNm(o.o)} · ${b.y||2023}<br>${o.m? `${egNm(o.o)} não declara seu comércio à base: valor declarado pelo comprador` : 'valor declarado pelo exportador'} (WITS, UN Comtrade)<br>toque num país para ver todos os fluxos dele</small>`, className:'tt'}; }
  const tp=_tooltip32(info); if(!tp || !tp.html || !EGM.has(st.mode)) return tp;
  if(id && (id.startsWith('regions') || id==='globetex') && !(st.dv==='dif' && st.scen!=='base')){ const rid= id==='globetex'? pickGlobe(info) : o.properties.id; if(rid){ const r=R[rid], iso=r.iso, sc=viewSc(), G=egG(sc); let ex='';
      if(st.mode==='peso' || st.mode==='eg'){ const g=egAt(G.c[iso]||[0])/1e9, w=egAt(G.w)/1e9; ex=`<br><small>PIB de ${egNm(iso)}: ${st.year>2025?'≈ ':''}<strong style="color:var(--ink)">${egUsd(g)}</strong> (PPP) · ${egPct(g/w*100)} do mundo</small>`; }
      if(st.mode==='fluxo'){ const b=EG.bx[iso]; if(b&&b.p&&b.p[0]) ex=`<br><small>maior comprador: <strong style="color:var(--ink)">${egNm(b.p[0][0])}</strong>, ${egUsd(b.p[0][1])} (${nf(b.p[0][1]/b.w*100)}%) em ${b.y}</small>`; }
      if(st.mode==='saldo'){ const c=EG.ca[iso], g=EG.gdpn[iso]; if(c&&g) ex=`<br><small>≈ ${c[0]<0?'−':'+'}${egUsd(Math.abs(c[0]*g[0]/100))} por ano</small>`; }
      if(ex){ const k=tp.html.lastIndexOf('<br><span class="dtag"'); tp.html = k>0? tp.html.slice(0,k)+ex+tp.html.slice(k) : tp.html+ex; } } }
  return tp; };

// ---------------- legenda: redes da visão geral e atalho para o painel
const _legend32 = legend;
legend = function(){ _legend32(); if(!EGM.has(st.mode)) return; const el=document.getElementById('legend'), h3=el.querySelector('h3'), src=el.querySelector('.src'), ix=el.querySelector('details.idx'); if(!h3) return; let x='', top='';
  if(st.mode==='eg') top+=`<div style="margin:9px 0 5px;font-size:12.5px;color:var(--ink2)">Redes no mapa · ${st.egL.size} de ${EGL.length} ligadas</div><div class="tchips">${EGL.map(l=>`<button data-egl="${l[0]}" class="${st.egL.has(l[0])?'on':''}"><b style="background:${l[2]}"></b>${l[1]}</button>`).join('')}</div>
    <div class="rkt" style="margin:7px 0 0"><button data-ega="1">Todas</button><button data-ega="0">Nenhuma</button></div>
    <p style="font-size:12px;color:var(--mute);margin-top:5px">As redes são dados de hoje e não mudam com o ano; a cor das regiões muda. Círculos vermelhos: gargalos marítimos. Pontos azuis: portos. As rotas aéreas ficam em Transportes.</p>`;
  if(st.mode==='fluxo') x+=`<p style="font-size:12px;color:var(--mute);margin-top:8px">${st.sel&&R[st.sel]? `Destacado: ${egNm(R[st.sel].iso)}. <b style="color:#ffa555">Laranja</b>: o que vende. <b style="color:#5fd0c5">Verde-água</b>: o que compra.` : `<b style="color:var(--ink)">Toque num país para ver só os fluxos dele.</b> Sem país escolhido aparecem os ${egFlowN()} maiores fluxos do mundo; cada arco sai <b style="color:#f6d98f">dourado</b> de quem vende e chega <b style="color:#5fd0c5">verde-água</b> em quem compra.`} A espessura é o valor.</p>${st.sel&&R[st.sel]? '<div class="rkt" style="margin:6px 0 0"><button id="flxAll">Voltar aos maiores fluxos do mundo</button></div>' : ''}`;
  x+=`<button class="btn" id="egOpen" style="display:block;text-align:center;margin-top:9px">Abrir o resumo do comércio mundial</button>`;
  (ix||src||h3).insertAdjacentHTML(ix||src? 'beforebegin' : 'afterend', x);
  if(top){ const p=h3.nextElementSibling; (p&&p.tagName==='P'? p : h3).insertAdjacentHTML('afterend', top+'<div style="margin:9px 0 5px;font-size:12.5px;color:var(--ink2)">Cor das regiões: do que vivem</div>'); }
  const soft=()=>{ legend(); render(); };
  el.querySelectorAll('[data-egl]').forEach(b=>b.onclick=()=>{ const k=b.dataset.egl; st.egL.has(k)? st.egL.delete(k) : st.egL.add(k); soft(); });
  el.querySelectorAll('[data-ega]').forEach(b=>b.onclick=()=>{ st.egL= b.dataset.ega==='1'? new Set(EGL.map(l=>l[0])) : new Set(); soft(); });
  const ob=el.querySelector('#egOpen'); if(ob) ob.onclick=()=>openEg();
};
const _select32 = select;
select = function(id){ _select32(id); if(st.mode==='fluxo') legend(); };

// ---------------- ficha da região
function egBlock(r){ const iso=r.iso, sc=viewSc(), G=egG(sc), y=2025, ap='', w=egAt(G.w)/1e9, gc=egAt(G.c[iso]||[0])/1e9, S=SIM[sc].regions[r.id], gr=egAt(S.pc.map((v,i)=>v*S.pop[i]))/1e9;
  const rk=egRankC(sc, y), pos=rk.findIndex(x=>x[0]===iso)+1, rk0=egRankC(sc, 2025), pos0=rk0.findIndex(x=>x[0]===iso)+1;
  const gn=EG.gdpn[iso], xm=EG.xm[iso], mm=EG.mm[iso], xs=EG.xs[iso], ms=EG.ms[iso], ca=EG.ca[iso], fdi=EG.fdi[iso], t=DATA.trade[iso], P=PROD[iso], tc=TR.c[iso]||{};
  const row=(l,v)=>`<div><span>${l}</span><span>${v}</span></div>`; let h='';
  h+=`<div class="risk"><small>Tamanho da economia · ${y}</small>`+
    (r.sub&&!uniform(iso)? row(`PIB de ${r.name} (PPP)`, ap+egUsd(gr))+row('Fatia do mundo', egPct(gr/w*100)) : '')+
    row(`PIB de ${egNm(iso)} (PPP)`, ap+egUsd(gc))+row('Fatia do mundo', egPct(gc/w*100))+
    (pos? row('Posição entre os países', `${pos}º de ${rk.length}`+(y>2025&&pos0? (pos0>pos? ` <span class="up">▲${pos0-pos}</span>` : pos0<pos? ` <span class="down">▼${pos-pos0}</span>` : ' =')+' desde 2025' : '')) : '')+
    (gn? row(`PIB em dólares de mercado (${gn[1]})`, egUsd(gn[0])) : '')+`</div>`;
  if(xm||xs||ca) h+=`<div class="risk"><small>Ligação com o mundo · dado observado</small>`+
    (xm? row(`Exportações de bens (${xm[1]})`, egUsd(xm[0])+(EG_XW? ` · ${egPct(xm[0]/EG_XW*100)} do mundo` : '')) : '')+
    (mm? row(`Importações de bens (${mm[1]})`, egUsd(mm[0])) : '')+
    (xm&&mm? row('Saldo em bens', (xm[0]-mm[0]<0?'−':'+')+egUsd(Math.abs(xm[0]-mm[0]))) : '')+
    (xs? row(`Exportações de bens e serviços (${xs[1]})`, nf(xs[0],1)+'% do PIB') : '')+
    (ms? row(`Importações de bens e serviços (${ms[1]})`, nf(ms[0],1)+'% do PIB') : '')+
    (ca? row(`Conta corrente (${ca[1]})`, (ca[0]>0?'+':'')+nf(ca[0],1)+'% do PIB'+(gn? ` · ${ca[0]<0?'−':'+'}${egUsd(Math.abs(ca[0]*gn[0]/100))}` : '')) : '')+
    (fdi? row(`Investimento estrangeiro direto que entrou (${fdi[1]})`, nf(fdi[0],1)+'% do PIB') : '')+`</div>`;
  const bars=(rows,f)=>{ const mx=Math.max(...rows.map(q=>q[1]))||1; return rows.map(([l,v,c])=>`<div class="hb" style="grid-template-columns:128px 1fr 74px"><span>${l}</span><div class="tr"><i style="width:${Math.max(2,v/mx*100)}%;background:${c}"></i></div><b>${f(v)}</b></div>`).join(''); };
  { const b=EG.bx[iso], bm=EG.bm[iso];
    if(b&&b.p&&b.p.length) h+=`<div class="sub2" style="margin:8px 0 2px">Para quem vende · bens, ${b.y}${b.m? ' (declarado pelos compradores)' : ''}</div>`+bars(b.p.slice(0,7).map(([d,v])=>[egNm(d), v, '#e3b75a']), v=>egUsd(v).replace('US$ ',''));
    else if(t&&t.p&&t.p.length) h+=`<div class="sub2" style="margin:8px 0 2px">Para quem vende (${t.y}, fatia das exportações)</div>`+bars(t.p.slice(0,7).map(([d,q])=>[egNm(d), q*100, '#e3b75a']), v=>nf(v)+'%');
    if(bm&&bm.p&&bm.p.length) h+=`<div class="sub2" style="margin:8px 0 2px">De quem compra · bens, ${bm.y}</div>`+bars(bm.p.slice(0,7).map(([d,v])=>[egNm(d), v, '#5fd0c5']), v=>egUsd(v).replace('US$ ','')); }
  if(P&&P.x&&P.x.length) h+=`<div class="sub2" style="margin:8px 0 2px">O que exporta (${P.y})</div>`+bars(P.x.slice(0,6).map(([n,s])=>[(CATS.produto[n]||[n])[0], s*100, (CATS.produto[n]||[0,'#a3a7ad'])[1]]), v=>nf(v)+'%');
  if(P&&P.m&&P.m.length) h+=`<div class="sub2" style="margin:8px 0 2px">O que importa (${P.y})</div>`+bars(P.m.slice(0,5).map(([n,s])=>[(CATS.produto[n]||[n])[0], s*100, (CATS.produto[n]||[0,'#a3a7ad'])[1]]), v=>nf(v)+'%');
  if(tc.nports||tc.nair||tc.ncab) h+=`<div class="sub2" style="margin-top:8px">Portas de entrada no país: ${tc.nports||0} portos no banco do FMI, ${tc.nair||0} aeroportos grandes, ${tc.ncab||0} pontos de chegada de cabos submarinos.</div>`;
  if(!xm&&!xs&&!ca&&!(t&&t.p)) h+=`<p style="font-size:13px;color:var(--ink2)">Sem dado de comércio para este país nas fontes usadas.</p>`;
  return h+`<button class="lnk" id="egOpen2" style="margin-top:8px">Abrir o resumo do comércio mundial</button><div class="sub2" style="margin-top:6px">Fontes: Banco Mundial e FMI (PIB em PPP de 2025), Banco Mundial (dólares de mercado, totais de comércio, conta corrente, investimento) e WITS / UN Comtrade (parceiros e produtos, valores declarados por cada país).</div>`; }
const _focusBlock32 = focusBlock;
focusBlock = function(r){ return EGM.has(st.mode)? egBlock(r) : _focusBlock32(r); };
const _panel32 = panel;


// ---------------- painel da economia global
{ const d=document.createElement('div'); d.id='eg'; d.innerHTML='<div class="panel" id="egBox"></div>'; document.body.appendChild(d);
  d.addEventListener('click', e=>{ if(e.target.id==='eg') d.classList.remove('open'); });
  const c=document.createElement('button'); c.className='chip panel'; c.id='egBtn'; c.innerHTML='<i style="background:#5fd0c5"></i>Economia global'; c.onclick=()=>openEg();
  const sb=document.getElementById('statsBtn'); if(sb&&sb.parentNode) sb.parentNode.insertBefore(c, sb.nextSibling); }
function openEg(){ document.getElementById('eg').classList.add('open'); egRender(); }
function egGo(mode, rid, ll){ document.getElementById('eg').classList.remove('open'); if(mode && st.mode!==mode) setMode(mode); if(rid&&R[rid]){ select(rid); flyTo(rid); } else if(ll) deckgl.setProps({initialViewState:{...vs, longitude:ll[0], latitude:ll[1], zoom:Math.max(vs.zoom,3.4), transitionDuration:700}}); }
function egRender(){ const box=document.getElementById('egBox'); if(!document.getElementById('eg').classList.contains('open')) return;
  const sc=viewSc(), y=2025, G=egG(sc), w=egAt(G.w)/1e9, w0=G.w[0]/1e9, rk=egRankC(sc, y), rk0=egRankC(sc, 2025), p0={}; rk0.forEach((x,k)=>p0[x[0]]=k); const ap= y>2025? '≈ ' : '', scl=SCEN.find(s=>s.k===sc)||{label:sc, col:'#e3b75a'};
  const card=(l,v,x,cls)=>`<div><small>${l}</small><b>${v}</b>${x?`<small>${x}</small>`:''}<span class="dtag" style="--dc:${DCL[cls].c}"><i></i>${DCL[cls].l.toLowerCase()}</span></div>`;
  const top5=rk.slice(0,5).reduce((s,x)=>s+x[1],0)/1e9/w*100;
  // grandes regiões
  const mks=Object.keys(EG.mrn).filter(k=>G.m[k]).sort((a,b)=>egAt(G.m[b])-egAt(G.m[a]));
  const mrS=mks.map(k=>({pts:G.m[k].map((v,i)=>[STEPS[i], v/G.w[i]*100]), col:EG_MRC[k], w:2.2}));
  const mrL=mks.map(k=>{ const a=G.m[k][0]/G.w[0]*100, b=egAt(G.m[k])/egAt(G.w)*100; return `<div class="egl"><b style="background:${EG_MRC[k]}"></b><span>${EG.mrn[k]}</span><i>${nf(b,1)}%</i>${y>2025? `<em class="${b>a+.05?'up':b<a-.05?'down':''}">${b>a?'+':''}${nf(b-a,1)} p.p.</em>` : ''}</div>`; }).join('');
  // maiores economias
  const mx=rk[0][1], topH=rk.slice(0,12).map(([iso,v],k)=>{ const q=p0[iso], mv= y===2025||q==null? '' : q>k? `<span class="up">▲${q-k}</span>` : q<k? `<span class="down">▼${k-q}</span>` : '<span style="color:var(--mute)">=</span>';
    return `<div class="rk" data-go="peso" data-id="${(MAINREG[iso]||{}).id||''}"><span class="n">${k+1}</span><div>${egNm(iso)} <small style="color:var(--mute)">${egPct(v/1e9/w*100)} do mundo</small><div class="bar" style="width:${v/mx*100}%"></div></div><span class="v">${egUsd(v/1e9).replace('US$ ','')}</span><span class="m">${mv}</span></div>`; }).join('');
  // do que o mundo vive: PIB somado pela atividade dominante de cada região no ano
  const [si,sf]=stepPos(y), ei= sf>0.999? si+1 : si, act={}; for(const r of DATA.regions){ const o=SIM[sc].regions[r.id]; if(!o) continue; const k=o.econ[ei], g=egAt(o.pc.map((v,i)=>v*o.pop[i])); if(k&&isFinite(g)) act[k]=(act[k]||0)+g; }
  const actR=Object.entries(act).sort((a,b)=>b[1]-a[1]), actT=actR.reduce((s,x)=>s+x[1],0)||1;
  const hbar=(rows,f,cols='150px 1fr 64px')=>{ const m=Math.max(...rows.map(q=>q[1]))||1; return rows.map(([l,v,c,at])=>`<div class="hb${at?' go':''}" ${at||''} style="grid-template-columns:${cols}"><span>${l}</span><div class="tr"><i style="width:${Math.max(1.5,v/m*100)}%;background:${c}"></i></div><b>${f(v)}</b></div>`).join(''); };
  // exportações mundiais por grupo de produto
  const prod={}; let pcov=0; for(const iso in PROD){ const x=EG.xm[iso], P=PROD[iso]; if(!x||!P||!P.x) continue; let s=0; for(const [n,q] of P.x){ prod[n]=(prod[n]||0)+x[0]*q; s+=q; } pcov+=x[0]*s; }
  const prodR=Object.entries(prod).sort((a,b)=>b[1]-a[1]).slice(0,10);
  // conta corrente em dólares
  const cab=[]; for(const iso in EG.ca){ const c=EG.ca[iso], g=EG.gdpn[iso]; if(c&&g&&DATA.names[iso]) cab.push([iso, c[0]*g[0]/100, c[0]]); } cab.sort((a,b)=>b[1]-a[1]);
  const cabRow=([iso,v,p])=>[egNm(iso)+` <small style="color:var(--mute)">${p>0?'+':''}${nf(p,1)}%</small>`, Math.abs(v), v>0? '#2e8b57' : '#b9372e', `data-go="saldo" data-id="${(MAINREG[iso]||{}).id||''}"`];
  const chk=TR.chk.slice().sort((a,b)=>b[3]-a[3]).slice(0,10);
  box.innerHTML=`<div class="rh"><div><h2>Resumo do comércio mundial</h2><p style="margin:4px 0 0">Retrato do mundo com os dados mais recentes: PIB de 2025, comércio de 2023 e 2024, gargalos dos últimos 12 meses. Toque em qualquer linha para ir ao mapa.</p></div><button class="x" id="egX" title="Fechar">✕</button></div>
   <div class="egcards">${card('PIB do mundo (PPP)', egUsd(w), 'soma dos países do mapa, 2025', 'obs')}
     ${card('Maior economia', egNm(rk[0][0]), `${egPct(rk[0][1]/1e9/w*100)} do mundo · 2ª: ${egNm(rk[1][0])}`, 'obs')}
     ${card('As 5 maiores juntas', nf(top5,1)+'%', 'do PIB do mundo', 'obs')}
     ${card('Comércio mundial de bens', egUsd(EG_XW), 'exportações somadas, 2024', 'obs')}</div>
   <div class="eggrid">
    <div class="sc"><h4>Peso de cada grande região · 2025</h4><div class="sub2">Fatia do PIB mundial em paridade de poder de compra. Regiões do Banco Mundial.</div>${hbar(mks.map(k=>[EG.mrn[k], G.m[k][0]/G.w[0]*100, EG_MRC[k], 'data-go="peso"']), v=>nf(v,1)+'%', '190px 1fr 56px')}</div>
    <div class="sc"><h4>As 12 maiores economias · ${y}</h4><div class="sub2">PIB total em PPP. Banco Mundial e FMI.</div>${topH}</div>
    <div class="sc"><h4>Do que o mundo vive · ${y}</h4><div class="sub2">PIB do mundo somado pela atividade dominante de cada região. Uma região conta inteira na sua atividade principal.</div>${hbar(actR.map(([k,v])=>[(CATS.econ[k]||[k])[0], v/actT*100, (CATS.econ[k]||[0,'#a3a7ad'])[1], 'data-go="eg"']), v=>nf(v,1)+'%')}</div>
    <div class="sc"><h4>O que o mundo vende · bens</h4><div class="sub2">Exportações de 2024 repartidas pelos grupos de produto de cada país (WITS). Cobre ${nf(pcov/EG_XW*100)}% do comércio de bens; o resto são produtos menores de cada país.</div>${hbar(prodR.map(([n,v])=>[(CATS.produto[n]||[n])[0], v, (CATS.produto[n]||[0,'#a3a7ad'])[1], 'data-go="produto"']), v=>egUsd(v).replace('US$ ',''), '150px 1fr 74px')}</div>
    <div class="sc"><h4>Maiores fluxos entre dois países</h4><div class="sub2">Bens, valor declarado pelo exportador em 2023 (WITS, UN Comtrade). Taiwan entra pelo que os compradores declararam.</div>${hbar(EGF.slice(0,12).map(f=>[`${egNm(f.o)} → ${egNm(f.d)}`, f.v, '#e3b75a', `data-go="fluxo" data-id="${(MAINREG[f.o]||{}).id||''}"`]), v=>egUsd(v).replace('US$ ',''), '190px 1fr 74px')}</div>
    <div class="sc"><h4>Gargalos marítimos</h4><div class="sub2">Navios por dia, média dos últimos 12 meses (FMI PortWatch). Ao lado, a variação contra 2019–2022.</div>${hbar(chk.map(c=>[c[2]+(c[4]!=null? ` <small style="color:${c[4]<-15?'#e0553f':'var(--mute)'}">${c[4]>0?'+':''}${nf(c[4])}%</small>` : ''), c[3], '#ff7a66', `data-go="eg" data-ll="${c[0]},${c[1]}"`]), v=>nf(v), '190px 1fr 50px')}</div>
    <div class="sc"><h4>Quem empresta ao mundo</h4><div class="sub2">Maiores superávits em conta corrente, em dólares por ano (2024). Ao lado, em % do PIB.</div>${hbar(cab.slice(0,8).map(cabRow), v=>'+'+egUsd(v).replace('US$ ',''), '170px 1fr 84px')}</div>
    <div class="sc"><h4>Quem toma emprestado</h4><div class="sub2">Maiores déficits em conta corrente, em dólares por ano (2024). Ao lado, em % do PIB.</div>${hbar(cab.slice(-8).reverse().map(cabRow), v=>'−'+egUsd(v).replace('US$ ',''), '170px 1fr 84px')}</div>
   </div>
   <p class="egnote"><span class="dtag" style="--dc:${DCL.obs.c}"><i></i>observado</span> PIB (2025), comércio, gargalos e conta corrente são fotos de 2023 a 2026. <span class="dtag" style="--dc:${DCL.calc.c}"><i></i>cálculo do Atlas</span> “Do que o mundo vive” usa a classificação de atividade dominante do Atlas. Taiwan e alguns territórios não têm dado no Banco Mundial: ficam fora do total de comércio e dos saldos, mas aparecem nos fluxos pelo que os parceiros declararam.</p>`;
  box.querySelector('#egX').onclick=()=>document.getElementById('eg').classList.remove('open');
  box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{ const ll=b.dataset.ll? b.dataset.ll.split(',').map(Number) : null; if(b.dataset.go==='eg' && ll) st.egL.add('mar'); egGo(b.dataset.go, b.dataset.id, ll); });
}





// ======================= Atlas do Mundo v0.40: dados observados e projeções oficiais, sem motor de cenários =======================
const ATL = window.ATLDATA || {};
const clampY = (y,a,b) => Math.max(a, Math.min(b, y));

// ---------------- 1. modos: saem os que só existiam por causa do motor; entram indicadores observados com série histórica
['ia','tec','ajuda'].forEach(k=>{ const i=MODES.findIndex(m=>m.k===k); if(i>=0) MODES.splice(i,1); });
const HMODES = {   // indicadores do Banco Mundial que já estavam nas estatísticas por país e agora viram mapa
  infl:{label:'Inflação', title:'Inflação ao consumidor', unit:'% ao ano', desc:'Quanto os preços ao consumidor subiram no ano. Acima de 10% ao ano o poder de compra se perde depressa.', type:'num', dom:[0,25], stops:['#1f5c4a','#7fb77e','#efe2a8','#e59a4f','#b9372e','#5e1424'], dec:1, suf:'% ao ano', tk:'%', ic:'<path d="M4 18l5-5 4 3 7-9M15 7h5v5"/>'},
  desemp:{label:'Desemprego', title:'Desemprego', unit:'% da força de trabalho', desc:'Pessoas sem trabalho que procuram emprego, em % da força de trabalho. Não é a taxa oficial de cada país: é a estimativa da Organização Internacional do Trabalho (OIT), que ajusta os dados nacionais para ficarem comparáveis. Por isso pode diferir um pouco do número do IBGE ou de outro instituto.', type:'num', dom:[0,25], stops:['#1f5c4a','#7fb77e','#efe2a8','#e59a4f','#b9372e','#5e1424'], dec:1, suf:'%', tk:'%', ic:'<circle cx="12" cy="7" r="3.2"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7M16 4l4 4M20 4l-4 4"/>'},
  mulheres_trab:{label:'Mulheres no trabalho', title:'Mulheres que trabalham ou procuram trabalho', unit:'% das mulheres de 15 anos ou mais', desc:'De cada 100 mulheres de 15 anos ou mais, quantas trabalham ou procuram trabalho. Não é a fatia das mulheres no total de trabalhadores.', type:'num', dom:[10,85], stops:['#3a1a48','#7a3a5e','#b06a55','#c9a06a','#9ccf8f','#2e8b57'], dec:1, suf:'% das mulheres', tk:'%', ic:'<circle cx="12" cy="8" r="4"/><path d="M12 12v9M8.500 17h7"/>'},
  urb:{label:'Urbanização', title:'População urbana', unit:'% da população', desc:'Parcela da população que vive em áreas urbanas, pela definição de cada país.', type:'num', dom:[10,100], stops:['#243024','#3f5f4a','#6f8f6a','#c9b96a','#e9913a','#f6e3a1'], dec:1, suf:'%', tk:'%', ic:'<path d="M3 21V9l5-3v15M8 21V4l6 3v14M14 21V11l7 2v8M2 21h20"/>'},
  mort_inf:{label:'Mortalidade infantil', title:'Mortalidade infantil', unit:'mortes por mil nascidos vivos', desc:'Crianças que morrem antes de completar um ano, para cada mil nascidas vivas. É um dos melhores resumos das condições de saúde de um país.', type:'num', log:true, dom:[2,120], stops:['#1f5c5a','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], dec:1, suf:' por mil', tk:'', ic:'<path d="M12 21s-7-4.500-7-10a4 4 0 017-2.600A4 4 0 0119 11c0 5.500-7 10-7 10z"/>'},
  internet:{label:'Internet', title:'Pessoas que usam a internet', unit:'% da população', desc:'Parcela da população que usou a internet nos últimos três meses, por qualquer aparelho.', type:'num', dom:[0,100], stops:['#14121f','#2d2a5c','#5545a8','#8a6ad6','#c59be8','#f6e3ff'], dec:1, suf:'%', tk:'%', ic:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'},
  homic:{label:'Homicídios', title:'Homicídios intencionais', unit:'por 100 mil habitantes', desc:'Mortes por homicídio intencional por 100 mil habitantes no ano. Dados de polícia e saúde reunidos pelo escritório da ONU sobre drogas e crime (UNODC).', type:'num', log:true, dom:[0.3,60], stops:['#1f3a4a','#3f6f7a','#a8b98a','#e9b25a','#c9523a','#6e1424'], dec:1, suf:' por 100 mil', tk:'', ic:'<path d="M12 3l8 3v6c0 4.600-3.400 8-8 9-4.600-1-8-4.400-8-9V6zM12 8v5M12 16v.5"/>'},
  militar:{label:'Gasto militar', title:'Gasto militar', unit:'% do PIB', desc:'Despesa com as forças armadas em relação ao tamanho da economia. Dados do instituto sueco SIPRI.', type:'num', dom:[0,8], stops:['#232a3a','#3c4f7a','#5f7fb0','#c9b96a','#e9813a','#a8322b'], dec:1, suf:'% do PIB', tk:'%', ic:'<path d="M12 3l8 3v6c0 4.600-3.400 8-8 9-4.600-1-8-4.400-8-9V6z"/><path d="M12 8l1.200 2.600 2.800.3-2.100 1.900.6 2.700-2.500-1.400-2.500 1.400.6-2.700-2.100-1.900 2.800-.3z"/>'},
  co2_pc:{label:'CO₂ por pessoa', title:'Emissões de CO₂ por pessoa', unit:'toneladas por ano', desc:'Dióxido de carbono emitido pela queima de combustíveis fósseis e pela indústria, dividido pela população. Não inclui desmatamento.', type:'num', log:true, dom:[0.1,25], stops:['#2f8f6b','#8fbf6a','#e6d98a','#d9813a','#8a4a3a','#3d2a2a'], dec:1, suf:' t', tk:'', ic:'<path d="M6 19a4 4 0 010-8 6 6 0 0111.500-1.500A4.500 4.500 0 0118 19z"/>'},
  gasto_saude:{label:'Gasto com saúde', title:'Gasto com saúde', unit:'% do PIB', desc:'Tudo o que governo, famílias e planos gastam com saúde no ano, em relação ao tamanho da economia.', type:'num', dom:[1,14], stops:['#3a1a2e','#7a3550','#c26a4f','#e6b25a','#cfe08a','#6fbf8f'], dec:1, suf:'% do PIB', tk:'%', ic:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'},
  gasto_educ:{label:'Gasto com educação', title:'Gasto público com educação', unit:'% do PIB', desc:'Despesa do governo com educação em relação ao tamanho da economia. Não inclui o que as famílias pagam.', type:'num', dom:[1,8], stops:['#3a1a2e','#7a3550','#c26a4f','#e6b25a','#cfe08a','#6fbf8f'], dec:1, suf:'% do PIB', tk:'%', ic:'<path d="M2 9l10-5 10 5-10 5zM6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500M22 9v6"/>'},
  inativos:{label:'Fora do trabalho', title:'Pessoas fora da força de trabalho', unit:'% das pessoas de 15 anos ou mais', desc:'Parcela das pessoas de 15 anos ou mais que não trabalham nem procuram trabalho: estudantes, aposentados, quem cuida da casa, quem desistiu de procurar e quem vive de renda ou de benefício. O dado não separa os motivos.', type:'num', dom:[15,65], stops:['#1f5c4a','#7fb77e','#efe2a8','#e59a4f','#b9372e','#5e1424'], dec:1, suf:'%', tk:'%', ic:'<circle cx="12" cy="7" r="3.2"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7M3 3l18 18"/>'},
  nemnem:{label:'Jovens nem-nem', title:'Jovens que não estudam nem trabalham', unit:'% dos jovens de 15 a 24 anos', desc:'Parcela dos jovens de 15 a 24 anos que não estão na escola, no trabalho nem em curso de formação.', type:'num', dom:[3,45], stops:['#1f5c4a','#7fb77e','#efe2a8','#e59a4f','#b9372e','#5e1424'], dec:1, suf:'%', tk:'%', ic:'<circle cx="12" cy="8" r="3.5"/><path d="M6 21c0-3.300 2.700-6 6-6s6 2.700 6 6M17 4l3 3M20 4l-3 3"/>'},
  floresta:{label:'Florestas', title:'Área coberta por floresta', unit:'% do território', desc:'Parcela da área de terra do país coberta por floresta, natural ou plantada. A série mostra onde a floresta encolhe e onde volta a crescer.', type:'num', dom:[0,90], stops:['#3a3326','#6b6238','#8f9a4a','#6faa5a','#3f8f5a','#1f6b4e'], dec:1, suf:'%', tk:'%', ic:'<path d="M12 3l5 7h-3l4 6H6l4-6H7zM12 16v5"/>'},
  agri:{label:'Terra agrícola', title:'Terra usada pela agropecuária', unit:'% do território', desc:'Parcela da área de terra usada para lavoura, culturas permanentes e pasto.', type:'num', dom:[0,80], stops:['#232a3a','#3c4f5a','#6f8f5a','#c9c46a','#e9b25a','#c9813a'], dec:1, suf:'%', tk:'%', ic:'<path d="M3 20h18M5 20c0-6 3-9 7-9s7 3 7 9M12 11V4M9 7l3-3 3 3"/>'},
  protegida:{label:'Áreas protegidas', title:'Áreas terrestres protegidas', unit:'% do território', desc:'Parcela da área de terra do país dentro de parques, reservas e outras áreas protegidas por lei.', type:'num', dom:[0,50], stops:['#3a3326','#6b6238','#8f9a4a','#6faa5a','#3f8f5a','#1f6b4e'], dec:1, suf:'%', tk:'%', ic:'<path d="M12 3l8 3v6c0 4.600-3.400 8-8 9-4.600-1-8-4.400-8-9V6z"/><path d="M12 8l3 4h-2l2 3H9l2-3H9z"/>'},
  ar:{label:'Poluição do ar', title:'Poluição do ar por partículas finas (PM2,5)', unit:'microgramas por m³', desc:'Concentração média, no ano, das partículas finas que a população respira. A Organização Mundial da Saúde recomenda no máximo 5 microgramas por metro cúbico.', type:'num', log:true, dom:[5,80], stops:['#1f5c5a','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], dec:1, suf:' µg/m³', tk:'', ic:'<path d="M4 9h11a3 3 0 100-6M4 14h15a3 3 0 110 6M4 19h6"/>'},
  agua_uso:{label:'Estresse hídrico', title:'Uso da água doce disponível', unit:'% da água renovável', desc:'Quanto da água doce renovável do país é retirada por ano para cidades, indústria e irrigação. Acima de 25% já há estresse; acima de 100% o país usa mais do que a natureza repõe (aquíferos fósseis ou dessalinização).', type:'num', log:true, dom:[1,400], stops:['#1f5c6b','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], dec:1, suf:'%', tk:'%', ic:'<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>'},
  gee:{label:'Gases de efeito estufa', title:'Gases de efeito estufa por pessoa', unit:'toneladas de CO₂ equivalente por ano', desc:'Todos os gases de efeito estufa (CO₂, metano, óxido nitroso e outros) emitidos no país, divididos pela população. Inclui a pecuária e a agricultura; não inclui desmatamento e mudança de uso da terra.', type:'num', log:true, dom:[0.5,30], stops:['#2f8f6b','#8fbf6a','#e6d98a','#d9813a','#8a4a3a','#3d2a2a'], dec:1, suf:' t', tk:'', ic:'<path d="M6 19a4 4 0 010-8 6 6 0 0111.500-1.500A4.500 4.500 0 0118 19z"/><path d="M9 15h6"/>'},
};
for(const k in HMODES){ const h=HMODES[k], I=HIST.ind[k]||{};
  MODES.push({k, hist:k, label:h.label, title:h.title, unit:h.unit, desc:h.desc, type:h.type, log:h.log, dom:h.dom, stops:h.stops, fmt:v=>nf(v,h.dec)+h.suf, tick:v=>nf(v, v<10&&h.log?1:0)+h.tk,
    src:`Banco Mundial, World Development Indicators (código ${I.code||''}), série anual. Quando falta o ano, vale o dado mais recente dos três anos anteriores.`});
  IC[k]=h.ic; IDX[k]={d:h.desc, c:'Dado direto do Banco Mundial, sem ajuste do Atlas. O banco reúne as séries de órgãos como OIT, UNESCO, OMS, UNODC e SIPRI.', f:''}; NUM_MODES.push(k); NATIONAL.add(k); }
MODES.push(
  {k:'gini', label:'Desigualdade', title:'Desigualdade de renda (Gini)', unit:'índice 0–100', desc:'Zero: todos ganham igual. Cem: uma pessoa fica com tudo. Acima de 45, a desigualdade é alta.', type:'num', dom:[24,62], stops:['#1f5c5a','#6fae9a','#eee3b8','#e3a455','#b84a33','#5e1424'], fmt:v=>nf(v,1), tick:v=>v,
   src:'Banco Mundial (código SI.POV.GINI), pesquisa domiciliar mais recente de cada país; o ano varia e aparece na ficha. Em alguns países mede renda, em outros consumo, o que reduz a comparação.'},
  {k:'pobreza', label:'Pobreza', title:'Pessoas abaixo de US$ 8,30 por dia', unit:'% da população', desc:'Parcela da população que vive com menos de US$ 8,30 por pessoa por dia, em dólares de paridade de poder de compra de 2021. É a linha de pobreza do Banco Mundial para países de renda média-alta, como o Brasil.', type:'num', dom:[0,90], stops:['#1f6b4e','#7fb77e','#efe2a8','#e59a4f','#b9372e','#6b1424'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%',
   src:'Banco Mundial (código SI.POV.UMIC), pesquisa domiciliar mais recente de cada país. Países sem pesquisa ficam sem dado.'});
IC.gini='<path d="M3 20h18M5 20V14M10 20V9M15 20V12M20 20V4"/>'; IC.pobreza='<path d="M12 3v18M7 8h7a3 3 0 010 6H8"/><path d="M4 21l16-18" stroke-dasharray="2 2"/>';
IDX.gini={d:'Como a renda (ou o consumo) se distribui entre as pessoas de um país.', c:'Dado direto do Banco Mundial, a partir das pesquisas domiciliares de cada país.', f:'Abaixo de 30: bastante igual (Europa do Norte e do Leste). 30 a 40: intermediário. Acima de 45: muito desigual (África Austral, América Latina).'};
IDX.pobreza={d:'Quanta gente vive com menos de US$ 8,30 por dia por pessoa.', c:'Dado direto do Banco Mundial. O valor é em dólares de paridade de poder de compra de 2021, que descontam a diferença de preços entre os países.', f:'É a mais alta das três linhas do Banco Mundial (as outras são US$ 3,00 e US$ 4,20). Em países ricos fica perto de zero; em países pobres passa de 80%.'};
NUM_MODES.push('gini','pobreza'); NATIONAL.add('gini'); NATIONAL.add('pobreza');
MODES.push({k:'assist', label:'Assistência social', title:'População coberta por programas de assistência social', unit:'% da população', desc:'Parcela da população que vive em domicílio que recebe algum programa de assistência social: transferência de renda (como o Bolsa Família), benefício a idosos e pessoas com deficiência, merenda, cesta de alimentos, frentes de trabalho. Aposentadoria contributiva e seguro-desemprego não entram.', type:'num', dom:[0,80], stops:['#232a3a','#3c4f7a','#5f7fb0','#a9b98a','#e9c46a','#f6e8b0'], fmt:v=>nf(v,1)+'%', tick:v=>v+'%',
  src:'Banco Mundial, ASPIRE (código per_sa_allsa.cov_pop_tot), a partir da pesquisa domiciliar mais recente de cada país; o ano varia e aparece na ficha. Cobre 121 países, quase todos de renda média e baixa; os países ricos ficam sem dado. O dado não diz quem deixou de procurar trabalho por causa do benefício: isso não existe em fonte pública comparável.'});
IC.assist='<path d="M12 21s-7-4.500-7-10a4 4 0 017-2.600A4 4 0 0119 11c0 5.500-7 10-7 10z"/><path d="M9 12h6M12 9v6"/>';
IDX.assist={d:'Quanta gente é alcançada por programas de assistência social do governo.', c:'Dado direto do Banco Mundial (base ASPIRE), calculado sobre as pesquisas domiciliares de cada país.', f:'Mede alcance, não valor: um país pode cobrir muita gente com benefício pequeno. Para ver quem não trabalha nem procura trabalho, abra “Fora do trabalho”; para os jovens, “Jovens nem-nem”.'};
NUM_MODES.push('assist'); NATIONAL.add('assist');
{ const i=MODES.findIndex(m=>m.k==='indus'); if(i>=0) MODES.splice(i,1); }
if(ATL.aipi){ MODES.push({k:'aipi', label:'Preparo para IA', title:'Preparo para a inteligência artificial', unit:'índice 0–100', desc:'Quanto cada país está pronto para adotar a IA, segundo o FMI. Junta quatro partes: infraestrutura digital, capital humano e políticas de trabalho, inovação e integração econômica, e regulação e ética. Não mede quantos empregos a IA ameaça.', type:'num', dom:[18,80], stops:['#14121f','#2d2a5c','#5545a8','#8a6ad6','#c59be8','#f6e3ff'], fmt:v=>nf(v,1), tick:v=>v,
    src:`FMI, AI Preparedness Index (AIPI), dado de 2023, pelo IMF DataMapper. O índice vai de 0 a 1; aqui aparece multiplicado por 100. ${Object.keys(ATL.aipi).length} países.`});
  IC.aipi=IC.ia; IDX.aipi={d:'O preparo de cada país para adotar a inteligência artificial.', c:'Índice calculado e publicado pelo FMI. O Atlas só multiplica por 100.', f:'Acima de 70: economias avançadas no topo (Singapura, Dinamarca, Estados Unidos). Perto de 50: emergentes como o Brasil. Abaixo de 30: países de renda baixa. É estimativa de um único ano, sem série.'};
  NUM_MODES.push('aipi'); NATIONAL.add('aipi'); }
GROUPS.length=0; GROUPS.push(
  ['Economia',['pib','cresc','infl','peso','gini','classe','custo','divida','dep','econ']],
  ['Comércio mundial',['eg','fluxo','abert','saldo','parceiro','produto','conc']],
  ['População',['popt','dens','pop','migr','idade','mediana','fec','vida','urb']],
  ['Sociedade',['pobreza','assist','desemp','inativos','nemnem','mulheres_trab','mort_inf','gasto_saude','gasto_educ','homic','internet']],
  ['Política',['regime','democ','sistema','estab','bloco','militar']],
  ['Ambiente',['floresta','agri','protegida','ar','agua_uso','gee']],
  ['Energia',['energia','matriz','carbel','co2_pc','depen','dutos','extra','kwh']],
  ['Riscos',['clima','conflito','sismo','ciclone','agua']],
  ['Transportes',['logist','mar','carga','aereo','trilho','cabos']],
  ['Turismo',['tur','turpc','turpib']],
  ['Povos e cultura',['relig','religp','lingua','divers']]);

// ---------------- 2. séries no tempo: história observada e projeções oficiais
const HY0 = HIST.years[0], HYN = HIST.years[HIST.years.length-1];
function hGet(iso, k, y, carry=3){ const a=(HIST.c[iso]||{})[k]; if(!a) return null; const i=Math.min(a.length-1, y-HY0); for(let j=i; j>=0 && j>=i-carry; j--) if(a[j]!=null) return [a[j], HY0+j]; return null; }
const lin = (pts, y) => { if(!pts||!pts.length) return null; if(y<=pts[0][0]) return y<pts[0][0]? null : pts[0][1]; for(let i=1;i<pts.length;i++) if(y<=pts[i][0]){ const [a,va]=pts[i-1], [b,vb]=pts[i]; return va==null||vb==null? null : va+(vb-va)*(y-a)/(b-a); } return null; };
// população do país, de 1950 a 2100: ONU (pontos de cinco em cinco anos até 2020, depois anual)
function popAt(iso, y){ const c=CTRY[iso]; if(!c||!c.pop) return null; if(y>=2025) return c.pop[Math.min(c.pop.length-1, y-2025)]; const d=DEMO[iso]; if(!d||!d.h) return c.pop[0]; return lin(d.h.y.map((yy,i)=>[yy,d.h.pop[i]]).concat([[2025,c.pop[0]]]), y); }
function unHist(iso, key, y){ const d=DEMO[iso]; if(!d||!d.h) return null; return lin(d.h.y.map((yy,i)=>[yy,d.h[key][i]]).concat([[2025,d[key][0]]]), y); }
const IMFC = {}; for(const c of DATA.countries){ if(c.imf){ const a=[1]; c.imf.forEach(g=>a.push(a[a.length-1]*(1+g))); IMFC[c.iso]=a; } }
const VD = ATL.vdem || null, WG = ATL.wgi || null;
const HSER = {
  pib:(rid,y)=>{ const r=R[rid], f=IMFC[r.iso]; return Math.round(r.x0*(f? f[clampY(y,2025,2031)-2025] : 1)); },
  divida:(rid,y)=>{ const c=CTRY[R[rid].iso], d=c&&c.fis&&c.fis.debt; return d? d[clampY(y,2025,2031)-2025] : undefined; },
  cresc:(rid,y)=>{ const h=hGet(R[rid].iso,'cresc',y,0); return h? h[0] : null; },
  fec:(rid,y)=> y>=2025? undefined : unHist(R[rid].iso,'tfr',y),
  vida:(rid,y)=> y>=2025? undefined : unHist(R[rid].iso,'e0',y),
  migr:(rid,y)=>{ const iso=R[rid].iso, c=CTRY[iso]; if(!c) return null;
    if(y>=2025){ if(!c.mig) return null; const i=Math.min(c.mig.length-1,y-2025), off=(REGDEMO.mig||{})[rid], [s,f]=stepPos(y), o= off? (off[s]||0)+(((off[s+1]??off[s])||0)-(off[s]||0))*f : 0; return c.mig[i]/Math.max(1,c.pop[i])*1000+o; }
    const h=(MIGD[iso]||{}).h, p=popAt(iso,y); if(!h||!p) return null; const q=h.find(x=>x[0]===Math.min(y, h[h.length-1][0])); return q? q[1]/p*1000 : null; },
  energia:(rid,y)=>{ const c=ENER.c[R[rid].iso]; if(!c||!c.hist) return undefined; const v=lin(c.hist, clampY(y, c.hist[0][0], c.hist[c.hist.length-1][0])); return v==null? undefined : v; },
  democ:(rid,y)=>{ const iso=R[rid].iso; if(VD&&VD.d[iso]){ const v=VD.d[iso][y-VD.y0]; return v==null||v<0? null : v; } const g=GOV[iso]; return g&&g.ph? (x=>x==null? null : x*100)(lin(g.ph, clampY(y,g.ph[0][0],2025))) : null; },
  regime:(rid,y)=>{ const iso=R[rid].iso; if(VD&&VD.r[iso]){ const ch=VD.r[iso][y-VD.y0]; return ch==null||ch==='-'? null : 'r'+ch; } return undefined; },
  estab:(rid,y)=>{ if(!WG) return undefined; const a=WG.c[R[rid].iso]; if(!a) return null; let i=WG.years.indexOf(y); if(i<0){ for(let j=WG.years.length-1;j>=0;j--) if(WG.years[j]<=y){ i=j; break; } } return i<0||a[i]==null? null : a[i]; },
};
for(const k in HMODES) HSER[k]=(rid,y)=>{ const h=hGet(R[rid].iso,k,y); return h? h[0] : null; };
HSER.gini=(rid)=>{ const r=R[rid], h=hGet(r.iso,'gini',HYN,12); return h? h[0] : (r.giniEst? null : r.gini); };
if(ATL.aipi) HSER.aipi=(rid)=>{ const v=ATL.aipi[R[rid].iso]; return v==null? null : v; };
HSER.assist=(rid)=>{ const h=hGet(R[rid].iso,'assist',HYN,25); return h? h[0] : null; };
HSER.pobreza=(rid)=>{ const o=DATA.obs[R[rid].iso]; return o&&o.pov!=null? o.pov : null; };
const _val40 = val;
val = function(rid, mode, sc, y=st.year){ const h=HSER[mode]; if(h){ const v=h(rid,y); if(v!==undefined) return v; } return _val40(rid, mode, 'base', clampY(y,2025,END)); };
// ano do dado mostrado, quando o valor vem de um ano anterior ao pedido (séries com falhas)
function dataYear(rid, mode, y=st.year){ const m=MODE(mode); if(m&&m.hist){ const h=hGet(R[rid].iso,m.hist,y); return h? h[1] : null; } if(mode==='gini'){ const h=hGet(R[rid].iso,'gini',HYN,12); return h? h[1] : null; } if(mode==='assist'){ const h=hGet(R[rid].iso,'assist',HYN,25); return h? h[1] : null; } return null; }

// faixa de anos de cada modo
Object.assign(TLR, {popt:[2025,2100,null], dens:[2025,2100,null], pop:[2025,2100,null], idade:[2025,2100,null], mediana:[2025,2100,null],
  fec:[1950,2100,2023], vida:[1950,2100,2023], migr:[1950,2100,2023], pib:[2025,2031,null], divida:[2025,2031,null], cresc:[1990,2025,2025], energia:[2000,2025,2025]});
TLR.democ = VD? [VD.y0, VD.y1, VD.y1] : [1950,2025,2025];
if(VD) TLR.regime=[VD.y0, VD.y1, VD.y1];
if(WG) TLR.estab=[WG.years[0], WG.years[WG.years.length-1], WG.years[WG.years.length-1]];
for(const k in HMODES){ const t=(HIST.tl||{})[k]||[HY0,HYN]; TLR[k]=[t[0], t[1], t[1]]; }   // faixa com dado em mais da metade dos países (calculada na montagem)
const ofiSrc = k => (k==='pib'||k==='divida')? 'FMI' : 'ONU';
const defYear = k => { const t=TLR[k]; return !t? 2025 : k==='pop'? 2050 : t[1]>2025? 2025 : t[1]; };
const nowYear = k => { const t=TLR[k]; return !t? 2025 : t[1]>=2025? 2025 : t[1]; };   // "hoje" de cada indicador, para fichas e comparações
FIXED.clear(); MODES.forEach(m=>{ if(!TLR[m.k]) FIXED.add(m.k); });

// ---------------- 3. classes de dado de cada modo
const yOf = f => rid => { const v=rid&&R[rid]? f(R[rid].iso, rid) : null; return v? String(v) : null; };
Object.assign(DCM, {
  pib:['ofi','2025'], divida:['ofi','2025'], cresc:['obs','2025'], gini:['obs',yOf((iso,rid)=>dataYear(rid,'gini')),'último ano disponível'], classe:['calc','2025'], custo:['calc','nov/2026'],
  dep:['calc','2019 a 2024'], econ:['calc','2024'], indus:['obs','2026'], eg:['calc','2024'], peso:['obs','2025'], fluxo:['obs','2023 e 2024'], abert:['obs',yOf(iso=>(EG.xs[iso]||[])[1]),'2024'], saldo:['obs',yOf(iso=>(EG.ca[iso]||[])[1]),'2024'],
  popt:['ofi','2025'], dens:['ofi','2025'], pop:['ofi','2025'], idade:['ofi','2025'], mediana:['ofi','2025'], fec:['ofi','2025'], vida:['ofi','2025'], migr:['ofi','2025'],
  pobreza:['obs','último ano disponível'], regime:['obs',String(TLR.democ[1])], democ:['obs',String(TLR.democ[1])], sistema:['obs','2025'], estab: WG? ['obs',String(WG.years[WG.years.length-1])] : ['calc','2024'], bloco:['calc','2020 a 2025'],
  clima:['calc','1970–2000 e 2023'], energia:['obs','2025'],
  parceiro:['obs','último ano do WITS'], produto:['obs','2024'], conc:['obs','último ano do WITS'],
  conflito:['obs','12 meses mais recentes'], sismo:['obs','registro desde 1900'], ciclone:['obs','registro desde 1980'], agua:['obs','2023 (Brasil: 1991–2025)'],
  matriz:['obs','2024'], carbel:['obs','2024'], depen:['obs','2024'], kwh:['obs','2024'], dutos:['obs','2026'], extra:['obs','2026'],
  logist:['obs',trY('lpi'),'2022–2023'], trilho:['obs',trY('railkm'),'ano varia por país'], cabos:['obs','2026'],
  mar:['obs',trY('teu'),'2023–2024'], aereo:['obs',trY('airpax'),'2023'], carga:['obs','nov/2025 a out/2026'],
  tur:['obs',yOf(iso=>(TUR.arr[iso]||[])[1]),'2019 a 2024, conforme o país'], turpc:['obs',yOf(iso=>(TUR.arr[iso]||[])[1]),'2019 a 2024, conforme o país'], turpib:['obs',yOf(iso=>(TUR.rcp[iso]||[])[1]),'2019'],
  relig:['obs',yOf((iso,rid)=>(relOf(rid)||{}).y),'ano varia por país'], religp:['obs',yOf((iso,rid)=>(relOf(rid)||{}).y),'ano varia por país'],
  lingua:['obs','2025'], divers:['calc',yOf((iso,rid)=>((st.divK==='eth'? TUR.eth[iso] : relOf(rid))||{}).y),'ano varia por país'],
});
for(const k in HMODES) DCM[k]=['obs', String(TLR[k][1])];
DCM.assist=['obs',yOf((iso,rid)=>dataYear(rid,'assist')),'último ano disponível'];
if(ATL.aipi) DCM.aipi=['est','2023'];

// ---------------- 4. textos dos modos que mudaram de natureza (fonte, descrição e "como é calculado")
const TXT = {
  pib:{src:'2025: Banco Mundial (FMI onde falta), em dólares de paridade de poder de compra. 2026 a 2031: crescimento por pessoa projetado pelo FMI (World Economic Outlook) aplicado ao valor de 2025. Regiões dentro de países: OCDE, Regional Database; depois de 2025 seguem o crescimento do país, porque o FMI não projeta por região.',
    c:'2025: dado do Banco Mundial e do FMI. De 2026 a 2031: o valor de 2025 multiplicado pelo crescimento que o FMI projeta para cada ano. O Atlas não projeta nada além do que o FMI publica.'},
  cresc:{title:'Crescimento da renda por pessoa', desc:'Quanto o PIB por pessoa cresceu ou caiu no ano, já descontada a inflação. A série mostra a queda de 2020 e a retomada depois da pandemia.', src:'Banco Mundial, World Development Indicators (código NY.GDP.PCAP.KD.ZG), série anual de 1960 a 2025. Igual para todas as regiões de um país.',
    c:'Dado direto do Banco Mundial, ano a ano.'},
  popt:{src:'ONU, World Population Prospects 2024, variante média. Estados do Brasil: IBGE, Projeções da População (revisão 2024), até 2070; depois, participação congelada. Regiões dos outros países divididos: participação de 2025 mantida.', c:'País: projeção média da ONU. Estados do Brasil: participação de cada estado pela projeção do IBGE até 2070.'},
  pop:{src:'ONU, World Population Prospects 2024, variante média. Estados do Brasil: IBGE (revisão 2024).', c:'Projeção média da ONU (WPP 2024), comparada com 2025.'},
  idade:{src:'ONU, World Population Prospects 2024, variante média.'}, mediana:{src:'ONU, World Population Prospects 2024, variante média. Estados do Brasil: diferença para a média nacional pelo IBGE (revisão 2024).'},
  fec:{src:'ONU, World Population Prospects 2024: estimativas de 1950 a 2023 e projeção média até 2100. Antes de 2025 os pontos são de cinco em cinco anos, com os anos do meio interpolados, e valem para o país inteiro. Estados do Brasil, de 2025 em diante: diferença para a média nacional pelo IBGE (revisão 2024).'},
  vida:{src:'ONU, World Population Prospects 2024: estimativas de 1950 a 2023 e projeção média até 2100. Antes de 2025 os pontos são de cinco em cinco anos, com os anos do meio interpolados, e valem para o país inteiro. Estados do Brasil, de 2025 em diante: diferença para a média nacional pelo IBGE (revisão 2024).'},
  migr:{src:'ONU, World Population Prospects 2024: saldo migratório observado de 1950 a 2023 e projeção média até 2100. Estados do Brasil, de 2025 em diante: saldo próprio pela projeção do IBGE, que inclui quem se muda de um estado para outro. Corredores: estoque de migrantes da ONU (2024).',
    desc:'Quem chega menos quem sai, por ano, para cada mil habitantes. Azul ganha gente, vermelho perde. As linhas são os corredores com 150 mil migrantes ou mais; os menores aparecem ao aproximar o mapa ou ao selecionar o país: aponte numa delas para ver origem, destino e quantidade.', c:'Saldo migratório do ano dividido pela população do mesmo ano, × 1.000. Tudo da ONU.'},
  classe:{src:'Cálculo do Atlas: distribuição de renda ajustada ao Gini e à taxa de pobreza do Banco Mundial e à renda média de 2025. É uma estimativa do presente, não uma medição.', c:'Curva de distribuição de renda (log-normal) ajustada para reproduzir o Gini e a pobreza medidos pelo Banco Mundial, com a renda média de 2025. Daí sai a parcela entre US$ 25 e US$ 120 por dia.'},
  custo:{src:'Preços e salário médio líquido: Numbeo (nov/2026). Posição na escada de salários: World Inequality Database e Gini (Banco Mundial). Regiões com cidade: mediana das cidades; sem cidade: estimativa pela renda da região. A cesta de cada perfil é definida pelo Atlas.'},
  divida:{desc:'Dívida bruta do governo em relação ao tamanho da economia.', src:'FMI, World Economic Outlook: 2025 e projeção ano a ano até 2031. Países fora da base do FMI ficam sem dado.', c:'Dado direto do FMI.'},
  dep:{src:'Cálculo do Atlas: soma de séries do Banco Mundial em % do PIB (rendas de petróleo, gás e mineração, remessas recebidas, receitas do turismo de 2019 e exportação de serviços de TI), último ano de cada uma.', c:'Soma das parcelas do PIB que vêm de petróleo e gás, mineração, remessas, turismo e serviços de TI exportados. Cada parcela é dado do Banco Mundial.'},
  econ:{desc:'O setor que mais sustenta PIB, arrecadação e emprego hoje.', src:'Classificação do Atlas sobre dados do Banco Mundial. Regiões do Brasil, EUA, México, Canadá e Austrália: valor adicionado por setor (OCDE). Demais regiões: estimativa.'},
  parceiro:{desc:'Para quem cada país mais vende.'},
  bloco:{src:'Votos: Bailey, Strezhnev e Voeten, votações da Assembleia Geral da ONU, 2020–2024 (Harvard Dataverse). Comércio: Banco Mundial (WITS). Tratados e blocos: lista do Atlas, situação de 2025. Os pesos (votos 45%, tratados 30%, comércio 25%) são escolha do Atlas.'},
  regime:{desc:'Classificação Regimes of the World: de autocracia fechada a democracia liberal.', src:`V-Dem v16, Regimes of the World, via Our World in Data. Série anual de ${TLR.regime? TLR.regime[0] : 1950} a ${TLR.democ[1]}.`, c:'Classificação publicada pelo V-Dem, sem ajuste do Atlas.'},
  democ:{src:`V-Dem v16, índice de democracia eleitoral (0 a 1, aqui × 100), via Our World in Data. Série anual de ${TLR.democ[0]} a ${TLR.democ[1]}.`, c:'O V-Dem junta cinco partes: eleições limpas, voto universal, governo que sai das urnas, liberdade de associação e liberdade de expressão. Se uma parte falha muito, o índice todo cai. O Atlas só multiplica por 100.'},
  estab: WG? {title:'Estabilidade política e ausência de violência', unit:'nota 0–100', desc:'Percepção de quão provável é que o governo seja desestabilizado ou derrubado por meios violentos ou inconstitucionais, incluindo terrorismo. Cem é o mais estável.', src:`Banco Mundial, Worldwide Governance Indicators (código GOV_WGI_PV.SC), nota de 0 a 100. Série de ${WG.years[0]} a ${WG.years[WG.years.length-1]} (de dois em dois anos até 2002).`, c:'Nota publicada pelo Banco Mundial, que combina dezenas de pesquisas e avaliações de risco. Sem ajuste do Atlas.', f:'Abaixo de 25: frágil. Acima de 60: estável. É medida de percepção e tem margem de erro; diferenças pequenas entre países não significam nada.'}
    : {src:'Cálculo do Atlas sobre os indicadores de governança do Banco Mundial (WGI 2024): estabilidade política 50%, eficácia do governo 30%, estado de direito 20%, em escala de 0 a 100.', c:'Média ponderada de três indicadores de governança do Banco Mundial, reescalada para 0 a 100.'},
  energia:{src:'Our World in Data (Ember / Energy Institute). Série de 2000 a 2025, com pontos de dois em dois anos e os anos do meio interpolados.', c:'Dado direto da fonte.'},
  clima:{src:'Temperatura: WorldClim 2.1 (normais 1970–2000) mais o aquecimento observado até 2025. Vulnerabilidade: ND-GAIN. Água: Banco Mundial (FAO). O índice combinado é cálculo do Atlas.', c:'50% vulnerabilidade do país (ND-GAIN) + 35% calor do mês mais quente na região + 15% estresse hídrico.'},
  tur:{src:'UN Tourism (via Our World in Data) e Banco Mundial, último ano publicado de cada país, entre 2019 e 2024 (a ficha mostra o ano). Destinos e descrições: seleção editorial do Atlas. Patrimônio Mundial: UNESCO.', c:'Dado direto das fontes, do último ano publicado de cada país.'},
  turpc:{src:'Chegadas: UN Tourism (via Our World in Data) e Banco Mundial, último ano publicado. População: ONU, 2025.', c:'Chegadas de turistas divididas pela população de 2025, × 100.'},
  peso:{src:'PIB em paridade de poder de compra de 2025: Banco Mundial e FMI (renda por pessoa) × ONU (população). Regiões dentro de países: OCDE.', desc:'A parcela do PIB mundial produzida em cada lugar em 2025, em dólares de paridade de poder de compra.', c:'PIB da região (renda por pessoa × população) dividido pela soma de todas as regiões do mapa.'},
  eg:{c:'A cor é a do modo “Do que vive”. As redes são dados observados de hoje.'},
  aereo:{src:'Cor dos países: passageiros transportados por empresas do país, Banco Mundial (ICAO). Aeroportos: local do OurAirports; passageiros da FAA (Estados Unidos, 2025), Eurostat (Europa, 2024), ANAC (Brasil, 12 meses até set/2026) e, nos demais países, Wikidata (ano de cada dado, de 2022 em diante). Rotas com passageiros: BTS T-100 (toda rota com origem ou destino nos Estados Unidos, 2025), Eurostat (rotas dos aeroportos europeus, 2024) e ANAC. Rotas sem número: OpenFlights, base de 2014.',
    desc:'Cor: passageiros transportados por empresas aéreas do país. Pontos: aeroportos. Arcos claros: rotas com passageiros medidos, mais grossas quanto mais gente; arcos dourados: rotas sem número público. Aproxime o mapa para ver as rotas menores. Aponte numa rota ou num aeroporto para ver o número, a fonte e o ano; toque num aeroporto para destacar as rotas dele.'},
};
Object.assign(TXT.pib, {label:'PIB per capita'});
TXT.produto={label:'Principal produto', title:'Principal produto exportado', desc:'O produto que mais rende em exportação para cada país, pelo nome: soja, petróleo bruto, chips. A cor é a família do produto. Aponte um país para ver qual é; a ficha lista os 10 que ele mais vende e os 10 que mais compra.', src:'CEPII, base BACI (versão de janeiro de 2026), montada sobre o UN Comtrade da ONU. Bens, 2024, classificação SH de 4 dígitos (cerca de 1.200 produtos). O último ano ainda pode ser revisado. Não inclui serviços.'};
Object.assign(TXT.peso, {label:'Fatia do PIB mundial', title:'Fatia do PIB mundial'});
Object.assign(TXT.divida, {fmt:v=>nf(v)+'% do PIB'});
Object.assign(TXT.dep, {label:'Renda instável', title:'Parte do PIB que vem de fontes instáveis', desc:'Quanto da economia vem de fontes de renda que sobem e descem com o resto do mundo, fora do controle do país: petróleo e gás, mineração, dinheiro enviado por emigrantes (remessas), turismo e serviços de TI vendidos ao exterior. Quanto maior, mais o país sofre quando o preço do petróleo cai, o turismo para ou os emigrantes mandam menos.'});
TXT.saldo={label:'Saldo externo', title:'Superávit ou déficit externo', desc:'O resultado de tudo o que o país recebe e paga ao resto do mundo em um ano: venda e compra de bens e serviços, juros, lucros e remessas. Verde: entra mais do que sai (superávit). Vermelho: sai mais do que entra (déficit), e a diferença é coberta com investimento ou dívida de fora. Os economistas chamam de saldo em transações correntes. Não é o resultado das contas do governo.'};
TXT.eg={label:'Redes do comércio', title:'Por onde o comércio do mundo passa', c:'A cor é a do mapa “Do que vive”. As redes são dados observados de hoje.', desc:'As redes físicas que ligam as economias: rotas marítimas e gargalos, cabos de internet, ferrovias, dutos e os fluxos de comércio entre países. Ligue e desligue cada rede na legenda. A cor de fundo é a atividade que mais sustenta cada lugar.'};
TXT.agua={desc:'O maior entre o risco de enchente de rio e o de seca. Nos estados do Brasil vem do registro oficial de desastres desde 1991 e é medido por habitante: desalojados por enchente a cada 100 mil moradores por ano. Por isso um estado pouco povoado e que alaga todo ano, como o Amazonas, fica acima de um estado mais populoso que teve um desastre enorme, como o Rio Grande do Sul em 2024. A ficha mostra os totais e o pior ano.'};
TXT.ciclone={desc:'Chance, por ano, de passar um ciclone tropical com vento de furacão. As linhas são as trajetórias dos 500 mais fortes desde 2005 e a do Catarina (2004), o único furacão registrado no Atlântico Sul; os ciclones mais fracos entram na conta da cor, mas não são desenhados. No litoral do Brasil entram também as tempestades tropicais e subtropicais nomeadas pela Marinha.'};
for(const k in TXT){ const m=MODE(k), t=TXT[k]; if(!m) continue; if(t.src) m.src=t.src; if(t.desc) m.desc=t.desc; if(t.title) m.title=t.title; if(t.unit) m.unit=t.unit; if(t.label) m.label=t.label; if(t.fmt) m.fmt=t.fmt; if(IDX[k]){ if(t.c) IDX[k].c=t.c; if(t.f!=null) IDX[k].f=t.f; delete IDX[k].ex; } }
if(WG){ const m=MODE('estab'); m.dom=[5,95]; }
MODE('dep').src+=''; MODES.forEach(m=>{ if(m.src) m.src=m.src.replace(/ ?Depois: projetad[oa][^.]*\./g,'').replace(/; migração ajustada nos outros cenários/g,'').replace(/ \(variante média; igual nos três cenários\)/g,', variante média').replace(/deste projeto/g,'do Atlas'); if(m.desc) m.desc=m.desc.replace(/ Muda com o tempo\./,'').replace(/deste projeto/g,'do Atlas'); });
for(const k in IDX){ const x=IDX[k]; ['d','c','f'].forEach(q=>{ if(x[q]) x[q]=x[q].replace(/deste projeto/g,'do Atlas').replace(/ e muda com o ano e o cenário\./,'.'); }); }
if(IDX.bloco&&IDX.bloco.f) IDX.bloco.f=IDX.bloco.f.replace(/ Nos cenários, quando um país muda de bloco, a cor anda um passo\./,'');
IDX.clima.c='50% vulnerabilidade do país (ND-GAIN: exposição, sensibilidade e capacidade de adaptação) + 35% calor do mês mais quente na região (de 28 °C a 42 °C) + 15% estresse hídrico.';

// ---------------- 5. linha do tempo: cada modo tem a sua faixa de anos; os modos de foto travam
const tlEl = document.getElementById('timeline');
{ const tk=document.getElementById('track'); const s=document.createElement('div'); s.id='tlsplit'; tk.insertBefore(s, tk.firstChild); const n=document.createElement('div'); n.id='tlnote'; tlEl.appendChild(n); }
function tlTicks(a,b){ const span=b-a, step= span<=8? 1 : span<=40? 5 : span<=80? 10 : 25, out=[a]; for(let y=Math.ceil((a+1)/step)*step; y<b; y+=step) if(y-a>=span*.07 && b-y>=span*.07) out.push(y); out.push(b); return out; }
function tlDraw(){ const t=tlOf(), lock=!t, note=document.getElementById('tlnote'), sp=document.getElementById('tlsplit');
  if(lock && playTimer) document.getElementById('play').click();
  tlEl.classList.toggle('frozen', lock); yr.disabled=lock; document.getElementById('play').disabled=lock;
  if(lock){ const f=dclFoto(st.mode, st.sel), c=DCL[dclOf(st.mode)[0]]; yearBig.textContent='Foto'; document.getElementById('ticks').innerHTML=''; sp.style.display='none';
    note.innerHTML=`<b>${c.l}</b> · ${MODE(st.mode).label}: ${/^\d{4}$/.test(f)? 'dado de '+f : f}. Este indicador não tem série no tempo.`; return; }
  const [a,b,o]=t, y=clampY(st.year,a,b); yr.min=a; yr.max=b; yr.value=y; yr.style.setProperty('--p', ((y-a)/(b-a)*100)+'%'); yearBig.textContent=y; note.innerHTML='';
  document.getElementById('ticks').innerHTML=tlTicks(a,b).map(v=>`<span style="left:${(v-a)/(b-a)*100}%">${v}</span>`).join('');
  if(o && b>o){ sp.style.display='block'; sp.style.left=((o+1-a)/(b-a)*100)+'%'; sp.innerHTML=`<span>projeção da ${ofiSrc(st.mode)} →</span>`; }
  else if(!o){ sp.style.display='block'; sp.style.left='0%'; sp.innerHTML=`<span>projeção oficial · ${ofiSrc(st.mode)}</span>`; }
  else sp.style.display='none'; }
setYear = function(y){ const t=tlOf(); if(!t){ st.year=2025; tlDraw(); render(); panel(); rank(); return; }
  y=clampY(Math.round(y), t[0], t[1]); st.year=y; yr.value=y; yr.style.setProperty('--p', ((y-t[0])/(t[1]-t[0])*100)+'%'); yearBig.textContent=y;
  render(); panel(); rank(); hashSync(); };
marks = function(){ document.getElementById('evmarks').innerHTML=''; };
yr.oninput = () => setYear(+yr.value);
document.getElementById('play').onclick = () => { const ico=document.getElementById('playIco');
  if(playTimer){ clearInterval(playTimer); playTimer=null; ico.setAttribute('d','M7 4l13 8-13 8z'); return; }
  const t=tlOf(); if(!t) return; if(st.year>=t[1]) setYear(t[0]);
  ico.setAttribute('d','M6 4h4v16H6zM14 4h4v16h-4z'); const stp= t[1]-t[0]>110? 2 : 1;
  playTimer=setInterval(()=>{ const q=tlOf(); if(!q || st.year>=q[1]){ document.getElementById('play').click(); return; } setYear(st.year+stp); }, 360); };
const _setMode40 = setMode;
setMode = function(k){ if(!MODE(k)) return; const t=TLR[k], was=TLR[st.mode]; if(!t) st.year=2025; else if(!was || st.year<t[0] || st.year>t[1] || k==='pop' && st.year===2025) st.year=defYear(k);
  const go=()=>{ _setMode40(k); tlDraw(); hashSync(); };
  { const p=needData(k); if(p){ st.mode=k; drawModes(); loadingMsg(true, MODE(k).label); p.then(()=>{ loadingMsg(false); if(st.mode===k) go(); }).catch(e=>{ loadingMsg(false, 'Não consegui carregar os dados deste mapa. Confira a conexão e tente de novo.'); }); return; } }
  go(); };
const _select40 = select;
select = function(id){ _select40(id); if(!tlOf()) tlDraw(); hashSync(); };

// ---------------- 6. tooltip: ano do dado quando ele é anterior ao ano pedido; corredores de migração sem cenário
const _tooltip40 = tooltip;
const paxTxt = v => v>=1000? nf(v/1000, v>=10000?1:2)+' milhões' : nf(v)+' mil';
const SRCN = {BTS:'BTS T-100 (Estados Unidos)', ESTAT:'Eurostat', ANAC:'ANAC', OpenFlights:'OpenFlights'};
tooltip = function(info){ const o=info.object, id=info.layer&&info.layer.id;
  if(id==='airroutes' && o){ const a=AIRBY[o[5]]||[], b=AIRBY[o[6]]||[], nm=x=>x[4]||x[3]||'';
    return {html:`<b>${o[5]} ↔ ${o[6]}</b><small>${nm(a)} (${DATA.names[a[5]]||a[5]||''})<br>${nm(b)} (${DATA.names[b[5]]||b[5]||''})</small><br>`+(o[8]? `<span class="v">${paxTxt(o[8])} de passageiros por ano</span><br><small>ida e volta somadas${o[9]? ` · ${nf(o[9])} voos (${nf(o[9]/365,1)} por dia)`:''}${o[10]? ` · ${nf(o[10]*1000)} t de carga`:''}<br>${SRCN[o[11]]||o[11]}, ${o[12]}</small>` : `<span class="v">rota sem número público</span><br><small>registrada no OpenFlights em 2014${o[4]? ` com ${o[4]} companhias`:''}; pode ter mudado</small>`)+(o[7]? `<br><small>${nf(o[7])} km em linha reta · cerca de ${nf(o[7]/800+.5,1)} h de voo</small>`:''), className:'tt'}; }
  if(id==='airpts' && o) return {html:`<b>${o[3]}</b><small>${o[4]||''} · ${DATA.names[o[5]]||o[5]} · ${o[2]}</small>`+(o[6]? `<br><span class="v">${o[6]>=1? nf(o[6],1)+' milhões de passageiros' : nf(o[6]*1000)+' mil passageiros'}</span><br><small>${o[9]||''}${o[8]? ', '+o[8] : ''} · ${TR.air.indexOf(o)+1}º entre os ${TR.air.filter(q=>q[6]).length} aeroportos com dado</small>` : '<br><small>sem dado público de passageiros</small>')+(o[7]? `<br><small>${o[7]} rotas no Atlas</small>`:'')+'<br><small>toque para destacar as rotas</small>', className:'tt'};
  const tp=_tooltip40(info); if(!tp||!tp.html) return tp;
  if(id && (id.startsWith('regions') || id==='globetex')){ const rid= id==='globetex'? pickGlobe(info) : info.object.properties.id; if(rid){ const dy=dataYear(rid, st.mode); if(dy && (tlOf()? dy!==st.year : true)) tp.html+=`<br><small>dado de ${dy}</small>`; } }
  return tp; };
flowTip = function(d){ const v=d.v[0]/5*1e6, nm=k=>DATA.names[k]||k;
  return {html:`<b>${nm(d.o)} → ${nm(d.d)}</b>${d.stock? `<span class="v">${cf(d.stock*1e6)} pessoas</span><br><small>nascidas em ${nm(d.o)} e vivendo em ${nm(d.d)} · ONU, estoque de migrantes de 2024</small>`:''}<br><small>cerca de ${cf(v)} a mais por ano: estimativa do Atlas pela variação recente do estoque${FLOW_EST.has(d.o+'>'+d.d)? ' (sem dado da variação: piso de 0,8% de quem já vive lá)':''}</small>`, className:'tt'}; };

// ---------------- 7. ficha da região
const fmtOf = (k,v) => { const m=MODE(k); return v==null? '—' : m.type==='cat'? (CATS[k][v]||[v])[0] : m.fmt(v); };
// gráfico pequeno do indicador aberto: série observada em linha cheia, projeção oficial em tracejado
spark = function(id){ const m=MODE(st.mode), t=tlOf(); if(!t || m.type==='cat') return ''; const [a,b,o]=t, stp= b-a>110? 5 : 1, pts=[]; for(let y=a;y<=b;y+=stp){ const v=val(id,st.mode,'base',y); if(v!=null&&isFinite(v)) pts.push([y,v]); } if(pts.length<2) return '';
  const W=308,H=96,P=6, vs2=pts.map(p=>p[1]); let lo=Math.min(...vs2), hi=Math.max(...vs2); if(hi-lo<1e-6){ if(lo>=0){ lo=Math.max(0,lo-1); hi=lo+3; } else { hi+=1; lo-=1; } } const pad=(hi-lo)*.12; lo-=pad; hi+=pad;
  const X=y=>P+(y-a)/(b-a)*(W-2*P), Y=v=>H-P-(v-lo)/(hi-lo)*(H-2*P), path=q=>q.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('');
  const cut= o==null? a-1 : o, obs=pts.filter(p=>p[0]<=cut), prj=pts.filter(p=>p[0]>=Math.min(cut, b)); const cv=val(id,st.mode), cx=X(clampY(st.year,a,b));
  let g=`<svg class="spark" viewBox="0 0 ${W} ${H}">`; [0.25,.5,.75].forEach(q=>g+=`<line x1="${P}" x2="${W-P}" y1="${P+q*(H-2*P)}" y2="${P+q*(H-2*P)}" stroke="rgba(255,240,210,.07)"/>`);
  if(obs.length>1) g+=`<path d="${path(obs)}" fill="none" stroke="#d8dfeb" stroke-width="2.2"/>`;
  if(prj.length>1 && b>cut) g+=`<path d="${path(o==null? pts : prj)}" fill="none" stroke="#6fb6e0" stroke-width="2.2" stroke-dasharray="5 3"/>`;
  if(cv!=null) g+=`<line x1="${cx}" x2="${cx}" y1="${P}" y2="${H-P}" stroke="rgba(246,217,143,.5)" stroke-dasharray="3 3"/><circle cx="${cx}" cy="${Y(cv)}" r="4" fill="#f6d98f" stroke="#3a2a0e" stroke-width="1.500"/>`;
  return g+`<text x="${P}" y="${H-1}" fill="#8d8370" font-size="10">${a}</text><text x="${W-P}" y="${H-1}" fill="#8d8370" font-size="10" text-anchor="end">${b}</text></svg><div class="sleg">${obs.length>1? '<span><i style="background:#d8dfeb"></i>observado</span>':''}${b>cut? `<span><i style="background:#6fb6e0"></i>projeção oficial (${ofiSrc(st.mode)})</span>`:''}</div>`; };
// resumo em texto: só o que as fontes oficiais dizem
function resumo(id){ const r=R[id], iso=r.iso, c=CTRY[iso], o=SIM.base.regions[id], parts=[];
  let POP=o.pop, AGE=o.age; if(window.CLF===iso && CREG[iso] && CREG[iso].length>1){ const rs=CREG[iso].map(x=>SIM.base.regions[x.id]).filter(Boolean); POP=o.pop.map((_,i)=>rs.reduce((t,x)=>t+(x.pop[i]||0),0)); AGE=o.age.map((_,i)=>{ let t=0, w=0; rs.forEach(x=>{ if(x.age[i]!=null && x.pop[i]){ t+=x.age[i]*x.pop[i]; w+=x.pop[i]; } }); return w? t/w : null; }); }
  const p0=POP[0], p50=POP[5], p100=POP[NI]; if(p0&&p100){ const g=(p100/p0-1)*100; parts.push(`População: ${cf(p0)} em 2025. A ${r.sub&&iso==='BRA'?'projeção do IBGE e da ONU':'ONU'} aponta ${cf(p50)} em 2050 e ${cf(p100)} em 2100 (${g>=0?'+':'−'}${nf(Math.abs(g))}%)`+(AGE[0]!=null&&AGE[NI]!=null? `; os idosos vão de ${nf(AGE[0])}% para ${nf(AGE[NI])}%.` : '.')); }
  const f=IMFC[iso]; if(f){ const g=(Math.pow(f[6],1/6)-1)*100; parts.push(`O FMI projeta ${g>=0?'crescimento de':'queda de'} ${nf(Math.abs(g),1)}% ao ano na renda por pessoa de 2026 a 2031${c&&c.fis&&c.fis.debt? ` e dívida pública de ${nf(c.fis.debt[0])}% para ${nf(c.fis.debt[6])}% do PIB` : ''}.`); }
  return parts.length? `<div class="resumo">${parts.join(' ')}</div>` : ''; }
clsBlock = function(id){ const c=SIM.base.regions[id].cls[0];
  return `<h4>Classes de renda · 2025</h4><div class="clsbar">${c.map((v,k)=>`<i style="width:${v}%;background:${CLS[k][1]}" title="${CLS[k][0]}: ${nf(v,1)}%"></i>`).join('')}</div>
   <div class="clsleg">${c.map((v,k)=>`<span><i style="background:${CLS[k][1]}"></i>${CLS[k][0]}: <b style="color:var(--ink)">${nf(v,1)}%</b></span>`).join('')}</div>
   <div style="color:var(--mute);font-size:11.500px;margin-top:5px"><span class="dtag" style="--dc:${DCL.calc.c}"><i></i>cálculo do Atlas</span> Renda por pessoa por dia, em dólares PPP. Curva ajustada ao Gini${R[id].giniEst?' (estimado)':''} e à pobreza do Banco Mundial.</div>`; };
CMP_ROWS.length=0; CMP_ROWS.push(['pib','PIB per capita'],['popt','População'],['gini','Desigualdade (Gini)'],['pobreza','Pobreza'],['desemp','Desemprego'],['infl','Inflação'],['vida','Expectativa de vida'],['idade','65 anos ou mais'],['estab','Estabilidade'],['democ','Democracia'],['divida','Dívida pública'],['custo','Renda × custo de vida'],['energia','Eletricidade limpa'],['internet','Internet']);
cmpBlock = function(id){ if(!st.cmp || st.cmp===id) return ''; const row=([k,l])=>{ if(!MODE(k)) return ''; const y=nowYear(k); return `<span>${l} <small style="color:var(--mute)">${TLR[k]? y : ''}</small></span><b>${fmtOf(k,val(id,k,'base',y))}</b><em>${fmtOf(k,val(st.cmp,k,'base',y))}</em>`; };
  return `<h4>Comparação</h4><div class="cmp"><span></span><b>${R[id].name}</b><em>${R[st.cmp].name}</em>${CMP_ROWS.map(row).join('')}</div><div style="margin-top:6px"><button class="lnk" id="cmpoff">Encerrar comparação</button></div>`; };
panel = function(){
  if(st.tp) return tpPanel();
  if(st.city) return cityPanel();
  const el=document.getElementById('region'), id=st.sel; if(!id) return;
  const r=R[id], m=MODE(st.mode), t=tlOf(), v=val(id,st.mode), dy=dataYear(id, st.mode), d=dclOf(m.k);
  const sub = r.id!==r.iso.toLowerCase()? (DATA.names[r.iso]||'') : 'País';
  let big;
  if(v==null) big=`<div class="big"><strong style="font-size:20px">Sem dado</strong></div><div style="color:var(--mute);font-size:12.500px;margin-bottom:2px">${m.title}${t? ' · '+st.year : ''}</div>`;
  else if(m.type==='cat') big=`<div class="big"><strong style="font-size:20px">${CATS[m.k][v][0]}</strong></div><div style="color:var(--mute);font-size:12.500px;margin-bottom:2px">${m.title}${t? ' · '+st.year : ''}</div>`;
  else { const y0=RK0(), v0= t&&st.year!==y0? val(id,st.mode,'base',y0) : null, dv= v0==null? null : v-v0, g=GOOD[m.k];
    const dl= dv==null||['cresc','pop','infl'].includes(m.k)? '' : `<span class="delta ${g? (dv*g>=0?'up':'down') : ''}" style="${g?'':'color:var(--ink2)'}">${dv>=0?'▲':'▼'} ${m.fmt(Math.abs(dv)).replace('+','')} desde ${y0}</span>`;
    big=`<div class="big"><strong>${t&&d[0]==='ofi'&&st.year>2025? '≈ ' : ''}${m.fmt(v)}</strong></div><div style="color:var(--mute);font-size:12.500px;margin-bottom:2px">${m.title}${t? ' · '+st.year : ''}${dy&&dy!==st.year? ' · dado de '+dy : ''}</div>${dl}`; }
  const kp=(key,lab)=>{ if(!MODE(key)) return ''; const y=nowYear(key), b=val(id,key,'base',y), yy=dataYear(id,key,y)||(TLR[key]? y : dclFoto(key,id)); return `<div class="kpi" data-m="${key}"><small>${lab}</small><b>${fmtOf(key,b)}</b><span style="color:var(--mute)">${b==null? '' : yy}</span></div>`; };
  const popM=val(id,'popabs','base',2025);
  el.innerHTML = `<div class="rh"><div><h2>${r.name}</h2><div class="sub">${sub} · <button class="lnk" id="cmpon">${st.cmp===id?'comparando: clique em outra região':'comparar'}</button></div></div><button class="x" title="Fechar">✕</button></div>
   <div class="badges">${badge('bloco',val(id,'bloco'))}${badge('econ',val(id,'econ'))}</div>
   ${govLine(r)}
   ${big}<div class="dtagrow">${dclTag(m.k, id)}</div>${posLine(r)}${spark(id)}
   ${focusBlock(r)}
   ${resumo(id)}
   <button class="stbtn" onclick="openStats('${r.iso}')">Estatísticas completas de ${DATA.names[r.iso]||r.name} →</button>
   <details class="sec" id="panDet" ${st.pan?'open':''}><summary>Panorama completo</summary>
   ${r.sub? `<div class="lvl">Esta região <span>dados de ${r.name}</span></div>`:''}
   <div class="grid">
    ${kp('pib','PIB per capita')}
    <div class="kpi" data-m="popt"><small>População</small><b>${popM>=1e6? nf(popM/1e6,1)+' mi' : nf(popM/1e3)+' mil'}</b><span style="color:var(--mute)">2025</span></div>
    ${kp('pobreza','Pobreza (US$ 8,30/dia)')}${kp('gini','Desigualdade (Gini)')}${kp('estab','Estabilidade')}${kp('custo','Renda × custo de vida')}
   </div>
   ${cmpBlock(id)}
   ${clsBlock(id)}
   <h4>Do que vive</h4><div class="path">${badge('econ',val(id,'econ'))}</div>
   ${r.sub? `<div class="lvl">País · ${DATA.names[r.iso]} <span>dados nacionais, iguais em todas as regiões</span></div>`:''}
   ${countryBlock(r)}
   ${riskBlock(r)}
   ${obsBlock(r)}
   </details>
   <div class="warn">${r.sub? 'Região dentro de um país: demografia, governança e pobreza seguem os dados nacionais quando não há dado da região. ':''}${r.fmi?'PIB de 2025 do FMI. ':''}${r.est.length? 'Sem dado oficial para: '+r.est.map(e=>EST_LAB[e]).join(', ')+' (valor estimado). ':''}Cada número traz a fonte na legenda do mapa. O Atlas não faz projeções próprias: o que passa de hoje vem da ONU, do IBGE ou do FMI.</div>`;
  el.querySelector('.x').onclick=()=>select(null);
  el.querySelector('#panDet').addEventListener('toggle', e=>{ st.pan=e.target.open; });
  el.querySelector('#cmpon').onclick=()=>{ st.cmp = st.cmp===id? null : id; panel(); };
  const off=el.querySelector('#cmpoff'); if(off) off.onclick=()=>{ st.cmp=null; panel(); };
  el.querySelectorAll('.kpi[data-m]').forEach(x=>x.onclick=()=>setMode(x.dataset.m));
  el.querySelectorAll('.tdgo').forEach(b=>b.onclick=()=>{ const q=DEST[+b.dataset.i]; selectTp('turpts', q); flyLL(q.lng, q.lat, 3.4); });
  const eb=document.getElementById('egOpen2'); if(eb) eb.onclick=()=>openEg();
};
govLine = function(r){ const g=GOV[r.iso]; if(!g) return ''; const yr2=nowYear('regime'), reg=val(r.id,'regime','base',yr2), d=val(r.id,'democ','base',nowYear('democ'));
  return `<div class="govl"><b>${g.txt}</b>${reg&&CATS.regime[reg]? ` · em ${yr2}: `+CATS.regime[reg][0]+(d!=null?` (democracia ${nf(d)} de 100)`:''):''}</div>`; };
countryBlock = function(r){ const yy=clampY(st.year,2025,END), iso=r.iso, c=CTRY[iso], d=DEMO[iso], mr=MAINREG[iso]||r, rows=[], [i,f]=stepPos(yy), at=a=> a&&a[i]!=null? a[i]+((a[i+1]??a[i])-a[i])*f : null;
  if(c&&c.pop) rows.push(['População do país', cf(c.pop[yy-2025])]);
  if(d){ const md=at(d.med), tf=at(d.tfr), e0=at(d.e0); if(md!=null) rows.push(['Idade mediana', nf(md,1)+' anos']); if(tf!=null) rows.push(['Filhos por mulher', nf(tf,2)]); if(e0!=null) rows.push(['Expectativa de vida', nf(e0,1)+' anos']); }
  const old=cval(iso,'idade','base',yy); if(old!=null) rows.push(['65 anos ou mais', nf(old,1)+'%']);
  const mg= c&&c.mig&&c.pop? c.mig[yy-2025]/Math.max(1,c.pop[yy-2025])*1000 : null; if(mg!=null) rows.push(['Saldo migratório', (mg>0?'+':'')+nf(mg,1)+' por mil hab.']);
  const dv= yy<=2031? val(mr.id,'divida','base',yy) : null; if(dv!=null) rows.push([`Dívida pública (FMI, ${yy})`, nf(dv)+'% do PIB']);
  return rows.length? `<div class="risk" style="margin-top:6px"><small>${DATA.names[iso]||r.name} em ${yy} · ONU${yy>2025?', projeção média':''}</small>${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>` : ''; };
// bloco "em foco" dos indicadores com série histórica: o país contra a mediana do mundo
const _focusBlock40 = focusBlock;
focusBlock = function(r){ const m=MODE(st.mode), k=m.hist || ({cresc:'cresc'})[m.k];
  if(k && HIST.c[r.iso] && HIST.c[r.iso][k]){ const t=tlOf(), y=clampY(st.year,t[0],t[1]), h=hGet(r.iso,k,y), w=worldMed(k)[y-HY0], h0=hGet(r.iso,k,t[0],0), rk=(HIST.rank[k]||{})[r.iso], rows=[];
    if(h) rows.push([`${DATA.names[r.iso]||r.name} em ${h[1]}`, m.fmt(h[0])]); if(w!=null) rows.push([`Mediana dos países em ${y}`, m.fmt(w)]); if(h0&&h&&h0[1]!==h[1]) rows.push([`Em ${h0[1]}`, m.fmt(h0[0])]); if(rk) rows.push([`Posição no último dado (${rk[1]})`, `${rk[2]}º de ${rk[3]} países, do maior para o menor`]);
    return rows.length? `<div class="focus"><small>Em foco · ${m.label} ${r.sub?'<span class="tagp">país</span>':''}</small><div class="risk" style="border:0;padding:0;margin:0">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div></div>` : ''; }
  if(m.k==='gini' || m.k==='pobreza' || m.k==='classe'){ const o=DATA.obs[r.iso]||{}, rows=[]; if(o.gini!=null) rows.push(['Gini', nf(o.gini,1)]); if(o.pov!=null) rows.push(['Abaixo de US$ 8,30 por dia', nf(o.pov,1)+'%']); const e=hGet(r.iso,'pobreza',HYN,12); if(e) rows.push([`Pobreza extrema (US$ 3,00 por dia, ${e[1]})`, nf(e[0],1)+'%']); if(o.unemp!=null) rows.push(['Desemprego', nf(o.unemp,1)+'%']);
    return rows.length? `<div class="focus"><small>Em foco · renda e pobreza ${r.sub?'<span class="tagp">país</span>':''}</small><div class="risk" style="border:0;padding:0;margin:0">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div><div class="sub2" style="margin-top:4px">Banco Mundial, pesquisa domiciliar mais recente de cada país.</div></div>` : ''; }
  return _focusBlock40(r); };

// ---------------- 8. estatísticas por país
statsCards = function(){
  const el=document.getElementById('stCards'); if(!el) return; const iso=SS.iso, cmp=SS.cmp, y=SS.y||2025, g=GOV[iso]||{}, d=DEMO[iso], C=CTRY[iso], H=HIST.c[iso]||{}, Hc=HIST.c[cmp]||{};
  const nmC=DATA.names[cmp]||'', main=MAINREG[iso]||(CREG[iso]||[])[0], XT=[1950,1975,2000,2025,2050,2075,2100]; let h='';
  const obsT=`<span class="dtag" style="--dc:${DCL.obs.c}"><i></i>observado</span>`, ofiT=s=>`<span class="dtag" style="--dc:${DCL.ofi.c}"><i></i>projeção oficial · ${s}</span>`, calcT=`<span class="dtag" style="--dc:${DCL.calc.c}"><i></i>cálculo do Atlas</span>`;
  // 1. governo e regime
  const reg=main&&val(main.id,'regime','base',nowYear('regime')), dm=main&&val(main.id,'democ','base',nowYear('democ'));
  const IDXV=[['poly','Democracia eleitoral','#7fb0d0'],['lib','Democracia liberal','#2f6db3'],['civ','Liberdades civis','#3fa39b'],['exp','Liberdade de expressão','#6fae9a'],['rule','Estado de direito','#d1a443'],['gen','Igualdade de gênero','#c47a8e'],['corr','Corrupção política (mais = pior)','#b84a33']];
  const dser= VD&&VD.d[iso]? VD.d[iso].map((v,i)=>[VD.y0+i, v<0? null : v]) : (g.ph||[]).map(p=>[p[0],p[1]*100]), dcm= cmp&&VD&&VD.d[cmp]? VD.d[cmp].map((v,i)=>[VD.y0+i, v<0? null : v]) : null;
  h+=`<div class="sc"><h4>Governo e regime</h4><div class="sub2">${obsT} Sistema: CIA World Factbook. Índices: V-Dem v16 (${g.ano||'sem dado'}), de 0 a 1.</div>
   <p><b style="color:var(--ink)">${g.txt||'Sem classificação'}</b>${g.fed?' · federação':''}</p><div class="badges" style="margin:8px 0">${g.sis?badge('sistema',g.sis):''}${reg&&CATS.regime[reg]?badge('regime',reg):''}${main?badge('bloco',val(main.id,'bloco')):''}</div>
   ${g.poly!=null? IDXV.map(([k,l,c])=>g[k]==null?'':`<div class="ib"><span>${l}</span><div class="tr"><i style="width:${g[k]*100}%;background:${c}"></i></div><b>${nf(g[k],2)}</b></div>`).join('') : '<div class="nodata">O V-Dem não cobre este território.</div>'}
   ${dser.length? `<div class="sub2" style="margin:10px 0 2px">Democracia eleitoral, ${dser[0][0]} a ${dser[dser.length-1][0]} (0 a 100)${dm!=null? ` · último: <b style="color:var(--ink)">${nf(dm)}</b>`:''}</div>`+chart({H:120, x:[dser[0][0],dser[dser.length-1][0]], y:[0,100], xt:[1950,1975,2000,dser[dser.length-1][0]].filter(v=>v>=dser[0][0]), hl:[50], fmt:v=>nf(v), series:[{pts:dser, col:'#f6d98f', w:2}].concat(dcm?[{pts:dcm, col:'#5fd0c5', w:1.400, dash:'4 3'}]:[])})+(dcm? lgd([['#f6d98f',DATA.names[iso]||iso],['#5fd0c5',nmC,1]]) : '') : ''}</div>`;
  // 2. pirâmide
  const a=demoAt(iso,y);
  h+=`<div class="sc"><h4>Pirâmide etária · ${y}</h4><div class="sub2">${y>2025? ofiT('ONU') : obsT} ONU, WPP 2024, variante média. Mude o ano no controle do topo deste painel. ${SS.pct||cmp?'Em % da população.':'Em pessoas; a escala é fixa para todos os anos.'} <button class="lnk" id="stPct">${SS.pct||cmp?'ver em pessoas':'ver em %'}</button></div>${pyramid(iso,y,SS.pct||!!cmp,cmp)}
   ${a? `<div class="kv"><div><small>População</small><b>${cf(a.tot)}</b></div><div><small>Idade mediana</small><b>${nf(a.med,1)} anos</b></div><div><small>Filhos por mulher</small><b>${nf(a.tfr,2)}</b></div><div><small>0 a 14 anos</small><b>${nf(a.young,1)}%</b></div><div><small>15 a 64 anos</small><b>${nf(a.work,1)}%</b></div><div><small>65 ou mais</small><b>${nf(a.old,1)}%</b></div><div><small>Dependentes por 100 em idade ativa</small><b>${nf((a.young+a.old)/a.work*100)}</b></div><div><small>Idosos por 100 em idade ativa</small><b>${nf(a.old/a.work*100)}</b></div><div><small>Expectativa de vida</small><b>${nf(a.e0,1)} anos</b></div></div>`:''}</div>`;
  // 3. população e demografia
  const dsr=(dd,k,col,dash)=> dd? [{pts:dd.h.y.map((yy,i)=>[yy,dd.h[k][i]]).concat(STEPS.map((yy,i)=>[yy, k==='pop'? CTRY[dd.iso].pop[yy-2025] : dd[k==='tfr'?'tfr':'e0'][i]])), col, w:dash?1.300:2, dash}] : [];
  if(d) d.iso=iso; const dc=DEMO[cmp]; if(dc) dc.iso=cmp;
  h+=`<div class="sc"><h4>População · 1950 a ${END}</h4><div class="sub2">${obsT} até 2023 · ${ofiT('ONU')} depois (variante média).</div>${chart({x:[1950,END], xt:XT, split:2025, now:y, zero:true, series:dsr(d,'pop','#f6d98f').concat(dsr(dc,'pop','#5fd0c5','4 3'))})}
   ${lgd([['#f6d98f',DATA.names[iso]||iso]].concat(dc?[['#5fd0c5',nmC,1]]:[]))}
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px"><div><div class="sub2" style="margin:0">Filhos por mulher</div>${chart({W:165,H:110,L:26, x:[1950,END], xt:[1950,2025,2100], split:2025, now:y, hl:[2.1], fmt:v=>nf(v,1), series:dsr(d,'tfr','#8fc8b4').concat(dsr(dc,'tfr','#5fd0c5','4 3'))})}</div><div><div class="sub2" style="margin:0">Expectativa de vida</div>${chart({W:165,H:110,L:26, x:[1950,END], xt:[1950,2025,2100], split:2025, now:y, fmt:v=>nf(v), series:dsr(d,'e0','#c47a8e').concat(dsr(dc,'e0','#5fd0c5','4 3'))})}</div></div></div>`;
  // 4. renda por pessoa: Banco Mundial até 2024, FMI de 2025 a 2031
  const pcOf=(c2,Hx)=>{ const rs=CREG[c2]||[]; let p=0,s=0; rs.forEach(r=>{ const w=SIM.base.regions[r.id].pop[0]; p+=w; s+=r.x0*w; }); const pc0= p? s/p : null, f=IMFC[c2], lh=lastOf(Hx.pib_pc), k= lh&&pc0? pc0/lh[0] : 1;
    return {pc0, hist:(Hx.pib_pc||[]).map((v,i)=>[HIST.years[i], v==null?null:v*k]), fmi: pc0&&f? f.map((x,i)=>[2025+i, pc0*x]) : (pc0? [[2025,pc0]] : [])}; };
  const P1=pcOf(iso,H), P2= cmp? pcOf(cmp,Hc) : null;
  h+=`<div class="sc"><h4>Renda por pessoa · 1990 a 2031</h4><div class="sub2">PIB per capita em dólares de paridade de poder de compra. ${obsT} Banco Mundial até 2025, em dólares constantes, reescalado para o último ano observado coincidir com o valor de 2025 · ${ofiT('FMI')} de 2026 a 2031.</div>
   ${chart({x:[1990,2031], xt:[1990,2000,2010,2025,2031], split:2025, zero:true, fmt:v=>cf(v,0), series:[{pts:P1.hist, col:'#d8dfeb', w:2},{pts:P1.fmi, col:'#6fb6e0', w:2.200, dash:'5 3'}].concat(P2?[{pts:P2.hist.concat(P2.fmi), col:'#5fd0c5', w:1.300, dash:'4 3'}]:[])})}
   ${lgd([['#d8dfeb','Observado'],['#6fb6e0','Projeção do FMI',1]].concat(P2?[['#5fd0c5',nmC,1]]:[]))}
   <div class="kv"><div><small>2025</small><b>${P1.pc0? 'US$ '+cf(P1.pc0,0) : '—'}</b></div><div><small>2031 (FMI)</small><b>${P1.fmi.length>1? '≈ US$ '+cf(P1.fmi[6][1],0) : '—'}</b></div><div><small>Crescimento ao ano, 2026–2031</small><b>${P1.fmi.length>1? nf((Math.pow(P1.fmi[6][1]/P1.fmi[0][1],1/6)-1)*100,1)+'%' : '—'}</b></div></div></div>`;
  // 5. classes de renda (cálculo do Atlas sobre Gini e pobreza)
  { const rs=CREG[iso]||[], c=[0,0,0,0]; let p=0; rs.forEach(r=>{ const o=SIM.base.regions[r.id], w=o.pop[0]; p+=w; o.cls[0].forEach((v,k)=>c[k]+=v*w); }); const CL=[['Pobres (até US$ 8,30 por dia)','#b84a33'],['Baixa (até US$ 25)','#e0a25a'],['Média (até US$ 120)','#6fae9a'],['Alta','#2f6db3']], o=DATA.obs[iso]||{};
    if(p) h+=`<div class="sc"><h4>Renda, pobreza e desigualdade</h4><div class="sub2">${obsT} Gini, pobreza e desemprego: Banco Mundial, último dado. ${calcT} A barra de classes é uma curva ajustada ao Gini e à pobreza; é estimativa, não medição.</div>
     <div class="kv"><div><small>Gini</small><b>${o.gini!=null? nf(o.gini,1) : '—'}</b></div><div><small>Abaixo de US$ 8,30 por dia</small><b>${o.pov!=null? nf(o.pov,1)+'%' : '—'}</b></div><div><small>Desemprego</small><b>${o.unemp!=null? nf(o.unemp,1)+'%' : '—'}</b></div></div>
     <div class="clsbar" style="margin-top:10px">${c.map((v,k)=>`<i style="width:${v/p}%;background:${CL[k][1]}" title="${CL[k][0]}: ${nf(v/p,1)}%"></i>`).join('')}</div>${lgd(CL.map(([l,cc],k)=>[cc, `${l}: ${nf(c[k]/p,1)}%`]))}</div>`; }
  // 6. estrutura da economia
  const va=(k,col)=>({pts:(H[k]||[]).map((v,i)=>[HIST.years[i],v]), col, w:2});
  h+=`<div class="sc"><h4>Estrutura da economia</h4><div class="sub2">${obsT} Valor adicionado por setor em % do PIB, 1990 a 2025 (Banco Mundial).</div>${chart({x:[1990,2025], xt:[1990,2000,2010,2025], y:[0,85], fmt:v=>nf(v)+'%', series:[va('serv_va','#d1a443'),va('ind_va','#5b84b1'),va('agro_va','#7fa650')]})}${lgd([['#d1a443','Serviços'],['#5b84b1','Indústria (com mineração e construção)'],['#7fa650','Agropecuária']])}
   ${main? `<div class="sub2" style="margin:10px 0 4px">Do que vive hoje ${calcT}</div><div class="path">${badge('econ',val(main.id,'econ'))}</div>`:''}</div>`;
  // 7. comércio exterior
  const P=PROD[iso], TRD=(DATA.trade||{})[iso];
  h+=`<div class="sc"><h4>Comércio exterior</h4><div class="sub2">${obsT} Bens por grupo de produto${P?' ('+P.y+')':''} e destino das exportações. Banco Mundial (WITS).</div>
   ${P? `<div class="sub2" style="margin:0 0 2px;color:var(--ink2)">Exporta</div>`+P.x.slice(0,7).map(([k,v])=>`<div class="hb"><span>${CATS.produto[k][0]}</span><div class="tr"><i style="width:${v/P.x[0][1]*100}%;background:${CATS.produto[k][1]}"></i></div><b>${nf(v*100,1)}%</b></div>`).join('')+`<div class="sub2" style="margin:8px 0 2px;color:var(--ink2)">Importa</div>`+P.m.slice(0,4).map(([k,v])=>`<div class="hb"><span>${CATS.produto[k][0]}</span><div class="tr"><i style="width:${v/P.m[0][1]*100}%;background:${CATS.produto[k][1]}"></i></div><b>${nf(v*100,1)}%</b></div>`).join('')+
     `<div class="kv"><div><small>Concentração das exportações</small><b>${nf(P.hhi*100)} de 100</b></div><div><small>Alimentos nas importações</small><b>${nf(P.food_m*100,1)}%</b></div><div><small>Combustíveis nas importações</small><b>${nf(P.fuel_m*100,1)}%</b></div></div>` : '<div class="nodata">Sem dado de comércio por produto.</div>'}
   ${typeof prodBlock==='function'? prodBlock(iso,10,true) : ''}
   ${TRD? `<div class="sub2" style="margin:10px 0 2px;color:var(--ink2)">Principais destinos</div><p>${TRD.p.slice(0,6).map(([k,w])=>`${DATA.names[k]||k} <b style="color:var(--ink)">${nf(w*100)}%</b>`).join(' · ')}</p>`:''}</div>`;
  // 7a. posição no mundo, hoje
  { const KEY=['pib','popt','cresc','infl','desemp','gini','pobreza','divida','estab','democ','mediana','idade','vida','migr','internet','co2_pc'].filter(k=>MODE(k));
    const rowsP=KEY.map(k=>{ const yy=nowYear(k), [p,n]=rankPos(iso,k,'c','base',yy), v=cval(iso,k,'base',yy); if(!p||v==null) return ''; const dy= main? dataYear(main.id,k,yy) : null; return `<tr class="r" data-m="${k}"><td>${MODE(k).label}</td><td class="n"><b>${MODE(k).fmt(v)}</b></td><td class="n">${dy||(TLR[k]? yy : '')}</td><td class="n"><b>${p}º</b> de ${n}</td></tr>`; }).join('');
    if(rowsP) h+=`<div class="sc"><h4>Posição no mundo</h4><div class="sub2">Lugar do país entre os que têm dado e mais de 300 mil habitantes, do maior para o menor valor, no dado mais recente de cada indicador. Estar no alto nem sempre é bom (dívida, inflação). Toque numa linha para abrir o mapa.</div><div class="stt pwt"><table><tr><th>Indicador</th><th class="n">Valor</th><th class="n">Ano</th><th class="n">Posição</th></tr>${rowsP}</table></div></div>`; }
  // 7b. migração
  const MG=MIGD[iso], nmk=k=>DATA.names[k]||k;
  if(MG||(C&&C.mig)){ const hist=MG&&MG.h? MG.h : [], prj=C&&C.mig? C.mig.map((v,i)=>[2025+i,v]) : [], bars=(arr,col)=>arr&&arr.length? arr.slice(0,6).map(([k,v])=>`<div class="hb"><span>${nmk(k)}</span><div class="tr"><i style="width:${v/arr[0][1]*100}%;background:${col}"></i></div><b>${cf(v)}</b></div>`).join('') : '<div class="nodata" style="padding:6px 0">Sem dado.</div>', last=hist.length? hist[hist.length-1] : null;
    h+=`<div class="sc"><h4>Migração</h4><div class="sub2">Saldo migratório por ano (quem chega menos quem sai). ${obsT} ONU até 2023 · ${ofiT('ONU')} depois. Origens e destinos: estoque de migrantes da ONU, 2024.</div>
     ${chart({x:[1950,END], xt:XT, split:2025, now:y, hl:[0], fmt:v=>cf(v,0), series:[{pts:hist, col:'#d8dfeb', w:1.800},{pts:prj, col:'#6fb6e0', w:2, dash:'5 3'}]})}${lgd([['#d8dfeb','Observado'],['#6fb6e0','Projeção da ONU',1]])}
     <div class="kv"><div><small>Saldo em ${last? last[0] : '—'}</small><b>${last? (last[1]>0?'+':'')+cf(last[1]) : '—'}</b></div><div><small>Estrangeiros no país</small><b>${MG&&MG.imi!=null? cf(MG.imi)+(MG.imi_pct!=null?` (${nf(MG.imi_pct,1)}%)`:'') : '—'}</b></div><div><small>Nascidos no país vivendo fora</small><b>${MG&&MG.emi!=null? cf(MG.emi) : '—'}</b></div></div>
     ${MG? `<div class="mgc" style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:10px"><div><div class="sub2" style="margin:0 0 2px;color:var(--ink2)">De onde vem quem chegou</div>${bars(MG.de,'#5fd0c5')}</div><div><div class="sub2" style="margin:0 0 2px;color:var(--ink2)">Para onde foi quem saiu</div>${bars(MG.para,'#ff9650')}</div></div>`:''}</div>`; }
  // 7c. riscos e conflitos
  { const cc=CONF.c[iso], hc=HAZ.c[iso]||{}, rows=main? riskRows(main) : [];
    if(rows.length||cc) h+=`<div class="sc"><h4>Riscos e conflitos</h4><div class="sub2">${obsT} Situação de hoje e frequência histórica. Conflitos: UCDP (Uppsala). Terremotos: USGS. Ciclones: NOAA. Enchente e seca: WRI Aqueduct. Risco geral: INFORM.${(CREG[iso]||[]).length>1?' Valores de terremoto e ciclone são da região mais populosa; veja as outras no mapa.':''}</div>
     ${cc&&cc.h&&cc.h.some(p=>p[1]>0)? `<div class="sub2" style="margin:0;color:var(--ink2)">Mortes em conflitos por ano, desde 1989</div>`+chart({H:110, x:[cc.h[0][0],cc.h[cc.h.length-1][0]], xt:[1989,2000,2010,2020].filter(v=>v>=cc.h[0][0]), zero:true, fmt:v=>cf(v,0), series:[{pts:cc.h, col:'#ff5f55', w:2}]}) : ''}
     <div class="risk" style="border:0;padding:0;margin:8px 0 0">${rows.map(([l,v])=>`<div><span>${l}</span><span>${v}</span></div>`).join('')}</div>
     ${hc.top&&hc.top.length? `<div class="sub2" style="margin:10px 0 2px;color:var(--ink2)">Terremotos, tsunamis e erupções mais letais desde 1900</div><p>${hc.top.map(q=>`${q[0]} · ${q[1]} · <b style="color:var(--ink)">${cf(q[3])} mortes</b>`).join('<br>')}</p>`:''}</div>`; }
  // 7d. transportes
  { const tb=transpBlock(iso); if(tb) h+=`<div class="sc"><h4>Transportes e infraestrutura</h4><div class="sub2">${obsT} Banco Mundial (ano entre parênteses), FMI PortWatch, OurAirports, TeleGeography.</div>${tb}</div>`; }
  // 8. projeções oficiais além da população: dívida (FMI) e envelhecimento (ONU)
  { const fd=C&&C.fis&&C.fis.debt, ag=main? SIM.base.regions[main.id].age : null, mini=(lab,o)=>`<div><div class="sub2" style="margin:0">${lab}</div>${chart(Object.assign({W:165,H:104,L:28}, o))}</div>`;
    if(fd||ag) h+=`<div class="sc"><h4>Projeções oficiais</h4><div class="sub2">${ofiT('FMI e ONU')} O Atlas repete os números publicados, sem ajuste.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
     ${fd? mini('Dívida pública, 2025–2031 (% do PIB, FMI)', {x:[2025,2031], xt:[2025,2028,2031], fmt:v=>nf(v), series:[{pts:fd.map((v,i)=>[2025+i,v]), col:'#6fb6e0', w:2.200}]}) : ''}
     ${ag&&ag[0]!=null? mini('65 anos ou mais, 2025–2100 (%, ONU)', {x:[2025,END], xt:[2025,2060,2100], now:y, fmt:v=>nf(v), series:[{pts:ag.map((v,i)=>[STEPS[i],v]), col:'#6fb6e0', w:2.200}]}) : ''}</div></div>`; }
  el.innerHTML=h;
  const b=document.getElementById('stPct'); if(b) b.onclick=()=>{ SS.pct=!SS.pct; statsCards(); };
  el.querySelectorAll('tr.r[data-m]').forEach(x=>x.onclick=()=>{ document.getElementById('stats').classList.remove('open'); setMode(x.dataset.m); if(main){ select(main.id); flyTo(main.id); } });
  const yb=document.getElementById('stY'); if(yb){ yb.textContent=y; document.getElementById('stR').value=y; }
};

// ---------------- 9. "Sobre os dados"
const FONTES = [
  ['Renda, crescimento, inflação, pobreza, desemprego, saúde, educação','Banco Mundial, World Development Indicators','CC BY 4.0'],
  ['PIB e dívida de 2025 a 2031','FMI, World Economic Outlook','uso com citação'],
  ['População, pirâmide, fecundidade, expectativa de vida, migração','ONU, World Population Prospects 2024','CC BY 3.0 IGO'],
  ['Estados do Brasil (população, migração, religião)','IBGE: Projeções da População (2024) e Censo 2022','uso livre com citação'],
  ['Regiões dentro de países (renda, setores)','OCDE, Regional Database','uso com citação'],
  ['Regime político e democracia','V-Dem v16, via Our World in Data','CC BY-SA 4.0 / CC BY'],
  ['Estabilidade política','Banco Mundial, Worldwide Governance Indicators','CC BY 4.0'],
  ['Florestas, poluição do ar, água, áreas protegidas, gases de efeito estufa','Banco Mundial (FAO, OMS, ONU Meio Ambiente, EDGAR)','CC BY 4.0'],
  ['Assistência social','Banco Mundial, ASPIRE','CC BY 4.0'],
  ['Sistema de governo, religião, língua, etnia','CIA World Factbook','domínio público'],
  ['Alinhamento geopolítico','Votos na ONU (Bailey, Strezhnev e Voeten), WITS e lista de tratados do Atlas','dados abertos; índice do Atlas'],
  ['Comércio por produto e por parceiro','Banco Mundial WITS / UN Comtrade','uso com citação'],
  ['Comércio por produto (ficha do país e grupo Produtos)','CEPII, BACI (sobre o UN Comtrade)','Etalab 2.0, uso livre com citação'],
  ['Produção agrícola e pecuária por país','FAO, FAOSTAT','CC BY 4.0'],
  ['Estados do Brasil: lavouras, rebanho e exportação','IBGE (PAM e PPM) e Comex Stat (MDIC)','uso livre com citação'],
  ['Eletricidade, matriz e carbono','Ember e Energy Institute, via Our World in Data','CC BY 4.0'],
  ['Usinas, dutos, minas, siderurgia','Global Energy Monitor','CC BY 4.0'],
  ['Portos, carga e gargalos','FMI PortWatch','uso com citação'],
  ['Aeroportos (local e nome)','OurAirports','domínio público'],
  ['Passageiros por aeroporto e por rota','FAA e BTS (EUA), Eurostat (Europa), ANAC (Brasil), Wikidata (demais países)','domínio público, CC BY 4.0 e CC0'],
  ['Rotas sem número de voos','OpenFlights (base de 2014)','ODbL'],
  ['Cabos submarinos','TeleGeography, Submarine Cable Map (<a href="https://www.submarinecablemap.com" target="_blank" rel="noopener">submarinecablemap.com</a>)','mapa público em CC BY-SA 4.0; uso comercial dos dados exige licença'],
  ['Ferrovias, rodovias, contornos','Natural Earth','domínio público'],
  ['Bandeiras','Países: Flagpedia (flagcdn.com). Estados do Brasil, da Austrália, províncias do Canadá, Califórnia, Somalilândia e Chipre do Norte: Wikimedia Commons','domínio público ou licença livre, conforme o arquivo'],
  ['Conflitos','UCDP, Universidade de Uppsala','CC BY 4.0'],
  ['Terremotos, vulcões, ciclones','USGS, Smithsonian, NOAA IBTrACS','domínio público'],
  ['Enchentes e secas','WRI Aqueduct 4.0; Atlas Digital de Desastres (Brasil)','CC BY 4.0'],
  ['Clima e vulnerabilidade','WorldClim 2.1; ND-GAIN','uso com citação'],
  ['Turismo (chegadas e receitas)','UN Tourism, via Our World in Data; Banco Mundial','uso não comercial com citação; conferir antes de uso comercial'],
  ['Patrimônio Mundial','Lista do Patrimônio Mundial (<a href="https://whc.unesco.org" target="_blank" rel="noopener">whc.unesco.org</a>). Copyright © 1992–2026 UNESCO/World Heritage Centre. Todos os direitos reservados. Nomes em português: Wikidata','uso não comercial com crédito e link; Wikidata em CC0'],
  ['Custo de vida nas cidades','<a href="https://www.numbeo.com" target="_blank" rel="noopener">Numbeo.com</a> (nov/2026)','livre para uso pessoal e não comercial com link; uso comercial exige licença paga'],
];
howItWorks = function(){ const n=k=>MODES.filter(m=>dclOf(m.k)[0]===k).length, tl=MODES.filter(m=>TLR[m.k]).length;
  return `<h4>O que é</h4>
  <p>O Atlas do Mundo reúne num mapa só o que fontes oficiais e acadêmicas publicam sobre os países: economia, população, política, energia, comércio, riscos, transportes, turismo e cultura. São ${MODES.length} mapas, ${DATA.regions.length} regiões e ${DATA.cities.length} cidades. Cada número traz a fonte e o ano.</p>
  <p><b style="color:var(--ink)">O Atlas não faz projeções próprias.</b> O que aparece depois de hoje é só o que a ONU, o IBGE e o FMI publicam. Onde não existe projeção oficial, o mapa mostra o dado mais recente e para aí.</p>
  <h4>Os selos</h4>
  <p><span class="dtag" style="--dc:${DCL.obs.c}"><i></i>Observado</span> ${n('obs')} mapas. ${DCL.obs.t}</p>
  <p><span class="dtag" style="--dc:${DCL.ofi.c}"><i></i>Projeção oficial</span> ${n('ofi')} mapas. ${DCL.ofi.t}</p>
  <p><span class="dtag" style="--dc:${DCL.calc.c}"><i></i>Cálculo do Atlas</span> ${n('calc')} mapas. ${DCL.calc.t}</p>
  ${n('est')? `<p><span class="dtag" style="--dc:${DCL.est.c}"><i></i>Estimativa publicada</span> ${n('est')} mapas. ${DCL.est.t}</p>`:''}
  <h4>A linha do tempo</h4>
  <p>${tl} mapas têm série no tempo, e cada um tem a sua faixa de anos: a população vai de 2025 a 2100 (ONU); fecundidade, expectativa de vida e migração vão de 1950 a 2100; democracia e regime vêm desde 1950; os indicadores do Banco Mundial, de 1990 até o último ano publicado; PIB e dívida seguem até 2031 (FMI). Na parte projetada a linha do tempo avisa de quem é a projeção. Os outros mapas são fotos: a linha do tempo trava e mostra de quando é o dado.</p>
  <p>Quando falta o dado de um ano numa série, o mapa usa o mais recente dos três anos anteriores e a caixa do país mostra o ano verdadeiro.</p>
  <h4>O que é cálculo do Atlas</h4>
  <p>Alguns mapas juntam dados observados num índice ou numa classificação: risco climático, alinhamento geopolítico, do que cada lugar vive, dependência de fontes voláteis, classes de renda, diversidade e custo de vida “na mesma situação”. A legenda de cada um explica a conta. São descrições do presente, não previsões, e os pesos são escolha do Atlas.</p>`; };
aboutPanel = function(){
  document.getElementById('aboutBox').innerHTML=`<div class="rh"><div><h2>Sobre os dados</h2><p>De onde vem cada número, o que é medido, o que é projeção oficial e o que é cálculo do Atlas.</p></div><button class="x" id="aboutX">✕</button></div>${howItWorks()}
  <h4>Fontes</h4>
  <table><tr><th>Assunto</th><th>Fonte</th><th>Licença ou condição</th></tr>${FONTES.map(f=>`<tr><td>${f[0]}</td><td>${f[1]}</td><td>${f[2]}</td></tr>`).join('')}</table>
  <p style="font-size:12.500px;color:var(--mute);margin-top:6px">O Atlas do Mundo é gratuito e não tem anúncios nem fins comerciais. A coluna de licença é um resumo para orientação: três fontes (Numbeo, UNESCO e TeleGeography) só permitem o uso nessa condição, e passar a ter anúncio ou produto pago exige rever os termos delas.</p>
  <h4>Fronteiras e nomes</h4>
  <p>Os contornos vêm da base pública Natural Earth. Territórios em disputa ou sem reconhecimento amplo (como Kosovo, Somalilândia, Chipre do Norte, Saara Ocidental, Taiwan e Siachen) aparecem separados porque a base os separa. Isso não é posição do Atlas sobre soberania.</p>
  <h4>Onde não há dado</h4>
  <p>O Atlas não inventa número. País ou território sem dado oficial aparece em cinza, como “sem dado”. É o caso do PIB de Cuba, Coreia do Norte e Eritreia e de vários territórios pequenos.</p>
  <h4>Limites conhecidos</h4>
  <p>Passageiros por aeroporto têm fonte oficial nos Estados Unidos, na Europa e no Brasil; nos outros países vêm do Wikidata, com anos diferentes. Rotas aéreas com número de passageiros cobrem as que tocam esses três blocos; as demais são de uma base de 2014 e aparecem sem número. Conflitos incluem violência entre grupos criminosos. Religião, língua e etnia têm anos diferentes em cada país; onde a fonte junta os cristãos em “outras religiões” (como no Barein), o mapa de cristãos mostra zero. O comércio por produto de 2024 ainda pode ser revisado. O custo de vida depende de preços informados por usuários do Numbeo.</p>
  ${glossary()}`;
  document.getElementById('aboutX').onclick=()=>document.getElementById('about').classList.remove('open'); };

// ---------------- 10. arranque
drawSegs = function(){ seg(document.getElementById('view'), VIEWS, st.view, setView); };
drawSegs(); drawModes(); legend(); marks(); tlDraw(); setYear(st.year);

// ======================= Atlas do Mundo v0.40, parte 2: carga sob demanda, celular, busca, link e imagem =======================
// ---------------- 11. dados sob demanda
var NEED = {logist:['ports','air','rail','roads'], mar:['ports','air','lanes'], carga:['ports','air'], aereo:['ports','air','routes'], trilho:['ports','air','rail'], cabos:['ports','air','cab'],
  eg:['ports','lanes','cab'], energia:['plants'], matriz:['plants'], dutos:['pipes'], extra:['extra'], indus:['indus'],
  sismo:['quakes'], ciclone:['storms'], conflito:['confpts'], migr:['migd'], cresc:['hist'], gini:['hist'], pobreza:['hist'], assist:['hist'], pxexp:['prodp'], pximp:['prodp'], pxprod:['prodp']};
for(const k in HMODES) NEED[k]=['hist'];
function needData(k){ if(!NEED) return null; const n=(NEED[k]||[]).slice(); if(k==='eg'){ if(st.egL.has('fer')) n.push('rail'); if(st.egL.has('dut')) n.push('pipes'); } return loadChunks(n); }
function applyChunk(name, d){
  switch(name){
    case 'ports': TR.ports=d; break;
    case 'prodp': window.PRODP=d; break;
    case 'flags': window.ATLAS_FLAGS=d; break;
    case 'air': TR.air=d; for(const k in AIRBY) delete AIRBY[k]; d.forEach(a=>AIRBY[a[2]]=a); break;
    case 'routes': TR.routes=d; break;
    case 'roads': TR.roads=d; break;
    case 'rail': TR.rail=d; RAILS.length=0; d.forEach(r=>RAILS.push(Array.isArray(r[0])&&Array.isArray(r[0][0])? {path:r[0], iso:r[1], km:r[2]} : {path:r})); break;
    case 'cab': TR.cab=d; CABLES.length=0; d.forEach(c=>{ if(Array.isArray(c[0])&&Array.isArray(c[0][0])&&Array.isArray(c[0][0][0])) c[0].forEach(p=>CABLES.push({path:p, c})); else CABLES.push({path:c}); }); break;
    case 'lanes': TR.lanes=d; LANES.length=0; d.forEach(([tp,paths])=>paths.forEach(p=>{ const near=(TR.chk||[]).filter(c=>p.some(q=>Math.abs(q[1]-c[1])<1.6 && Math.abs(((q[0]-c[0]+540)%360)-180)<2.2)).sort((a,b)=>b[3]-a[3]).slice(0,4); LANES.push({path:p, tp, near}); })); break;
    case 'plants': PLANTS.length=0; d.forEach(p=>PLANTS.push(p)); GEM.pl=PLANTS; break;
    case 'pipes': GEM.oil=d.oil; GEM.gas=d.gas; GEM.lng=d.lng; GOIL.length=0; pipeFill(d.oil).forEach(p=>GOIL.push(p)); GGAS.length=0; pipeFill(d.gas).forEach(p=>GGAS.push(p)); break;
    case 'extra': GEM2.fld=d.fld; GEM2.min=d.min; GEM2.ct=d.ct; break;
    case 'indus': GEM2.stl=d.stl; GEM2.cem=d.cem; GEM2.ore=d.ore; GEM2.che=d.che; break;
    case 'quakes': HAZ.eq=d.eq; HAZ.vol=d.vol; break;
    case 'storms': HAZ.trk=d; break;
    case 'confpts': CONF.pts=d; break;
    case 'hist': Object.assign(HIST.c, d.c); Object.assign(HIST.rank, d.rank); WMED={}; break;
    case 'migd': Object.assign(MIGD, d); break;
    case 'evo': window.EVOD=d; break;
    case 'est': window.ESTD=d; return;
    case 'estgeo': window.ESTG=d; return;
    case 'pyr': for(const iso in d) if(DEMO[iso]){ DEMO[iso].pm=d[iso][0]; DEMO[iso].pf=d[iso][1]; } break;
    case 'base': { const im=new Image(); im.onload=()=>{ baseImgEl=im; delete memo.gtex; render(); }; im.src=d; return; }
  }
  SIMV++; for(const k in memo) delete memo[k]; for(const k in RKC) delete RKC[k]; }
function loadingMsg(on, txt){ let e=document.getElementById('loadmsg'); if(!e){ e=document.createElement('div'); e.id='loadmsg'; e.className='panel'; document.body.appendChild(e); }
  if(on){ e.textContent='Carregando '+txt+'…'; e.classList.add('on'); } else if(txt){ e.textContent=txt; e.classList.add('on'); setTimeout(()=>e.classList.remove('on'), 4500); } else e.classList.remove('on'); }
// estatísticas do país pedem séries históricas, migração, pirâmides, portos e aeroportos
const _openStats40 = openStats;
openStats = function(iso){ _openStats40(iso); const p=loadChunks(['hist','migd','pyr','ports','air']); if(p){ const box=document.getElementById('stCards'); if(box) box.insertAdjacentHTML('afterbegin','<div class="sub2" id="stLoad" style="grid-column:1/-1">Carregando séries históricas…</div>');
    p.then(()=>{ if(document.getElementById('stats').classList.contains('open')) statsRender(); }).catch(()=>{ const l=document.getElementById('stLoad'); if(l) l.textContent='Não consegui carregar as séries históricas. Confira a conexão e abra de novo.'; }); } };
// redes do modo "Visão geral": ferrovias e dutos chegam quando ligados
document.addEventListener('click', e=>{ const b=e.target.closest&&e.target.closest('[data-egl],[data-ega]'); if(!b || st.mode!=='eg') return; setTimeout(()=>{ const p=needData('eg'); if(p) p.then(()=>{ render(); }).catch(()=>{}); }, 0); });
// na página em arquivo único todos os blocos já vêm embutidos
if(window.ATLAS_INLINE) Object.keys(CHUNK_DATA).forEach(n=>{ loadChunk(n); });

// ---------------- 12. celular: legenda e filtros num painel que abre por botão; menos marcas na linha do tempo
const isNarrow = () => window.innerWidth/FZ <= 900;
{ const chips=document.getElementById('chips'), mk=(id,col,txt)=>{ const b=document.createElement('button'); b.className='chip panel'; b.id=id; b.innerHTML=`<i style="background:${col}"></i>${txt}`; return b; };
  const lg=mk('lgBtn','#e3b75a','Legenda e filtros'), sb=mk('srBtn','#9fd3f5','Buscar'), im=mk('imBtn','#f08ac0','Imagem'), lk=mk('lkBtn','#8fd6a0','Link');
  chips.insertBefore(lg, chips.firstChild); chips.insertBefore(sb, lg.nextSibling); const ab=document.getElementById('aboutBtn'); chips.insertBefore(im, ab); chips.insertBefore(lk, ab);
  lg.onclick=()=>{ const on=document.body.classList.toggle('lgopen'); lg.classList.toggle('on', on); if(on){ document.getElementById('region').classList.remove('open'); st.sel=null; st.tp=null; st.city=null; render(); } };
  const lgx=()=>{ const el=document.getElementById('legend'); if(el && !el.querySelector('.lgx')){ el.insertAdjacentHTML('afterbegin','<button class="x lgx" title="Fechar">✕</button>'); el.querySelector('.lgx').onclick=()=>{ document.body.classList.remove('lgopen'); lg.classList.remove('on'); }; } };
  const _legend41=legend; legend=function(){ _legend41(); lgx(); }; legend(); }
const _select41 = select;
select = function(id){ if(id && document.body.classList.contains('lgopen')){ document.body.classList.remove('lgopen'); document.getElementById('lgBtn').classList.remove('on'); } _select41(id); };
const _tlTicks41 = tlTicks;
tlTicks = function(a,b){ const t=_tlTicks41(a,b), max= window.innerWidth<520? 3 : window.innerWidth<900? 6 : 99; if(t.length<=max) return t; const out=[t[0]], n=max-2, mid=t.slice(1,-1); for(let i=0;i<n;i++) out.push(mid[Math.round((i+.5)*mid.length/n-.5)]); out.push(t[t.length-1]); return [...new Set(out)]; };
window.addEventListener('resize', ()=>tlDraw());

// ---------------- 13. busca: país, região, cidade, aeroporto, porto, destino e mapa
const nrm = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const SR = {el:null, idx:null, full:false};
function srIndex(){ const out=[];
  for(const iso in MAINREG){ if(DATA.names[iso]) out.push({t:'País', n:DATA.names[iso], k:nrm(DATA.names[iso])+' '+iso.toLowerCase(), go:()=>{ const id=MAINREG[iso].id; select(id); flyTo(id); }}); }
  DATA.regions.filter(r=>r.sub).forEach(r=>out.push({t:'Região', n:r.name, x:DATA.names[r.iso]||'', k:nrm(r.name), go:()=>{ select(r.id); flyTo(r.id); }}));
  MODES.forEach(m=>out.push({t:'Mapa', n:m.label, x:m.title, k:nrm(m.label+' '+m.title), go:()=>setMode(m.k)}));
  DATA.cities.forEach(c=>out.push({t:'Cidade', n:c.name, x:DATA.names[R[c.region].iso]||'', k:nrm(c.name), go:()=>{ if(!st.cities){ st.cities=true; const ch=document.querySelector('.chip[data-k="cities"]'); if(ch) ch.classList.add('on'); } selectCity(c.name); flyLL(c.lng, c.lat, 4); }}));
  DEST.forEach(d=>out.push({t:'Destino', n:d.name, x:DATA.names[d.iso]||'', k:nrm(d.name), go:()=>{ setMode('tur'); selectTp('turpts', d); flyLL(d.lng, d.lat, 3.6); }}));
  if(CHUNK_OK.air) TR.air.forEach(a=>out.push({t:'Aeroporto', n:(a[4]||a[3])+' ('+a[2]+')', x:a[3], k:nrm(a[2]+' '+a[3]+' '+(a[4]||'')), w:a[6]||0, go:()=>{ const f=()=>{ selectTp('airpts', a); flyLL(a[0], a[1], 4); }; if(st.mode!=='aereo'){ const p=needData('aereo'); setMode('aereo'); p? p.then(()=>setTimeout(f,80)) : f(); } else f(); }}));
  if(CHUNK_OK.ports) TR.ports.forEach((q,i)=>out.push({t:'Porto', n:q[2], x:DATA.names[q[3]]||'', k:nrm(q[2]), w:(TR.ports.length-i)/1e4, go:()=>{ const f=()=>{ selectTp('portpts', q); flyLL(q[0], q[1], 4.5); }; if(st.mode!=='mar'){ const p=needData('mar'); setMode('mar'); p? p.then(()=>setTimeout(f,80)) : f(); } else f(); }}));
  return out; }
function srFind(q){ q=nrm(q).trim(); if(q.length<2) return []; const ORD={'País':0,'Mapa':1,'Região':2,'Cidade':3,'Aeroporto':4,'Destino':5,'Porto':6}, hits=[];
  for(const e of SR.idx){ const i=e.k.indexOf(q); if(i<0) continue; const start= i===0 || /[^a-z0-9]/.test(e.k[i-1]); hits.push([ (start?0:10)+ORD[e.t]-(e.w? Math.min(3,e.w/30) : 0)+(e.k.length>q.length+12? .5 : 0), e]); }
  return hits.sort((a,b)=>a[0]-b[0]).slice(0,14).map(h=>h[1]); }
function srOpen(){ let el=SR.el; if(!el){ el=SR.el=document.createElement('div'); el.id='search'; el.className='panel'; el.innerHTML='<div class="srh"><input id="srIn" placeholder="País, cidade, aeroporto, porto, destino ou mapa" autocomplete="off"><button class="x" id="srX" title="Fechar">✕</button></div><div id="srOut"></div>'; document.body.appendChild(el);
    const inp=el.querySelector('#srIn'), out=el.querySelector('#srOut'); let res=[];
    const draw=()=>{ res=srFind(inp.value); out.innerHTML= res.length? res.map((e,i)=>`<div class="srr" data-i="${i}"><small>${e.t}</small><span>${e.n}${e.x&&e.x!==e.n? ` <em>${e.x}</em>`:''}</span></div>`).join('') : (inp.value.trim().length>=2? '<div class="srn">Nada encontrado.</div>' : '<div class="srn">Digite ao menos duas letras.</div>'); out.querySelectorAll('.srr').forEach(r=>r.onclick=()=>{ const e=res[+r.dataset.i]; el.classList.remove('open'); e.go(); }); };
    inp.oninput=draw; inp.onkeydown=ev=>{ if(ev.key==='Enter' && res[0]){ el.classList.remove('open'); res[0].go(); } if(ev.key==='Escape') el.classList.remove('open'); };
    el.querySelector('#srX').onclick=()=>el.classList.remove('open'); SR.draw=draw; }
  if(!SR.idx) SR.idx=srIndex();
  el.classList.add('open'); const inp=el.querySelector('#srIn'); inp.value=''; SR.draw(); setTimeout(()=>inp.focus(), 30);
  if(!SR.full){ const p=loadChunks(['air','ports']); const fin=()=>{ SR.full=true; SR.idx=srIndex(); if(el.classList.contains('open')) SR.draw(); }; if(p) p.then(fin).catch(()=>{}); else fin(); } }
document.getElementById('srBtn').onclick=srOpen;
document.addEventListener('keydown', e=>{ if(e.key==='/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){ e.preventDefault(); srOpen(); } });

// ---------------- 14. link da visão: o endereço guarda mapa, ano, lugar e enquadramento (só letras, números e hifens)
const hk = k => k.replace(/_/g,''), HKEY = {}; MODES.forEach(m=>HKEY[hk(m.k)]=m.k);
var HASH_LAST = '', HASH_BUSY = false, HASH_READY = true;
function hashMake(){ const t=tlOf(), ll=(v,p,n)=>Math.abs(Math.round(v))+(v<0? n : p);
  return [hk(st.mode), t? st.year : 'foto', st.sel||'mundo', 'z'+Math.round(vs.zoom*10), ll(vs.longitude,'e','w'), ll(vs.latitude,'n','s')].concat(st.view==='globo'? ['g'] : []).join('-'); }
function hashSync(){ if(HASH_BUSY || !HASH_READY) return; const h=hashMake(); if(h===HASH_LAST) return; HASH_LAST=h; try{ history.replaceState(null, '', '#'+h); }catch(e){ try{ location.hash=h; }catch(_){} } }
function hashApply(h){ h=String(h||'').replace(/^#/,'').replace(/~[a-z0-9]+$/,''); const m=h.match(/^([a-z0-9]+)-(\d{4}|foto)-(.+?)-z(\d+)-(\d+)([ew])-(\d+)([ns])(?:-([gr]))?$/); if(!m || !HKEY[m[1]]) return false;
  HASH_BUSY=true; const mode=HKEY[m[1]], view= m[9]==='g'? 'globo' : 'plano', fin=()=>{ if(m[2]!=='foto' && tlOf()) setYear(+m[2]); if(m[3]!=='mundo' && R[m[3]]) select(m[3]); else if(st.sel) select(null);
    if(view!==st.view) setView(view); vs={...vs, longitude:(m[6]==='w'?-1:1)*+m[5], latitude:(m[8]==='s'?-1:1)*+m[7], zoom:+m[4]/10}; vs=clampView(vs, st.view); deckgl.setProps({initialViewState:{...vs, transitionDuration:0}}); setTimeout(recomputeLabels, 200); HASH_BUSY=false; HASH_LAST=h; };
  const p=needData(mode); setMode(mode); if(p) p.then(()=>setTimeout(fin,80)).catch(()=>{ HASH_BUSY=false; }); else fin(); return true; }
window.addEventListener('hashchange', ()=>{ const h=location.hash.replace(/^#/,''); if(h && h!==HASH_LAST) hashApply(h); });
setInterval(()=>{ if(!HASH_BUSY) hashSync(); }, 900);
function toast(msg){ loadingMsg(false, msg); }
document.getElementById('lkBtn').onclick=()=>{ hashSync(); const framed= window.top!==window.self, url=location.href;
  if(framed){ toast('O endereço da página já guarda esta visão (#'+HASH_LAST+'). No Claude, use Compartilhar → Copiar link.'); return; }
  (navigator.clipboard&&navigator.clipboard.writeText? navigator.clipboard.writeText(url) : Promise.reject()).then(()=>toast('Link desta visão copiado.')).catch(()=>toast('Copie o endereço da barra do navegador: ele já guarda esta visão.')); };

// ---------------- 15. imagem para compartilhar: mapa, título, legenda, fonte e marca num quadro só
const IMG = {fmt:'post', blob:null, url:null};
const IMGF = {post:[1080,1350,'4:5 · post'], quad:[1080,1080,'1:1 · quadrado'], story:[1080,1920,'9:16 · story']};
function wrapText(c, text, x, y, maxW, lh, maxLines){ const words=String(text).split(/\s+/); let line='', n=0; for(let i=0;i<words.length;i++){ const t=line? line+' '+words[i] : words[i]; if(c.measureText(t).width>maxW && line){ n++; if(n===maxLines){ let l=line; while(c.measureText(l+'…').width>maxW && l.length>3) l=l.slice(0,-1); c.fillText(l+'…', x, y); return y+lh; } c.fillText(line, x, y); y+=lh; line=words[i]; } else line=t; } if(line){ c.fillText(line, x, y); y+=lh; } return y; }
function imgBuild(){ const [W,H]=IMGF[IMG.fmt], cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d'), m=MODE(st.mode), t=tlOf(), d=dclOf(m.k), P=56;
  c.fillStyle='#07090d'; c.fillRect(0,0,W,H);
  const g0=c.createRadialGradient(W/2,H*.45,50,W/2,H*.45,W); g0.addColorStop(0,'#0f1a28'); g0.addColorStop(1,'#05080d'); c.fillStyle=g0; c.fillRect(0,0,W,H);
  // cabeçalho
  c.textBaseline='top'; c.fillStyle='#e3b75a'; c.font='800 30px Cinzel, Georgia, serif'; c.fillText('ATLAS DO MUNDO', P, 46);
  c.fillStyle='#f3ead6'; c.font='700 58px Inter, system-ui, sans-serif'; let y=wrapText(c, m.title, P, 100, W-2*P, 66, 2);
  c.fillStyle='#d9cdb0'; c.font='500 30px Inter, system-ui, sans-serif'; const when= t? String(st.year)+(t[2]&&st.year>t[2]||!t[2]&&st.year>2025? ' · projeção oficial ('+ofiSrc(m.k)+')' : '') : dclFoto(m.k, st.sel); c.fillText((m.unit? m.unit+' · ' : '')+when, P, y+2); y+=52;
  // mapa: recorte central da tela, preenchendo o quadro
  const top=y+10, foot= IMG.fmt==='story'? 420 : 330, mh=H-top-foot, src=document.querySelector('#map canvas');
  try{ deckgl.redraw(true); }catch(e){}
  if(src){ const sw=src.width, sh=src.height, k=Math.max(W/sw, mh/sh), cw=W/k, chh=mh/k; c.save(); c.beginPath(); c.rect(0, top, W, mh); c.clip(); c.drawImage(src, (sw-cw)/2, (sh-chh)/2, cw, chh, 0, top, W, mh); c.restore(); }
  c.strokeStyle='rgba(227,183,90,.35)'; c.lineWidth=2; c.strokeRect(1, top, W-2, mh);
  // legenda
  let ly=top+mh+30;
  if(m.type==='cat'){ const used=new Set(DATA.regions.map(r=>val(r.id,m.k)).filter(v=>v!=null)), cats=Object.entries(CATS[m.k]).filter(([k])=>used.has(k)).slice(0,10); c.font='500 24px Inter, system-ui, sans-serif'; let x=P;
    for(const [k,[l,col]] of cats){ const w=34+c.measureText(l).width+26; if(x+w>W-P){ x=P; ly+=38; } c.fillStyle=col; c.beginPath(); c.arc(x+11, ly+13, 11, 0, 7); c.fill(); c.fillStyle='#f3ead6'; c.fillText(l, x+32, ly); x+=w; } ly+=50; }
  else { const gr=c.createLinearGradient(P,0,W-P,0); m.stops.forEach((s,i)=>gr.addColorStop(i/(m.stops.length-1), s)); c.fillStyle=gr; c.fillRect(P, ly, W-2*P, 22); let tk;
    if(m.type==='div'){ const [a,z,b]=m.dom, r=v=>+v.toFixed(Math.abs(b-a)<12?1:0); tk=[a, r((a+z)/2), z, r((z+b)/2), b]; }
    else if(m.log){ const [a,b]=m.dom; tk=[0,.25,.5,.75,1].map(q=>Math.exp(Math.log(a)+q*(Math.log(b)-Math.log(a)))).map(v=>v>1000?Math.round(v/1000)*1000: v>=10? Math.round(v/5)*5 : +v.toFixed(1)); }
    else { const dm=domOf(m), dec=dm[1]-dm[0]<8?1:0; tk=[0,.25,.5,.75,1].map(q=>+(dm[0]+q*(dm[1]-dm[0])).toFixed(dec)); }
    c.fillStyle='#d9cdb0'; c.font='500 24px Inter, system-ui, sans-serif'; tk.forEach((v,i)=>{ const s=String(m.tick(v)); c.textAlign= i===0? 'left' : i===4? 'right' : 'center'; c.fillText(s, P+(W-2*P)*i/4, ly+32); }); c.textAlign='left'; ly+=78; }
  // lugar selecionado
  if(st.sel && R[st.sel]){ const v=val(st.sel, m.k), r=R[st.sel], nm= uniform(r.iso)||!r.sub? (DATA.names[r.iso]||r.name) : r.name+' ('+(DATA.names[r.iso]||'')+')'; c.fillStyle='#f6d98f'; c.font='700 34px Inter, system-ui, sans-serif'; c.fillText(nm+': '+(v==null? 'sem dado' : m.type==='cat'? CATS[m.k][v][0] : m.fmt(v)), P, ly); ly+=50; }
  // fonte e marca
  c.fillStyle='#b0a58d'; c.font='400 22px Inter, system-ui, sans-serif'; const srcTxt='Fonte: '+String(m.src).replace(/<[^>]+>/g,''); wrapText(c, srcTxt, P, Math.min(ly, H-128), W-2*P, 29, IMG.fmt==='story'? 4 : 2);
  c.fillStyle='rgba(227,183,90,.9)'; c.font='700 22px Inter, system-ui, sans-serif'; c.fillText(DCL[d[0]].l.toUpperCase(), P, H-50);
  c.textAlign='right'; c.fillStyle='#8d8370'; c.font='500 22px Inter, system-ui, sans-serif'; c.fillText('Atlas do Mundo · v'+ATLAS_V, W-P, H-50); c.textAlign='left';
  return cv; }
function imgOpen(){ let el=document.getElementById('imgov'); if(!el){ el=document.createElement('div'); el.id='imgov'; el.innerHTML=`<div class="panel" id="imgBox"><div class="rh"><div><h2>Imagem desta visão</h2><p style="margin:4px 0 0">Mapa, legenda, fonte e marca num quadro. Ajuste o enquadramento no mapa antes de abrir; esconda os nomes no botão “Nomes” se quiser o mapa limpo.</p></div><button class="x" id="imgX">✕</button></div>
    <div class="rkt" id="imgF" style="margin:8px 0"></div><div id="imgPrev"></div><div id="imgAct"><button class="btn" id="imgSave">Salvar PNG</button><button class="btn ghost" id="imgCopy">Copiar</button><span id="imgMsg"></span></div></div>`; document.body.appendChild(el);
    el.addEventListener('click', e=>{ if(e.target.id==='imgov') el.classList.remove('open'); }); el.querySelector('#imgX').onclick=()=>el.classList.remove('open');
    el.querySelector('#imgSave').onclick=async()=>{ if(!IMG.blob) return; const name='atlas-'+hk(st.mode)+'-'+(tlOf()? st.year : 'foto')+'.png', msg=document.getElementById('imgMsg');
      try{ const dl= window.claude&&window.claude.use? await window.claude.use('downloads') : null; if(dl){ await dl.save({filename:name, data:IMG.blob}); msg.textContent='Imagem salva.'; return; } }catch(e){ msg.textContent='O salvamento foi recusado. Segure o dedo (ou clique com o botão direito) na imagem para salvar.'; return; }
      try{ const a=document.createElement('a'); a.href=IMG.url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); msg.textContent='Se o arquivo não baixou, segure o dedo (ou clique com o botão direito) na imagem para salvar.'; }catch(e){ msg.textContent='Segure o dedo (ou clique com o botão direito) na imagem para salvar.'; } };
    el.querySelector('#imgCopy').onclick=()=>{ const msg=document.getElementById('imgMsg'); try{ navigator.clipboard.write([new ClipboardItem({'image/png':IMG.blob})]).then(()=>{ msg.textContent='Imagem copiada.'; }).catch(()=>{ msg.textContent='Este navegador não deixou copiar. Use Salvar.'; }); }catch(e){ msg.textContent='Este navegador não deixou copiar. Use Salvar.'; } }; }
  const draw=()=>{ el.querySelector('#imgF').innerHTML=Object.entries(IMGF).map(([k,f])=>`<button data-f="${k}" class="${k===IMG.fmt?'on':''}">${f[2]}</button>`).join(''); el.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ IMG.fmt=b.dataset.f; draw(); });
    const cv=imgBuild(); document.getElementById('imgMsg').textContent=''; cv.toBlob(b=>{ IMG.blob=b; if(IMG.url) URL.revokeObjectURL(IMG.url); IMG.url=URL.createObjectURL(b); document.getElementById('imgPrev').innerHTML=`<img src="${IMG.url}" alt="Imagem do mapa ${MODE(st.mode).title}">`; }, 'image/png'); };
  el.classList.add('open'); (document.fonts&&document.fonts.ready? document.fonts.ready : Promise.resolve()).then(draw); }
document.getElementById('imBtn').onclick=imgOpen;

// ---------------- 16. boas-vindas e arranque
{ let seen=false; try{ seen=localStorage.getItem('atlas_ola')==='1'; }catch(e){}
  const fromHash= location.hash.length>1 && hashApply(location.hash);
  if(!seen && !fromHash){ const w=document.createElement('div'); w.id='ola'; w.className='panel'; w.innerHTML=`<h3>Atlas do Mundo</h3><p>Quase cem mapas com dados de fontes oficiais, cada um com fonte e ano.</p><ul><li>Escolha o assunto no topo e toque num país para abrir a ficha.</li><li>A linha do tempo anda para trás onde há série histórica e para a frente só onde a ONU, o IBGE ou o FMI publicam projeção.</li><li><b>Buscar</b> acha países, cidades, aeroportos e portos. <b>Imagem</b> monta um quadro pronto para compartilhar.</li></ul><button class="btn" id="olaOk">Ver o mapa</button>`; document.body.appendChild(w);
    w.querySelector('#olaOk').onclick=()=>{ w.remove(); try{ localStorage.setItem('atlas_ola','1'); }catch(e){} }; } }
{ const b=document.getElementById('boot'); if(b) b.remove(); }

// ======================= v0.41: revisão de uso no tablet =======================
// ---------------- 15. tooltip que nunca derruba o mapa; rota marítima descrita pelo trecho apontado
const kmLL = (a,b) => { const q=Math.PI/180, dl=(b[0]-a[0])*q, p1=a[1]*q, p2=b[1]*q, h=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2; return 12742*Math.asin(Math.sqrt(h)); };
function laneTip(info){ const o=info.object, c=info.coordinate; if(!o || !c) return null;
  const near=(arr,max,n)=>(arr||[]).map(k=>[kmLL(c,k),k]).filter(x=>x[0]<=max).sort((a,b)=>a[0]-b[0]).slice(0,n), ck=near(TR.chk,2500,3), pt=near((TR.ports||[]).slice(0,300),3000,3), d=x=>nf(Math.round(x/10)*10)+' km';
  return {html:`<b>Rota marítima ${o.tp==='Major'?'principal':o.tp==='Middle'?'secundária':'de menor tráfego'}</b><small>corredor por onde os navios de carga costumam passar</small>`+
    (ck.length? `<br><small>Gargalos mais perto deste trecho:<br>${ck.map(x=>`${x[1][2]} · <b style="color:var(--ink)">${nf(x[1][3])} navios por dia</b> · a ${d(x[0])}`).join('<br>')}</small>` : '<br><small>Trecho de mar aberto: nenhum gargalo medido a menos de 2.500 km.</small>')+
    (pt.length? `<br><small>Grandes portos perto: ${pt.map(x=>`${PORT_NM(x[1])} (${d(x[0])})`).join(', ')}</small>` : '')+
    `<br><small>O traçado não tem contagem de navios por trecho; o tráfego medido é o dos gargalos (FMI PortWatch).</small>`, className:'tt'}; }
const PORT_NM = p => p[2] || p[3] || 'porto';
const _tooltip41b = tooltip;
tooltip = function(info){ try{ if(!info || !info.layer) return null; const id=info.layer.id; if(!info.object && id!=='globetex') return null; if(id==='lanes') return laneTip(info); return _tooltip41b(info); }catch(e){ return null; } };

// ---------------- 16. toque e caneta: raio de acerto maior; toque em ponto ou linha sem ação própria seleciona o país que está embaixo
function regionAt(info){ try{ const hs=deckgl.pickMultipleObjects({x:info.x, y:info.y, radius:1, depth:10}); for(const h of hs){ const id=h.layer&&h.layer.id; if(!id) continue; if(id.startsWith('regions') && h.object) return h.object.properties.id; if(id==='globetex'){ const r=pickGlobe(h); if(r) return r; } } }catch(e){} return null; }
deckgl.setProps({pickingRadius:9, onClick: info => { const id=info.layer&&info.layer.id; if(!info.object && id!=='globetex'){ select(null); return; } const rid=regionAt(info); if(rid) select(rid); }});
// a caixa de informação do mapa fica na frente dos painéis
function tipFront(){ if(document.getElementById('decktip')) return; const t=document.querySelector('#map .deck-tooltip, #map .tt'); if(t){ t.id='decktip'; document.body.appendChild(t); } }
setTimeout(tipFront, 0); setTimeout(tipFront, 1500);

// ---------------- 17. ficha: quando o indicador só existe para o país, a ficha é do país
const _panel41 = panel;
panel = function(){ _panel41(); if(st.tp || st.city || !st.sel) return; const r=R[st.sel]; if(!r || !r.sub || !uniform(r.iso)) return; const el=document.getElementById('region'), h=el.querySelector('.rh h2'); if(!h) return;
  const cn=DATA.names[r.iso]||r.iso; h.textContent=cn; const rh=el.querySelector('.rh'); if(rh && !el.querySelector('.natnote')) rh.insertAdjacentHTML('afterend', `<div class="natnote">${MODE(st.mode).label}: dado do país inteiro, igual em todos os estados e regiões. Você tocou em ${r.name}.</div>`);
  const rs=el.querySelector('.resumo'); const P0='População:'; if(rs && window.CLF!==r.iso && rs.innerHTML.startsWith(P0)) rs.innerHTML='População de '+r.name+rs.innerHTML.slice(P0.length-1); };

// ---------------- 18. gráfico da ficha com escala: valores no eixo, anos embaixo, pico fora da escala anotado
const sparkNum = v => { const a=Math.abs(v); return a>=1e4? cf(v, a>=1e6? 1 : 0) : a>=100? nf(v) : a>=10? nf(v, v%1? 1 : 0) : nf(v, v%1? (a<1? 2 : 1) : 0); };
spark = function(id){ const m=MODE(st.mode), t=tlOf(), SN = v => (typeof TBASE!=='undefined' && TBASE[st.mode] && m.tick)? m.tick(v) : sparkNum(v); if(!t || m.type==='cat') return ''; const [a,b,o]=t, stp= b-a>110? 5 : 1, pts=[]; for(let y=a;y<=b;y+=stp){ const v=val(id,st.mode,'base',y); if(v!=null&&isFinite(v)) pts.push([y,v]); } if(pts.length<2) return '';
  const W=308, H=132, PL=44, PR=8, PT=10, PB=20, vals=pts.map(p=>p[1]), srt=vals.slice().sort((x,y)=>x-y), q=f=>srt[Math.min(srt.length-1, Math.floor(f*srt.length))];
  let lo=srt[0], hi=srt[srt.length-1], clip=null; const p75=q(.75), p25=q(.25), thr=p75+4*Math.max(1e-9, p75-p25, Math.abs(p75)*.25), over=pts.filter(p=>p[1]>thr);
  if(pts.length>=8 && hi>0 && hi>thr*2.5 && over.length<=pts.length*.25){ const pk=pts.find(p=>p[1]===hi); clip=[pk[0], hi, over[0][0], over[over.length-1][0]]; hi=thr; }
  if(hi-lo<1e-6){ if(lo>=0){ lo=Math.max(0,lo-1); hi=lo+3; } else { hi+=1; lo-=1; } }
  // marcas redondas no eixo
  const raw=(hi-lo)/3, mag=Math.pow(10, Math.floor(Math.log10(raw))), st2=[1,2,2.5,5,10].map(k=>k*mag).find(s=>s>=raw)||raw; let y0=Math.floor(lo/st2)*st2, y1=Math.ceil(hi/st2)*st2; if(lo>=0 && y0<0) y0=0;
  const X=y=>PL+(y-a)/(b-a)*(W-PL-PR), Y=v=>H-PB-(Math.min(v,y1)-y0)/(y1-y0)*(H-PT-PB), path=qq=>qq.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('');
  const cut= o==null? a-1 : o, obs=pts.filter(p=>p[0]<=cut), prj=pts.filter(p=>p[0]>=Math.min(cut, b)), cy=clampY(st.year,a,b), cv=val(id,st.mode,'base',cy), cx=X(cy);
  let g=`<svg class="spark" viewBox="0 0 ${W} ${H}">`;
  for(let v=y0; v<=y1+st2*1e-6; v+=st2){ const yy=Y(v); g+=`<line x1="${PL}" x2="${W-PR}" y1="${yy}" y2="${yy}" stroke="rgba(255,240,210,${Math.abs(v)<st2*1e-6? .28 : .09})"/><text x="${PL-5}" y="${yy+3.5}" fill="#a89d86" font-size="10" text-anchor="end">${SN(+v.toPrecision(10))}</text>`; }
  const span=b-a, ys= span<=8? 1 : span<=16? 2 : span<=40? 5 : span<=80? 10 : 25; for(let y=Math.ceil(a/ys)*ys; y<=b; y+=ys){ if(y-a<span*.14 || b-y<span*.14) continue; g+=`<line x1="${X(y)}" x2="${X(y)}" y1="${H-PB}" y2="${H-PB+3}" stroke="rgba(255,240,210,.3)"/><text x="${X(y)}" y="${H-5}" fill="#8d8370" font-size="10" text-anchor="middle">${y}</text>`; }
  g+=`<text x="${PL}" y="${H-5}" fill="#8d8370" font-size="10">${a}</text><text x="${W-PR}" y="${H-5}" fill="#8d8370" font-size="10" text-anchor="end">${b}</text>`;
  if(obs.length>1) g+=`<path d="${path(obs)}" fill="none" stroke="#d8dfeb" stroke-width="2.2" stroke-linejoin="round"/>`;
  if(prj.length>1 && b>cut) g+=`<path d="${path(o==null? pts : prj)}" fill="none" stroke="#6fb6e0" stroke-width="2.2" stroke-dasharray="5 3"/>`;
  if(clip) g+=`<path d="M${X(clip[0])-5},${PT+7}L${X(clip[0])},${PT}L${X(clip[0])+5},${PT+7}" fill="none" stroke="#e59a4f" stroke-width="1.800"/>`;
  if(cv!=null && isFinite(cv)){ const lx= cx>W-70? cx-7 : cx+7, an= cx>W-70? 'end' : 'start', ly=Math.max(PT+9, Y(cv)-8);
    g+=`<line x1="${cx}" x2="${cx}" y1="${PT}" y2="${H-PB}" stroke="rgba(246,217,143,.45)" stroke-dasharray="3 3"/><circle cx="${cx}" cy="${Y(cv)}" r="4" fill="#f6d98f" stroke="#3a2a0e" stroke-width="1.500"/><text x="${lx}" y="${ly}" fill="#f6d98f" font-size="10.500" font-weight="700" text-anchor="${an}" paint-order="stroke" stroke="#17120c" stroke-width="3">${SN(cv)}</text>`; }
  return g+`</svg><div class="sleg"><span style="color:var(--ink2)">${m.unit||''}</span>${obs.length>1? '<span><i style="background:#d8dfeb"></i>observado</span>':''}${b>cut? `<span><i style="background:#6fb6e0"></i>projeção oficial (${ofiSrc(st.mode)})</span>`:''}</div>`+
    (clip? `<div class="sclip">▲ ${clip[2]===clip[3]? clip[2] : clip[2]+' a '+clip[3]} acima da escala (pico de ${m.fmt(clip[1])} em ${clip[0]}): cortado para o resto da série continuar legível.</div>` : ''); };

// ---------------- 19. legenda: filtros das rotas aéreas e volta dos fluxos de comércio
st.airMin=null; st.airIntl=false;
const AIRF=[[null,'Automático'],[1000,'1 milhão ou mais'],[300,'300 mil ou mais'],[100,'100 mil ou mais'],[0,'Todas com número']];
const _legend41b = legend;
legend = function(){ _legend41b(); const el=document.getElementById('legend'); if(!el) return;
  const fa=el.querySelector('#flxAll'); if(fa) fa.onclick=()=>select(null);
  if(st.mode==='aereo'){ const p0=el.querySelector('h3 + p'), anchor= p0? p0.nextElementSibling : (el.querySelector('.src')||el.lastElementChild), box=document.createElement('div'); box.className='airf';
    box.innerHTML=`<div class="airt">Rotas à mostra · passageiros por ano</div><div class="tchips">${AIRF.map(([v,l])=>`<button data-airf="${v}" class="${st.airMin===v?'on':''}">${l}</button>`).join('')}</div><div class="tchips" style="margin-top:6px"><button data-airi="1" class="${st.airIntl?'on':''}">Só rotas entre países</button></div><p style="font-size:12px;color:var(--mute);margin:6px 0 0">No automático, o mapa mostra mais rotas e aeroportos conforme você aproxima. Toque num aeroporto para ver só as rotas dele. Há número de passageiros nas rotas dos Estados Unidos, da Europa e do Brasil.</p>`;
    if(anchor && anchor.parentElement===el) el.insertBefore(box, anchor); else el.appendChild(box);
    box.querySelectorAll('[data-airf]').forEach(b=>b.onclick=()=>{ const v=b.dataset.airf; st.airMin= v==='null'? null : +v; render(); legend(); });
    box.querySelector('[data-airi]').onclick=()=>{ st.airIntl=!st.airIntl; render(); legend(); }; } };

// ---------------- 20. botões do mapa: busca à mão, o resto num menu com nome claro
{ const chips=document.getElementById('chips'), tl=document.createElement('button'); tl.className='chip panel'; tl.id='tlBtn'; tl.innerHTML='<i style="background:#e3b75a"></i>Opções';
  const box=document.createElement('div'); box.id='tools'; box.className='panel';
  const NM={cities:'Mostrar cidades', labels:'Mostrar nomes dos países', rank:'Ranking deste mapa'}, ID={statsBtn:'Estatísticas de um país', egBtn:'Resumo do comércio mundial', imBtn:'Gerar imagem para post', lkBtn:'Copiar link desta visão', aboutBtn:'Fontes e sobre os dados'};
  [...chips.children].forEach(c=>{ if(c.id==='lgBtn' || c.id==='srBtn') return; const lab= c.dataset&&NM[c.dataset.k] || ID[c.id]; if(lab){ const i=c.querySelector('i'); c.textContent=''; if(i) c.appendChild(i); c.appendChild(document.createTextNode(lab)); } if(c.id==='fzc'){ const w=document.createElement('div'); w.className='fzrow'; w.innerHTML='<span>Tamanho do texto</span>'; w.appendChild(c); box.appendChild(w); } else box.appendChild(c); });
  chips.appendChild(tl); chips.appendChild(box);
  const close=()=>{ box.classList.remove('open'); tl.classList.remove('on'); };
  tl.onclick=e=>{ e.stopPropagation(); const on=box.classList.toggle('open'); tl.classList.toggle('on', on); };
  box.addEventListener('click', e=>{ const b=e.target.closest('button'); if(b && !b.closest('#fzc') && !['cities','labels','rank'].includes(b.dataset.k)) close(); });
  document.addEventListener('pointerdown', e=>{ if(box.classList.contains('open') && !box.contains(e.target) && e.target!==tl && !tl.contains(e.target)) close(); }); }

// ======================= v0.42 =======================
// ---------------- 21. comércio por produto: os 10 que o país mais vende e mais compra, pelo nome
const PRODX = DATA.prodx||{y:null,n:{},c:{}};
const hsName = h => { const n=PRODX.n[h]||('produto '+h); return n.charAt(0).toUpperCase()+n.slice(1); };
const usdMi = mi => mi>=1000? 'US$ '+nf(mi/1000, mi>=1e4? 0 : 1)+' bi' : mi>=1? 'US$ '+nf(mi)+' mi' : 'US$ '+nf(mi*1000)+' mil';
function prodBlock(iso, n, inStats){ const p=PRODX.c[iso]; if(!p || !p.x) return '';
  const list=arr=>(arr||[]).slice(0,n).map(([h,v,s])=>`<div class="pxr"><span>${hsName(h)}</span><b><em>${usdMi(v)} ·</em> ${nf(s*100,1)}%</b><div class="tr"><i style="width:${Math.max(2,s/arr[0][2]*100)}%;background:${hsFam(h)==='Combustíveis'? '#8d93a6' : CATS.produto[hsFam(h)][1]}"></i></div></div>`).join('');
  return `<div class="pxb${inStats?' instats':''}">${inStats? `<div class="sub2" style="margin:10px 0 2px;color:var(--ink2)">Por produto específico (${PRODX.y}, CEPII BACI)</div>` : `<h4>O que vende e o que compra</h4><div class="pxs">Bens, ${PRODX.y} · ${DATA.names[iso]||iso} · % do total do país</div>`}
   <div class="pxh"><span>Vende ao exterior</span><b>${usdMi(p.xt)}</b></div>${list(p.x)}
   <div class="pxh"><span>Compra do exterior</span><b>${usdMi(p.mt)}</b></div>${list(p.m)}
   ${inStats? '' : `<button class="pxmore">${n>=10? 'Mostrar só os 5 maiores' : 'Mostrar os 10 maiores'}</button>`}</div>`; }

// ---------------- 22. ficha: números básicos sempre à vista, em qualquer mapa
const BASICS=[['popt','População'],['pibt','PIB (dólares correntes)'],['pib','PIB per capita (poder de compra)'],['cresc','Crescimento do PIB per capita'],['infl','Inflação'],['desemp','Desemprego'],['divida','Dívida pública'],['vida','Expectativa de vida']];
function basicsBlock(id){ const r=R[id], whole= !!r.sub && uniform(r.iso), c0=CTRY[r.iso], cp= whole&&c0&&c0.pop? c0.pop[0] : null, cg= whole? cval(r.iso,'pib','base',2025) : null, POP=()=> cp!=null? cp : val(id,'popabs','base',2025), GDP=()=> cg!=null? cg : val(id,'pib','base',2025);
  const cells=BASICS.map(([key,lab])=>{ let txt, yy, nat=false;
    if(key==='popt'){ const p=POP(); txt= p==null? '—' : p>=1e6? nf(p/1e6,1)+' mi' : nf(p/1e3)+' mil'; yy=2025; }
    else if(key==='pibt'){ const hN= whole? hGet(r.iso,'pibtot',HYN) : null, t= whole? (hN? hN[0] : null) : (typeof HSER.pibtot==='function'? HSER.pibtot(id, HYN) : null); txt= t==null? '—' : usdBig(t*1e6); const h=hGet(r.iso,'pibtot',HYN); yy= h? h[1] : ''; }
    else { if(!MODE(key)) return ''; const y=nowYear(key), b= key==='pib'&&cg!=null? cg : val(id,key,'base',y); txt=fmtOf(key,b); yy= b==null? '' : (dataYear(id,key,y)||(TLR[key]? y : '')); nat= !!r.sub && !whole && key!=='pib'; }
    const go= key==='pibt'? 'pibtot' : key;
    return `<div class="bkr" data-m="${go}" data-k="${key}"><span>${lab}</span><b>${txt}</b><em>${txt==='—'? '' : yy+(nat? ' · país' : '')}</em></div>`; }).join('');
  return kfBlock(r.iso)+`<div class="bsc"><h4>Números básicos</h4>${cells}</div>`; }
// dados essenciais do país: capital, línguas oficiais, moeda e área. Nomes de língua e de moeda vêm do próprio navegador, na língua da página.
const KF_LOC = (window.ATLAS_LOCALE||'pt-BR'), kfCap = s => s? s.charAt(0).toUpperCase()+s.slice(1) : s;
const kfName = (type, code) => { try{ const n=new Intl.DisplayNames([KF_LOC],{type}).of(code.replace('_','-')); return n&&n!==code? kfCap(n) : null; }catch(e){ return null; } };
function kfBlock(iso){ const k=(DATA.kf||{})[iso]; if(!k) return ''; const rows=[];
  if(k.c&&k.c.length) rows.push(['Capital', k.c.join(' · ')]);
  if(k.mc) rows.push(['Maior cidade (ONU, 2025)', k.mc[0]+' <small style="color:var(--mute);font-weight:400">'+(k.mc[1]>=1e6? nf(k.mc[1]/1e6,1)+' mi' : nf(Math.round(k.mc[1]/1e3))+' mil')+'</small>']);
  const ls=(k.l||[]).map(c=>kfName('language',c)).filter(Boolean); if(ls.length) rows.push([ls.length>1? 'Línguas oficiais' : 'Língua oficial', [...new Set(ls)].join(' · ')]);
  const cs=(k.u||[]).map(c=>{ const n=kfName('currency',c); return n? n+' ('+c+')' : c; }); if(cs.length) rows.push(['Moeda', cs.join(' · ')]);
  if(k.a) rows.push(['Área de terra', nf(k.a)+' km²']);
  if(!rows.length) return '';
  return `<div class="bsc kfb"><h4>${'Dados essenciais'}</h4>${rows.map(([l,v])=>`<div class="bkr kf"><span>${l}</span><b>${v}</b></div>`).join('')}</div>`; }
const _panel42 = panel;
panel = function(){ _panel42(); if(st.tp || st.city || !st.sel) return; const id=st.sel, r=R[id]; if(!r) return; const el=document.getElementById('region'), det=el.querySelector('#panDet'); if(!det) return;
  const anchor=el.querySelector('.focus')||el.querySelector('.resumo')||det; anchor.insertAdjacentHTML('beforebegin', basicsBlock(id)); det.insertAdjacentHTML('beforebegin', prodBlock(r.iso, st.px10? 10 : 5));
  if(st.mode==='produto'){ const p=PRODX.c[r.iso], bg=el.querySelector('.big strong'); if(p&&p.x&&p.x[0]&&bg){ bg.textContent=hsName(p.x[0][0]); const lb=bg.parentElement.nextElementSibling; if(lb) lb.textContent=`Principal produto exportado · ${nf(p.x[0][2]*100,1)}% das exportações de bens · família: ${CATS.produto[hsFam(p.x[0][0])][0].toLowerCase()}`; } }
  el.querySelectorAll('.bkr[data-m]').forEach(x=>x.onclick=()=>{ const g=x.dataset.m, p=needData(g); if(p) p.then(()=>setMode(g)); else setMode(g); });
  const mb=el.querySelector('.pxmore'); if(mb) mb.onclick=()=>{ st.px10=!st.px10; panel(); };
  if(typeof CHUNK_OK!=='undefined' && !CHUNK_OK.hist){ const p=loadChunks(['hist']); if(p) p.then(()=>{ if(st.sel===id && !st.tp && !st.city) panel(); }).catch(()=>{}); } };
// tooltip do mapa "Principal produto": o nome do produto, não só a família
const _tooltip42 = tooltip;
tooltip = function(info){ const t=_tooltip42(info); try{ if(t && st.mode==='produto' && info.layer){ const lid=info.layer.id, id= lid==='globetex'? pickGlobe(info) : (lid.startsWith('regions')&&info.object? info.object.properties.id : null), r=id&&R[id], p=r&&PRODX.c[r.iso];
    if(p&&p.x&&p.x[0]) return {html:`<b>${DATA.names[r.iso]||r.name}</b><span class="v">${hsName(p.x[0][0])}</span><br><small>${nf(p.x[0][2]*100,1)}% das exportações de bens · ${usdMi(p.x[0][1])} · ${PRODX.y}</small><br><small>Depois: ${p.x.slice(1,4).map(x=>hsName(x[0]).toLowerCase()).join(', ')}</small>`, className:'tt', style:{}}; } }catch(e){} return t; };

// ---------------- 23. nada de número sem fonte: onde o PIB ou a população eram só estimativa de preenchimento, o mapa mostra "sem dado"
const NOPIB = new Set(), NOPOP = new Set(['ioa','atc']);
for(const id in R){ const e=R[id].est||[]; if(!R[id].sub && e.includes('pib')) NOPIB.add(id); if(!R[id].sub && e.includes('pop')) NOPOP.add(id); }
const OFF_PIB = new Set(['pib','classe','custo','peso']), OFF_POP = new Set(['popt','dens','pop','peso','turpc']);
const _val42 = val;
val = function(rid, mode, sc, y){ if((NOPIB.has(rid) && OFF_PIB.has(mode)) || (NOPOP.has(rid) && OFF_POP.has(mode))) return null; return _val42(rid, mode, sc, y); };
const _panel42b = panel;
panel = function(){ _panel42b(); const id=st.sel; if(st.tp || st.city || !id || !(NOPOP.has(id) || NOPIB.has(id))) return; const el=document.getElementById('region');
  if(NOPOP.has(id)){ const rs=el.querySelector('.resumo'); if(rs) rs.remove(); el.querySelectorAll('.kpi[data-m="popt"] b').forEach(b=>b.textContent='—'); el.querySelectorAll('.bkr').forEach(x=>{ if(x.dataset.k==='popt'||x.dataset.k==='pibt'){ x.children[1].textContent='—'; x.children[2].textContent=''; } }); }
  const w=el.querySelector('.warn'); if(w) w.textContent='País ou território sem dado oficial de '+[NOPIB.has(id)?'PIB':'', NOPOP.has(id)?'população':''].filter(Boolean).join(' e ')+'. O Atlas não preenche com estimativa própria: esses números aparecem como “sem dado”.'; };

// ======================= v0.44 =======================
// ---------------- 24. grupo Produtos: um produto por vez; quem exporta, quem importa, quem produz
st.pxk = 'soja';
const PXD = () => window.PRODP || {y:2024, g:[], p:{}};
const pxBase = () => PXD().p[st.pxk] || null;
const pxP = () => { const p=pxBase(); if(!p || !st.pxs || !p.s || !p.s[st.pxs]) return p; const t=p.s[st.pxs]; return t._v || (t._v={...p, ...t, s:p.s, o:p.o}); };
const PXSIDE = {pxexp:'x', pximp:'m', pxprod:'q'};
const pxVal = (iso, side) => { const p=pxP(); if(!p) return null; if(side==='x'){ const v=p.x[iso]; return v? v[0] : null; } if(side==='m'){ const v=p.m[iso]; return v==null? null : v; } const v=p.q&&p.q[iso]; return v==null? null : v; };
const pxMax = side => { const p=pxP(); if(!p) return 1000; let mx=0; const o= side==='x'? p.x : side==='m'? p.m : (p.q||{}); for(const k in o){ const v= side==='x'? o[k][0] : o[k]; if(v>mx) mx=v; } return mx||1000; };
const pxQN = x=>x;   // nome do que a FAO mede (cacau em amêndoa, arroz em casca…), na língua da página
const pxName = () => { const p=pxP(); return p? p.n : 'produto'; };
const tonK = v => v>=1000? nf(v/1000, v>=1e4? 0 : 1)+' mi t' : nf(v)+' mil t';
const PXSTOPS=['#1b2230','#2f4a5f','#3f7f7a','#8fb86a','#e3c35a','#f6e8b0'];
const pxMode = (k, label, verbo, desc) => ({k, label, get title(){ const p=pxP(); return verbo+': '+(k==='pxprod'&&p&&p.qn? pxQN(p.qn) : pxName().toLowerCase()); }, unit: k==='pxprod'? 'mil toneladas por ano' : 'US$ por ano', desc, type:'num', log:true,
  get dom(){ const mx=pxMax(PXSIDE[k]); return [Math.max(k==='pxprod'? 1 : 1, mx/3000), mx]; }, stops:PXSTOPS, fmt: k==='pxprod'? tonK : usdMi, tick: k==='pxprod'? (v=>v>=1000? nf(v/1000)+' mi t' : nf(v)+' mil t') : (v=>v>=1000? nf(v/1000)+' bi' : nf(v)+' mi'),
  src: k==='pxprod'? 'FAO, FAOSTAT, produção agrícola e pecuária, último ano disponível (2023 ou 2024). Licença CC BY 4.0. Só há dado de produção para os produtos do campo.' : 'CEPII, base BACI (versão de janeiro de 2026), sobre o UN Comtrade da ONU. Bens, 2024; o último ano ainda pode ser revisado. Valor declarado no comércio entre países.'});
MODES.push(pxMode('pxexp','Quem exporta','Quem exporta','Escolha um produto e veja quanto cada país vende dele ao exterior em um ano. Os arcos são os maiores fluxos: saem dourados de quem vende e chegam verde-água em quem compra. Toque num país para ver para quem ele vende.'),
  pxMode('pximp','Quem importa','Quem importa','Escolha um produto e veja quanto cada país compra dele do exterior em um ano. Toque num país para ver de quem ele compra.'),
  pxMode('pxprod','Quem produz','Quem produz','Quanto cada país produz, em toneladas. Disponível para os produtos do campo; para minérios, energia e indústria o Atlas mostra só o comércio.'));
IC.pxexp='<path d="M4 12h13M13 6l6 6-6 6"/><path d="M4 5v14"/>'; IC.pximp='<path d="M20 12H7M11 6l-6 6 6 6"/><path d="M20 5v14"/>'; IC.pxprod='<path d="M12 21V9M12 9c0-3 2-5 5-5 0 3-2 5-5 5zM12 13c0-3-2-5-5-5 0 3 2 5 5 5z"/>';
IDX.pxexp={d:'Quanto cada país vende do produto escolhido ao resto do mundo.', c:'Soma do valor exportado em 2024 nos códigos do produto no Sistema Harmonizado (base BACI, que concilia o que o vendedor e o comprador declaram).', f:'É valor, não volume: preço alto engorda o número. Países que reexportam (Países Baixos, Singapura, Emirados) aparecem maiores do que produzem.'};
IDX.pximp={d:'Quanto cada país compra do produto escolhido do resto do mundo.', c:'Soma do valor importado em 2024 nos códigos do produto (base BACI).', f:'Quem compra muito pode ser consumidor final ou entreposto que revende.'};
IDX.pxprod={d:'Quanto cada país produz do produto escolhido.', c:'Dado direto da FAO, em toneladas.', f:'Produzir muito não é exportar muito: a China e a Índia consomem quase tudo o que colhem.'};
for(const k in PXSIDE){ NUM_MODES.push(k); NATIONAL.add(k); FIXED.add(k); HKEY[k]=k; HSER[k]=(rid)=>pxVal(R[rid].iso, PXSIDE[k]); }
DCM.pxexp=['obs','2024']; DCM.pximp=['obs','2024']; DCM.pxprod=['obs',()=>{ const p=pxP(); return String(p&&p.qy||2024); },'último ano da FAO'];
{ const i=GROUPS.findIndex(g=>g[0]==='Comércio mundial'); GROUPS.splice(i+1, 0, ['Produtos',['pxexp','pximp','pxprod']]); }
function pxStage(k){ st.pxs=k||null; SIMV++; UNI._k=null; setMode(st.mode); }
function pxSet(k){ if(!PXD().p[k]) return; st.pxk=k; st.pxs=null; if(st.mode==='pxprod' && !PXD().p[k].q){ SIMV++; UNI._k=null; setMode('pxexp'); return; } SIMV++; UNI._k=null; setMode(st.mode); }
function pxFlows(){ const p=pxP(); if(!p || st.mode==='pxprod') return []; const iso= st.sel&&R[st.sel]? R[st.sel].iso : null; return memoize('pxfl', [st.pxk, st.pxs||'', iso, st.mode].join('|'), ()=> (iso? p.f.filter(f=>f[0]===iso || f[1]===iso).slice(0,40) : p.f.slice(0,36)).filter(f=>EG_LL[f[0]] && EG_LL[f[1]])); }
const _layers44 = layers;
layers = function(){ const L=_layers44(); if(!PXSIDE[st.mode] || st.mode==='pxprod') return L; const fl=pxFlows(); if(!fl.length) return L; const mx=fl[0][2]||1, iso= st.sel&&R[st.sel]? R[st.sel].iso : null;
  L.push(new ArcLayer({id:'pxflows', data:fl, pickable:true, autoHighlight:true, highlightColor:[255,255,255,235], getSourcePosition:f=>EG_LL[f[0]], getTargetPosition:f=>EG_LL[f[1]],
    getSourceColor:f=> iso&&f[1]===iso? [95,208,197,120] : [246,217,143,235], getTargetColor:f=> iso&&f[0]===iso? [246,217,143,120] : [95,208,197,235], getWidth:f=>1.2+7*Math.sqrt(f[2]/mx), getHeight:.35, greatCircle:st.view==='globo',
    updateTriggers:{getSourceColor:[st.sel], getTargetColor:[st.sel], getWidth:[st.pxk, st.pxs, st.sel]}}));
  return L; };
const _tooltip44 = tooltip;
tooltip = function(info){ if(info && info.layer && info.layer.id==='pxflows' && info.object){ const f=info.object; return {html:`<b>${pxName()}</b><span class="v">${usdMi(f[2])}</span><br><small>${DATA.names[f[0]]||f[0]} vende para ${DATA.names[f[1]]||f[1]} · ${PXD().y}</small>`, className:'tt', style:{}}; } return _tooltip44(info); };
const _legend44 = legend;
legend = function(){ _legend44(); if(!PXSIDE[st.mode]) return; const el=document.getElementById('legend'), p0=el&&el.querySelector('h3 + p'); if(!p0) return; const D=PXD(), p=pxP(), onlyQ= st.mode==='pxprod';
  const box=document.createElement('div'); box.className='pxpick';
  box.innerHTML=`<label>Produto</label><select id="pxSel">${D.g.map(([g,ks])=>{ const o=ks.filter(k=>D.p[k] && (!onlyQ || D.p[k].q)).map(k=>`<option value="${k}" ${k===st.pxk?'selected':''}>${D.p[k].n}</option>`).join(''); return o? `<optgroup label="${g}">${o}</optgroup>` : ''; }).join('')}</select>`+
    (p? `<div class="pxw">${st.mode==='pxprod'? (p.q? `Dado de ${p.qy}${p.qn? ' · medido como '+pxQN(p.qn) : ''}.` : 'Sem dado de produção para este produto.') : `Comércio mundial deste produto em ${D.y}: <b>${usdMi(p.w)}</b>.`}</div>` : '<div class="pxw">Carregando os produtos…</div>');
  p0.insertAdjacentElement('afterend', box); const s=box.querySelector('#pxSel'); if(s) s.onchange=()=>pxSet(s.value); };
// ficha: fatia do mundo e parceiros no produto
const _panel44 = panel;
panel = function(){ _panel44(); const side=PXSIDE[st.mode]; if(!side || st.tp || st.city || !st.sel) return; const r=R[st.sel], p=pxP(); if(!r || !p) return; const el=document.getElementById('region'), anchor=el.querySelector('.bsc')||el.querySelector('#panDet'); if(!anchor) return;
  const iso=r.iso, v=pxVal(iso, side); let h='';
  if(side!=='q'){ const sh= v!=null&&p.w? v/p.w*100 : null, mine=p.f.filter(f=> side==='x'? f[0]===iso : f[1]===iso).slice(0,6), ton= side==='x'&&p.x[iso]&&p.x[iso][1]? p.x[iso][1] : null;
    h=`<div class="bsc"><h4>${pxName()} · ${DATA.names[iso]||iso}</h4>`+(sh!=null? `<div class="bkr" style="cursor:default"><span>Fatia do comércio mundial</span><b>${nf(sh, sh<10? 1 : 0)}%</b><em>${PXD().y}</em></div>` : '')+(ton? `<div class="bkr" style="cursor:default"><span>Volume exportado</span><b>${tonK(ton)}</b><em>${PXD().y}</em></div>` : '')+
      (mine.length? `<div class="pxh"><span>${side==='x'? 'Para quem vende' : 'De quem compra'}</span><b></b></div>`+mine.map(f=>`<div class="bkr" style="cursor:default"><span>${DATA.names[side==='x'? f[1] : f[0]]||''}</span><b>${usdMi(f[2])}</b><em>${v? nf(f[2]/v*100)+'%' : ''}</em></div>`).join('') : '')+`</div>`; }
  else { const ex=p.x[iso], tot=Object.values(p.q||{}).reduce((s,x)=>s+x,0); h=`<div class="bsc"><h4>${pxName()} · ${DATA.names[iso]||iso}</h4>`+(v!=null&&tot? `<div class="bkr" style="cursor:default"><span>Fatia da produção mundial</span><b>${nf(v/tot*100, 1)}%</b><em>${p.qy}</em></div>` : '')+(ex&&ex[1]? `<div class="bkr" style="cursor:default"><span>Exporta</span><b>${tonK(ex[1])}</b><em>${PXD().y}</em></div>` : '')+`</div>`; }
  anchor.insertAdjacentHTML('beforebegin', h); };
// link que guarda o produto: o primeiro trecho vira, por exemplo, pxexpsoja
const _hashMake44 = hashMake; hashMake = function(){ const h=_hashMake44(); return PXSIDE[st.mode]? h.replace(/^[a-z0-9]+/, st.mode+st.pxk+(st.pxs? '.'+st.pxs : '')) : h; };
const _hashApply44 = hashApply; hashApply = function(h){ h=String(h||'').replace(/^#/,''); const m=h.match(/^(pxexp|pximp|pxprod)([a-z]+)(?:\.([a-z]+))?-/); if(m){ st.pxk=m[2]; st.pxs=m[3]||null; h=h.replace(m[1]+m[2]+(m[3]? '.'+m[3] : ''), m[1]); SIMV++; UNI._k=null; } return _hashApply44(h); };

// ---------------- 25. estados do Brasil: o que o estado planta, cria e exporta
const BRUF = DATA.bruf || {uf:{}};
const cabK = v => v>=1e6? nf(v/1e6,1)+' mi' : nf(v/1e3)+' mil';
function ufBlock(id){ const u=BRUF.uf[id]; if(!u) return ''; const r=R[id], row=(a,b,c)=>`<div class="bkr" style="cursor:default"><span>${a}</span><b>${b}</b><em>${c||''}</em></div>`;
  return `<div class="bsc"><h4>${r.name}: o que planta, cria e exporta</h4>`+
    (u.q.length? `<div class="pxh"><span>Maiores lavouras · toneladas</span><b>${BRUF.yq}</b></div>`+u.q.slice(0,5).map(x=>row(x[0], x[1]>=1e6? nf(x[1]/1e6,1)+' mi t' : nf(x[1]/1e3)+' mil t')).join('') : '')+
    (u.h&&u.h[0]? `<div class="pxh"><span>Rebanho · cabeças</span><b>${BRUF.yh}</b></div>`+row('Bovinos',cabK(u.h[0]))+(u.h[1]? row('Suínos',cabK(u.h[1])) : '')+(u.h[2]? row('Galinhas e frangos',cabK(u.h[2])) : '') : '')+
    (u.x.length? `<div class="pxh"><span>Exportações do estado</span><b>${usdMi(u.xt)} · ${BRUF.yx}</b></div>`+u.x.slice(0,5).map(x=>row(hsName(x[0]), usdMi(x[1]), u.xt? nf(x[1]/u.xt*100)+'%' : '')).join('') : '')+
    `<div class="pxs" style="margin-top:6px">IBGE (Produção Agrícola Municipal e Pesquisa da Pecuária Municipal) e Comex Stat, do Ministério do Desenvolvimento, Indústria, Comércio e Serviços.</div></div>`; }
const _panel44b = panel;
panel = function(){ _panel44b(); const id=st.sel; if(st.tp || st.city || !id || !BRUF.uf[id] || uniform(R[id].iso)) return; const el=document.getElementById('region'), a=el.querySelector('.pxb')||el.querySelector('#panDet'); if(a) a.insertAdjacentHTML('beforebegin', ufBlock(id)); };

// ======================= v0.46 =======================
// ---------------- 26. duas visões: proporção e total. O total vem da série oficial (Banco Mundial, Ember); onde não existe total publicado,
// é a taxa vezes a população, a força de trabalho, o PIB ou a área do MESMO ano, e leva o selo de cálculo. Todos com linha do tempo quando a série existe.
const pesN = v => { const a=Math.abs(v); return a>=1e9? nf(v/1e9,2)+' bi' : a>=1e6? nf(v/1e6, a>=1e8? 0 : 1)+' mi' : a>=1e3? nf(v/1e3)+' mil' : nf(v); };
const usdBig = v => v>=1e12? 'US$ '+nf(v/1e12,2)+' tri' : v>=1e9? 'US$ '+nf(v/1e9, v>=1e10? 0 : 1)+' bi' : 'US$ '+nf(v/1e6)+' mi';
const usdT = v => { const x=Math.abs(v); return x>=1e6? nf(v/1e6, x<1e7? 1 : 0)+' tri' : x>=1e3? nf(v/1e3, x<1e4? 1 : 0)+' bi' : nf(v)+' mi'; };
const usdM = v => usdBig(v*1e6), km2 = v => v>=1e6? nf(v/1e6,2)+' mi km²' : v>=1e3? nf(v/1e3)+' mil km²' : nf(v)+' km²', mtF = v => v>=1000? nf(v/1000,2)+' bi t' : nf(v, v<10? 1 : 0)+' Mt';
// chave do total: [mapa da proporção, título, unidade, formato, selo, como se chega ao número, rótulo da proporção]
const TOTH = {
  pibtot:['pib','PIB total','US$ correntes por ano',usdM,'obs','Valor de tudo o que o país produz no ano, em dólares correntes (câmbio de mercado). É o número usado para dizer o tamanho de uma economia. Nos estados e regiões, é o PIB do país repartido pela participação de cada um.','Por pessoa'],
  co2pctot:['co2_pc','Emissões de CO₂ do país','milhões de toneladas por ano',mtF,'obs','Total de CO₂ emitido no país no ano, sem desmatamento e mudança de uso da terra.','Por pessoa'],
  geetot:['gee','Gases de efeito estufa do país','milhões de toneladas de CO₂ equivalente',mtF,'obs','Todos os gases de efeito estufa emitidos no país no ano, sem desmatamento e mudança de uso da terra.','Por pessoa'],
  urbtot:['urb','População urbana','pessoas',pesN,'obs','Número de pessoas que vivem em cidades.','% da população'],
  idadetot:['idade','Pessoas com 65 anos ou mais','pessoas',pesN,'obs','Número de pessoas com 65 anos ou mais.','% da população'],
  florestatot:['floresta','Área de floresta','km²',km2,'obs','Área coberta por floresta, natural ou plantada.','% do território'],
  agritot:['agri','Terra usada pela agropecuária','km²',km2,'obs','Área de lavoura, culturas permanentes e pasto.','% do território'],
  protegidatot:['protegida','Áreas terrestres protegidas','km²',km2,'calc','Porcentagem protegida vezes a área de terra do país (as duas do Banco Mundial).','% do território'],
  migrtot:['migr','Saldo migratório','pessoas por ano',v=>(v>0?'+':v<0?'−':'')+pesN(Math.abs(v)),'obs','Quantas pessoas a mais entraram do que saíram no ano (negativo: saiu mais gente).','Por mil habitantes'],
  militartot:['militar','Gasto militar','US$ correntes por ano',usdM,'obs','Quanto o país gasta com as forças armadas no ano, em dólares correntes (SIPRI, via Banco Mundial).','% do PIB'],
  desemptot:['desemp','Desempregados','pessoas',pesN,'calc','Taxa de desemprego vezes a força de trabalho do mesmo ano (as duas são estimativas da OIT).','% da força de trabalho'],
  inativostot:['inativos','Pessoas fora da força de trabalho','pessoas',pesN,'calc','População de 15 anos ou mais menos a força de trabalho do mesmo ano.','% de 15 anos ou mais'],
  homictot:['homic','Homicídios','pessoas por ano',pesN,'calc','Taxa de homicídios vezes a população do mesmo ano. A fonte publica a taxa; o número de vítimas é esta conta.','Por 100 mil'],
  internettot:['internet','Pessoas que usam a internet','pessoas',pesN,'calc','Porcentagem de usuários vezes a população do mesmo ano.','% da população'],
  gastosaudetot:['gasto_saude','Gasto com saúde','US$ correntes por ano',usdM,'calc','Porcentagem do PIB gasta com saúde vezes o PIB do mesmo ano.','% do PIB'],
  gastoeductot:['gasto_educ','Gasto público com educação','US$ correntes por ano',usdM,'calc','Porcentagem do PIB gasta com educação vezes o PIB do mesmo ano.','% do PIB'],
  turrcp:['turpib','Receita do turismo internacional','US$ correntes por ano',usdM,'obs','Quanto os visitantes estrangeiros gastaram no país no ano. O Banco Mundial encerrou esta série; o Atlas mostra até 2019, o último ano antes da pandemia.','% do PIB'],
};
const TOTPAIR = {turpc:'tur', dens:'popt', abert:'fluxo'}, TOTBACK = {tur:'turpc', popt:'dens', fluxo:'abert'}, TBASE = {}, TOTOF = {}, TOTSAME = {};
const TOTLAB = {turpc:'Por 100 habitantes', dens:'Por km²', abert:'% do PIB'};
function totRegister(k, b, mode, getv, same){ MODES.push(mode); IC[k]=IC[b]||IC.pib; NUM_MODES.push(k); HKEY[k]=k; HSER[k]=getv; TBASE[k]=b; TOTOF[b]=k; TOTSAME[k]=same; NEED[k]=[...new Set([...(NEED[b]||[]), 'hist'])]; }
for(const k in TOTH){ const [b, title, unit, fmt, kind, how, plab]=TOTH[k], bm=MODE(b); if(!bm) continue; TOTLAB[b]=plab; const SAME={}, SHARE={};
  const same = iso => { if(SAME[iso]==null){ const rs=CREG[iso]||[], y=nowYear(b), v0= rs.length? val(rs[0].id,b,'base',y) : null; SAME[iso]= rs.length<2 || rs.every(r=>{ const v=val(r.id,b,'base',y); return v===v0 || (typeof v==='number'&&typeof v0==='number'&&Math.abs(v-v0)<1e-9); }); } return SAME[iso]; };
  // onde a proporção existe por estado, o total do país é repartido pelo peso de cada estado (proporção × população)
  const share = rid => { const iso=R[rid].iso; if(!SHARE[iso]){ const o={}, y=nowYear(b); let s=0, ok=true; for(const r of CREG[iso]){ const v=val(r.id,b,'base',y), p=val(r.id,'popabs','base',2025); const w= v!=null&&p!=null? v*p : null; if(w==null || w<0) ok=false; o[r.id]=w; s+=w||0; } SHARE[iso]= ok&&s>0? Object.fromEntries(Object.entries(o).map(([id,w])=>[id,w/s])) : {}; } return SHARE[iso][rid]; };
  const getv = (rid, y) => { if(NOPOP.has(rid)) return null; const r=R[rid], h=hGet(r.iso, k, clampY(y==null? HYN : y, HY0, TLR[k]? TLR[k][1] : HYN)); if(!h) return null; if(same(r.iso)) return h[0]; const sh=share(rid); if(sh!=null) return h[0]*sh; if(k==='migrtot'){ const v=val(rid,'migr','base',2025), p=val(rid,'popabs','base',2025); return v==null||p==null? null : v*p/1000; } return null; };
  const mx = () => memoize('totdom'+k, String(!!(typeof CHUNK_OK!=='undefined'&&CHUNK_OK.hist)), ()=>{ let m=0; for(const iso in HIST.c){ const a=HIST.c[iso][k]; if(a && DATA.names[iso]) for(const v of a) if(v!=null && Math.abs(v)>m) m=Math.abs(v); } return m||1; });
  totRegister(k, b, {k, hist:k, label:bm.label, title, unit, desc:how+' Mostra o tamanho absoluto, que a proporção esconde.', type: k==='migrtot'? 'div' : 'num', log: k!=='migrtot',
    get dom(){ const m=mx(); return k==='migrtot'? [-m/3, 0, m/3] : [m/3000, m]; }, stops: k==='migrtot'? bm.stops : ['#1b2230','#2f4a5f','#3f7f7a','#8fb86a','#e3c35a','#f6e8b0'], fmt, tick: fmt===usdM? usdT : fmt,
    src:'Banco Mundial, World Development Indicators (código '+((HIST.ind[k]||{}).code||'')+'), série anual. Quando falta o ano, vale o dado mais recente dos três anos anteriores.'}, getv, same);
  IDX[k]={d:how, c: kind==='obs'? 'Dado direto da fonte, sem conta do Atlas.' : 'Conta do Atlas sobre duas séries oficiais do mesmo ano, indicadas na fonte.', f:'Serve para comparar tamanhos. Para comparar países de tamanhos diferentes, volte à proporção.'};
  const t=((HIST.tl||{})[k]||[HY0,HYN]).slice(); if(k==='turrcp') t[1]=Math.min(t[1],2019); TLR[k]=[t[0], t[1], t[1]]; DCM[k]=[kind, String(t[1])]; }
// totais sem série: eletricidade gerada (Ember, dado direto) e três contas com a população
{ const sameT=()=>true, ST=['#1b2230','#2f4a5f','#3f7f7a','#8fb86a','#e3c35a','#f6e8b0'];
  const photo=(k,b,title,unit,fmt,kind,how,plab,getv,same)=>{ if(!MODE(b)) return; TOTLAB[b]=plab; const mx=()=>memoize('totdom'+k,String(SIMV),()=>{ let m=0; for(const id in R){ const v=getv(id); if(v!=null&&v>m) m=v; } return m||1; });
    totRegister(k,b,{k,label:MODE(b).label,title,unit,desc:how+' Mostra o tamanho absoluto, que a proporção esconde.',type:'num',log:true,get dom(){ const m=mx(); return [m/3000,m]; },stops:ST,fmt,tick:fmt,src:(MODE(b).src||'')},getv,same||sameT);
    IDX[k]={d:how, c: kind==='obs'? 'Dado direto da fonte.' : 'Conta do Atlas: a proporção vezes a população.', f:'Sem linha do tempo: é a foto do último ano.'}; FIXED.add(k); DCM[k]=[kind, kind==='obs'? String((MODE(b)&&nowYear(b))||2025) : '2025']; };
  photo('kwhtot','kwh','Eletricidade gerada no país','TWh por ano',v=>nf(v, v<10? 1 : 0)+' TWh','obs','Toda a eletricidade gerada no país em um ano (Ember).','Por pessoa', rid=>{ const e=(DATA.ener&&DATA.ener.c||{})[R[rid].iso]; return e&&e.gen!=null? e.gen : null; });
  const cpop=rid=>{ const c=CTRY[R[rid].iso]; return c&&c.pop&&!NOPOP.has(rid)? c.pop[0] : null; };
  photo('pobrezatot','pobreza','Pessoas abaixo de US$ 8,30 por dia','pessoas',pesN,'calc','Porcentagem de pessoas abaixo da linha vezes a população de 2025 do país.','% da população', rid=>{ const v=val(rid,'pobreza'), p=cpop(rid); return v==null||p==null? null : v*p/100; });
  photo('assisttot','assist','Pessoas cobertas por assistência social','pessoas',pesN,'calc','Porcentagem coberta vezes a população de 2025 do país.','% da população', rid=>{ const v=val(rid,'assist'), p=cpop(rid); return v==null||p==null? null : v*p/100; });
  photo('classetot','classe','Pessoas na classe média','pessoas',pesN,'calc','Porcentagem na classe média (cálculo do Atlas) vezes a população de 2025.','% da população', rid=>{ if(NOPOP.has(rid)||NOPIB.has(rid)) return null; const v=val(rid,'classe','base',2025), p=val(rid,'popabs','base',2025); return v==null||p==null? null : v*p/100; }, ()=>false); }
// ranking por país dos totais: soma dos estados onde o dado é por estado
const _rankList45 = rankList;
rankList = function(mode, unit, sc, y){ if(!TBASE[mode] || unit!=='c') return _rankList45(mode, unit, sc, y); const out=[], yy= y==null? st.year : y;
  for(const iso in CREG){ if(!DATA.names[iso]) continue; const rs=CREG[iso]; let v=null; if(TOTH[mode]){ if(NOPOP.has(rs[0].id)) continue; const h=hGet(iso, mode, clampY(yy, HY0, TLR[mode][1])); v= h? h[0] : null; } else if(TOTSAME[mode](iso)) v=val(rs[0].id, mode, 'base', yy); else { let s=0, n=0; for(const r of rs){ const x=val(r.id, mode, 'base', yy); if(x!=null&&isFinite(x)){ s+=x; n++; } } v= n? s : null; }
    if(v!=null&&isFinite(v)) out.push({k:iso, name:DATA.names[iso], v, id:(MAINREG[iso]||rs[0]).id}); }
  return out.sort((a,b)=>b.v-a.v); };
const _drawModes45 = drawModes;
drawModes = function(){ const b=TBASE[st.mode]; if(!b || st.mode==='pibtot') return _drawModes45(); const m=st.mode; st.mode=b; try{ _drawModes45(); } finally { st.mode=m; } };
const _legend45 = legend;
legend = function(){ _legend45(); const m=st.mode, el=document.getElementById('legend'), p0=el&&el.querySelector('h3 + p'); if(!p0) return;
  if(m==='pib' || m==='pibtot') return;   // PIB total e PIB per capita são abas separadas
  const tot= TOTOF[m] || TOTPAIR[m], back= TBASE[m] || TOTBACK[m]; if(!tot && !back) return; const base= back||m, plab= TOTLAB[base]||'Proporção';
  const box=document.createElement('div'); box.className='totsw'; box.innerHTML=`<span>Visão</span><div class="tchips"><button data-go="${back||''}" class="${back? '' : 'on'}">${plab}</button><button data-go="${tot||''}" class="${back? 'on' : ''}">Total</button></div>`;
  p0.insertAdjacentElement('afterend', box); box.querySelectorAll('button').forEach(bt=>bt.onclick=()=>{ const g=bt.dataset.go; if(g){ const y=st.year; const p=needData(g); if(p) p.then(()=>{ setMode(g); const t=TLR[g]; if(t) setYear(clampY(y,t[0],t[1])); }); else { setMode(g); const t=TLR[g]; if(t) setYear(clampY(y,t[0],t[1])); } } }); };

// ======================= v0.48 =======================
// ---------------- 27. bandeiras: na ficha, na caixa do mapa, no ranking e nas estatísticas
const flagOf = iso => (window.ATLAS_FLAGS||{})[iso];
// bandeira do estado ou província quando existe e a ficha é do estado; senão, a do país
const flagKey = id => { const r=R[id]; if(!r) return null; return (r.sub && flagOf('r:'+id) && !uniform(r.iso))? 'r:'+id : r.iso; };
const flagImg = (iso, cls) => flagOf(iso)? `<img class="flag${cls? ' '+cls : ''}" alt="" src="data:image/png;base64,${flagOf(iso)}">` : '';
const _panel48 = panel;
panel = function(){ _panel48(); if(st.tp || st.city || !st.sel || !R[st.sel]) return; const h=document.querySelector('#region .rh h2'); if(h && !h.querySelector('img.flag')) h.insertAdjacentHTML('afterbegin', flagImg(flagKey(st.sel))); };
const _rank48 = rank;
rank = function(){ _rank48.apply(this, arguments); document.querySelectorAll('#rankBox .rk[data-id]').forEach(row=>{ const r=R[row.dataset.id]; if(!r || row.querySelector('img.flag')) return; const d=row.children[1]; if(d) d.insertAdjacentHTML('afterbegin', flagImg((typeof RK!=='undefined' && RK.unit==='c')? r.iso : flagKey(row.dataset.id),'sm')); }); };
const _statsRender48 = statsRender;
statsRender = function(){ _statsRender48.apply(this, arguments); const h=document.querySelector('#stHead h2'); if(h && !h.querySelector('img.flag') && typeof SS!=='undefined') h.insertAdjacentHTML('afterbegin', flagImg(SS.iso)); };
const _tooltip48 = tooltip;
tooltip = function(info){ const t=_tooltip48(info); try{ if(t && t.html && info.layer){ const lid=info.layer.id, id= lid==='globetex'? pickGlobe(info) : (lid.startsWith('regions')&&info.object? info.object.properties.id : null); if(id && R[id] && t.html.startsWith('<b>')) t.html=flagImg(flagKey(id),'sm')+t.html; } }catch(e){} return t; };
const _setMode41b = setMode;
setMode = function(k){ const t=document.getElementById('decktip'); if(t) t.style.display='none'; return _setMode41b(k); };
legend(); drawModes(); render(); try{ tlDraw(); }catch(e){}
try{ if(/^#px/.test(location.hash)) hashApply(location.hash); }catch(e){}
try{ loadChunk('flags').then(()=>{ if(st.sel && !st.tp && !st.city) panel(); if(st.rank) rank(); }).catch(()=>{}); }catch(e){}

// ---------------- 28. línguas: botão sempre visível; a escolha fica guardada no aparelho e vale mais que a língua do navegador
{ const LG=window.ATLAS_LANGS||[], cur=window.ATLAS_LANG||'pt', root=window.ATLAS_ROOT||'';
  if(LG.length>1 && !window.ATLAS_INLINE){ const chips=document.getElementById('chips'), b=document.createElement('button'), m=document.createElement('div');
    b.className='chip panel'; b.id='langBtn'; b.setAttribute('aria-haspopup','true'); b.setAttribute('aria-label','Language');
    b.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>'+cur.toUpperCase();
    m.id='langMenu'; m.className='panel'; m.setAttribute('role','menu');
    m.innerHTML=LG.map(([k,n])=>'<a class="chip'+(k===cur?' on':'')+'" role="menuitem" href="'+root+({pt:'mapa',en:'map',es:'mapa-es',fr:'carte',de:'karte',it:'mappa'}[k]||k)+'" hreflang="'+k+'" lang="'+k+'" data-lg="'+k+'"><i></i>'+n+'</a>').join('');
    if(cur!=='pt') m.insertAdjacentHTML('beforeend','<div class="sub2 lgnote">'+'Tradução automática. O original é em português.'+'</div>');
    chips.appendChild(b); chips.appendChild(m);
    b.addEventListener('click',e=>{ e.stopPropagation(); const t=document.getElementById('tools'); if(t) t.classList.remove('open'); m.classList.toggle('open'); });
    document.addEventListener('click',e=>{ if(!m.contains(e.target)) m.classList.remove('open'); });
    const tb=document.getElementById('tlBtn'); if(tb) tb.addEventListener('click',()=>m.classList.remove('open'));
    m.addEventListener('click',e=>{ const a=e.target.closest('a[data-lg]'); if(!a) return; e.preventDefault(); try{ localStorage.setItem('atlas_lang', a.dataset.lg); }catch(_){}
      if(a.dataset.lg===cur){ m.classList.remove('open'); return; } location.href=a.getAttribute('href')+location.hash; });
  }
}

// ---------------- 29. PIB total é a primeira aba e a tela de entrada; o ranking de países abre junto em tela larga
{ const m=MODE('pibtot'); if(m){ m.label='PIB'; m.desc=TOTH.pibtot[5]; if(IDX.pibtot) IDX.pibtot.f='Serve para comparar o tamanho das economias. Para comparar o nível de renda entre países, veja o PIB per capita.'; const g=GROUPS.find(x=>x[1].includes('pib')); if(g && !g[1].includes('pibtot')) g[1].unshift('pibtot'); drawModes();
    if(HIST.c.USA && HIST.c.USA.pibtot) NEED.pibtot=[];   // v0.51: a série do PIB total já vem no pacote inicial
    if(!/^#[a-z0-9.]+-/.test(window.ATLAS_H0||'')){ const p=needData('pibtot'), go=()=>{ if(st.mode!=='pib' || st.sel) return; setMode('pibtot'); if(innerWidth>=1000 && !st.rank){ st.rank=true; try{ rank(); }catch(e){} } };
      window.ENTRY_GO=go; }   // v0.52: a entrada é a aba Países (seção 37); o PIB total fica de reserva se as bandeiras não carregarem
    // v0.51: as outras séries históricas chegam em segundo plano, depois da primeira tela
    setTimeout(()=>{ if(st.mode==='paises' && !CHUNK_OK.flagmap){ const w=()=>{ const q=loadChunks(['hist']); if(q) q.then(()=>{ try{ if(st.sel) panel(); }catch(e){} }).catch(()=>{}); }; setTimeout(w, 6000); return; } const q=loadChunks(['hist']); if(q) q.then(()=>{ try{ render(); if(st.sel) panel(); if(st.rank) rank(); }catch(e){} }).catch(()=>{}); }, 1500); } }

// ---------------- 30. país primeiro: o mapa abre por país; tocar num país mostra a ficha do país e divide só ele em estados; tocar num estado abre o estado
const CL = {raw:0, force:null, nextC:false, hashC:null, memo:{}, mk:''};
st.lvl='c'; st.open=null; st.selC=false;
const clMulti = iso => !!(CREG[iso] && CREG[iso].length>1);
const clNatl = iso => st.lvl==='c' && !CL.raw && clMulti(iso) && (iso!==st.open || CL.force===iso);
// valor do país: série nacional onde existe; senão a conta que o ranking por país já faz; em mapas de categoria, a categoria de mais gente
function clNatv(iso, mode, sc, y){ const mk=[SIMV, (typeof CHUNK_OK!=='undefined'&&CHUNK_OK.hist)?1:0].join('|'); if(CL.mk!==mk){ CL.mk=mk; CL.memo={}; }
  const key=[iso,mode,sc,y].join('|'); if(key in CL.memo) return CL.memo[key]; let v=null; CL.raw++;
  try{ const rs=CREG[iso], m=MODE(mode);
    if(TBASE[mode]){ if(TOTH[mode]){ const h=hGet(iso, mode, clampY(y==null? st.year : y, HY0, TLR[mode][1])); v= h? h[0] : null; } else if(TOTSAME[mode](iso)) v=val(rs[0].id, mode, sc, y); else { let s=0, n=0; for(const r of rs){ const x=val(r.id, mode, sc, y); if(x!=null&&isFinite(x)){ s+=x; n++; } } v= n? s : null; } }
    else if(m && m.type==='cat'){ const w={}; let best=null; for(const r of rs){ const x=val(r.id, mode, sc, y); if(x==null) continue; w[x]=(w[x]||0)+(val(r.id,'popabs',sc,2025)||1); if(best==null || w[x]>w[best]) best=x; } v=best; }
    else { v=cval(iso, mode, sc, y); if(v==null || (typeof v==='number' && !isFinite(v))){ let s=0, p=0, n=0; for(const r of rs){ const x=val(r.id, mode, sc, y); if(typeof x!=='number' || !isFinite(x)) continue; const pw=val(r.id,'popabs',sc,2025)||1; n++; if(mode==='carga'){ s+=x; } else { s+=x*pw; p+=pw; } } v= !n? null : mode==='carga'? s : p? s/p : null; } }
  }catch(e){ v=null; } finally{ CL.raw--; } return CL.memo[key]=v; }
const _valCL = val;
val = function(rid, mode, sc, y){ if(mode===st.mode){ const r=R[rid]; if(r && clNatl(r.iso)) return clNatv(r.iso, st.mode, sc===undefined? 'base' : sc, y===undefined? st.year : y); } return _valCL.apply(this, arguments); };
const _uniCL = uniform;
uniform = function(iso){ if(clNatl(iso)) return true; CL.raw++; try{ return _uniCL(iso); } finally{ CL.raw--; } };
const clRawUni = iso => { CL.raw++; try{ return _uniCL(iso); } finally{ CL.raw--; } };
const _rankCL = rank;
rank = function(){ const raw= !(typeof RK!=='undefined' && RK.unit==='c' && st.lvl==='c'); if(raw) CL.raw++; try{ return _rankCL.apply(this, arguments); } finally{ if(raw) CL.raw--; } };   // v0.51: na lista de países vale o valor nacional (antes sumiam Brasil, EUA e China em mapas como carga nos portos)
const _selFeatCL = selFeat;
selFeat = function(){ const r=R[st.sel]; if(r && st.selC && st.lvl==='c'){ const c=COUNTRIES.features.filter(f=>f.properties.iso===r.iso); if(c.length) return c; } return _selFeatCL(); };
const _selectCL = select;
select = function(id, fromMap){ const r=id&&R[id], o0=st.open;
  if(r && st.lvl==='c' && clMulti(r.iso)){ const asC= CL.nextC || CL.hashC===id || (fromMap && st.open!==r.iso); st.selC=!!asC; st.open= asC? (CL.keepOpen && st.open===r.iso? r.iso : null) : r.iso; }   // o país só se divide quando a pessoa pede (botão da ficha) ou quando se abre um estado direto (busca, link)
  else { st.open=null; st.selC=false; }
  CL.nextC=false; CL.hashC=null; CL.keepOpen=false; if(st.open!==o0) SIMV++; return _selectCL(id); };
deckgl.setProps({onClick: info => { const id=info.layer&&info.layer.id; if(!info.object && id!=='globetex'){ select(null); return; } const rid=regionAt(info); if(rid) select(rid, true); }});
document.getElementById('rankBox').addEventListener('click', e=>{ if(e.target.closest && e.target.closest('.rk[data-id]') && typeof RK!=='undefined' && RK.unit==='c') CL.nextC=true; }, true);
function setLvl(l){ if(l===st.lvl) return; st.lvl=l; st.selC=false; if(l==='r') st.open=null; else { const r=st.sel&&R[st.sel]; st.open= r&&clMulti(r.iso)? r.iso : null; } SIMV++; recomputeLabels(); legend(); render(); panel(); if(st.rank) rank(); hashSync(); }
const _panelCL = panel;
panel = function(){ const r=st.sel&&R[st.sel], c= !!(r && !st.tp && !st.city && st.selC && st.lvl==='c' && clMulti(r.iso)); if(c){ CL.force=r.iso; window.CLF=r.iso; } try{ _panelCL(); } finally{ CL.force=null; window.CLF=null; }
  if(!r || st.tp || st.city) return; const el=document.getElementById('region');
  if(c){ try{ const loc=_valCL(st.sel,'econ','base',st.year), nat=clNatv(r.iso,'econ','base',st.year), C=CATS.econ; if(loc!=null && nat!=null && loc!==nat && C && C[loc] && C[nat]) el.querySelectorAll('.badge').forEach(b=>{ if(b.textContent.trim()===C[loc][0]){ const i=b.querySelector('b'); b.lastChild.textContent=C[nat][0]; if(i) i.style.background=C[nat][1]; } }); }catch(e){}
    const n=el.querySelector('.natnote'); if(n && !clRawUni(r.iso)){ const op= st.open===r.iso; n.textContent= op? 'Valor do país inteiro. Toque num estado ou região no mapa para ver o valor de cada um.' : 'Valor do país inteiro.';
      const b=document.createElement('button'); b.className='lnk clsplit'; b.textContent= op? 'Voltar ao país inteiro' : 'Ver estados e regiões'; b.onclick=()=>{ st.open= op? null : r.iso; st.selC=true; SIMV++; render(); panel(); hashSync(); }; n.appendChild(document.createTextNode(' ')); n.appendChild(b); } }
  else if(r.sub && !uniform(r.iso)){ el.querySelectorAll('.govl, .kfb').forEach(x=>x.remove());
    const sub=el.querySelector('.rh .sub'), t=sub&&sub.firstChild, cn=DATA.names[r.iso]; if(st.lvl==='c' && t && t.nodeType===3 && cn && t.textContent.indexOf(cn)===0){ const b=document.createElement('button'); b.className='lnk'; b.textContent=cn; b.onclick=()=>{ CL.nextC=true; CL.keepOpen=true; select(st.sel); }; t.textContent=t.textContent.slice(cn.length); sub.insertBefore(b, t); } } };
const _legendCL = legend;
legend = function(){ _legendCL(); const el=document.getElementById('legend'), p0=el&&el.querySelector('h3 + p'); if(!p0 || st.tp) return; let any=false; for(const iso in CREG){ if(clMulti(iso) && !clRawUni(iso)){ any=true; break; } } if(!any) return;
  const box=document.createElement('div'); box.className='totsw lvlsw'; box.innerHTML=`<span>${'Mapa'}</span><div class="tchips"><button data-l="c" class="${st.lvl==='c'? 'on' : ''}">${'Países'}</button><button data-l="r" class="${st.lvl==='r'? 'on' : ''}">${'Regiões'}</button></div>`;
  (el.querySelector('.totsw')||p0).insertAdjacentElement('afterend', box); box.querySelectorAll('button').forEach(b=>b.onclick=()=>setLvl(b.dataset.l)); };
// link: «c.<id>» = ficha do país aberta; «r.<id>» = mapa dividido em regiões
const _hashMakeCL = hashMake;
hashMake = function(){ const h=_hashMakeCL(), p=h.split('-'); if(p.length>3){ if(st.lvl==='r') p[2]='r.'+p[2]; else if(st.selC) p[2]='c.'+p[2]; } return p.join('-'); };
const _hashApplyCL = hashApply;
hashApply = function(h){ h=String(h||'').replace(/^#/,''); const m=h.match(/^([a-z0-9.]+-(?:\d{4}|foto)-)([cr])\.(.+)$/); if(m){ h=m[1]+m[3]; const id=m[3].split('-z')[0]; if(m[2]==='r'){ if(st.lvl!=='r'){ st.lvl='r'; st.open=null; SIMV++; } } else CL.hashC=id; } return _hashApplyCL(h); };
SIMV++; legend(); render();
try{ if(/^#[a-z0-9.]+-(?:\d{4}|foto)-[cr]\./.test(window.ATLAS_H0||'')) hashApply(window.ATLAS_H0); }catch(e){}
const _rankListCL = rankList;
rankList = function(mode, unit){ if(unit==='c') return _rankListCL.apply(this, arguments); CL.raw++; try{ return _rankListCL.apply(this, arguments); } finally{ CL.raw--; } };
for(const k in RKC) delete RKC[k];

// ---------------- 31. produtos: seletor à vista na barra de abas; ida e volta entre dois países em arcos separados e de cores diferentes
{ const pxOpts = () => { const D=PXD(), onlyQ= st.mode==='pxprod'; return D.g.map(([g,ks])=>{ const o=ks.filter(k=>D.p[k] && (!onlyQ || D.p[k].q)).map(k=>`<option value="${k}" ${k===st.pxk?'selected':''}>${D.p[k].n}</option>`).join(''); return o? `<optgroup label="${g}">${o}</optgroup>` : ''; }).join(''); };
  const _drawModesPX = drawModes;
  drawModes = function(){ _drawModesPX(); try{ if(!PXSIDE[st.mode] || !window.PRODP) return; const row=document.querySelector('#modes .mrow'); if(!row || row.querySelector('#pxTop')) return;
      const w=document.createElement('label'); w.className='pxtop'; w.innerHTML=`<span>${'Produto'}</span><select id="pxTop">${pxOpts()}</select>`; row.insertBefore(w, row.firstChild); const s=w.querySelector('select'); s.onchange=()=>pxSet(s.value); }catch(e){} };
  const _layersPX = layers;
  layers = function(){ const L=_layersPX(); const i=L.findIndex(l=>l && l.id==='pxflows'); if(i<0) return L; const iso= st.sel&&R[st.sel]? R[st.sel].iso : null, G=[246,217,143,235], T=[95,208,197,235];
    L[i]=L[i].clone({getTilt:16, getSourceColor:f=> !iso? G : f[0]===iso? G : T, getTargetColor:f=> !iso? T : f[0]===iso? G : T, updateTriggers:{getSourceColor:[st.sel], getTargetColor:[st.sel], getWidth:[st.pxk, st.pxs, st.sel]}}); return L; };
  const _legendPX = legend;
  legend = function(){ _legendPX(); try{ if(!PXSIDE[st.mode] || st.mode==='pxprod') return; const el=document.getElementById('legend'), b=el&&el.querySelector('.pxw'); if(!b || el.querySelector('.pxkey')) return;
      b.insertAdjacentHTML('afterend', `<div class="pxkey"><span><i style="background:#f6d98f"></i>${'Para quem vende'}</span><span><i style="background:#5fd0c5"></i>${'De quem compra'}</span></div>`); }catch(e){} };
  if(PXSIDE[st.mode]){ drawModes(); legend(); render(); } }

// ---------------- 32. o destaque ao passar o mouse acompanha o que o toque abre: o país inteiro, ou o estado quando o país está dividido
{ const _layersHV = layers; CL.hov=null;
  const hovData = () => { if(!CL.hov) return []; const [t,k]=CL.hov.split(':'); if(t==='r') return REGIONS.features.filter(f=>f.properties.id===k); const c=COUNTRIES.features.filter(f=>f.properties.iso===k); return c.length? c : REGIONS.features.filter(f=>f.properties.iso===k); };
  layers = function(){ const L=_layersHV(); const i=L.findIndex(l=>l && l.id==='regions'); if(i<0) return L;
    L[i]=L[i].clone({autoHighlight:false, onClick: info=>{ const id=(typeof regionAt==='function'&&regionAt(info)) || (info.object&&info.object.properties.id); if(id) select(id, true); return true; }, onHover: info=>{ const p=info.object&&info.object.properties, k= !p? null : clNatl(p.iso)||uniform(p.iso)? 'c:'+p.iso : 'r:'+p.id; if(k!==CL.hov){ CL.hov=k; render(); } }});
    L.splice(i+1, 0, new GeoJsonLayer({id:'hovc', data:hovData(), pickable:false, filled:true, stroked:false, getFillColor:[255,244,210,60], updateTriggers:{}, parameters:{depthTest:false}}));
    return L; };
  render(); }

// o clique de verdade no mapa (plano, relevo e globo) sempre passa pela regra «país primeiro»
{ const _layersCK = layers;
  layers = function(){ const L=_layersCK(); for(let i=0;i<L.length;i++){ const l=L[i]; if(!l) continue; if(l.id==='regions3d') L[i]=l.clone({onClick: info=>{ const id=info.object&&info.object.properties.id; if(id) select(id, true); return true; }}); else if(l.id==='globetex') L[i]=l.clone({onClick: info=>{ const id=pickGlobe(info); if(id){ select(id, true); return true; } if(st.sel || st.tp || st.city){ select(null); return true; } }}); } return L; };
  render(); }

// ---------------- 33. etapas do produto (verde/torrado, bruto/lapidado…): filtro ao lado do produto; na ficha, a composição por etapa e «produz × exporta»
{ st.pxs = st.pxs||null;
  const stOpts = p => `<option value="">${'Todas as etapas'}</option>`+p.o.map(k=>`<option value="${k}" ${k===st.pxs?'selected':''}>${p.s[k].n}</option>`).join('');
  const _drawModesST = drawModes;
  drawModes = function(){ _drawModesST(); try{ const p=pxBase(), w0=document.querySelector('#modes .pxtop'); if(!w0 || !p || !p.s || st.mode==='pxprod' || document.getElementById('pxStg')) return;
      const w=document.createElement('label'); w.className='pxtop pxstg'; w.innerHTML=`<span>${'Etapa'}</span><select id="pxStg">${stOpts(p)}</select>`; w0.insertAdjacentElement('afterend', w); const s=w.querySelector('select'); s.onchange=()=>pxStage(s.value); }catch(e){} };
  const _legendST = legend;
  legend = function(){ _legendST(); try{ const p=pxBase(), el=document.getElementById('legend'), box=el&&el.querySelector('#pxSel'); if(!box || !p || !p.s || st.mode==='pxprod' || el.querySelector('.pxst')) return;
      const d=document.createElement('div'); d.className='totsw pxst'; d.innerHTML=`<span>${'Etapa'}</span><div class="tchips"><button data-s="" class="${st.pxs? '' : 'on'}">${'Todas as etapas'}</button>${p.o.map(k=>`<button data-s="${k}" class="${k===st.pxs? 'on' : ''}">${p.s[k].n}</button>`).join('')}</div>`;
      box.insertAdjacentElement('afterend', d); d.querySelectorAll('button').forEach(b=>b.onclick=()=>pxStage(b.dataset.s)); }catch(e){} };
  const _panelST = panel;
  panel = function(){ _panelST(); try{ const side=PXSIDE[st.mode]; if(!side || side==='q' || st.tp || st.city || !st.sel) return; const r=R[st.sel], p=pxBase(); if(!r || !p) return; const el=document.getElementById('region'), bx=[...el.querySelectorAll('.bsc')].find(b=>b.querySelector('.pxh')||/·/.test((b.querySelector('h4')||{}).textContent||'')); if(!bx || bx.querySelector('.pxetp')) return; const iso=r.iso; let h='';
      if(p.s){ const vs=p.o.map(k=>{ const t=p.s[k], v= side==='x'? (t.x[iso]||[0])[0] : (t.m[iso]||0); return [k, t.n, v]; }), tot=vs.reduce((a,x)=>a+x[2],0);
        if(tot>0) h+=`<div class="pxh pxetp"><span>${'Por etapa'}</span><b></b></div>`+vs.map(([k,n,v])=>`<div class="bkr pxer${k===st.pxs?' on':''}" data-s="${k}"><span>${n}</span><b>${usdMi(v)}</b><em>${nf(v/tot*100)}%</em></div>`).join(''); }
      if(side==='x' && p.q){ const q=p.q[iso]; h+=`<div class="bkr pxetp" style="cursor:default"><span>${'Produção no país'}</span><b>${q? tonK(q) : 'sem produção registrada'}</b><em>${q? p.qy : ''}</em></div>`; }
      if(!h) return; bx.insertAdjacentHTML('beforeend', h); bx.querySelectorAll('.pxer').forEach(x=>x.onclick=()=>pxStage(x.dataset.s===st.pxs? '' : x.dataset.s)); }catch(e){} };
  if(PXSIDE[st.mode]){ drawModes(); legend(); } }

// ---------------- 34. número absoluto ao lado da porcentagem (ficha, caixa do mapa e ranking). É conta do Atlas: a proporção vezes a base do mesmo ano.
{ let histAsk=false;
  const ABS_X = { mulheres_trab: { title:'Mulheres que trabalham ou procuram trabalho', need:'pyr', get:(iso, pct)=>{ const d=DEMO[iso]; if(!d || !d.pf || pct==null) return null; let p=0; for(let i=3;i<d.pf[0].length;i++) p+=d.pf[0][i]||0; return p? pct/100*p*1000 : null; } }, nemnem: { title:'Jovens que não estudam nem trabalham', need:'pyr',
      get:(iso, pct)=>{ const d=DEMO[iso]; if(!d || !d.pm || !d.pf || pct==null) return null; const p=(d.pm[0][3]+d.pm[0][4]+d.pf[0][3]+d.pf[0][4])*1000; return p? pct/100*p : null; } } };
  // devolve «título: valor» ou null. asC: valor do país inteiro
  function absOf(mode, id, asC){ try{ const r=R[id]; if(!r) return null; const x=ABS_X[mode];
      if(x){ if(!CHUNK_OK[x.need]){ if(!x.ask){ x.ask=true; loadChunk(x.need).then(()=>{ if(st.mode===mode){ panel(); if(st.rank) rank(); } }).catch(()=>{}); } return null; }
        if(!asC && clMulti(r.iso)) return null; const pct= clMulti(r.iso)? clNatv(r.iso, mode, 'base', st.year) : _valCL(id, mode, 'base', st.year), v=x.get(r.iso, pct); return v==null? null : x.title+': '+pesN(v); }
      const t=TOTOF[mode] || TOTPAIR[mode]; if(!t || mode==='pib' || !MODE(t)) return null;
      if(TOTH[t] && !CHUNK_OK.hist){ if(!histAsk){ histAsk=true; loadChunk('hist').then(()=>{ SIMV++; panel(); if(st.rank) rank(); }).catch(()=>{}); } return null; }
      const y= TLR[t]? clampY(st.year, TLR[t][0], TLR[t][1]) : st.year; let v; if(asC && clMulti(r.iso)) v=clNatv(r.iso, t, 'base', y); else { CL.raw++; try{ v=_valCL(id, t, 'base', y); } finally{ CL.raw--; } }
      return v==null || !isFinite(v)? null : MODE(t).title+': '+MODE(t).fmt(v); }catch(e){ return null; } }
  const _panelAB = panel;
  panel = function(){ _panelAB(); try{ if(st.tp || st.city || !st.sel) return; const r=R[st.sel]; if(!r) return; const el=document.getElementById('region'), big=el.querySelector('.big'); if(!big || el.querySelector('.absl')) return;
      const a=absOf(st.mode, st.sel, !r.sub || st.selC || uniform(r.iso)); if(!a) return; const after=big.nextElementSibling||big; after.insertAdjacentHTML('afterend', `<div class="absl">≈ ${a}</div>`); }catch(e){} };
  const _tooltipAB = tooltip;
  tooltip = function(info){ const t=_tooltipAB(info); try{ if(t && t.html && info.layer && !/absl/.test(t.html)){ const lid=info.layer.id, id= lid==='globetex'? pickGlobe(info) : (lid.startsWith('regions')&&info.object? info.object.properties.id : null), r=id&&R[id]; if(r){ const a=absOf(st.mode, id, uniform(r.iso)||!r.sub); if(a) t.html+=`<br><small class="absl">≈ ${a.split(': ').pop()}</small>`; } } }catch(e){} return t; };
  const _rankAB = rank;
  rank = function(){ _rankAB.apply(this, arguments); try{ if(!st.rank || typeof RK==='undefined') return; const asC= RK.unit==='c'; document.querySelectorAll('#rankBox .rk[data-id]').forEach(row=>{ if(row.querySelector('.rkabs')) return; const a=absOf(st.mode, row.dataset.id, asC); if(!a) return; const d=row.children[1], bar=d&&d.querySelector('.bar'); if(d) (bar||d).insertAdjacentHTML(bar? 'beforebegin' : 'beforeend', ` <small class="rkabs">≈ ${a.split(': ').pop()}</small>`); }); }catch(e){} }; }

// ---------------- 35. nota do produto (ex.: navios incluem embarcações usadas): na legenda e na ficha
{ const _legendNT = legend;
  legend = function(){ _legendNT(); try{ if(!PXSIDE[st.mode]) return; const p=pxBase(), el=document.getElementById('legend'), box=el&&el.querySelector('#pxSel'); if(!box || !p || !(p.nt||p.ds) || el.querySelector('.pxnt')) return;
      (el.querySelector('.pxst')||box).insertAdjacentHTML('afterend', `<div class="sub2 pxnt">${p.ds? `<span class="pxds">${p.ds}</span>` : ''}${p.ds&&p.nt? ' ' : ''}${p.nt||''}</div>`); }catch(e){} };
  const _panelNT = panel;
  panel = function(){ _panelNT(); try{ if(!PXSIDE[st.mode] || st.tp || st.city || !st.sel) return; const p=pxBase(); if(!p || !(p.nt||p.ds)) return; const el=document.getElementById('region'), bx=[...el.querySelectorAll('.bsc')].find(b=>b.querySelector('.pxh')||/·/.test((b.querySelector('h4')||{}).textContent||'')); if(!bx || bx.querySelector('.pxnt')) return;
      bx.insertAdjacentHTML('beforeend', `<div class="sub2 pxnt">${p.ds||''}${p.ds&&p.nt? ' ' : ''}${p.nt||''}</div>`); }catch(e){} };
  if(PXSIDE[st.mode]) legend(); }

// ---------------- 36. países pequenos demais para aparecer (Curaçao, Cabo Verde, Malta…): um ponto com a cor do mapa, clicável, enquanto o país ocupa poucos pixels
{ const TINY=[]; { const byIso={};
    for(const f of REGIONS.features){ const p=f.properties, r=R[p.id]; if(!r) continue; (byIso[r.iso]=byIso[r.iso]||[]).push(f); }
    const ring=a=>{ let s=0; for(let i=0,j=a.length-1;i<a.length;j=i++) s+=(a[j][0]*a[i][1]-a[i][0]*a[j][1]); return Math.abs(s)/2; };
    for(const iso in byIso){ let ar=0, best=0, c=null; for(const f of byIso[iso]){ const g=f.geometry, polys= g.type==='Polygon'? [g.coordinates] : g.coordinates; for(const pl of polys){ const a=ring(pl[0])*Math.cos((pl[0][0][1]||0)*Math.PI/180); ar+=a; if(a>best){ best=a; let x=0,y=0; for(const q of pl[0]){ x+=q[0]; y+=q[1]; } c=[x/pl[0].length, y/pl[0].length]; } } }
      if(ar<12 && c && DATA.names[iso]) TINY.push({iso, id:byIso[iso][0].properties.id, side:Math.sqrt(ar), p:c, properties:byIso[iso][0].properties}); } }
  window.TINYC=TINY;
  const _layersTY = layers;
  layers = function(){ const L=_layersTY(); try{ if(st.view==='globo' || (typeof INFRA!=='undefined' && INFRA.has(st.mode))) return L; const ppd=512*Math.pow(2, vs.zoom)/360, d=TINY.filter(t=>t.side*ppd<5 && R[t.id]); if(!d.length) return L;
      let i=L.findIndex(l=>l && l.id==='countries'); if(i<0) i=L.findIndex(l=>l && (l.id==='regions'||l.id==='regions3d')); if(i<0) return L;
      L.splice(i+1, 0, new ScatterplotLayer({id:'regionstiny', data:d, pickable:true, radiusUnits:'pixels', getRadius:t=> st.sel===t.id? 5.5 : 4, getPosition:t=>t.p, filled:true, stroked:true, lineWidthUnits:'pixels', getLineWidth:t=> st.sel===t.id? 2 : 1, getLineColor:t=> st.sel===t.id? [255,244,210,255] : [236,222,190,210],
        getFillColor:t=>{ const c=colorOf(t.id); return [c[0],c[1],c[2],255]; }, updateTriggers:{getFillColor:[st.mode,st.scen,st.year,SIMV,st.dv,st.lvl], getRadius:[st.sel], getLineColor:[st.sel], getLineWidth:[st.sel]}, parameters:{depthTest:false},
        onClick: info=>{ if(info.object){ select(info.object.id, true); return true; } }}));
    }catch(e){} return L; };
  render(); }

// ---------------- 37. aba «Países»: cada país preenchido com a sua bandeira (textura pronta, em projeção de Mercator); o toque abre a ficha
{ MODES.push({k:'paises', label:'Mapa político', title:'Mapa político', unit:'', desc:'Cada país aparece com a sua bandeira. Toque num país para abrir a ficha com capital, língua, moeda e os números básicos.', type:'num', dom:[0,1], stops:['#3c3a36','#3c3a36'], fmt:()=> '', tick:()=> '',
    src:'Bandeiras: flag-icons (licença MIT). Contornos: Natural Earth (domínio público).'});
  IC.paises='<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>';
  GROUPS.unshift(['Países',['paises']]); NEED.paises=['flagmap0'];   // v0.52: textura leve primeiro; a de alta resolução e as bandeirinhas chegam depois
  let FIMG=null, FHI=false; const FB=[-180,-58,180,84];
  const _applyFM = applyChunk; applyChunk = function(n, d){ if(n==='flagmap' || n==='flagmap0'){ const im=new Image(); im.onload=()=>{ if(n==='flagmap0' && FHI) return; if(n==='flagmap') FHI=true; FIMG=im; FEQ=null; FGL=null; render(); if(n==='flagmap0') setTimeout(()=>{ const q=loadChunks(['flagmap','flags']); if(q) q.then(()=>render()).catch(()=>{}); }, 400); }; im.src=d; return; } return _applyFM(n, d); };
  // no globo a textura precisa estar em latitude e longitude: converte a de Mercator linha a linha, uma vez
  let FGL=null, FGLK=null, FEQ=null; const flagEq = () => { if(FEQ) return FEQ; const W=2048, H=Math.round(W*(FB[3]-FB[1])/360), c=document.createElement('canvas'); c.width=W; c.height=H; const g=c.getContext('2d'), my=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360)), y0=my(FB[3]), k=FIMG.height/(y0-my(FB[1]));
    for(let y=0;y<H;y++){ const la=FB[3]-(y+.5)*(FB[3]-FB[1])/H, lb=FB[3]-(y+1.5)*(FB[3]-FB[1])/H, sy=(y0-my(la))*k, sh=Math.max(.5,(my(la)-my(lb))*k); g.drawImage(FIMG, 0, sy, FIMG.width, sh, 0, y, W, 1); } return FEQ=c; };
  const _colorFM = colorOf; colorOf = function(rid){ return st.mode==='paises'? [60,58,54,200] : _colorFM(rid); };
  const _layersFM = layers;
  layers = function(){ const L=_layersFM(); if(st.mode!=='paises' || !FIMG) return L; try{
      if(st.view==='globo'){ const i=L.findIndex(l=>l && l.id==='globetex'); if(i>=0){ const key=st.sel+'|'+SIMV; if(!FGL || FGLK!==key){ FGLK=key; const b=globeTexture(), c=document.createElement('canvas'); c.width=b.width; c.height=b.height; const g=c.getContext('2d'); g.drawImage(b,0,0); const e=flagEq(); g.drawImage(e, 0, (90-FB[3])/180*c.height, c.width, (FB[3]-FB[1])/180*c.height); FGL=c; } L[i]=L[i].clone({image:FGL}); } }
      else { const i=L.findIndex(l=>l && l.id==='regions'); if(i>=0) L.splice(i+1, 0, new BitmapLayer({id:'flagmap', image:FIMG, bounds:FB, pickable:false, parameters:{depthTest:false}}));
        // países pequenos demais: a bandeirinha no lugar do ponto
        const j=L.findIndex(l=>l && l.id==='regionstiny'), F=window.ATLAS_FLAGS; if(j>=0 && F && deck.IconLayer){ const d=L[j].props.data.filter(t=>F[t.iso]);
          L[j]=new deck.IconLayer({id:'regionstinyf', data:d, pickable:true, getPosition:t=>t.p, sizeUnits:'pixels', getSize:t=> st.sel===t.id? 15 : 11, getIcon:t=>({url:'data:image/png;base64,'+F[t.iso], width:80, height:54, id:t.iso}), updateTriggers:{getSize:[st.sel]}, parameters:{depthTest:false}, onClick: info=>{ if(info.object){ select(info.object.id, true); return true; } }}); } }
    }catch(e){} return L; };
  drawModes();
  // v0.52: a aba Países é a entrada do site (quando o link não pede outro mapa)
  if(window.ENTRY_GO){ const go=window.ENTRY_GO; try{ if(st.mode==='pib' && !st.sel){ setMode('paises'); const q=loadChunks(['flagmap0']); if(q) q.catch(()=>{ if(st.mode==='paises'){ st.mode='pib'; go(); } }); } }catch(e){ go(); } } }
// a aba «Países» não tem indicador: some com escala, linha do tempo, ranking e o número grande da ficha
{ const _legendPF = legend; legend = function(){ document.body.classList.toggle('mpaises', st.mode==='paises'); return _legendPF(); };
  const _setModePF = setMode; setMode = function(k){ if(k==='paises' && st.rank){ st.rank=false; try{ rank(); }catch(e){} } return _setModePF(k); };
  const ttNat = k => memoize('ttnat'+k, [st.scen,SIMV].join('|'), ()=>{ const o={}; try{ for(const x of rankList(k,'c','base',2025)) o[x.k]=x.v; }catch(e){} return o; });
  const _tooltipPF = tooltip; tooltip = function(info){ const t=_tooltipPF(info); try{ if(t && t.html && st.mode==='paises'){ const d=document.createElement('div'); d.innerHTML=t.html; const im=d.querySelector('img'); d.querySelectorAll('.tv, .absl, small, .dtag, br').forEach(x=>x.remove()); const b=d.querySelector('b, strong'); if(b){ let rows='';
        try{ const rid= info.layer.id==='globetex'? pickGlobe(info) : info.object.properties.id, iso=R[rid].iso, kf=(DATA.kf||{})[iso], row=(l,v)=> v? `<tr><td>${l}</td><td>${v}</td></tr>` : '', nv=k=>{ const m=MODE(k), v=m? ttNat(k)[iso] : null; if(v==null) return ''; let y=2025; try{ y=dataYear(rid,k,2025)||2025; }catch(e){} return m.fmt(v)+' <i>'+y+'</i>'; };
          rows=row('Capital', kf&&kf.c&&kf.c[0])+row('População', nv('popt'))+row('PIB', nv('pibtot'))+row('Renda por pessoa', nv('pib'))+row('Expectativa de vida', nv('vida')); }catch(e){}
        t.html=`<div class="ttcard">${im? im.outerHTML : ''}${b.outerHTML}${rows? `<table>${rows}</table>` : ''}</div>`; } } }catch(e){} return t; };
  document.body.classList.toggle('mpaises', st.mode==='paises'); }

// ---------------- 38. toque mais fácil em pontos e linhas (portos, aeroportos, rotas, fluxos): perto de um deles, o toque vale para ele e não para o país que está por baixo
{ let PT='mouse'; window.addEventListener('pointerdown', e=>{ PT=e.pointerType||'mouse'; }, true);
  const near = info => { try{ const ids=deckgl.props.layers.filter(l=>l && l.props.pickable && !/^regions|^globetex$/.test(l.id)).map(l=>l.id); if(!ids.length) return null;
      const R0= PT==='mouse'? 7 : 16, pts=ids.filter(i=>/pts$|^cities$|^evdot$/.test(i)), lns=ids.filter(i=>!pts.includes(i));
      let h= pts.length? deckgl.pickObject({x:info.x, y:info.y, radius:R0, layerIds:pts}) : null; if(!(h&&h.object) && lns.length) h=deckgl.pickObject({x:info.x, y:info.y, radius:Math.round(R0*.7), layerIds:lns});
      return h && h.object && h.layer? h : null; }catch(e){ return null; } };
  window.nearPick=near;
  // linhas (rotas, fluxos) não abrem ficha: no toque, a caixa de informação fica presa ao lado do dedo até o próximo toque
  let PINT=null; const pinTip = h => { let el=document.getElementById('pintip'); if(!h){ if(el) el.style.display='none'; return; } let t=null; try{ t=tooltip(h); }catch(e){} if(!t || !t.html){ if(el) el.style.display='none'; return; }
    if(!el){ el=document.createElement('div'); el.id='pintip'; el.className='tt pintip'; document.body.appendChild(el); } el.innerHTML=t.html; el.style.display='block'; const W=innerWidth, H=innerHeight, r=el.getBoundingClientRect(); el.style.left=Math.max(8, Math.min(W-r.width-8, h.x-r.width/2))+'px'; el.style.top=(h.y>r.height+40? h.y-r.height-22 : Math.min(H-r.height-8, h.y+26))+'px'; clearTimeout(PINT); PINT=setTimeout(()=>{ el.style.display='none'; }, 9000); };
  window.pinTip=pinTip;
  { const oc0=deckgl.props.onClick; deckgl.setProps({onClick:(info,ev)=>{ try{ const l=info && info.layer; if(info && info.object && l && !/^regions|^globetex$/.test(l.id) && !l.props.onClick){ pinTip(info); return; } pinTip(null); }catch(e){} return oc0? oc0(info, ev) : undefined; }}); }
  const _setModePT = setMode; setMode = function(k){ pinTip(null); return _setModePT(k); };
  const _layersNP = layers;
  layers = function(){ const L=_layersNP(); for(let i=0;i<L.length;i++){ const l=L[i]; if(!l || !/^regions/.test(l.id) || !l.props.onClick) continue; const oc=l.props.onClick; L[i]=l.clone({onClick:(info,ev)=>{ const h=near(info); if(h){ if(h.layer.props.onClick) h.layer.props.onClick(h, ev); else pinTip(h); return true; } pinTip(null); return oc(info, ev); }}); } return L; };
  render(); }

// ---------------- 39. rankings de total (PIB, turistas, carga…) sem o corte de 300 mil habitantes; os de proporção e por pessoa mantêm o corte
function RKABS(k){ return !!TBASE[k] || RKABS.S.has(k); }
RKABS.S=new Set(['popt','extra','carga','mar','aereo','cabos','tur','peso','fluxo','pxexp','pximp','pxprod']);
{ for(const k in RKC) delete RKC[k];
  const _rankRA = rank;
  rank = function(){ _rankRA.apply(this, arguments); try{ if(!st.rank || !RKABS(st.mode) || RK.pot) return; const el=document.getElementById('rankBox'), ft=el.lastElementChild, n=el.querySelectorAll('#rkList .rk').length; if(ft && ft.id!=='rkList' && /300/.test(ft.textContent)) ft.textContent=n+' '+(RK.unit==='c'? 'países com dado, sem corte por população.' : 'regiões com dado, sem corte por população.'); }catch(e){} };
  if(st.rank) rank(); }

// ---------------- 40. blocos e grupos de países (UE, Mercosul, BRICS…): destaca os membros no mapa e, nos mapas de total, soma o bloco no ranking
{ const BL={
    ue:['União Europeia','AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE',''],
    mercosul:['Mercosul','ARG BOL BRA PRY URY','A Venezuela está suspensa desde 2017 e não entra na conta.'],
    usmca:['USMCA (EUA, México e Canadá)','USA MEX CAN',''],
    asean:['ASEAN','BRN KHM IDN LAO MYS MMR PHL SGP THA VNM TLS',''],
    ua:['União Africana','DZA AGO BEN BWA BFA BDI CPV CMR CAF TCD COM COG COD CIV DJI EGY GNQ ERI SWZ ETH GAB GMB GHA GIN GNB KEN LSO LBR LBY MDG MWI MLI MRT MUS MAR MOZ NAM NER NGA RWA STP SEN SYC SLE SOM ZAF SDS SDN TZA TGO TUN UGA ZMB ZWE SAH','Inclui os países com participação suspensa.'],
    brics:['BRICS','BRA RUS IND CHN ZAF EGY ETH IRN ARE IDN SAU','Onze membros plenos; os países parceiros não entram.'],
    g7:['G7','USA CAN GBR FRA DEU ITA JPN',''],
    g20:['G20','ARG AUS BRA CAN CHN FRA DEU IND IDN ITA JPN KOR MEX RUS SAU ZAF TUR GBR USA','Dezenove países. A União Europeia e a União Africana também são membros, mas não entram nesta soma.'],
    otan:['OTAN','ALB BEL BGR CAN HRV CZE DNK EST FIN FRA DEU GRC HUN ISL ITA LVA LTU LUX MNE NLD MKD NOR POL PRT ROU SVK SVN ESP SWE TUR GBR USA',''],
    opep:['OPEP','DZA COG GNQ GAB IRN IRQ KWT LBY NGA SAU VEN','Os Emirados Árabes Unidos saíram em maio de 2026.'] };
  for(const k in BL) BL[k][1]=new Set(BL[k][1].split(' ').filter(i=>DATA.names[i]));
  window.BLOCS=BL; st.bloc=st.bloc||null;
  const chips=document.getElementById('chips'), b=document.createElement('button'), m=document.createElement('div');
  b.className='chip panel'; b.id='blocBtn'; b.innerHTML='<i style="background:#e3b75a"></i><span>'+'Blocos'+'</span>';
  m.id='blocMenu'; m.className='panel';
  const draw=()=>{ m.innerHTML='<a class="chip'+(!st.bloc?' on':'')+'" data-b=""><i></i>'+'Nenhum bloco'+'</a>'+Object.keys(BL).map(k=>'<a class="chip'+(k===st.bloc?' on':'')+'" data-b="'+k+'"><i></i>'+BL[k][0]+' <small>'+BL[k][1].size+'</small></a>').join('')+'<div class="sub2 lgnote">'+'Composição em dezembro de 2026.'+'</div>';
    m.querySelectorAll('[data-b]').forEach(a=>a.onclick=()=>setB(a.dataset.b)); };
  const setB = k => { st.bloc= (k && BL[k])? k : null; m.classList.remove('open'); b.classList.toggle('on', !!st.bloc); b.querySelector('span').textContent= st.bloc? BL[st.bloc][0].split(' (')[0] : 'Blocos'; SIMV++; render(); legend(); if(st.rank) rank(); draw(); try{ if(typeof hashSync==='function') hashSync(); }catch(e){} };
  window.BLOC_SET=setB;
  const lb=document.getElementById('langBtn'); chips.insertBefore(b, lb||null); chips.insertBefore(m, lb||null); draw();
  b.addEventListener('click', e=>{ e.stopPropagation(); const lm=document.getElementById('langMenu'); if(lm) lm.classList.remove('open'); const r=b.getBoundingClientRect(), c=chips.getBoundingClientRect(); m.style.left=Math.max(0, r.left-c.left)+'px'; m.style.right='auto'; m.classList.toggle('open'); });
  document.addEventListener('click', e=>{ if(!m.contains(e.target)) m.classList.remove('open'); });
  // mapa: quem não é membro fica esmaecido; os membros ganham contorno
  const _layersBL = layers;
  layers = function(){ const L=_layersBL(); if(!st.bloc || !BL[st.bloc]) return L; try{ const S=BL[st.bloc][1];
      if(st.view==='globo'){ const g=L.findIndex(l=>l && l.id==='globetex'); if(g>=0 && st.mode!=='paises'){ const img=memoize('blocgl', [st.bloc,st.mode,st.scen,st.year,st.sel,SIMV].join('|'), ()=>{ const b=globeTexture(), c=document.createElement('canvas'); c.width=b.width; c.height=b.height; const x=c.getContext('2d'); x.drawImage(b,0,0); const W=c.width, H=c.height; x.fillStyle='rgba(9,13,22,.7)'; x.beginPath();
            for(const f of COUNTRIES.features){ if(S.has(f.properties.iso)) continue; const gm=f.geometry, ps= gm.type==='Polygon'? [gm.coordinates] : gm.coordinates; for(const pl of ps) for(const r of pl){ r.forEach((q,k)=>{ const X=(q[0]+180)/360*W, Y=(90-q[1])/180*H; k? x.lineTo(X,Y) : x.moveTo(X,Y); }); x.closePath(); } }
            x.fill('evenodd'); return c; }); L[g]=L[g].clone({image:img}); } return L; }
      const out=memoize('blocout', st.bloc, ()=>COUNTRIES.features.filter(f=>!S.has(f.properties.iso))), inn=memoize('blocin', st.bloc, ()=>COUNTRIES.features.filter(f=>S.has(f.properties.iso)));
      let i=L.findIndex(l=>l && l.id==='countries'); if(i<0) i=L.findIndex(l=>l && /^regions/.test(l.id)); if(i<0) return L;
      L.splice(i+1, 0, new GeoJsonLayer({id:'blocdim', data:out, pickable:false, filled:true, stroked:false, getFillColor:[9,13,22,175], parameters:{depthTest:false}}),
        new GeoJsonLayer({id:'blocline', data:inn, pickable:false, filled:false, stroked:true, getLineColor:[246,226,160,255], lineWidthUnits:'pixels', getLineWidth:1.8, lineWidthMinPixels:1.4, parameters:{depthTest:false}}));
      // os pontos de países pequenos seguem a mesma regra
      const j=L.findIndex(l=>l && (l.id==='regionstiny' || l.id==='regionstinyf')); if(j>=0){ const d=L[j].props.data.filter(t=>S.has(t.iso)); L.push(L.splice(j,1)[0].clone({data:d})); }
    }catch(e){} return L; };
  // soma do bloco (só nos mapas de total)
  const blocSum = () => { if(!st.bloc || !RKABS(st.mode) || MODE(st.mode).type==='cat') return null; const S=BL[st.bloc][1]; let s=0, n=0; for(const x of rankList(st.mode,'c')) if(S.has(x.k)){ s+=x.v; n++; } return n? {s, n, t:S.size} : null; };
  const _legendBL = legend;
  legend = function(){ _legendBL(); try{ const el=document.getElementById('legend'); if(!el || !st.bloc) return; const B=BL[st.bloc], q=blocSum(), src=el.querySelector('.src');
      const h=`<div class="blocbox"><b>${B[0]}</b> · ${B[1].size} ${'membros'}${q? `<div class="blocsum">${'Soma do bloco: '}<b>${MODE(st.mode).fmt(q.s)}</b>${q.n<q.t? ` <small>(${q.n} ${'com dado'})</small>` : ''}</div>` : ''}${B[2]? `<div class="sub2">${B[2]}</div>` : ''}</div>`;
      if(src) src.insertAdjacentHTML('beforebegin', h); else el.insertAdjacentHTML('beforeend', h); }catch(e){} };
  const _rankBL = rank;
  rank = function(){ _rankBL.apply(this, arguments); try{ if(!st.rank || !st.bloc || RK.pot || RK.unit!=='c') return; const S=BL[st.bloc][1], list=document.getElementById('rkList'); if(!list) return;
      list.querySelectorAll('.rk[data-id]').forEach(r=>{ const x=R[r.dataset.id]; if(x && S.has(x.iso)) r.classList.add('inbloc'); });
      const q=blocSum(); if(!q || RK.q.trim()) return; const m=MODE(st.mode), L=rankList(st.mode,'c'), pos=L.filter(x=>x.v>q.s).length, rows=[...list.querySelectorAll('.rk[data-id]')];
      const row=`<div class="rk blocrow"><span class="n">●</span><div>${BL[st.bloc][0]} <small style="color:var(--mute)">${'soma de '}${q.n} ${'países'}</small></div><span class="v">${m.fmt(q.s)}</span><span class="m"></span></div>`;
      const ref= RK.ord==='top'? rows[pos] : rows[rows.length-pos]; if(ref) ref.insertAdjacentHTML('beforebegin', row); else list.insertAdjacentHTML(RK.ord==='top'? 'beforeend' : 'afterbegin', row); }catch(e){} };
  render(); }

// ---------------- 41. link direto para mapas registrados depois da leitura inicial do endereço (totais, Países): aplica de novo no fim
try{ const h0=String(window.ATLAS_H0||'').replace(/^#/,''), k=h0.split('-')[0];
  if(h0 && k && MODE(k) && st.mode!==k){ if(k==='paises'){ setMode('paises'); const q=loadChunks(['flagmap0']); if(q) q.catch(()=>{ if(st.mode==='paises' && window.ENTRY_GO){ st.mode='pib'; window.ENTRY_GO(); } }); }
    else if(!hashApply(h0)){ const p=needData(k); if(p) p.then(()=>{ if(!hashApply(h0)) setMode(k); }).catch(()=>{}); else setMode(k); } } }catch(e){}

// ---------------- 42. maiores trocas do país por produto e parceiro (o que vai para onde, o que vem de onde): bloco na ficha e, a pedido, linhas no mapa
{ const TRC=DATA.trocas||{c:{}}; st.trc=st.trc||null;
  const lpos = iso => { const l=DATA.labels.find(l=>l.iso===iso); return l? [l.lng, l.lat] : null; };
  const block = iso => { const t=TRC.c[iso]; if(!t) return ''; const row=(a,side)=>`<div class="bkr trr"><span>${hsName(a[1])} <small>${side==='x'? '→' : '←'} ${DATA.names[a[0]]||a[0]}</small></span><b>${usdMi(a[2])}</b></div>`;
    return `<div class="bsc trcb"><h4>${'Maiores trocas por produto e parceiro'}</h4>`+(t.x.length? `<div class="pxh"><span>${'O que mais vende, e para quem'}</span><b></b></div>${t.x.map(a=>row(a,'x')).join('')}` : '')+(t.m.length? `<div class="pxh"><span>${'O que mais compra, e de quem'}</span><b></b></div>${t.m.map(a=>row(a,'m')).join('')}` : '')+
      `<button class="lnk trcbtn">${st.trc===iso? 'Tirar as linhas do mapa' : 'Ver estas trocas no mapa'}</button><div class="sub2">${'Comércio de bens em dólares, '}${TRC.y}. CEPII, BACI.</div></div>`; };
  const _panelTR = panel;
  panel = function(){ _panelTR(); try{ if(st.tp || st.city || !st.sel) return; const r=R[st.sel]; if(!r) return; const natl= !clMulti(r.iso) || (st.lvl==='c' && st.open!==r.iso); if(!natl) return; const el=document.getElementById('region'); if(el.querySelector('.trcb')) return;
      const h=block(r.iso); if(!h) return; const anchor=el.querySelector('.pxb')||el.querySelector('#panDet'); if(!anchor) return; anchor.insertAdjacentHTML(anchor.classList.contains('pxb')? 'afterend' : 'beforebegin', h);
      const bt=el.querySelector('.trcbtn'); if(bt) bt.onclick=()=>{ st.trc= st.trc===r.iso? null : r.iso; render(); const o=el.querySelector('.trcb'); if(o) o.remove(); panel(); }; }catch(e){} };
  const _selectTR = select;
  select = function(id){ try{ if(st.trc && (!id || !R[id] || R[id].iso!==st.trc)) st.trc=null; }catch(e){} return _selectTR.apply(this, arguments); };
  const _layersTR = layers;
  layers = function(){ const L=_layersTR(); try{ const t=st.trc && TRC.c[st.trc], o=t && lpos(st.trc); if(!t || !o) return L; const d=[], mx=Math.max(1, ...t.x.map(a=>a[2]), ...t.m.map(a=>a[2])), agg={};
      for(const [side,l] of [['x',t.x],['m',t.m]]) for(const a of l){ const k=side+a[0]; agg[k]=agg[k]||{side, p:a[0], v:0}; agg[k].v+=a[2]; }
      for(const k in agg){ const a=agg[k], q=lpos(a.p); if(q) d.push({s: a.side==='x'? o : q, t: a.side==='x'? q : o, v:a.v, side:a.side, p:a.p, l:(a.side==='x'? t.x : t.m).filter(z=>z[0]===a.p)}); }
      L.push(new ArcLayer({id:'trocas', data:d, pickable:true, getSourcePosition:x=>x.s, getTargetPosition:x=>x.t, getSourceColor:x=> x.side==='x'? [246,214,120,235] : [96,214,200,235], getTargetColor:x=> x.side==='x'? [246,214,120,235] : [96,214,200,235], getWidth:x=>1.5+7*Math.sqrt(x.v/mx), widthUnits:'pixels', getHeight:.35, getTilt:x=> x.side==='x'? 14 : -14, greatCircle:false, parameters:{depthTest:false}, updateTriggers:{getWidth:[st.trc]}}));
    }catch(e){} return L; };
  const _tooltipTR = tooltip; tooltip = function(info){ try{ if(info && info.layer && info.layer.id==='trocas' && info.object){ const x=info.object; return {html:`<b>${DATA.names[st.trc]||''} ${x.side==='x'? '→' : '←'} ${DATA.names[x.p]||x.p}</b><br><small>${x.l.map(z=>hsName(z[1])+' · <b style="color:var(--ink)">'+usdMi(z[2])+'</b>').join('<br>')}</small>`, className:'tt'}; } }catch(e){} return _tooltipTR(info); };
  render(); }

// ---------------- 43. o bloco escolhido entra no link (sufixo ~bloco)
{ const _hashMakeBL = hashMake; hashMake = function(){ const h=_hashMakeBL(); return st.bloc? h+'~'+st.bloc : h; };
  const _hashApplyBL = hashApply; hashApply = function(h){ h=String(h||''); const m=h.match(/~([a-z0-9]+)$/); if(m) h=h.slice(0, m.index); const r=_hashApplyBL(h); try{ const k=m? m[1] : null; if((k||null)!==(st.bloc||null) && window.BLOC_SET && (!k || window.BLOCS[k])) window.BLOC_SET(k); }catch(e){} return r; };
  try{ const m0=String(window.ATLAS_H0||'').match(/~([a-z0-9]+)$/); if(m0 && window.BLOCS[m0[1]]) window.BLOC_SET(m0[1]); }catch(e){} }

// ---------------- 44. conflitos: o mapa conta mortes dentro do território; a ficha avisa quando o governo é parte em combates fora dele (ex.: Rússia na Ucrânia)
{ const EXT=(DATA.conf||{}).ext||{};
  const _panelWX = panel;
  panel = function(){ _panelWX(); try{ if(st.mode!=='conflito' || st.tp || st.city || !st.sel) return; const r=R[st.sel]; if(!r) return; const l=EXT[r.iso]; if(!l || !l.length) return; if(clMulti(r.iso) && !(st.lvl==='c' && st.open!==r.iso)) return;
      const el=document.getElementById('region'); if(el.querySelector('.warx')) return; const tot=l.reduce((a,x)=>a+x[1],0), big=el.querySelector('.big'); if(!big) return;
      const h=`<div class="natnote warx"><b>${tot>=1000? 'Também é parte em guerra fora do seu território.' : 'Também é parte em combates fora do seu território.'}</b> ${l.map(x=>`${nf(x[1])} ${'mortes em:'} ${DATA.names[x[0]]||x[0]}`).join(' · ')}. ${'Soma de todas as partes, de outubro de 2025 a setembro de 2026 (UCDP). A cor do mapa conta só as mortes dentro do território de cada país.'}</div>`;
      (big.nextElementSibling||big).insertAdjacentHTML('afterend', h); }catch(e){} }; }

// ---------------- 45. orientação do governo (esquerda, centro, direita) nas democracias, 1975 a 2023: classificação do BID (DPI), sem conta do Atlas
{ const OR=window.ATLAS_ORIENT_ON? DATA.orient : null;   // v0.57: mapa desligado a pedido do Vítor (a classificação da fonte é discutível); para religar, defina ATLAS_ORIENT_ON e volte core['orient'] em data_patch.py
  if(OR && OR.c){ CATS.orient={L:['Esquerda','#c5553f'], C:['Centro','#d8c06a'], R:['Direita','#3f78b5'], N:['Sem orientação econômica definida','#7a6f96'], X:['Executivo sem eleição competitiva','#3b3e48']};
    MODES.push({k:'orient', label:'Esquerda e direita até 2023', title:'Orientação do governo', type:'cat',
      desc:'Orientação econômica do partido do chefe do Executivo (presidente ou primeiro-ministro), mostrada só onde ele é escolhido em eleição competitiva. A série acaba em 2023: governos que assumiram depois não aparecem.',
      src:'BID, Database of Political Institutions 2023 (variáveis EXECRLC e EIEC), situação em 1º de janeiro de cada ano, de 1975 a 2023. Licença CC BY 4.0.'});
    IC.orient=IC.regime||IC.democ||IC.pib; HKEY.orient='orient';
    HSER.orient=(rid,y)=>{ const s=OR.c[R[rid].iso]; if(!s) return null; const c=s[Math.max(0, Math.min(s.length-1, (y==null? OR.y1 : y)-OR.y0))]; return (!c || c==='-')? null : c; };
    TLR.orient=[OR.y0, OR.y1, OR.y1]; DCM.orient=['obs', String(OR.y1)]; FIXED.delete('orient');
    IDX.orient={d:'A classificação é do partido, não da pessoa nem de cada política do governo. Esquerda inclui partidos comunistas, socialistas e social-democratas; direita inclui conservadores, democrata-cristãos e liberais de mercado; centro são os que a fonte define assim.', c:'Dado direto da fonte, sem conta do Atlas.', f:'Classificações de esquerda e direita variam entre bases e são discutíveis em vários países. Use como retrato geral, não como veredito sobre um governo.'};
    const g=GROUPS.find(x=>x[1].includes('regime')); if(g && !g[1].includes('orient')) g[1].splice(g[1].indexOf('regime')+1, 0, 'orient'); drawModes();
    const _panelOR = panel;
    panel = function(){ _panelOR(); try{ if(st.mode!=='orient' || st.tp || st.city || !st.sel || st.year!==OR.y1) return; const r=R[st.sel], pn=r && OR.p[r.iso]; if(!pn) return; const el=document.getElementById('region'), big=el.querySelector('.big'); if(!big || el.querySelector('.orp')) return;
        (big.nextElementSibling||big).insertAdjacentHTML('afterend', `<div class="natnote orp">${'Partido do chefe do Executivo em 1º de janeiro de 2023: '}<b>${pn}</b></div>`); }catch(e){} }; } }

// ---------------- 48. fluxos de comércio: ida e volta entre os mesmos dois países não se sobrepõem mais (cada sentido curva para um lado)
{ const _layersEG = layers;
  layers = function(){ const L=_layersEG(); try{ const i=L.findIndex(l=>l && l.id==='egflows'); if(i>=0) L[i]=L[i].clone({getTilt:18, greatCircle: st.view==='globo'}); }catch(e){} return L; };
  render(); }

// ---------------- 49. tabela de fluxos entre países na legenda (produtos, comércio, migração), filtrada pelo país selecionado, com botão para tirar a seleção
{ const idOf = iso => Object.keys(R).find(k=>R[k].iso===iso), nm = i => DATA.names[i]||i;
  const FXON = () => !!PXSIDE[st.mode] || st.mode==='fluxo' || st.mode==='migr' || st.mode==='migrtot';
  // devolve {t: título, w: [[origem,destino,valor]] do mundo, x/m: [[parceiro,valor]] do país, lx/lm: rótulos, f: formato, n: nota}
  const src = iso => { try{
      if(PXSIDE[st.mode] && st.mode!=='pxprod'){ const p=pxP(); if(!p || !p.f || !p.f.length) return null; return {t:'Maiores fluxos deste produto', f:usdMi, w:p.f, x:iso&&p.f.filter(f=>f[0]===iso).map(f=>[f[1],f[2]]), m:iso&&p.f.filter(f=>f[1]===iso).map(f=>[f[0],f[2]]), lx:'vende para', lm:'compra de', n:'A base traz só os maiores fluxos de cada produto; parceiros pequenos podem não aparecer.'}; }
      if(st.mode==='fluxo'){ if(typeof EGF==='undefined' || !EGF.length) return null; return {t:'Maiores fluxos de comércio', f:egUsd, w:memoize('fxegw','', ()=>EGF.map(f=>[f.o,f.d,f.v])), x:iso&&EGF.filter(f=>f.o===iso).map(f=>[f.d,f.v]), m:iso&&EGF.filter(f=>f.d===iso).map(f=>[f.o,f.v]), lx:'vende para', lm:'compra de', n:'A base traz só os maiores fluxos; parceiros pequenos podem não aparecer.'}; }
      if(st.mode==='migr' || st.mode==='migrtot'){ if(!Object.keys(MIGD).length) return null; const M=iso&&MIGD[iso];
        return {t:'Maiores corredores de migração', f:v=>cf(v), w:memoize('fxmgw', Object.keys(MIGD).length, ()=>{ const o=[]; for(const k in MIGD) for(const a of (MIGD[k].para||[])) if(DATA.names[k] && DATA.names[a[0]]) o.push([k,a[0],a[1]]); return o; }), x:iso&&((M&&M.para)||[]), m:iso&&((M&&M.de)||[]), lx:'para onde foi quem saiu', lm:'de onde veio quem chegou', n:'Pessoas nascidas num país e vivendo em outro (ONU, 2024). Lista completa de origens e destinos; quem a ONU não atribui a um país aparece como “sem detalhe por país”.'}; }
    }catch(e){} return null; };
  const _legendFX = legend;
  legend = function(){ _legendFX(); try{ if(!FXON()) return; const el=document.getElementById('legend'); if(!el || el.querySelector('.fxt')) return; const iso= st.sel&&R[st.sel]? R[st.sel].iso : null, S=src(iso); if(!S) return;
      const row=(to,lab,v)=>`<div class="bkr fxr" data-iso="${to}"><span>${lab}</span><b>${S.f(v)}</b></div>`, top=(a,n)=>a.slice().sort((p,q)=>q[q.length-1]-p[p.length-1]).slice(0,n);
      let h='';
      if(iso){ const x=top(S.x||[],10), m=top(S.m||[],10);
        h+=`<button class="lnk fxclr">✕ ${'Tirar a seleção:'} ${nm(iso)}</button>`;
        if(x.length) h+=`<div class="pxh"><span>${nm(iso)}: ${S.lx}</span><b></b></div>`+x.map(a=>row(a[0], nm(a[0]), a[1])).join('');
        if(m.length) h+=`<div class="pxh"><span>${nm(iso)}: ${S.lm}</span><b></b></div>`+m.map(a=>row(a[0], nm(a[0]), a[1])).join('');
        if(!x.length && !m.length) h+=`<div class="sub2">${'Nenhum dos maiores fluxos passa por este país.'}</div>`; }
      else h+=top(S.w, PXSIDE[st.mode]? 8 : 12).map(a=>row(a[0], nm(a[0])+' → '+nm(a[1]), a[2])).join('');
      const dup= iso && !!PXSIDE[st.mode];   // em produtos a ficha do país já traz os parceiros: aqui fica só o botão de tirar a seleção
      const box= dup? `<div class="fxt fxt0"><button class="lnk fxclr">✕ ${'Tirar a seleção:'} ${nm(iso)}</button></div>` : `<div class="fxt"><h4>${S.t}</h4>${h}<div class="sub2">${S.n}</div></div>`, sr=el.querySelector('.src');
      const p0=el.querySelector('.totsw') || el.querySelector('h3 + p') || el.querySelector('h3'); if(p0) p0.insertAdjacentHTML('afterend', box); else if(sr) sr.insertAdjacentHTML('beforebegin', box); else el.insertAdjacentHTML('beforeend', box);
      el.querySelectorAll('.fxr').forEach(r=>r.onclick=()=>{ const id=idOf(r.dataset.iso); if(id){ CL.nextC=true; select(id, true); } });
      const c=el.querySelector('.fxclr'); if(c) c.onclick=()=>select(null); }catch(e){} };
  const _selectFX = select;
  select = function(){ const r=_selectFX.apply(this, arguments); try{ if(FXON()) legend(); }catch(e){} return r; };
  const _pxSetFX = pxSet; pxSet = function(){ const r=_pxSetFX.apply(this, arguments); try{ if(FXON()) legend(); }catch(e){} return r; };
  if(FXON()) legend(); }

// ---------------- 50. religião em número de pessoas (visão Total do «Peso de cada religião»), mulheres no trabalho em número, e ranking dos mapas de classificação com países, pessoas e adeptos
{ const relI = () => Math.max(0, RELG.findIndex(g=>g[0]===st.relG));
  const getv = rid => { try{ if(NOPOP.has(rid)) return null; const x=relOf(rid); if(!x || !x.g) return null; const p=val(rid,'popabs','base',2025); return p==null? null : (x.g[relI()]||0)*p/100; }catch(e){ return null; } };
  const bm = MODE('religp');
  if(bm && !MODE('religtot')){ TOTLAB.religp='% da população';
    totRegister('religtot','religp',{k:'religtot', label:bm.label, get title(){ return relTitle()+': número de pessoas'; }, unit:'pessoas', desc:'Parcela do grupo religioso vezes a população de 2025. Mostra o tamanho absoluto, que a proporção esconde. Escolha o grupo abaixo.', type:'num', log:true,
      get dom(){ const m=memoize('totdomreligtot', st.relG+'|'+SIMV, ()=>{ let m=0; for(const iso in CREG){ let s=0; for(const r of CREG[iso]){ const v=getv(r.id); if(v) s+=v; } if(s>m) m=s; } return m||1; }); return [m/3000, m]; },
      stops:['#1b2230','#2f4a5f','#3f7f7a','#8fb86a','#e3c35a','#f6e8b0'], fmt:pesN, tick:pesN, src:bm.src}, getv, ()=> st.lvl==='c' && !CL.raw);
    NEED.religtot=(NEED.religp||[]).slice(); IDX.religtot={d:'Quantas pessoas pertencem ao grupo religioso escolhido.', c:'Conta do Atlas: a parcela do grupo (CIA World Factbook; IBGE nos estados do Brasil) vezes a população de 2025.', f:'Serve para comparar tamanhos. O ano da parcela varia por país; a população é a de 2025.'};
    FIXED.add('religtot'); DCM.religtot=['calc', DCM.religp&&DCM.religp[1], 'ano varia por país'];
    const _fb=focusBlock; focusBlock=function(r){ if(st.mode!=='religtot') return _fb(r); st.mode='religp'; try{ return _fb(r); } finally { st.mode='religtot'; } };
    const _lg=legend; legend=function(){ _lg(); try{ if(st.mode!=='religtot') return; const el=document.getElementById('legend'); if(!el || el.querySelector('[data-rg]')) return; const at=el.querySelector('details.idx')||el.querySelector('.src'); if(!at) return;
        at.insertAdjacentHTML('beforebegin', `<div class="tchips" style="margin-top:8px">${RELG.slice(0,9).map(g=>`<button data-rg="${g[0]}" class="${st.relG===g[0]?'on':''}"><b style="background:${g[2]}"></b>${g[1]}</button>`).join('')}</div>`);
        el.querySelectorAll('[data-rg]').forEach(b=>b.onclick=()=>{ st.relG=b.dataset.rg; SIMV++; delete memo.gtex; legend(); render(); panel(); if(st.rank) rank(); }); }catch(e){} }; }
  // ranking dos mapas de classificação
  const RKC={ord:null, open:null}; const MINB={cat:1, pro:1, ort:1, sun:1, shi:1};
  const SUB={cat:0, pro:0, ort:0, chx:0, sun:1, shi:1, mux:1}, GRP={hin:2, bud:3, jew:4, folk:5, east:6, oth:7, none:8};
  const adep = () => memoize('rkcadep', String(st.year), ()=>{ const A={}, T=[0,0]; let W=0; for(const iso in CREG){ if(!DATA.names[iso]) continue; const p=cpop(iso); if(!p) continue; W+=p; const x=(REL.c||{})[iso]; if(!x || !x.g) continue; const b=x.b||{}, add=(k,v)=>{ if(v>0) A[k]=(A[k]||0)+v*p/100; };
        for(const k in GRP) add(k, x.g[GRP[k]]||0);
        for(const gi of [0,1]){ let rest=x.g[gi]||0; for(const k in SUB) if(SUB[k]===gi && k!=='chx' && k!=='mux'){ const v=Math.min(rest, b[k]||0); add(k,v); rest-=v; } add(gi? 'mux' : 'chx', rest); T[gi]+=(x.g[gi]||0)*p/100; } } return {A, W, T}; });
  const _rankC=rank;
  rank=function(){ _rankC(); try{ const m=MODE(st.mode); if(!m || m.type!=='cat') return; const el=document.getElementById('rankBox'), first=el&&el.querySelector('.rkc'); if(!first || el.querySelector('.rkc2')) return;
      const G={}; let W=0; for(const iso in CREG){ if(!DATA.names[iso]) continue; const p=cpop(iso)||0; W+=p; const v=val((MAINREG[iso]||CREG[iso][0]).id, m.k); if(v==null || !CATS[m.k][v]) continue; (G[v]=G[v]||{n:0,p:0,l:[]}); G[v].n++; G[v].p+=p; G[v].l.push([iso,p]); }
      const isR= m.k==='relig', AD= isR? adep() : null, ord= RKC.ord || 'n', key= k => ord==='a'&&AD? (AD.A[k]||0) : ord==='p'? G[k].p : G[k].n;
      const ks=Object.keys(G).sort((a,b)=>key(b)-key(a) || G[b].p-G[a].p), pc=(v,t)=>nf(v/(t||1)*100, v/(t||1)<0.01? 1 : 0)+'%';
      const note= `<div class="rkc2n">${'O número à direita é a contagem de países em cada categoria; embaixo, quantas pessoas vivem neles. Toque numa linha para ver os países.'}${isR? ' '+'«Adeptos no mundo» soma a parcela da religião em todos os países, inclusive onde ela é minoria, vezes a população: é conta do Atlas.'+' '+'Nos ramos cristãos e muçulmanos o número é um mínimo, porque parte dos países não informa o ramo.'+' '+'Todos os cristãos'+': '+pesN(AD.T[0])+' ('+pc(AD.T[0],AD.W)+'). '+'Todos os muçulmanos'+': '+pesN(AD.T[1])+' ('+pc(AD.T[1],AD.W)+').' : ''}</div>`
        + `<div class="rkt"><button data-rko="n" class="${ord==='n'?'on':''}">${'Por países'}</button><button data-rko="p" class="${ord==='p'?'on':''}">${'Por população'}</button>${isR? `<button data-rko="a" class="${ord==='a'?'on':''}">${'Por adeptos'}</button>` : ''}</div>`;
      const rows=ks.map(k=>{ const g=G[k], [l,c]=CATS[m.k][k], op= RKC.open===k;
        const sub= `${isR? 'Países onde é o maior grupo' : 'Países'}: ${g.n} · ${'População deles'}: ${pesN(g.p)} (${pc(g.p,W)} ${'do mundo'})`;
        const ad= isR&&AD.A[k]? `<br><small class="rkad">${'Adeptos no mundo'}: ${MINB[k]? 'ao menos'+' ' : ''}${pesN(AD.A[k])} (${pc(AD.A[k],AD.W)} ${'do mundo'})</small>` : '';
        const list= op? `<div class="rkcl">${g.l.sort((a,b)=>b[1]-a[1]).map(([iso,p])=>`<div class="bkr" data-rkiso="${iso}"><span>${DATA.names[iso]}</span><b>${pesN(p)}</b></div>`).join('')}</div>` : '';
        return `<div class="rkc rkc2${op?' op':''}" data-rkc="${k}"><i style="background:${c}"></i><span>${l}<br><small style="color:var(--mute)">${sub}</small>${ad}</span><b>${g.n}</b></div>${list}`; }).join('');
      const prev=first.previousElementSibling; el.querySelectorAll('.rkc').forEach(x=>x.remove()); if(prev && /classifica/.test(prev.textContent||'') && !prev.querySelector('button')) prev.outerHTML=note+rows; else el.insertAdjacentHTML('beforeend', note+rows);
      el.querySelectorAll('[data-rko]').forEach(b=>b.onclick=()=>{ RKC.ord=b.dataset.rko; rank(); });
      el.querySelectorAll('[data-rkc]').forEach(b=>b.onclick=()=>{ if(el._drag) return; RKC.open= RKC.open===b.dataset.rkc? null : b.dataset.rkc; rank(); });
      el.querySelectorAll('[data-rkiso]').forEach(b=>b.onclick=()=>{ if(el._drag) return; const r=MAINREG[b.dataset.rkiso]||(CREG[b.dataset.rkiso]||[])[0]; if(r){ select(r.id); flyTo(r.id); } });
    }catch(e){ console.warn('rkc', e); } };
}
// ---------------- 51. ficha: primeiro o número e o bloco do mapa escolhido; perfil do país (etiquetas, regime) desce para depois dele
{ const _panelOrd = panel;
  panel = function(){ _panelOrd(); try{ const el=document.getElementById('region'); if(!el || st.mode==='paises') return; const pos=el.querySelector(':scope > .pos') || el.querySelector(':scope > .dtagrow'); if(!pos) return;
      let an=pos; const is=(x,c)=>x && x.classList && x.classList.contains(c), nx=()=>an.nextElementSibling, MV=x=>is(x,'govl')||is(x,'badges')||is(x,'natnote');
      while(MV(nx())) an=nx(); const a0=an; if(is(nx(),'absl')) an=nx();
      if(nx() && nx().tagName.toLowerCase()==='svg'){ an=nx(); if(is(nx(),'sleg')) an=nx(); }
      else if((is(nx(),'bsc') && !is(nx(),'kfb')) || is(nx(),'risk')) an=nx();
      else if(is(nx(),'sub2') && is(nx().nextElementSibling,'hb')){ an=nx(); while(is(nx(),'hb')) an=nx(); }
      if(an===a0 && a0!==pos) return;
      for(const c of ['govl','badges','natnote']){ const x=el.querySelector(':scope > .'+c); if(x && x!==an) an.insertAdjacentElement('afterend', x); } }catch(e){} };
}
// ---------------- 52. Evolução: dois países lado a lado ao longo dos anos (séries anuais que o Atlas já carrega), com link próprio
{ const EV={c:[], n:10, k:null, pick:false, tab:'evo'}, EVMAX=5;
  const md = k => MODE(k) || MODE(k.replace(/_/g,'')) || null;
  const FIX={ 'pib_pc:idx':['pib_pc','pib','idx','Renda por pessoa'], 'infl:cum':['infl','infl','cum','Preços ao consumidor, acumulado'], 'cambio:idx':['cambio','infl','idx','Preço do dólar na moeda do país'], pib_pc:['pib_pc','pib','raw'], poptot:['poptot','popt','raw','População'], divida:['divida','divida','raw'], pobreza8:['pobreza8','pobreza','raw'], pobreza3:['pobreza3','pobreza','raw','Pessoas abaixo de US$ 3,00 por dia'] };
  const DEF=['pib_pc:idx','infl:cum','cambio:idx','desemp','divida','pobreza8','homic','vida'];
  const cardOf = id => FIX[id] || (id!=='pobreza' && HIST.rank[id] && md(id)? [id, id, 'raw'] : null);
  const allIds = () => [...Object.keys(FIX), ...Object.keys(HIST.rank).filter(k=>!FIX[k] && cardOf(k))];
  const grpOf = id => { const c=cardOf(id), m=c && md(c[1]); const g=m && GROUPS.find(g=>g[1].includes(m.k)); return g? g[0] : (m && /tot$/.test(m.k)? 'Totais' : 'Economia'); };
  const titleOf = id => { const c=cardOf(id); if(!c) return id; const m=md(c[1]); return c[3] || (m? m.title : id); };
  const COL=['#e3c35a','#5fd0c0','#e5795f','#9d8cf0','#8fd36a'];
  const isE = i => !!(window.ESTI && ESTI[i]), nmE = i => DATA.names[i] || (isE(i)? ESTI[i].s.n+' ('+(DATA.names[ESTI[i].iso]||'')+')' : i), EK={pib_pc:'pc', cresc:'g', poptot:'pop', desemp:'u', vida:'e', cor:'cor'}, DEFE=['pib_pc:idx','pib_pc','pibtot','cresc','poptot','desemp','vida'], defK = () => EV.c.some(isE)? DEFE : DEF;   // v0.65: estados entram na comparação (renda, crescimento e população)
  // PIB total do estado: a fatia do estado no PIB do país (renda por pessoa × população, pelo órgão oficial) vezes o PIB total do país
  const estTot = id => memoize('esttot'+id, '1', ()=>{ const e=ESTI[id], S=e.c.s, n=e.s.pc.length, [ca, cb]=src(e.iso,'pibtot'), o=new Array(n).fill(null); if(!ca) return o;
      for(let i=0;i<n;i++){ const a=e.s.pc[i], b=e.s.pop[i], cv=ca[ESTD.y0+i-cb]; if(a==null || b==null || cv==null) continue; let tot=0; for(const k in S){ const x=S[k].pc[i], y=S[k].pop[i]; if(x!=null && y!=null) tot+=x*y; } if(tot) o[i]=a*b/tot*cv; } return o; });
  const E0 = () => window.EVOD.y0, src = (iso, hk) => { if(isE(iso)){ if(hk==='pibtot') return [estTot(iso), ESTD.y0]; const k=EK[hk]; return [k? ESTI[iso].s[k] : null, ESTD.y0]; } const a=(window.EVOD.c[iso]||{})[hk]; return a? [a, E0()] : [(HIST.c[iso]||{})[hk], HY0]; }, estY = (iso, hk) => isE(iso)? null : (((window.EVOD.c[iso]||{})._e)||{})[hk] || null;
  const serie = (iso, hk, kind, y0, y1) => { const [a, HY0]=src(iso, hk); if(!a) return []; const o=[]; const sc= hk==='poptot'? 1e-6 : 1; for(let y=y0; y<=y1; y++){ const v=a[y-HY0]; if(v!=null) o.push([y,v*sc]); }
      if(kind==='idx' && o.length){ const b=o[0][1]; return o.map(([y,v])=>[y, v/b*100]); }
      if(kind==='cum'){ const c=[]; let p=100, on=false; for(let y=y0; y<=y1; y++){ const v=a[y-HY0]; if(v==null){ if(on) break; continue; } if(!on){ on=true; c.push([y,100]); continue; } p*=1+v/100; c.push([y,p]); } return c; }
      return o; };
  const CHS=[];
  // passar a caneta, o dedo ou o mouse no gráfico mostra o valor de cada ano
  const bindCh = el => el.querySelectorAll('svg[data-ch]').forEach(sv=>{ const c=CHS[+sv.dataset.ch], g=sv.querySelector('.evcur'), rd=sv.nextElementSibling; if(!c || !g || !rd || sv._b) return; sv._b=1;
        const mv=ev=>{ const b=sv.getBoundingClientRect(), x=(ev.clientX-b.left)/b.width*c.W, y=Math.max(c.y0, Math.min(c.y1, Math.round(c.y0+(x-c.L)/(c.R-c.L)*(c.y1-c.y0)))), cx=c.X(y).toFixed(1);
          let dots='', txt=''; c.S.forEach((s,i)=>{ const p=s.find(q=>q[0]===y); if(!p) return; dots+=`<circle cx="${cx}" cy="${c.Y(p[1]).toFixed(1)}" r="3.2" fill="${COL[i]}" stroke="#14110c" stroke-width="1"/>`; txt+=` <span style="color:${COL[i]}">●</span> ${c.fmt(p[1])}`; });
          g.innerHTML=`<line x1="${cx}" y1="${c.T}" x2="${cx}" y2="${c.H-c.B}" stroke="rgba(255,255,255,.35)" stroke-width="1"/>${dots}`; rd.innerHTML=`<b>${y}</b>${txt||' —'}`; };
        sv.addEventListener('pointermove', mv); sv.addEventListener('pointerdown', mv); });
  const chart = (S, y0, y1, ES, fmt) => { const W=320, H=120, L=6, Rr=6, T=8, B=18, all=S.flat(); if(!all.length) return `<div class="evnd">${'sem dado'}</div>`; let lo=Math.min(...all.map(p=>p[1])), hi=Math.max(...all.map(p=>p[1])); if(hi===lo){ hi+=1; lo-=1; } const pad=(hi-lo)*.08; lo-=pad; hi+=pad;
      const X=y=>L+(y-y0)/Math.max(1,y1-y0)*(W-L-Rr), Y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
      const ci=CHS.push({S, y0, y1, W, H, L, R:W-Rr, T, B, X, Y, fmt:fmt||(v=>nf(v,1))})-1;
      return `<svg viewBox="0 0 ${W} ${H}" class="evsvg" data-ch="${ci}"><line x1="${L}" y1="${H-B}" x2="${W-Rr}" y2="${H-B}" stroke="rgba(255,255,255,.18)"/>${lo<0&&hi>0? `<line x1="${L}" y1="${Y(0)}" x2="${W-Rr}" y2="${Y(0)}" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 3"/>` : ''}${S.map((s,i)=>{ if(!s.length) return ''; const e=ES[i], pts=q=>q.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' '), ob= e? s.filter(p=>p[0]<e) : s, es= e? s.filter(p=>p[0]>=e-1) : []; return `<polyline fill="none" stroke="${COL[i]}" stroke-width="2.2" stroke-linejoin="round" points="${pts(ob)}"/>${es.length>1? `<polyline fill="none" stroke="${COL[i]}" stroke-width="2" stroke-dasharray="4 3" points="${pts(es)}"/>` : ''}<circle cx="${X(s[s.length-1][0]).toFixed(1)}" cy="${Y(s[s.length-1][1]).toFixed(1)}" r="3" fill="${COL[i]}"/>`; }).join('')}<text x="${L}" y="${H-4}" class="evax">${y0}</text><text x="${W-Rr}" y="${H-4}" class="evax" text-anchor="end">${y1}</text><g class="evcur"></g></svg><div class="evrd"></div>`; };
  const line = (iso, s, kind, m, i, e, hk) => { const est= e && s.length && s[s.length-1][0]>=e? ` <small class="evest">${(window.EVSRC&&EVSRC(iso,hk))||'estimativa do FMI'}</small>` : ''; const nm=`<b style="color:${COL[i]}">${nmE(iso)}</b>`; if(!s.length) return `${nm}: ${isE(iso)? 'sem dado por estado' : 'sem dado'}`; const f=s[0], l=s[s.length-1];
      if(kind!=='raw'){ const d=l[1]-100; return `${nm}: <b>${d>=0?'+':'−'}${nf(Math.abs(d), Math.abs(d)<10? 1 : 0)}%</b> <small>${f[0]}–${l[0]}</small>${est}`; }
      return `${nm}: ${m.fmt(f[1])} <small>(${f[0]})</small> → <b>${m.fmt(l[1])}</b> <small>(${l[0]})</small>${est}`; };
  const RES=['pibtot','pib_pc','cresc','infl','desemp','divida','vida','homic','gini','pobreza8'];
  const lastV = (iso, hk) => { const s=serie(iso,hk,'raw',E0(),window.EVOD.yN), e=estY(iso,hk), o= e? s.filter(p=>p[0]<e) : s; return o.length? o[o.length-1] : null; };
  const resumo = () => `<div class="cmpw"><table class="cmpt"><tr><th></th>${EV.c.map((i,k)=>`<th style="color:${COL[k]}">${nmE(i)}</th>`).join('')}</tr><tr><td>${'Capital'}</td>${EV.c.map(i=>`<td>${((DATA.kf||{})[i]||{c:[]}).c[0]||'—'}</td>`).join('')}</tr><tr><td>${'População'}</td>${EV.c.map(i=>{ const p=lastV(i,'poptot'); return `<td>${p? `<b>${MODE('popt').fmt(p[1])}</b> <small>${p[0]}</small>` : '—'}</td>`; }).join('')}</tr>${RES.filter(cardOf).map(id=>{ const c=cardOf(id), m=md(c[1]); return `<tr><td>${titleOf(id)}</td>${EV.c.map(i=>{ const p=lastV(i,c[0]); return `<td>${p? `<b>${m.fmt(p[1])}</b> <small>${p[0]}</small>` : '—'}</td>`; }).join('')}</tr>`; }).join('')}</table></div><div class="evp"><button class="lnk" id="cmpcsv">${'Baixar planilha'}</button> <button class="lnk" id="cmppng">${'Baixar imagem'}</button> <button class="lnk" id="evlk2">${'Copiar link'}</button></div><div class="evf">${'Último ano observado de cada número, mostrado ao lado. Fontes: Banco Mundial e FMI; para estados, o órgão oficial de cada país.'}</div>`;
  const topP = (iso, side) => { const P=(window.PRODP||{}).p||{}, a=[]; for(const k in P){ const o=P[k][side]||{}, v= side==='x'? (o[iso]||[])[0] : o[iso]; if(v>0) a.push([P[k].n, v]); } return a.sort((x,y)=>y[1]-x[1]).slice(0,10); };
  const usd = v => v>=1000? 'US$ '+nf(v/1000, v>=1e4? 0 : 1)+' bi' : 'US$ '+nf(v)+' mi';
  const produtos = () => { if(!window.PRODP) return `<div class="evnd">${'Carregando produtos…'}</div>`; const lst=(tt,a,f)=> a&&a.length? `<h5>${tt}</h5><ol>${a.map(x=>`<li><span>${x[0]}</span><b>${f(x[1])}</b></li>`).join('')}</ol>` : '', pc=v=>nf(v*100, v<0.1? 1 : 0)+'%';
      return `<div class="evg cmpp">${EV.c.map((i,k)=>{ if(isE(i)){ const u= ESTI[i].iso==='BRA' && typeof BRUF!=='undefined' && BRUF.uf[i.toLowerCase()]; if(u && u.x && u.x.length) return `<div class="evc"><h4 style="color:${COL[k]}">${nmE(i)}</h4>${lst('Exportações do estado'+' · '+BRUF.yx+' · '+usd(u.xt), u.x.slice(0,10).map(x=>[hsName(x[0]), x[1]]), usd)}</div>`; return `<div class="evc"><h4 style="color:${COL[k]}">${nmE(i)}</h4><div class="evnd">${'Produtos e comércio só existem por país.'}</div></div>`; } const pr=DATA.prod[i]||{}, tr=DATA.trade[i]||{};
        return `<div class="evc"><h4 style="color:${COL[k]}">${nmE(i)}</h4>${lst('Principais produtos exportados'+' · '+window.PRODP.y, topP(i,'x'), usd)}${lst('Principais produtos importados'+' · '+window.PRODP.y, topP(i,'m'), usd)}${lst('Exportações por grupo'+(pr.y? ' · '+pr.y : ''), pr.x, pc)}${lst('Importações por grupo'+(pr.y? ' · '+pr.y : ''), pr.m, pc)}${lst('Principais parceiros comerciais'+(tr.y? ' · '+tr.y : ''), (tr.p||[]).slice(0,8).map(x=>[DATA.names[x[0]]||x[0], x[1]]), pc)}</div>`; }).join('')}</div><div class="evf">${'Produtos: entre os produtos acompanhados pelo Atlas (comércio entre países, base BACI/CEPII). Grupos e parceiros: participação no total do país.'}</div>`; };
  const picker = ids => { const G={}; allIds().forEach(id=>{ (G[grpOf(id)]=G[grpOf(id)]||[]).push(id); }); const ord=[...GROUPS.map(g=>g[0]).filter(g=>G[g]), ...Object.keys(G).filter(g=>!GROUPS.some(x=>x[0]===g))];
      return `<div class="evpick">${ord.map(g=>`<div class="evpg"><b>${g}</b>${G[g].map(id=>`<button data-evk="${id}" class="${ids.includes(id)?'on':''}">${titleOf(id)}${FIX[id] && FIX[id][2]!=='raw'? ' · '+'base 100' : ` <small>${(md(cardOf(id)[1])||{}).unit||''}</small>`}</button>`).join('')}</div>`).join('')}<div><button class="lnk" id="evdef">${'Voltar à seleção inicial'}</button></div></div>`; };
  const draw = () => { const el=document.getElementById('evo'); if(!el) return; const y1=window.EVOD.yN, y0=Math.max(E0(), y1-EV.n), isos=Object.keys(DATA.names).filter(i=>window.EVOD.c[i] && CREG[i]).sort((x,y)=>DATA.names[x].localeCompare(DATA.names[y]));
      const sel=(v,ix)=> isE(v)? `<b class="evst">${nmE(v)}</b>` : `<select data-evs="${ix}">${isos.filter(i=>i===v || !EV.c.includes(i)).map(i=>`<option value="${i}"${i===v?' selected':''}>${DATA.names[i]}</option>`).join('')}</select>`;
      CHS.length=0; const ids=(EV.k||defK()).filter(cardOf), cards=ids.map(id=>{ const [hk,mk,kind,tt]=cardOf(id), m=md(mk); if(!m) return ''; const S=EV.c.map(i=>serie(i,hk,kind,y0,y1)), ES=EV.c.map(i=>estY(i,hk)); const title= tt? tt : m.title, unit= kind==='raw'? m.unit : '100 = '+(((S.find(x=>x.length)||[])[0]||[y0])[0]);
        return `<div class="evc"><h4>${title} <small>${unit||''}</small></h4>${chart(S,y0,y1,ES, kind!=='raw'? (v=>nf(v,0)) : m.fmt)}${EV.c.map((iso,i)=>`<div class="evl">${line(iso,S[i],kind,m,i,ES[i],hk)}</div>`).join('')}</div>`; }).join('');
      el.innerHTML=`<div class="evh"><h3>${'Comparar países'}</h3><button class="x" id="evx">✕</button></div><div class="evp">${EV.c.map((iso,i)=>`<span class="evk"><span style="color:${COL[i]}">●</span> ${sel(iso,i)}${EV.c.length>1? `<button class="evrm" data-evrm="${i}" title="${'Tirar'}">✕</button>` : ''}</span>`).join('')}${EV.c.length<EVMAX? `<select id="evadd"><option value="">+ ${'Adicionar país'}</option>${isos.filter(i=>!EV.c.includes(i)).map(i=>`<option value="${i}">${DATA.names[i]}</option>`).join('')}</select>${window.ESTI? `<select id="evadde"><option value="">+ ${'Adicionar estado'}</option>${Object.keys(ESTD.c).map(c=>`<optgroup label="${DATA.names[c]||c}">${Object.keys(ESTD.c[c].s).filter(i=>!EV.c.includes(i)).sort((a,b)=>ESTD.c[c].s[a].n.localeCompare(ESTD.c[c].s[b].n)).map(i=>`<option value="${i}">${ESTD.c[c].s[i].n}</option>`).join('')}</optgroup>`).join('')}</select>` : `<button class="lnk" id="evlde">+ ${'Adicionar estado'}</button>`}` : ''} <button class="lnk" id="cmpmap">${'Escolher no mapa'}</button></div><div class="evp cmptabs"><span class="evn">${[['res','Resumo'],['evo','Evolução'],['prod','Produtos e comércio']].map(x=>`<button data-evt="${x[0]}" class="${EV.tab===x[0]?'on':''}">${x[1]}</button>`).join('')}</span></div>${EV.tab==='res'? resumo() : EV.tab==='prod'? produtos() : `<div class="evp"><span class="evn">${[5,10,20,window.EVOD.yN-E0()].map(n=>`<button data-evn="${n}" class="${EV.n===n?'on':''}">${n} ${'anos'}</button>`).join('')}</span> <button class="lnk" id="evpk">${'Escolher o que comparar'} (${ids.length}) ${EV.pick? '▴' : '▾'}</button> <button class="lnk" id="evlk">${'Copiar link'}</button></div>${EV.pick? picker(ids) : ''}<div class="evg">${cards}</div><div class="evf">${'Séries anuais do Banco Mundial (dados observados até 2025, baixados em dezembro de 2026) e dívida pública do FMI. O trecho tracejado é a estimativa para 2026, que ainda não fechou: da pesquisa local onde ela existe (o nome aparece embaixo do gráfico, ex.: Focus no Brasil) e do FMI nos demais.'} ${'Nos gráficos de base 100, 125 quer dizer 25% acima do primeiro ano.'} ${'No dólar, subir quer dizer que a moeda do país perdeu valor.'} ${'Homicídios, pobreza e desigualdade costumam sair com um a três anos de atraso.'}</div>`}`;
      el.querySelector('#evx').onclick=close;
      bindCh(el);
      { const tb=el.querySelector('.cmpt'), rowsOf=()=>[...tb.querySelectorAll('tr')].map(r=>[...r.children].map(c=>c.innerText.replace(/\s+/g,' ').trim())), dl=(blob,name)=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 800); }, fn='atlas-'+EV.c.join('-').toLowerCase();
        const cs=el.querySelector('#cmpcsv'); if(cs && tb) cs.onclick=()=>dl(new Blob(['\ufeff'+rowsOf().map(r=>r.map(c=>'"'+c.replace(/"/g,'""')+'"').join(';')).join('\r\n')], {type:'text/csv;charset=utf-8'}), fn+'.csv');
        const pg=el.querySelector('#cmppng'); if(pg && tb) pg.onclick=()=>{ const R0=rowsOf(), n=R0[0].length, cw0=250, cw=Math.max(190, Math.min(260, Math.floor(1000/(n-1)))), W=40+cw0+cw*(n-1), rh=40, H=96+rh*R0.length+44, c=document.createElement('canvas'); c.width=W*2; c.height=H*2; const x=c.getContext('2d'); x.scale(2,2); x.fillStyle='#14110c'; x.fillRect(0,0,W,H);
            x.fillStyle='#efe6d2'; x.font='600 22px Georgia, serif'; x.fillText('Comparar países', 20, 40); x.font='13px system-ui, sans-serif'; x.fillStyle='#a89d86'; x.fillText('atlasoftheworld.org', 20, 62);
            R0.forEach((r,i)=>{ const y=96+rh*i; if(i){ x.strokeStyle='rgba(255,255,255,.1)'; x.beginPath(); x.moveTo(20,y-rh+12); x.lineTo(W-20,y-rh+12); x.stroke(); } r.forEach((v,j)=>{ x.font= i===0? '600 16px system-ui, sans-serif' : j===0? '14px system-ui, sans-serif' : '600 14.5px system-ui, sans-serif'; x.fillStyle= i===0&&j? COL[j-1] : j===0? '#a89d86' : '#efe6d2'; x.fillText(v, j===0? 20 : 20+cw0+cw*(j-1), y, (j===0? cw0 : cw)-12); }); });
            x.font='12px system-ui, sans-serif'; x.fillStyle='#a89d86'; x.fillText('Fontes: Banco Mundial e FMI; estados: órgão oficial de cada país. O ano de cada número vem ao lado.', 20, H-18, W-40); c.toBlob(b=>{ if(b) dl(b, fn+'.png'); }); };
        const l2=el.querySelector('#evlk2'); if(l2) l2.onclick=()=>{ try{ navigator.clipboard.writeText(location.href); l2.textContent='Link copiado'; }catch(e){} };
        const pm=el.querySelector('#cmpmap'); if(pm) pm.onclick=()=>{ const l=EV.c.filter(i=>DATA.names[i]); close(); window.CMP_PICK(l); }; } el.querySelectorAll('[data-evs]').forEach(x=>x.onchange=e=>{ EV.c[+x.dataset.evs]=e.target.value; draw(); }); el.querySelectorAll('[data-evrm]').forEach(x=>x.onclick=()=>{ EV.c.splice(+x.dataset.evrm,1); draw(); }); const ad=el.querySelector('#evadd'); if(ad) ad.onchange=e=>{ if(e.target.value){ EV.c.push(e.target.value); draw(); } }; const ae=el.querySelector('#evadde'); if(ae) ae.onchange=e=>{ if(e.target.value){ EV.c.push(e.target.value); draw(); } }; const le=el.querySelector('#evlde'); if(le) le.onclick=()=>{ const go=()=>{ if(window.EST_IDX) EST_IDX(); draw(); }, p=loadChunks(['est']); if(p) p.then(go).catch(()=>{}); else go(); };
      el.querySelectorAll('[data-evn]').forEach(b=>b.onclick=()=>{ EV.n=+b.dataset.evn; draw(); }); el.querySelectorAll('[data-evt]').forEach(b=>b.onclick=()=>{ EV.tab=b.dataset.evt; if(EV.tab==='prod' && !window.PRODP){ const q=loadChunks(['prodp']); if(q){ q.then(draw).catch(()=>{}); } } draw(); }); (el.querySelector('#evpk')||{}).onclick=()=>{ EV.pick=!EV.pick; draw(); }; el.querySelectorAll('[data-evk]').forEach(b=>b.onclick=()=>{ const id=b.dataset.evk, cur=(EV.k||defK()).slice(), i=cur.indexOf(id); if(i>=0){ if(cur.length>1) cur.splice(i,1); } else cur.push(id); const ord=allIds(); EV.k=cur.sort((x,y)=>(DEF.indexOf(x)<0? 99+ord.indexOf(x) : DEF.indexOf(x))-(DEF.indexOf(y)<0? 99+ord.indexOf(y) : DEF.indexOf(y))); const t=el.scrollTop; draw(); document.getElementById('evo').scrollTop=t; }); const rs=el.querySelector('#evdef'); if(rs) rs.onclick=()=>{ EV.k=null; draw(); };
      (el.querySelector('#evlk')||{}).onclick=e=>{ try{ navigator.clipboard.writeText(location.href); e.target.textContent='Link copiado'; }catch(_){} };
      try{ history.replaceState(null,'','#'+({res:'cmp',prod:'cpr'}[EV.tab]||'evo')+'-'+EV.c.map(i=>i.replace('-','_')).join('-').toLowerCase()+'-'+EV.n+(EV.k && EV.k.join('.')!==defK().join('.')? '~'+EV.k.join('.') : '')); }catch(e){} };
  const close = () => { const el=document.getElementById('evo'); if(el) el.remove(); try{ history.replaceState(null,'',location.pathname+location.search); if(typeof hashMake==='function'){ const h=hashMake(); if(h) history.replaceState(null,'','#'+String(h).replace(/^#/,'')); } }catch(e){} };
  const open = (list, n) => { list=[].concat(list); if(list.some(i=>!DATA.names[i]) && !window.ESTI){ const go=()=>{ if(window.EST_IDX) EST_IDX(); if(window.ESTI) open(list, n); }, p=loadChunks(['est']); if(p) p.then(go).catch(()=>{}); else go(); return; }
      list=[...new Set(list)].filter(i=>DATA.names[i] || isE(i)).slice(0,EVMAX); if(list.length===1 && EV.c.length>1 && EV.c.includes(list[0])) list=EV.c.slice(); else if(list.length===1) list=[list[0], ...EV.c.filter(i=>i!==list[0])].slice(0,EVMAX); EV.c=list; if(n) EV.n=n;
      let el=document.getElementById('evo'); if(!el){ el=document.createElement('div'); el.id='evo'; el.className='evo panel'; document.body.appendChild(el); } el.innerHTML=`<div class="evh"><h3>${'Carregando séries históricas…'}</h3></div>`;
      const p=loadChunks(EV.tab==='prod'? ['evo','hist','prodp'] : ['evo','hist']); if(p) p.then(draw).catch(()=>{ el.remove(); }); else draw(); };
  window.EVO_CH={chart:(S,y0,y1,fmt)=>chart(S,y0,y1,S.map(()=>null),fmt), bind:bindCh};
  window.ATLAS_EVO=(l,n)=>{ EV.tab='evo'; open(l,n); };
  window.ATLAS_CMP=(l,tab)=>{ EV.tab=tab||'res'; open(l); };
  // botão «Comparar» na barra de cima; «Blocos» passa para dentro de Opções (não cabiam os dois)
  try{ const chips=document.getElementById('chips'), sb=document.getElementById('srBtn'), cb=document.createElement('button'); cb.className='chip panel'; cb.id='cmpBtn'; cb.innerHTML='<i style="background:#5fd0c0"></i>'+'Comparar';
    if(sb && sb.nextSibling) chips.insertBefore(cb, sb.nextSibling); else chips.appendChild(cb);
    cb.addEventListener('click', e=>{ e.stopPropagation(); const r=st.sel&&R[st.sel], pt=/^pt/i.test(document.documentElement.lang||''); const l= EV.c.length? EV.c.slice() : r&&DATA.names[r.iso]? [r.iso, ...(pt? ['BRA','USA'] : ['USA','CHN']).filter(i=>i!==r.iso).slice(0,1)] : (pt? ['BRA','USA'] : ['USA','CHN']); if(r && DATA.names[r.iso] && !l.includes(r.iso) && l.length<EVMAX) l.unshift(r.iso); EV.c=[]; window.ATLAS_CMP(l,'res'); });
    const tools=document.getElementById('tools'), bb=document.getElementById('blocBtn'), bm=document.getElementById('blocMenu'), tl=document.getElementById('tlBtn');
    if(tools && bb && bm){ const it=document.createElement('button'); it.className='chip'; it.id='blocIt'; it.innerHTML='<i style="background:#e3b75a"></i>'+'Blocos de países'; tools.insertBefore(it, tools.firstChild); document.body.classList.add('blocin');
      it.addEventListener('click', e=>{ e.stopPropagation(); tools.classList.remove('open'); bm.style.left='0px'; bm.style.right='auto'; bm.classList.add('open'); });
      new MutationObserver(()=>{ if(tl) tl.classList.toggle('on', bb.classList.contains('on')); }).observe(bb, {attributes:true, attributeFilter:['class']}); } }catch(e){ console.warn('cmp', e); }
  const _panelEv=panel;
  panel=function(){ _panelEv(); try{ const el=document.getElementById('region'); if(!el || el.querySelector('#evbtn') || st.tp || st.city || !st.sel) return; const r=R[st.sel]; if(!r || !DATA.names[r.iso]) return; const at=el.querySelector(':scope > .badges') || el.querySelector(':scope > .kfb'); if(!at) return;
      at.insertAdjacentHTML('beforebegin', `<button class="stbtn" id="evbtn">${'Evolução nos últimos anos: ver e comparar com outros países'} →</button>`); el.querySelector('#evbtn').onclick=()=>window.ATLAS_EVO(r.iso); }catch(e){} try{ const c=document.querySelector('#region #cmpon'), r=st.sel&&R[st.sel]; if(c && r && DATA.names[r.iso]){ c.textContent='comparar'; c.onclick=()=>window.ATLAS_CMP(r.iso,'res'); } }catch(e){} };
  const fromHash=()=>{ const m=String(location.hash).match(/^#(?:evo|cmp|cpr)-((?:[a-z][a-z0-9_]{2,5}-){1,5})(\d+)(?:~([a-z0-9_:.]+))?$/i); if(!m) return false; const l=m[1].toUpperCase().split('-').filter(Boolean).map(i=>i.replace('_','-')); if(!l.length) return false; EV.c=[]; EV.k= m[3]? m[3].split('.') : null; EV.tab= /^#cmp/i.test(location.hash)? 'res' : /^#cpr/i.test(location.hash)? 'prod' : 'evo'; open(l,+m[2]); return true; };
  if(/^#(evo|cmp|cpr)-/i.test(location.hash)){ const h=location.hash; setTimeout(()=>{ try{ history.replaceState(null,'',h); fromHash(); }catch(e){} }, 2600); }
}
// ---------------- 53. Estados com fonte oficial (v0.65): opção do usuário. O mapa segue por país; quem liga «Estados» vê os estados de 11 países em Renda por pessoa, Crescimento e População
{ const EMODE={pib:'pc', cresc:'g', popt:'pop', pibtot:'tot', desemp:'u', vida:'e', cor:'cor'}, LG=(document.documentElement.lang||'pt').slice(0,2), EOK=()=>!!(window.ESTD && window.ESTG);
  st.est=false; st.esel=null;
  const LVL={BRA:'Estado', USA:'Estado', MEX:'Estado', DEU:'Estado (Land)', CAN:'Província ou território', CHL:'Região', FRA:'Região', ITA:'Região', GBR:'Região ou nação', ESP:'Comunidade autônoma', PRT:'Região', PRY:'Departamento', CHN:'Província', IND:'Estado', AUS:'Estado ou território', COL:'Departamento'};
  const SRC={BRA:'IBGE, Contas Regionais 2024 (novembro de 2026) e Projeções da População (revisão 2024)', DEU:'Arbeitskreis VGR der Länder, órgãos de estatística dos estados alemães (março de 2026)', USA:'U.S. Bureau of Economic Analysis, PIB e renda por estado (setembro de 2026)', CAN:'Statistics Canada, contas econômicas das províncias e territórios (novembro de 2026)', MEX:'INEGI, PIB por Entidade Federativa (2025 preliminar); população: OCDE', CHL:'Banco Central do Chile, PIB regional 2025; anos anteriores pela base regional da OCDE; população de 2025 estimada pela tendência', GBR:'Office for National Statistics, PIB regional 1998–2024 (setembro de 2026)', FRA:'Insee, contas regionais, pelo Eurostat', ITA:'Istat, contas econômicas territoriais, pelo Eurostat', ESP:'INE, Contabilidade Regional da Espanha (2025 provisório, setembro de 2026); anos anteriores pelo Eurostat', PRT:'INE, Contas Regionais (2024 provisório), pelo Eurostat', PRY:'Banco Central do Paraguai, Contas Regionais Anuais 2024 (julho de 2026). Valores lidos da apresentação oficial; a população é a que o próprio banco usa na conta. Só há 2024 por departamento', CHN:'Escritório Nacional de Estatísticas da China, pela base regional da OCDE', IND:'Ministério de Estatística da Índia, pela base regional da OCDE (ano fiscal)', JPN:'Gabinete do Governo do Japão, contas das províncias, pela base regional da OCDE (10 regiões)', AUS:'Australian Bureau of Statistics, pela base regional da OCDE', COL:'DANE, contas departamentais, pela base regional da OCDE'}, SRCEU='Eurostat, contas regionais, com os dados do instituto de estatística do país';
  const EI={};   // id -> {iso, s}
  const idx=()=>{ if(EI._ok || !window.ESTD) return EI; for(const iso in ESTD.c) for(const id in ESTD.c[iso].s){ const s=ESTD.c[iso].s[id]; if(s.l && s.l[LG]) s.n=s.l[LG]; EI[id]={iso, s, c:ESTD.c[iso]}; } Object.defineProperty(EI,'_ok',{value:true}); window.ESTI=EI; return EI; }; window.EST_IDX=idx;
  const ix=y=>y-ESTD.y0, at=(a,y)=> a[ix(y)]==null? null : a[ix(y)];
  const natAvg=(iso,y)=>memoize('estavg'+iso, String(y), ()=>{ let n=0,d=0; const S=ESTD.c[iso].s; for(const k in S){ const p=at(S[k].pop,y), v=at(S[k].pc,y); if(p!=null && v!=null){ n+=p*v; d+=p; } } return d? n/d : null; });
  const natPop=(iso,y)=>memoize('estpop'+iso, String(y), ()=>{ let d=0; const S=ESTD.c[iso].s; for(const k in S){ const p=at(S[k].pop,y); if(p!=null) d+=p; } return d||null; });
  const natVal=(iso,mode)=>{ const M=memoize('estnat'+mode, [st.scen,st.year,SIMV].join('|'), ()=>{ const o={}; for(const x of rankList(mode,'c')) o[x.k]=x.v; return o; }); return M[iso]; };
  const clampY=(c,y)=>Math.max(c.y0, Math.min(c.yl, y));
  // valor do estado no mapa atual: mesma régua do país (posição do estado dentro do país × valor do país no Atlas)
  const ev=(id, mode)=>{ const e=idx()[id]; if(!e) return null; const k=EMODE[mode||st.mode], c=e.c, s=e.s; if(!k) return null; if(window.EVX&&EVX[k]) return EVX[k](id,e);
      if(k==='pc'){ const y=clampY(c,st.year), a=natAvg(e.iso,y), v=at(s.pc,y), n=natVal(e.iso,'pib'); return v==null||!a||n==null? null : {v:v/a*n, y, rel:v/a*100}; }
      if(k==='u' || k==='e'){ const a=s[k]; if(!a) return null; let y=Math.min(st.year, k==='u'? c.yu : c.ye); while(y>=2010 && at(a,y)==null) y--; const v= y>=2010? at(a,y) : null; return v==null? null : {v, y}; }
      if(k==='tot'){ const y=clampY(c,st.year), a=at(s.pc,y), b=at(s.pop,y), n=natVal(e.iso,'pibtot'), T=memoize('esttt'+e.iso, String(y), ()=>{ let d=0; for(const q in c.s){ const u=at(c.s[q].pc,y), w=at(c.s[q].pop,y); if(u!=null && w!=null) d+=u*w; } return d; }); return a==null||b==null||!T||n==null? null : {v:a*b/T*n, y, sh:a*b/T*100}; }
      if(k==='g'){ const y=Math.min(c.yl, st.year), a= y<=ESTD.y0? null : at(s.pc,y), b= a==null? null : at(s.pc,y-1); return a==null||b==null? null : {v:(a/b-1)*100, y}; }   // o mapa é o crescimento da renda por pessoa, como nos países
      const y=Math.max(ESTD.y0, Math.min(c.yl, st.year)), p=at(s.pop,y), t=natPop(e.iso,y), n=natVal(e.iso,'popt'); return p==null||!t||n==null? null : {v:p/t*n, y, obs:p}; };
  const eon=()=> st.est && !!EMODE[st.mode] && EOK();
  const yOf=i=>{ const c=ESTD.c[i], k=EMODE[st.mode]; return k==='cor'? (window.COR&&COR.c[i]? COR.c[i].y : 0) : k==='u'? c.yu : k==='e'? c.ye : c.yl; };
  const feats=()=>memoize('estfeat','1',()=>Object.keys(ESTG).filter(id=>idx()[id]).map(id=>({type:'Feature', properties:{id}, geometry:{type:'MultiPolygon', coordinates:ESTG[id].map(r=>[r])}})));
  const bbox=id=>memoize('estbb'+id,'1',()=>{ let a=180,b=90,c=-180,d=-90; for(const r of ESTG[id]) for(const p of r){ if(p[0]<a)a=p[0]; if(p[0]>c)c=p[0]; if(p[1]<b)b=p[1]; if(p[1]>d)d=p[1]; } return [a,b,c,d]; });
  const inRing=(r,x,y)=>{ let w=false; for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[i], b=r[j]; if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) w=!w; } return w; };
  const pickLL=(x,y)=>{ for(const id in ESTG){ if(!idx()[id]) continue; const bb=bbox(id); if(x<bb[0]||x>bb[2]||y<bb[1]||y>bb[3]) continue; for(const r of ESTG[id]) if(inRing(r,x,y)) return id; } return null; };
  const ecol=id=>{ const m=MODE(st.mode), e=ev(id); if(!e) return [0,0,0,0]; return [...ramp(m.stops, norm(m,e.v)), 238]; };
  const load=()=>{ const p=loadChunks(['est','estgeo']); return p? p.then(()=>{ idx(); }) : Promise.resolve(idx()); };
  const esel=id=>{ st.esel=id; st.sel=null; st.tp=null; st.city=null; document.getElementById('region').classList.add('open'); render(); panel(); if(st.rank) rank(); try{ hashSync(); }catch(e){} };
  window.EST_SELECT=esel;
  const flyE=id=>{ try{ const bb=bbox(id); deckgl.setProps({initialViewState:{...vs, longitude:(bb[0]+bb[2])/2, latitude:(bb[1]+bb[3])/2, zoom:Math.max(vs.zoom, st.view==='globo'? 1.6 : 3.4), transitionDuration:700}}); }catch(e){} };
  window.EST_GO=id=>{ if(!EMODE[st.mode]) setMode('pib'); st.est=true; if(st.lvl!=='c') setLvl('c'); load().then(()=>{ SIMV++; delete memo.gtex; render(); legend(); if(idx()[id]){ esel(id); flyE(id); } }).catch(()=>{}); };
  // ---- mapa
  const _layersE=layers;
  layers=function(){ const L=_layersE(); if(!eon()) return L; try{ const sig=[st.mode,st.scen,st.year,SIMV].join('|');
      if(st.view==='globo'){ const g=L.findIndex(l=>l && l.id==='globetex'); if(g>=0){ const base=L[g].props.image, img=memoize('estgl', sig+'|'+st.esel+'|'+(st.bloc||'')+'|'+st.sel, ()=>{ const c=document.createElement('canvas'); c.width=base.width; c.height=base.height; const x=c.getContext('2d'); x.drawImage(base,0,0); const W=c.width, H=c.height;
            for(const id in ESTG){ const col=ecol(id); if(!col[3]) continue; x.fillStyle=`rgb(${col[0]|0},${col[1]|0},${col[2]|0})`; x.strokeStyle= id===st.esel? 'rgba(255,240,200,1)' : 'rgba(20,14,8,.75)'; x.lineWidth= id===st.esel? 3 : 1; x.beginPath(); for(const r of ESTG[id]){ r.forEach((q,k)=>{ const X=(q[0]+180)/360*W, Y=(90-q[1])/180*H; k? x.lineTo(X,Y) : x.moveTo(X,Y); }); x.closePath(); } x.fill(); x.stroke(); }
            return c; }); const oc=L[g].props.onClick;
          L[g]=L[g].clone({image:img, onClick:info=>{ const q=info.coordinate, id= q? pickLL(q[0],q[1]) : null; if(id && ev(id)){ esel(id); return true; } return oc? oc(info) : undefined; }}); } return L; }
      let i=L.findIndex(l=>l && l.id==='countries'); if(i<0) i=L.findIndex(l=>l && /^regions/.test(l.id)); if(i<0) return L;
      const add=[new GeoJsonLayer({id:'estlayer', data:feats(), pickable:true, autoHighlight:true, highlightColor:[255,244,210,70], filled:true, stroked:true, getFillColor:f=>ecol(f.properties.id), getLineColor:f=> ev(f.properties.id)? [22,15,10,170] : [0,0,0,0], lineWidthUnits:'pixels', getLineWidth:.8, lineWidthMinPixels:.6,
          updateTriggers:{getFillColor:sig, getLineColor:sig}, parameters:{depthTest:false}, onClick:info=>{ const id=info.object&&info.object.properties.id; if(id && ev(id)){ esel(id); return true; } }})];
      if(st.esel && ESTG[st.esel]) add.push(new GeoJsonLayer({id:'estsel', data:feats().filter(f=>f.properties.id===st.esel), filled:false, stroked:true, getLineColor:[250,226,160,255], lineWidthUnits:'pixels', getLineWidth:2.4, parameters:{depthTest:false}}));
      L.splice(i+1, 0, ...add);
    }catch(e){ console.warn('est', e); } return L; };
  const _ttE=tooltip;
  tooltip=function(info){ try{ let id=null; if(eon()){ if(info.layer && info.layer.id==='estlayer' && info.object) id=info.object.properties.id; else if(info.layer && info.layer.id==='globetex' && info.coordinate) id=pickLL(info.coordinate[0], info.coordinate[1]); }
      const e= id && ev(id); if(e){ const x=EI[id], m=MODE(st.mode); return {html:`<small>${DATA.names[x.iso]||''}</small><br><b>${x.s.n}</b><br>${m.fmt(e.v)} <small>· ${e.y}</small>`, style:{background:'rgba(20,16,10,.94)', color:'#efe6d2', border:'1px solid #3a3226', borderRadius:'10px', padding:'8px 10px', fontSize:Math.round(13*FZ)+'px'}}; } }catch(_){}
    return _ttE(info); };
  // ---- seleção e ficha
  const _selE=select; select=function(id){ st.esel=null; return _selE.apply(this, arguments); };
  const pesE=v=> MODE('popt').fmt(v/1e6);
  const ficha=()=>{ const el=document.getElementById('region'), id=st.esel, x=idx()[id]; if(!x) return; const c=x.c, s=x.s, yl=c.yl, m=MODE(st.mode), e=ev(id), mp=MODE('pib');
      const a=natAvg(x.iso,yl), n=natVal(x.iso,'pib'), pcl=at(s.pc,yl), rel= a? pcl/a*100 : null, g=at(s.g,yl), p=at(s.pop,yl);
      let rk=0, tot=0; for(const k in c.s){ const v=at(c.s[k].pc,yl); if(v!=null){ tot++; if(v>pcl) rk++; } }
      el.innerHTML=`<div class="rh"><div><h2>${typeof flagImg==='function'? flagImg(x.iso) : ''}${s.n}</h2><div class="sub">${DATA.names[x.iso]||x.iso} · ${LVL[x.iso]||'Região'}</div></div><button class="x" title="Fechar">✕</button></div>
        <div class="big"><strong>${e? m.fmt(e.v) : 'Sem dado'}</strong></div><div style="color:var(--mute);font-size:12.5px;margin-bottom:2px">${m.title}${e? ' · '+st.year+(e.y!==st.year? ' · '+'dado do estado de'+' '+e.y : '') : ''}</div>
        <div class="risk estk"><div><span>${'Renda por pessoa'} <small>${yl}</small></span><b>${rel!=null && n!=null? mp.fmt(rel/100*n) : '—'}</b></div>
        <div><span>${'PIB total'} <small>${yl}</small></span><b>${(()=>{ const q=ev(id,'pibtot'), mt=MODE('pibtot'); return q&&mt? mt.fmt(q.v)+' · '+nf(q.sh, q.sh<10? 1 : 0)+'% '+'do país' : '—'; })()}</b></div>
        <div><span>${'Em relação à média do país'}</span><b>${rel==null? '—' : nf(rel,0)+'%'}</b></div>
        <div><span>${'Posição entre os estados do país'}</span><b>${rk+1} / ${tot}</b></div>
        <div><span>${'Crescimento real da economia'} <small>${yl}</small></span><b>${g==null? '—' : (g>=0?'+':'−')+nf(Math.abs(g),1)+'%'}</b></div>
        <div><span>${'População'} <small>${yl}</small></span><b>${p==null? '—' : pesE(p)}</b></div>
        ${(()=>{ const u=ev(id,'desemp'), l=ev(id,'vida'); return (u? `<div><span>${'Desemprego'} <small>${u.y}</small></span><b>${MODE('desemp').fmt(u.v)}</b></div>` : '')+(l? `<div><span>${'Expectativa de vida'} <small>${l.y}</small></span><b>${MODE('vida').fmt(l.v)}</b></div>` : ''); })()}
        <div><span>${'Série disponível'}</span><b>${c.y0}–${yl}</b></div></div>
        ${(()=>{ try{ if(!window.EVO_CH) return ''; const S=[]; for(let y=c.y0; y<=yl; y++){ const v=at(s.pc,y); if(v!=null) S.push([y,v]); } return S.length>2? `<div class="estch"><div class="sub2">${'Renda por pessoa ao longo dos anos'} <small>US$ PPP</small></div>${EVO_CH.chart([S], S[0][0], yl, mp.fmt)}</div>` : ''; }catch(e){ return ''; } })()}${x.iso==='BRA'? `<button class="lnk" id="estfull">${'Ver a ficha completa do estado'} →</button>` : ''}<button class="stbtn" id="estev">${'Evolução ao longo dos anos: comparar com o país e outros estados'} →</button>
        <div class="sub2" style="margin-top:8px">${'Fonte'}: ${SRC[x.iso]||SRCEU}. ${'A renda por pessoa do estado usa a mesma régua do país: a posição do estado dentro do país, pelo órgão oficial, vezes o valor do país no Atlas.'} ${s.u||s.e? 'Desemprego e expectativa de vida: base regional da OCDE; no Brasil, IBGE.' : ''}</div>`;
      if(window.EVO_CH) EVO_CH.bind(el); el.querySelector('.x').onclick=()=>{ st.esel=null; el.classList.remove('open'); render(); if(st.rank) rank(); try{ hashSync(); }catch(e){} };
      const fl=el.querySelector('#estfull'); if(fl) fl.onclick=()=>{ const rid=id.toLowerCase(); if(R[rid]) select(rid); }; el.querySelector('#estev').onclick=()=>{ if(window.ATLAS_EVO) ATLAS_EVO([id, x.iso]); }; };
  const _panelE=panel; panel=function(){ if(st.esel && !st.sel && !st.tp && !st.city && eon()) return ficha(); if(st.esel){ st.esel=null; if(!st.sel && !st.tp && !st.city) document.getElementById('region').classList.remove('open'); } return _panelE.apply(this, arguments); };
  // ---- «Estados» fica na legenda, ao lado de Países | Regiões, só nos três mapas que têm dado por estado
  const go=()=>{ SIMV++; delete memo.gtex; render(); legend(); panel0(); if(st.rank) rank(); try{ hashSync(); }catch(e){} };
  const panel0=()=>{ if(!st.est && st.esel){ st.esel=null; if(!st.sel) document.getElementById('region').classList.remove('open'); } };
  const setE=v=>{ st.est=!!v; if(st.est && st.lvl!=='c') setLvl('c'); if(st.est) load().then(go).catch(()=>{ st.est=false; go(); }); else go(); };
  window.EST_SET=setE;
  const _legendE=legend; legend=function(){ _legendE(); try{ const el=document.getElementById('legend'); if(!el || !EMODE[st.mode] || st.tp || el.querySelector('[data-estt]')) return; let tc=el.querySelector('.lvlsw .tchips'); if(!tc){ const p0=el.querySelector('h3 + p'); if(!p0) return; const box=document.createElement('div'); box.className='totsw lvlsw'; box.innerHTML=`<span>${'Mapa'}</span><div class="tchips"><button data-l="c" class="on">${'Países'}</button></div>`; (el.querySelector('.totsw')||p0).insertAdjacentElement('afterend', box); tc=box.querySelector('.tchips'); }
      tc.insertAdjacentHTML('beforeend', `<button data-estt="1" class="${st.est?'on':''}">${'Estados'}</button>`); const eb=tc.querySelector('[data-estt]');
      if(st.est) tc.querySelectorAll('button[data-l]').forEach(x=>x.classList.remove('on'));
      tc.querySelectorAll('button[data-l]').forEach(x=>x.addEventListener('click', ()=>{ if(st.est) setE(false); }));
      eb.onclick=()=>{ if(!st.est) setE(true); };
      if(!st.est) return; const h= !EOK()? 'Carregando os estados…' : `<details><summary><b>${'Estados com dado oficial'}: ${Object.keys(ESTD.c).filter(i=>yOf(i)).length} ${'países'}</b></summary>${Object.keys(ESTD.c).filter(i=>yOf(i)).sort((a,b)=>(DATA.names[a]||a).localeCompare(DATA.names[b]||b)).map(i=>`${DATA.names[i]||i} <small>${yOf(i)}</small>`).join(' · ')}</details>${'O resto do mundo segue por país. Toque num estado para ver a ficha.'}`;
      tc.closest('.lvlsw').insertAdjacentHTML('afterend', `<div class="estn sub2">${h}</div>`); }catch(e){} };
  // ---- link: «e.<lugar>» = estados ligados (e o estado aberto, se houver)
  const _hashMakeE=hashMake; hashMake=function(){ const h=_hashMakeE(); if(!st.est || !EMODE[st.mode]) return h; const p=h.split('-'); if(p.length>3) p[2]='e.'+(st.esel? st.esel.toLowerCase().replace('-','_') : p[2].replace(/^[cr]\./,'')); return p.join('-'); };
  const _hashApplyE=hashApply; hashApply=function(h){ h=String(h||'').replace(/^#/,''); const m=h.match(/^([a-z0-9.]+-(?:\d{4}|foto)-)e\.([a-z0-9_]+)(-z.*)$/); if(!m) return _hashApplyE(h);
      const tok=m[2], isR= tok==='mundo' || !!R[tok], r=_hashApplyE(m[1]+(isR? tok : 'mundo')+m[3]); st.est=true;
      load().then(()=>{ const id=tok.toUpperCase().replace('_','-'); setTimeout(()=>{ SIMV++; delete memo.gtex; render(); legend(); if(!isR && idx()[id]) esel(id); if(st.rank) rank(); }, 400); }).catch(()=>{ st.est=false; }); return r; };
  try{ if(/^#[a-z0-9.]+-(?:\d{4}|foto)-e\./.test(window.ATLAS_H0||'')) setTimeout(()=>hashApply(window.ATLAS_H0), 300); }catch(e){}
  setTimeout(()=>{ try{ if(EMODE[st.mode]) legend(); }catch(e){} }, 0);
  // ---- ranking: países e estados em listas separadas
  const RKE={on:false};
  const _rankE=rank; rank=function(){ _rankE.apply(this, arguments); try{ const el=document.getElementById('rankBox'); if(!el || !eon()){ return; } if(el.querySelector('.rket')) return;
      const list=el.querySelector('#rkList'); if(!list) return;
      list.insertAdjacentHTML('beforebegin', `<div class="rkt rket"><button data-rke="0" class="${RKE.on?'':'on'}">${'Países'}</button><button data-rke="1" class="${RKE.on?'on':''}">${'Estados'}</button></div>`);
      el.querySelectorAll('[data-rke]').forEach(x=>x.onclick=()=>{ RKE.on= x.dataset.rke==='1'; rank(); });
      if(!RKE.on) return; const m=MODE(st.mode), rows=[], ds=el.querySelector('.rket').previousElementSibling; if(ds && !ds.querySelector('button')) ds.textContent=m.title+' · '+m.unit+'. '+'Só os países com dado oficial por estado; o ano de cada dado aparece na linha.'; for(const id in idx()){ const e=ev(id); if(e) rows.push([id,e.v,e.y]); } rows.sort((p,q)=>q[1]-p[1]);
      let sib=list.previousElementSibling; [...el.children].forEach(ch=>{ if(ch!==list && !ch.classList.contains('rket') && !ch.querySelector('.x') && !/^H\d$/.test(ch.tagName) && ch.querySelector && ch.querySelector('button')) ch.style.display='none'; });
      list.innerHTML=rows.map((r,i)=>`<div class="rk${r[0]===st.esel?' on':''}" data-est="${r[0]}"><span class="n">${i+1}</span><div>${EI[r[0]].s.n}<br><small style="color:var(--mute)">${DATA.names[EI[r[0]].iso]||''} · ${r[2]}</small></div><b>${m.fmt(r[1])}</b></div>`).join('');
      list.querySelectorAll('[data-est]').forEach(x=>x.onclick=()=>{ if(el._drag) return; const id=x.dataset.est, bb=bbox(id); esel(id); try{ deckgl.setProps({initialViewState:{...vs, longitude:(bb[0]+bb[2])/2, latitude:(bb[1]+bb[3])/2, zoom:Math.max(vs.zoom, st.view==='globo'? 1.6 : 3.4), transitionDuration:700}}); }catch(e){} });
    }catch(e){ console.warn('rke', e); } };
}

// ---------------- 54. v0.67: busca acha estado, leitura ano a ano no gráfico da ficha, cartão do país em todos os mapas, escolher países no mapa para comparar
{ const LG=(document.documentElement.lang||'pt').slice(0,2), estName=id=>{ const e=(DATA.estn||{})[id]; return e? ((e[2]&&e[2][LG])||e[1]) : id; };
  const _srIndex54=srIndex; srIndex=function(){ const out=_srIndex54(); try{ for(const id in (DATA.estn||{})){ const e=DATA.estn[id]; if(e[0]==='BRA') continue; const n=estName(id); out.push({t:'Estado', n, x:DATA.names[e[0]]||'', k:nrm(n+' '+e[1]), go:()=>window.EST_GO(id)}); } }catch(e){} return out; };
  // gráfico da ficha: guarda os pontos e mostra o valor do ano sob a caneta
  const SPK={};
  const _spark54=spark; spark=function(id){ const h=_spark54(id); try{ if(!h || h.indexOf('<svg class="spark"')<0) return h; const m=MODE(st.mode), t=tlOf(); if(!t) return h; const a=t[0], b=t[1], stp= b-a>110? 5 : 1, P=[]; for(let y=a;y<=b;y+=stp){ const v=val(id,st.mode,'base',y); if(v!=null && isFinite(v)) P.push([y,v]); } if(P.length<2) return h;
      SPK.p=P; SPK.a=P[0][0]; SPK.b=P[P.length-1][0]; SPK.m=m; return h.replace('<svg class="spark"', '<svg class="spark" data-spk="1"')+'<div class="sprd"></div>'; }catch(e){ return h; } };
  const spMove=ev=>{ const sv=ev.target.closest && ev.target.closest('svg[data-spk]'); if(!sv || !SPK.p) return; const W=308, PL=44, PR=8, bx=sv.getBoundingClientRect(), x=(ev.clientX-bx.left)/bx.width*W, yy=SPK.a+(x-PL)/(W-PL-PR)*(SPK.b-SPK.a); let best=SPK.p[0]; for(const p of SPK.p) if(Math.abs(p[0]-yy)<Math.abs(best[0]-yy)) best=p;
      const cx=(PL+(best[0]-SPK.a)/(SPK.b-SPK.a)*(W-PL-PR)).toFixed(1); let g=sv.querySelector('.spcur'); if(!g){ g=document.createElementNS('http://www.w3.org/2000/svg','line'); g.setAttribute('class','spcur'); g.setAttribute('stroke','rgba(255,255,255,.4)'); g.setAttribute('y1','10'); g.setAttribute('y2','112'); sv.appendChild(g); } g.setAttribute('x1',cx); g.setAttribute('x2',cx);
      const rd=sv.parentElement.querySelector('.sprd'); if(rd) rd.innerHTML=`<b>${best[0]}</b> ${SPK.m.fmt(best[1])}`; };
  document.getElementById('region').addEventListener('pointermove', spMove); document.getElementById('region').addEventListener('pointerdown', spMove);
  // cartão do país nos outros mapas: os números básicos entram embaixo do indicador do mapa
  const ttN = k => memoize('ttn54'+k, [st.scen,SIMV].join('|'), ()=>{ const o={}; try{ for(const x of rankList(k,'c','base',2025)) o[x.k]=x.v; }catch(e){} return o; });
  const _tt54=tooltip; tooltip=function(info){ const t=_tt54(info); try{ if(!t || !t.html || st.mode==='paises' || t.html.indexOf('ttcard')>=0 || !info.layer) return t; const lid=info.layer.id; let rid=null; if(lid==='globetex') rid=pickGlobe(info); else if((lid==='countries' || /^regions/.test(lid)) && info.object && info.object.properties) rid=info.object.properties.id; const r=rid&&R[rid]; if(!r || !DATA.names[r.iso]) return t;
      const rows=[['População','popt'],['PIB','pibtot'],['Renda por pessoa','pib']].filter(x=>x[1]!==st.mode).map(x=>{ const m=MODE(x[1]), v=m? ttN(x[1])[r.iso] : null; return v==null? '' : `<tr><td>${x[0]}</td><td>${m.fmt(v)} <i>2025</i></td></tr>`; }).join(''); if(rows) t.html+=`<div class="ttcard ttmini"><table>${rows}</table></div>`; }catch(e){} return t; };
  // comparar tocando nos países do mapa
  const PK={on:false, l:[]}; let bar=null;
  const drawBar=()=>{ if(!bar){ bar=document.createElement('div'); bar.id='cmpbar'; bar.className='panel'; document.body.appendChild(bar); } bar.style.display= PK.on? 'flex' : 'none'; if(!PK.on) return;
      bar.innerHTML=`<span class="cbt">${'Toque nos países para comparar (até 5)'}</span>${PK.l.map(i=>`<button class="cbi" data-i="${i}">${DATA.names[i]} ✕</button>`).join('')}<button class="cbgo" ${PK.l.length? '' : 'disabled'}>${'Comparar'} (${PK.l.length})</button><button class="cbx">${'Cancelar'}</button>`;
      bar.querySelectorAll('.cbi').forEach(b=>b.onclick=()=>{ PK.l=PK.l.filter(i=>i!==b.dataset.i); drawBar(); }); bar.querySelector('.cbx').onclick=()=>{ PK.on=false; drawBar(); }; bar.querySelector('.cbgo').onclick=()=>{ if(!PK.l.length) return; PK.on=false; drawBar(); window.ATLAS_CMP(PK.l.slice(),'res'); }; };
  window.CMP_PICK=l=>{ PK.on=true; PK.l=(l||[]).slice(0,5); st.sel=null; document.getElementById('region').classList.remove('open'); render(); drawBar(); };
  const _sel54=select; select=function(id){ if(PK.on && id && R[id] && DATA.names[R[id].iso]){ const i=R[id].iso; if(PK.l.includes(i)) PK.l=PK.l.filter(x=>x!==i); else if(PK.l.length<5) PK.l.push(i); drawBar(); return; } return _sel54.apply(this, arguments); };
}

// ---------------- 46. (fica por último) link direto para mapas registrados nas seções acima: aplica de novo no fim de tudo
try{ const h0=String(window.ATLAS_H0||'').replace(/^#/,''), k=h0.split('-')[0];
  if(h0 && k && k!=='paises' && MODE(k) && st.mode!==k && !hashApply(h0)){ const p=needData(k); if(p) p.then(()=>{ if(!hashApply(h0)) setMode(k); }).catch(()=>{}); else setMode(k); } }catch(e){}

// ---------------- 47. nota de privacidade no painel «Sobre os dados» (contagem de visitas sem cookies)
{ const _aboutPV = aboutPanel; aboutPanel = function(){ const r=_aboutPV.apply(this, arguments); try{ const b=document.getElementById('aboutBox'); if(b && !b.querySelector('.privn')) b.insertAdjacentHTML('beforeend', `<h4>${'Privacidade'}</h4><p class="privn">${'O site não usa cookies e não identifica quem visita. A contagem de visitas é feita pelo Cloudflare Web Analytics, que registra só números agregados: páginas vistas, país e tipo de aparelho.'}</p>`); }catch(e){} return r; }; }

loadChunk('base').catch(()=>{});
