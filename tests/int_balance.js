// Campeões da Intercontinental/continentais em N temporadas sem jogar (usuário automático)
const path=require('path');
['util','data','continental','realdata','realdata_cont','realdata_world','generate','engine','season','career','events','cups','domestic','world','press','market', 'coach','lz','storage'].forEach(f=>require(path.join(__dirname,'..','js','core',f+'.js')));
const AT=globalThis.AT,C=AT.career;
const seeds=(process.argv[2]||'a,b,c').split(','), years=+(process.argv[3]||3);
const cnt={int:{},mun:{},lib:{}};
seeds.forEach(sd=>{
  const s=C.createCareer({clubId:'mirassol',seed:sd,coach:'X'});
  let g=0; const end=(2027+years)+'-01-02';
  while(s.date<end&&g++<5000){ if(s.events) s.events.pending.slice().forEach(p=>{ if(p.choices) AT.events.choose(s,p.uid,p.choices[0].value); else AT.events.ack(s,p.uid);}); if(C.todayUserFixture(s)) C.playUserMatch(s); C.advanceOneDay(s);}
  console.log('fim', s.date, g);
  (s.cupHistory||[]).forEach(h=>{ ['int','mun','lib'].forEach(k=>{ if(h[k]&&h[k].champion){ const c=s.clubs[h[k].champion]; const key=c.world?c.confed:(c.foreign?'CONMEBOL-ext':'BRA'); cnt[k][key]=(cnt[k][key]||0)+1; }}); });
  console.log(sd, (s.cupHistory||[]).map(h=>h.year+':'+(h.int&&h.int.champion)+(h.mun?'/mun:'+h.mun.champion:'')).join(' '));
});
console.log(JSON.stringify(cnt));
