import {t} from './language.js';
const buttons=['A','B','X','Y','L1','R1','L2','R2','View','Menu','L3','R3','↑','↓','←','→'];
const axis=n=>Math.abs(n)>.18?Math.sign(n)*Math.min(1,(Math.abs(n)-.18)/.82):0;
const name=i=>buttons[i]||t('Button ')+i;
export function read(pad,extra=-1){
 const held=new Set();
 pad?.buttons.forEach((b,i)=>{if(b.pressed||b.value>.17)held.add(name(i))});
 const x=axis(pad?.axes[0]||0),y=axis(pad?.axes[1]||0);
 // A custom binding takes precedence over that button's normal race
 // action. Menu navigation and the photo controls still read the raw pad.
 const down=b=>held.has(b)&&b!==name(extra);
 const steer=down('←')?-1:down('→')?1:x;
 return {held,x,y,steer,pedal:down('Y')||down('R2')||down('↑'),brake:down('L2')||down('B')||down('↓'),sprint:held.has('A')||held.has('L1')||held.has(name(extra))};
}

export function controller($,screen,disconnect){
 let previous=[],prev=new Set(),active=null,previousDir='',next=0;
 let binding=false,extra=-1;
 const key='roubaix-sprint-button';
 try{const saved=localStorage.getItem(key);if(saved!==null)extra=Number(saved)}catch{}
 const label=()=>{$('sprintPad').textContent='A / L1'+(extra>=0?' / '+name(extra):'')};
 label();
 function bind(on){
  binding=on;
  $('bindSprint').textContent=on?t('Cancel'):t('Bind sprint');
 }
 $('bindSprint').onclick=()=>bind(!binding);
 const set=(id,msg)=>{if($(id).textContent!==msg)$(id).textContent=msg};
 function poll(time){
  requestAnimationFrame(poll);
  let pads=[];
  try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false)}catch{}
  const inputs=pads.map(p=>({p,...read(p,extra)}));
  const last=inputs.find(o=>o.p.index===active?.p.index);
  if(active&&!last&&screen()==='race')disconnect();
  // Compare sampled values, since browsers can mutate Gamepad objects in place.
  // Only new input can take over. Ignore small drift for handoff, while
  // preserving the full steering range on the active controller.
  const before=o=>previous.find(old=>old.p.index===o.p.index);
  const moved=o=>{
   const old=before(o);
   return ['x','y'].some(k=>Math.abs(o[k])>=.25&&(!old||Math.abs(old[k])<.25||o[k]*old[k]<0));
  };
  const pressed=o=>{
   const old=before(o);
   for(const button of o.held)if(!old?.held.has(button))return true;
   return false;
  };
  const nextPad=inputs.length<2?inputs[0]:inputs.find(moved)||inputs.find(pressed)||last||inputs[0];
  if(nextPad?.p.index!==active?.p.index){
   prev=nextPad&&before(nextPad)?.held||new Set();
   previousDir='';
  }
  previous=inputs;
  active=nextPad;
  const mode=screen();
  if(mode!=='pause'&&binding)bind(false);
  if(!active){
   if(mode==='pause')set('padStatus',t('No gamepad detected · Press a face button or check your Steam Input layout.'));
   prev=new Set();previousDir='';return;
  }
  const {held,x,y,p}=active;
  const tap=b=>held.has(b)&&!prev.has(b);
  if(binding){
   set('padStatus',t('Press the sprint button now · A resets · Menu cancels'));
   const i=p.buttons.findIndex((b,j)=>tap(name(j)));
   if(i>=0){
    if(i!==9){
     extra=i===0||i===4?-1:i;
     try{localStorage.setItem(key,String(extra))}catch{}
     label();
    }
    bind(false);
    $('resume').focus();
   }
   prev=held;return;
  }
  const dir=held.has('↑')||y<-.55?'up':held.has('↓')||y>.55?'down':held.has('←')||x<-.55?'left':held.has('→')||x>.55?'right':'';
  const move=dir&&(dir!==previousDir||time>=next);
  if(move)next=time+(dir===previousDir?155:390);
  previousDir=dir;
  if(mode==='race'){
   const action=b=>tap(b)&&b!==name(extra);
   if(action('L3'))$('order').click();
   if(action('R3'))$('gel').click();
   if(tap('Menu'))$('pause').click();
   else if(action('View'))$('camera').dispatchEvent(new Event('peloton'));
   else if(action('X')||action('R1'))$('camera').click();
  }else if(mode==='replay'){
   if(tap('A')||tap('B')||tap('Menu'))$('endReplay').click();
  }else if(mode==='help'){
   if(tap('A')||tap('B')||tap('Menu'))$('backHelp').click();
  }else if(mode==='photo'){
   if(tap('B')||tap('Menu'))$('closePhoto').click();
   else if(tap('Y'))$('aerial').click();
   else if(tap('View'))$('peloton').click();
   else if(tap('X'))$('zoom').click();
   else if(tap('A'))$('savePhoto').click();
   else if(tap('R1')||move&&dir==='right')$('angle').click();
   else if(tap('L1')||move&&dir==='left')$('angle').dispatchEvent(new Event('reverse'));
  }else{
   if(mode==='pause'){
    const status=[...held,x?t('Stick ')+(x<0?'←':'→'):'',y?t('Stick ')+(y<0?'↑':'↓'):''].filter(Boolean).join(' + ');
    const axes=[0,1].map(i=>p.axes[i]==null?'–':Math.round(p.axes[i]*100)+'%');
    set('padStatus',(p.mapping==='standard'?t('Gamepad connected'):t('Non-standard layout'))+' #'+(p.index+1)+' · X '+axes[0]+' Y '+axes[1]+' · '+(status||t('Press a button to test')));
   }
   const items=Array.from($(mode==='pause'?'overlay':'menu').querySelectorAll('select,input,button')).filter(b=>b.getClientRects().length&&!b.disabled);
   let i=items.indexOf(document.activeElement);
   if(mode==='pause'&&$('resume').hidden===false&&(tap('Menu')||tap('B')))$('resume').click();
   else if(mode==='pause'&&tap('Y'))$('openPhoto').click();
   else if(mode==='menu'&&tap('Menu'))$('start').click();
   else if(items.length){
    if(i<0)i=0;
    const current=items[i];
    if(move&&(dir==='up'||dir==='down'))items[(i+(dir==='up'?-1:1)+items.length)%items.length].focus();
    else if(current.tagName==='SELECT'&&(move||tap('A'))){
     current.selectedIndex=(current.selectedIndex+(dir==='left'?-1:1)+current.length)%current.length;
     current.dispatchEvent(new Event('change'));
    }else if(tap('A'))current.click();
    else if(!items.includes(document.activeElement))current.focus();
   }
  }
  prev=held;
 }
 requestAnimationFrame(poll);
 return ()=>active||read(null);
}
