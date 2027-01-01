export const stages=[9,8,4];
const testChannel=typeof __ROUBAIX_TEST__!=='undefined'&&__ROUBAIX_TEST__;
export const key=(testChannel?'test-':'')+'roubaix-classics-1';
export const points=[25,18,15,12,10,8,6,4,2,1];
export function commonTeams(races){
 return races[0].teams.map(t=>t.name).filter(name=>races.every(r=>r.teams.some(t=>t.name===name)));
}
// The simulation stops at the player's finish. Preserve actual crossing
// order first, then take the remaining teams in road order at that instant.
export function classify(race,eligible){
 const teams=new Set(eligible);
 const order=[];
 for(const rider of [...race.results,...race.pack]){
  if(teams.delete(rider.team.name))order.push(rider.team.name);
 }
 return order;
}
export function standings(rounds,teams){
 const rows=teams.map(name=>{
  const ranks=rounds.map(order=>order.indexOf(name));
  return {name,ranks,total:ranks.reduce((a,i)=>a+(points[i]||0),0)};
 });
 return rows.sort((a,b)=>b.total-a.total||(a.ranks.at(-1)??0)-(b.ranks.at(-1)??0));
}
export function readCup(teams){
 try{
  const c=JSON.parse(localStorage.getItem(key));
  if(teams.includes(c?.team)&&Array.isArray(c.rounds)&&c.rounds.length<=stages.length&&
    c.rounds.every(order=>Array.isArray(order)&&order.length===teams.length&&teams.every(n=>order.includes(n))))return c;
 }catch{}
 return {rounds:[]};
}
