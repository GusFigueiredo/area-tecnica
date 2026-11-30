const path=require('path').join(__dirname,'..','js','core')+'/';
['util','data','continental','realdata','realdata_cont','generate','engine','season','career','events','cups','storage'].forEach(f=>require(path+f+'.js'));
const AT=globalThis.AT, C=AT.career, U=AT.util;
const seeds=(process.argv[2]||'a,b,c').split(','), years=+(process.argv[3]||6);
const champ={lib:{},sul:{}}, clubs={lib:{},sul:{}}; let goals=0, games=0, pens=0, ko=0;
const condSamples=[]; let leagueTitleCup=0;
seeds.forEach(seed=>{
  const s=C.createCareer({clubId:'mirassol', seed});
  let g=0; const end=U.makeIso(2027+years,1,3);
  while(s.date<end && g++<20000){
    s.events.pending.slice().forEach(p=>{ if(p.choices) AT.events.choose(s,p.uid,p.choices[0].value); else AT.events.ack(s,p.uid);});
    if(C.todayUserFixture(s)){ C.playUserMatch(s); continue; }
    // amostra: condição média dos titulares do Flamengo/Palmeiras em dia de jogo
    ['flamengo','palmeiras'].forEach(id=>{
      const f=AT.cups.allFixtures(s).concat(s.fixtures).find(x=>x.date===s.date&&!x.played&&(x.home===id||x.away===id));
      if(f){ const av=C.available(s,id); const ids=AT.engine.autoLineup(s.clubs[id].formation, av, null, {rest:true}); condSamples.push(ids.filter(Boolean).reduce((a,pid)=>a+s.players[pid].cond,0)/11); }
    });
    if(!C.advanceOneDay(s)) { s.events.pending.slice().forEach(p=>AT.events.ack(s,p.uid)); C.advanceOneDay(s); }
    if (U.isoMonth(s.date)===12 && U.isoDay(s.date)===20 && s.cups) {
      ['lib','sul'].forEach(k=>{ const cup=s.cups[k]; const c=cup.champion; if(!c) return; const cc=AT.cups.countryOf(s,c); champ[k][cc]=(champ[k][cc]||0)+1; clubs[k][s.clubs[c].name]=(clubs[k][s.clubs[c].name]||0)+1;
        cup.fixtures.forEach(f=>{ if(f.played){ goals+=f.hg+f.ag; games++; if(f.pens) pens++; if(f.leg===2||f.stage==='final') ko++; } }); });
    }
  }
});
console.log('Libertadores campeões por país', champ.lib, '\nSul-Americana', champ.sul);
console.log('clubes Lib', clubs.lib); console.log('clubes Sul', clubs.sul);
console.log('gols/jogo copa', (goals/games).toFixed(2), 'decisões por pênaltis', pens+'/'+ko);
condSamples.sort((a,b)=>a-b); console.log('condição média XI (Fla/Pal em dia de jogo): p10', condSamples[Math.floor(condSamples.length*.1)].toFixed(0), 'mediana', condSamples[Math.floor(condSamples.length/2)].toFixed(0), 'min', condSamples[0].toFixed(0));
