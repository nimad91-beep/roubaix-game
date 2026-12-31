// Fixed for a given start. Old saves and benchmark races use neutral form.
export function raceForm(seed,bib){
 return Math.round(2*Math.sin(seed+2.39996*bib));
}
export function dayLoad(r,dt,effort,draft){
 // Slower than immediate strain. Repeated surges can carry over after
 // sprint reserve refills. Sitting on a wheel gradually removes the load.
 const change=r.sprint?.006:effort>1.04?.0012*(1-draft):!effort?-.003:-.0015*draft;
 return Math.min(1,Math.max(0,r.load+dt*change));
}
