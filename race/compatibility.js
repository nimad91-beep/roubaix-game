// Some Edge versions identify the console only in the platform field.
// The query switch also works with a desktop user agent.
export const forceCanvas=search=>new URLSearchParams(search).get('canvas')==='1';
export function xboxMode(browser,search){
 return forceCanvas(search)||new URLSearchParams(search).get('compat')==='1'||
  [browser.userAgent,browser.platform,browser.userAgentData?.platform].some(value=>/xbox/i.test(value));
}

// Limit both dimensions, including at startup, on resize and in photo mode.
export function compatibilityScale(width,height,resolution){
 return Math.min(1,1280/width,Math.min(resolution||720,720)/height);
}

// Match the standalone Xbox check before loading the engine and texture data.
export function xboxContext(canvas){
 canvas.width=320;
 canvas.height=180;
 const light={alpha:false,antialias:false,depth:true,stencil:false};
 const game={...light,alpha:true,stencil:true};
 let reason='';
 function failed(event){reason=event.statusMessage||reason}
 canvas.addEventListener('webglcontextcreationerror',failed);
 try{
  for(const [name,options] of [['light',light],['game',game],['default',undefined]]){
   try{
    const gl=canvas.getContext('webgl2',options);
    if(gl)return {gl,name};
   }catch(error){reason=error.message}
  }
 }finally{
  canvas.removeEventListener('webglcontextcreationerror',failed);
 }
 return {gl:null,reason:reason.slice(0,120)};
}

// One narrow sample after the first draw. A flat strip is a clue only.
export function firstFrame(gl){
 const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
 if(!w||!h||gl.isContextLost())return '0×0';
 const pixels=new Uint8Array(h*4);
 gl.readPixels(Math.floor(w/2),0,1,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 const colors=new Set(new Uint32Array(pixels.buffer));
 return w+'×'+h+' · '+colors.size+' RGBA';
}
