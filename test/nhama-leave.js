// node test/nhama-leave.js [games] : Nhà Ma with people leaving at random moments and moving their damage about
const {G,E,room,NAMES}=require('./nhama-sim.js');let crash={},end={},N=+process.argv[2]||1500,shift=0,leak=0;
for(let i=0;i<N;i++){const n=3+i%4,s=room(n);G.start(s);s.nh.force=1+i%50;let T=Date.now(),k=0;const at=5+Math.floor(Math.random()*200),at2=at+Math.floor(Math.random()*150);
 try{while(s.phase==='play'&&k++<9000){ if((k===at||(k===at2&&n>4))&&s.players.length>2){const p=s.players[Math.floor(Math.random()*s.players.length)].name;const e=G.kick(s,p);if(e)throw Error(e);if(s.phase!=='play')break;}
  const g=s.nh;if(g.stage==='beat')for(const p of s.players){const v=G.view(s,p.name,T);if(v.shift.length&&Math.random()<.5){const h=g.heroes[p.name],b=JSON.stringify(h.t);const tot=h.t.toc+h.t.suc+h.t.tam+h.t.tri;const e=G.act(s,p.name,{type:'shift',to:v.shift[0].to},T);if(e)throw Error(e);if(h.t.toc+h.t.suc+h.t.tam+h.t.tri!==tot||Math.min(...Object.values(h.t))<0)throw Error('shift sum');shift++;}
   if(v.secret&&v.side!=='F'){const j=JSON.stringify(v.events);if(/infect/.test(j))leak++;}}
  const w=G.needed(s);let m=w.length&&G.botMove(s,w[0]);if(m){T+=900;const e=G.act(s,w[0],m,T);if(e)throw Error(e+JSON.stringify(m));}else{const d=G.due(s);if(!d.length)throw Error('nothing due '+g.stage);T=Math.max(T,d[0]);G.tick(s,T);}}
 if(s.phase!=='over')throw Error('no end '+s.nh.stage);end[s.nh.why]=(end[s.nh.why]||0)+1;G.view(s,s.players[0]&&s.players[0].name,T);}catch(e){const q='story '+s.nh.story+' '+(e.stack||'').split('\n').slice(0,3).join(' ').slice(0,230);crash[q]=(crash[q]||0)+1;}}
console.log(end,'shifts',shift,'leaks',leak);console.log(crash);
