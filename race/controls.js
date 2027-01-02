import {t} from './language.js';
const buttons=['A','B','X','Y','LB','RB','L2','R2','View','Menu','L3','R3','↑','↓','←','→'];
const axis=n=>Math.abs(n)>.18?Math.sign(n)*Math.min(1,(Math.abs(n)-.18)/.82):0;
const name=i=>buttons[i]||t('Button ')+i;
const reserved=i=>i===4||i===5;
export function read(pad,extra=-1,steering=null){
 if(reserved(extra))extra=-1;
 const held=new Set();
 pad?.buttons.forEach((b,i)=>{if(b.pressed||b.value>.17)held.add(name(i))});
 const raw=pad?.axes[steering?.index??0]||0;
 const x=axis(steering?(raw-steering.center)*steering.scale:raw);
 const y=steering?.index===1?0:axis(pad?.axes[1]||0);
 // A custom binding takes precedence over that button's normal race
 // action. Menu navigation and the photo controls still read the raw pad.
 const down=b=>held.has(b)&&b!==name(extra);
 const digital=down('←')?-1:down('→')?1:0;
 const steer=digital||x;
 return {held,x,y,steer,digital,pedal:down('Y')||down('R2')||down('↑'),brake:down('L2')||down('B')||down('↓'),sprint:held.has('A')||held.has(name(extra))};
}

export function controller($,screen,disconnect){
 let previous=[],prev=new Set(),active=null,previousDir='',next=0;
 let binding=false,extra=-1;
 const key='roubaix-sprint-button';
 try{const saved=localStorage.getItem(key);if(saved!==null)extra=Number(saved)}catch{}
 if(reserved(extra))extra=-1;
 const steerKey='roubaix-steering';
 let mapping=null,calibration=null,steeringPad=null;
 try{mapping=JSON.parse(localStorage.getItem(steerKey))}catch{}
 const device=p=>p.id||'pad-'+p.index;
 const mapped=p=>mapping?.device===device(p)&&Number.isFinite(p.axes[mapping.index])?mapping:null;
 function saveSteering(value){
  mapping=value;
  try{localStorage.setItem(steerKey,JSON.stringify(value))}catch{}
 }
 const label=()=>{$('sprintPad').textContent='A'+(extra>=0?' / '+name(extra):'')};
 label();
 function bind(on){
  if(on)calibrate(false);
  binding=on;
  const el=$('bindSprint');if(el)el.textContent=on?t('Cancel'):t('Bind sprint');
 }
 function calibrate(on){
  if(on)bind(false);
  calibration=on?{baseline:new Map()}:null;
  const el=$('bindSteer');if(el)el.textContent=on?t('Cancel'):t('Calibrate steering');
 }
 const steerBtn=$('bindSteer');if(steerBtn)steerBtn.onclick=()=>calibrate(!calibration);
 const sprintBtn=$('bindSprint');if(sprintBtn)sprintBtn.onclick=()=>bind(!binding);
 let blockedUntil=0;
 const set=(id,msg)=>{if($(id).textContent!==msg)$(id).textContent=msg};
 function poll(time){
  requestAnimationFrame(poll);
  let pads=[];
  try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false)}catch{}
  const inputs=pads.map(p=>({p,...read(p,extra,mapped(p))}));
  const last=inputs.find(o=>o.p.index===active?.p.index);
  const lostStick=steeringPad!=null&&!inputs.some(o=>o.p.index===steeringPad);
  if(active&&(!last||lostStick)&&screen()==='race')disconnect();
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
  const mode=screen();
  const buttonPad=inputs.find(pressed);
  const motion=inputs.find(moved);
  // Steam Input can expose a stick and the buttons as separate gamepads.
  // Keep the stick when a button is pressed, and keep held pedals while steering.
  const nextPad=mode==='race'?(buttonPad||(last?.held.size?last:motion)||last||inputs[0]):
   motion||buttonPad||last||inputs[0];
  const stick=inputs.find(o=>mapped(o.p))||
   inputs.find(o=>Math.abs(o.x)>=.25&&(!before(o)||Math.abs(before(o).x)<.25||o.x*before(o).x<0))||
   inputs.find(o=>o.p.index===steeringPad)||nextPad;
  steeringPad=stick?.p.index;
  if(mode==='race'&&nextPad&&stick&&!nextPad.digital){
   nextPad.steer=stick.x;
  }
  if(mode!=='pause'&&calibration)calibrate(false);
  if(nextPad?.p.index!==active?.p.index){
   prev=nextPad&&before(nextPad)?.held||new Set();
   previousDir='';
  }
  const previousInputs=previous;
  previous=inputs;
  active=nextPad;
  if(mode!=='pause'&&binding)bind(false);
  if(!active){
   if(mode==='pause')set('padStatus',t('No gamepad detected · Press a face button or check your Steam Input layout.'));
   prev=new Set();previousDir='';return;
  }
  const {held,x,y,p}=active;
  const tap=b=>held.has(b)&&!prev.has(b);
  if(calibration){
   const state=calibration;
   if(tap('B')||tap('Menu')||tap('X')){
    if(tap('X'))saveSteering(null);
    calibrate(false);
   }else{
    // Ignore axes already held when calibration began (including triggers).
    for(const {p:pad} of inputs){
     if(!state.baseline.has(pad.index))state.baseline.set(pad.index,Array.from(pad.axes));
     const base=state.baseline.get(pad.index);
     pad.axes.forEach((v,index)=>{
      const center=base[index],delta=v-center;
      if(Math.abs(center)<=.25&&Math.abs(delta)>(state.best||.45)){
       state.best=Math.abs(delta);
       state.choice={device:device(pad),index,center,scale:1/delta};
      }
     });
    }
    const choice=state.choice;
    const source=choice&&inputs.find(o=>device(o.p)===choice.device);
    set('padStatus',choice?t('Release the stick to save'):t('Move the left stick fully right, then release · X resets · B cancels'));
    if(source&&Math.abs(source.p.axes[choice.index]-choice.center)<.14){
     saveSteering(choice);calibrate(false);$('resume').focus();
    }
   }
   prev=held;previousDir='';return;
  }
  if(binding){
   if(time>=blockedUntil)set('padStatus',t('Press the sprint button now · A resets · Menu cancels'));
   const i=p.buttons.findIndex((b,j)=>tap(name(j)));
   if(i>=0){
    if(i!==9){
     if(reserved(i)){
      blockedUntil=time+1600;
      set('padStatus',t('LB and RB are reserved. Choose another sprint button.'));
      prev=held;return;
     }
     extra=i===0?-1:i;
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
   // Check discrete race actions across all connected pads so a trigger bounce
   // or separate virtual device on Steam Deck can never swallow an RB/LB tap.
   const anyTap=b=>inputs.some(o=>{
    const old=previousInputs.find(prevO=>prevO.p.index===o.p.index);
    return o.held.has(b)&&!old?.held.has(b);
   });
   const action=b=>anyTap(b)&&b!==name(extra);
   if(action('LB'))$('order').click();
   if(action('RB'))$('gel').click();
   if(anyTap('Menu'))$('pause').click();
   else if(action('View'))$('camera').dispatchEvent(new Event('peloton'));
   else if(action('X'))$('camera').click();
  }else if(mode==='replay'){
   if(tap('A')||tap('B')||tap('Menu'))$('endReplay').click();
  }else if(mode==='help'){
   if(tap('A')||tap('B')||tap('Menu'))$('backHelp').click();
  }else if(mode==='stats'){
   if(tap('B')||tap('Menu'))$('backStats').click();
   else if(move){
    const nextBtn=document.activeElement===$('copyStats')?$('backStats'):$('copyStats');
    nextBtn?.focus();
   }else if(tap('A')){
    (document.activeElement===$('copyStats')?$('copyStats'):$('backStats')).click();
   }
  }else if(mode==='photo'){
   if(tap('B')||tap('Menu'))$('closePhoto').click();
   else if(tap('Y'))$('aerial').click();
   else if(tap('View'))$('peloton').click();
   else if(tap('X'))$('zoom').click();
   else if(tap('A'))$('savePhoto').click();
   else if(tap('RB')||move&&dir==='right')$('angle').click();
   else if(tap('LB')||move&&dir==='left')$('angle').dispatchEvent(new Event('reverse'));
  }else{
   if(mode==='pause'){
    const status=[...held,x?t('Stick ')+(x<0?'←':'→'):'',y?t('Stick ')+(y<0?'↑':'↓'):''].filter(Boolean).join(' + ');
    const axes=[0,1].map(i=>p.axes[i]==null?'–':Math.round(p.axes[i]*100)+'%');
    set('padStatus',(p.mapping==='standard'?t('Gamepad connected'):t('Non-standard layout'))+' #'+(p.index+1)+' · X '+axes[0]+' Y '+axes[1]+' · '+t('Steering')+' '+Math.round(stick.x*100)+'% · '+(status||t('Press a button to test')));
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
