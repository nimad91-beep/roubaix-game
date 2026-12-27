// 5 m samples. Storage resolution is finer than the underlying GPX accuracy.
export function profile(encoded){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const view=new DataView(bytes.buffer),last=bytes.length/4-1;
 const bearings=new Float64Array(last+1),heights=new Float64Array(last+1);
 let prev=0;
 for(let i=0;i<=last;i++){
  const a=view.getInt16(4*i,true)/10000;
  // Unwrap before interpolation so crossing south does not reverse the riders.
  prev=bearings[i]=a+2*Math.PI*Math.round((prev-a)/(2*Math.PI));
  heights[i]=view.getInt16(4*i+2,true)/100;
 }
 function sample(values,m){
  const u=Math.min(last,Math.max(0,m/5)),i=Math.min(last-1,Math.floor(u));
  return values[i]+(u-i)*(values[i+1]-values[i]);
 }
 const altitude=m=>sample(heights,m);
 const heading=m=>sample(bearings,m);
 const slope=m=>(altitude(m+15)-altitude(m-15))/30;
 return {heading,altitude,slope};
}
