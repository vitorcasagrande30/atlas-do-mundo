/* Atlas — conflitos ano a ano no bloco Defesa da ficha (país inteiro).
   Fonte: UCDP, Organized Violence Country-Year (d/confy.js, gerado por tools/conflitos_ano.py), 1989 em diante.
   Mortes por tipo (com o Estado, entre grupos armados, contra civis) e os pares ativos no ano da linha do tempo. */
(function(){
  if(typeof panel!=='function') return;
  const LI=({pt:0,en:1,es:2,fr:3,de:4,it:5})[(document.documentElement.lang||'pt').slice(0,2)]||0;
  const W={
    h:['Conflitos ano a ano','Conflicts year by year','Conflictos año a año','Conflits année par année','Konflikte Jahr für Jahr','Conflitti anno per anno'],
    s:['com o Estado','involving the state','con el Estado','impliquant l’État','mit dem Staat','con lo Stato'],
    n:['entre grupos armados','between armed groups','entre grupos armados','entre groupes armés','zwischen bewaffneten Gruppen','tra gruppi armati'],
    o:['contra civis','against civilians','contra civiles','contre des civils','gegen Zivilisten','contro civili'],
    d:['mortes em','deaths in','muertes en','morts en','Tote','morti nel'],
    no:['Nenhum conflito armado registrado em','No armed conflict recorded in','Ningún conflicto armado registrado en','Aucun conflit armé enregistré en','Kein bewaffneter Konflikt erfasst','Nessun conflitto armato registrato nel'],
    mo:['mais','more','más','de plus','weitere','altri'],
    pr:['Pares em conflito','Parties in conflict','Partes en conflicto','Parties en conflit','Konfliktparteien','Parti in conflitto'],
    sr:['UCDP, Organized Violence Country-Year {v}: mortes contadas no país onde a violência aconteceu (estimativa central do UCDP).','UCDP, Organized Violence Country-Year {v}: deaths counted in the country where the violence took place (UCDP best estimate).','UCDP, Organized Violence Country-Year {v}: muertes contadas en el país donde ocurrió la violencia (estimación central del UCDP).','UCDP, Organized Violence Country-Year {v} : morts comptés dans le pays où la violence a eu lieu (estimation centrale de l’UCDP).','UCDP, Organized Violence Country-Year {v}: Tote im Land, in dem die Gewalt stattfand (zentrale Schätzung des UCDP).','UCDP, Organized Violence Country-Year {v}: morti contati nel paese in cui è avvenuta la violenza (stima centrale dell’UCDP).'],
  };
  const CIV=['civis','civilians','civiles','civils','Zivilisten','civili'];
  const t=k=>W[k][LI], CO={s:'#e0644f', n:'#e3b75a', o:'#c9a0f0'};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const num=v=>{ try{ return nf(v); }catch(e){ return String(v); } };
  let CY=null, asked=false;
  const ac0=applyChunk; applyChunk=function(n,d){ if(n==='confy'){ CY=d; try{ if(st.sel) panel(); }catch(e){} return; } return ac0.apply(this,arguments); };
  const body=iso=>{
    const c=CY.c[iso], y0=CY.y0, yN=CY.yN, y=Math.max(y0,Math.min(yN,Math.round(st.year||yN)));
    if(!c) return `<p class="p3p">${t('no')} ${y0}–${yN}.</p>`;
    const S=k=>c.d.map((v,i)=>[y0+i, v[k]]), d=c.d[y-y0]||[0,0,0], tot=d[0]+d[1]+d[2];
    let h=chart({x:[y0,yN], xt:[y0,2000,2010,2020,yN].filter((v,i,a)=>a.indexOf(v)===i), now:y, zero:true, fmt:v=>cf(v,0),
      series:[{pts:S(0),col:CO.s},{pts:S(1),col:CO.n},{pts:S(2),col:CO.o}]})+lgd([[CO.s,t('s')],[CO.n,t('n')],[CO.o,t('o')]]);
    if(!tot) h+=`<p class="p3p">${t('no')} ${y}.</p>`;
    else {
      h+=`<div class="pcr"><span>${t('d')} ${y}</span><b>${num(tot)}</b></div>`+[['s',0],['n',1],['o',2]].filter(([,i])=>d[i]).map(([k,i])=>`<div class="pcr"><span style="padding-left:10px">${t(k)}</span><b>${num(d[i])}</b></div>`).join('');
      const L=(c.n||{})[y]||[]; if(L.length){ const top=L.slice(0,8);
        h+=`<div class="sub2" style="margin:8px 0 2px">${t('pr')} · ${y}</div><p class="p3p">${top.map(([k,x])=>`<i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${CO[k]};margin-right:5px"></i>${esc(String(x).replace(/\bCivilians\b/, CIV[LI]))}`).join('<br>')}${L.length>8? `<br>+${L.length-8} ${t('mo')}` : ''}</p>`; }
    }
    return h; };
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q) return r; const b=el.querySelector('.p3def'); if(!b || b.querySelector('.p3cy')) return r;
      if(!CY){ if(!asked){ asked=true; try{ loadChunk('confy').catch(()=>{ asked=false; }); }catch(e){} } return r; }
      const x=document.createElement('div'); x.className='p3cy'; x.innerHTML=`<div class="sub2" style="margin:10px 0 2px">${t('h')}</div>${body(q.iso)}<p class="evs">${t('sr').replace('{v}',CY.v.replace('UCDP ',''))}</p>`;
      const src=b.querySelector(':scope > .evs'); if(src) b.insertBefore(x, src); else b.appendChild(x);
    }catch(e){ console.warn('p3c',e); } return r; };
  // a linha do tempo muda o ano: redesenha a ficha
  if(typeof setYear==='function'){ const sy=setYear; setYear=function(){ const r=sy.apply(this,arguments); try{ const el=document.querySelector('#region .p3cy'); if(el){ el.remove(); panel(); } }catch(e){} return r; }; }
})();
