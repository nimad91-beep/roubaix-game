// Non-blocking per-pass WebGL 2 GPU timer using EXT_disjoint_timer_query_webgl2.
// Gracefully degrades to no-ops when the extension is unavailable or disabled.
export function gpuTimer(renderer){
 const gl=renderer.getContext?.();
 const ext=renderer.capabilities?.isWebGL2&&gl?.getExtension('EXT_disjoint_timer_query_webgl2');
 if(!ext)return {active:false,begin(){},end(){},poll(){return null}};
 const pending=[],results={};
 let open=null,active=false;
 function begin(name){
  if(!active||open)return;
  const query=gl.createQuery();
  gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
  open={name,query};
 }
 function end(){
  if(!open)return;
  gl.endQuery(ext.TIME_ELAPSED_EXT);
  pending.push(open);
  open=null;
 }
 function poll(){
  const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT);
  let updated=false;
  while(pending.length){
   const item=pending[0];
   if(!gl.getQueryParameter(item.query,gl.QUERY_RESULT_AVAILABLE))break;
   pending.shift();
   if(!disjoint){
    const ns=gl.getQueryParameter(item.query,gl.QUERY_RESULT);
    results[item.name]=ns/1e6;
    updated=true;
   }
   gl.deleteQuery(item.query);
  }
  if(disjoint){
   while(pending.length)gl.deleteQuery(pending.pop().query);
  }
  return updated?results:null;
 }
 return {
  get active(){return active},
  set active(value){active=!!value},
  begin,end,poll,results
 };
}
