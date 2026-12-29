/* Atlas do Mundo: revisão de produto, fase 3. Blocos próprios por aba.
   1) População: pirâmide etária do ano escolhido dentro da ficha (antes só no painel de estatísticas).
   2) Riscos: o bloco "Em foco" mostra só riscos naturais; no mapa de Conflitos mostra só o conflito. Antes vinham misturados. */
(function(){
  if(typeof GROUPS==='undefined' || typeof panel!=='function' || window.ATLAS_P3) return; window.ATLAS_P3=1;
  const LI=Math.max(0,['pt','en','es','fr','de','it'].indexOf((window.ATLAS_LANG||document.documentElement.lang||'pt').slice(0,2)));
  const T=k=>({pyr:['Pirâmide etária','Age pyramid','Pirámide de edades','Pyramide des âges','Alterspyramide','Piramide delle età'],
    pct:['Homens e mulheres por faixa de idade, em % da população.','Men and women by age group, as % of the population.','Hombres y mujeres por grupo de edad, en % de la población.','Hommes et femmes par tranche d’âge, en % de la population.','Männer und Frauen nach Altersgruppe, in % der Bevölkerung.','Uomini e donne per fascia d’età, in % della popolazione.'],
    main:['Na região mais populosa','In the most populous region','En la región más poblada','Dans la région la plus peuplée','In der bevölkerungsreichsten Region','Nella regione più popolosa'],
    src:['ONU, World Population Prospects 2024.','UN, World Population Prospects 2024.','ONU, World Population Prospects 2024.','ONU, World Population Prospects 2024.','UN, World Population Prospects 2024.','ONU, World Population Prospects 2024.']})[k][LI];
  // 2) riscos × conflitos
  if(typeof riskBlock==='function' && typeof riskRows==='function' && typeof CONF!=='undefined'){
    let cut=null; const rr=riskRows; riskRows=function(r){ if(!cut) return rr.apply(this,arguments);
      if(cut==='nat'){ const c=CONF.c; CONF.c={}; try{ return rr.apply(this,arguments); } finally{ CONF.c=c; } }
      const c=CONF.c[r.iso], n=(Object.keys(CONF.c).length? 1 : 0)+(c&&c.prev12!=null? 1 : 0); return rr.apply(this,arguments).slice(0,n); };
    const NATL=r=>!!(r && st.selC && st.lvl==='c' && typeof clMulti==='function' && clMulti(r.iso));
    const rb=riskBlock; riskBlock=function(r){ const k=st.mode; if(k!=='conflito' && NATL(r) && typeof MAINREG!=='undefined' && MAINREG[r.iso]){ const m=MAINREG[r.iso]; cut='nat'; try{ const h=rb.call(this,m); return h? `<div class="sub2" style="margin:0 0 4px;color:#8fe6dc">${T('main')}: ${m.name}</div>`+h : h; } finally{ cut=null; } }
      cut= ['sismo','ciclone','agua','clima'].includes(k)? 'nat' : k==='conflito'? 'conf' : null; try{ return rb.apply(this,arguments); } finally{ cut=null; } };
  }
  // 1) pirâmide
  const GP=()=>GROUPS.find(g=>g[1].includes('popt'))||[0,[]];
  const p0=panel; panel=function(){ const r=p0.apply(this,arguments); try{
      if(typeof pyramid!=='function' || !GP()[1].includes(st.mode)) return r; const el=document.getElementById('region'), q=st.sel&&R[st.sel]; if(!el||!q||st.tp||st.city||el.querySelector('.p3p')) return r;
      const iso=q.iso, d=DEMO[iso]; if(!d) return r;
      if(!d.pm){ const p=loadChunks(['pyr']); if(p) p.then(()=>{ try{ if(st.sel&&R[st.sel]&&R[st.sel].iso===iso) panel(); }catch(e){} }).catch(()=>{}); return r; }
      const y=Math.round(st.year), b=document.createElement('div'); b.className='evc p3p'; b.innerHTML=`<h4>${T('pyr')} · ${DATA.names[iso]||''} · ${y}</h4>${pyramid(iso,y,true)}<p class="evs">${T('pct')} ${T('src')}</p>`;
      if(b.querySelector('.nodata')) return r;
      const at=el.querySelector('#evbtn, .stbtn')||el.querySelector('.sleg, .pos, .big'); if(at) at.insertAdjacentElement('afterend',b); else el.appendChild(b);
    }catch(e){ console.warn('p3',e); } return r; };
})();
