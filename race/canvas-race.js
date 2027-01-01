import {PerspectiveCamera,Vector3} from 'three';
import {compatibilityScale} from './compatibility.js';
import {conditions} from './weather.js';

// Project the simulation's metres and lanes directly. Three's camera here
// only supplies matrix arithmetic, all drawing uses the browser's 2D API.
export function canvasRace(canvas,labels){
 const g=canvas.getContext('2d',{alpha:false});
 if(!g)throw Error('Canvas 2D unavailable');
 const camera=new PerspectiveCamera(55,1,.1,250);
 const panel=document.getElementById('performance');
 let frames=0,since=performance.now();
 function oval(x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill();
 }
 function bike(r,me,x,y,size,side){
  const jersey=r.team.color,trim=r.team.accent||'#fff',ink='#172332';
  g.save();g.translate(x,y);g.scale(size,size);
  g.lineCap='round';g.lineJoin='round';
  function stroke(color,width,...points){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();
   for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
   g.stroke();
  }
  oval(0,0,.37+.6*Math.abs(side),.105,'#11212b55');
  if(me){
   stroke('#173044',.09,-.25,.18,0,.29,.25,.18);
   stroke('#ffdb48',.055,-.25,.18,0,.29,.25,.18);
  }
  for(const sign of [-1,1]){
   const hub=sign*side*.51;
   oval(hub,-.34,.04+.3*Math.abs(side),.345,ink);
   oval(hub,-.34,.012+.29*Math.abs(side),.30,'#89969b');
   stroke(ink,.04,hub,-.34,hub*.7,-.82,0,-.34,hub,-.34);
  }
  for(const sign of [-1,1]){
   const foot=-.36+sign*.16*Math.cos(r.crank||0),k=sign*.135;
   stroke('#c98f71',.088,k+.16*side,-.61,k,foot);
   stroke('#edf2f2',.07,k,foot,k+.065,foot);
   stroke(ink,.15,k*.6,-.88,k+.16*side,-.61);
   stroke('#d49c7a',.074,k*1.65+.21*side,-1.12,k*1.7+.47*side,-.86);
   stroke(jersey,.115,.22*side,-1.21,k*1.65+.21*side,-1.12);
  }
  oval(0,-.89,.198,.125,ink);
  stroke(jersey,.37,0,-1.02,side*.23,-1.2);
  stroke(trim,.05,-.16+side*.12,-1.08,.16+side*.12,-1.08);
  g.fillStyle='#fff';g.fillRect(-.105,-1.055,.21,.115);
  if(size>46){
   g.textAlign='center';g.fillStyle=ink;g.font='bold .093px sans-serif';g.fillText(r.bib,0,-.964);
  }
  const head=side*.31;
  oval(head,-1.365,.116,.14,ink);
  oval(head,-1.41,.138,.108,me?'#ffdb48':trim);
  stroke(ink,.021,head,-1.50,head,-1.37);
  g.restore();
 }
 function render(race,view){
  const scale=compatibilityScale(innerWidth,innerHeight,race.resolution);
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const {player:p,course:c}=race,photo=typeof view==='object',wide=view===3||view.peloton;
  const angle=photo?view.angle:view===4?Math.PI:view===6?1.12:0;
  const radius=wide?26*(view.radius||1):photo?view.radius:view===2?10:view===1?.35:view===5?13:5.8;
  const eye=wide?19:photo?view.eye:view===2?7:view===1?1.57:view===5?5:2.55;
  const side=Math.sin(angle),forward=Math.cos(angle);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  camera.position.set(p.lane+side*radius,eye,forward*radius);
  camera.lookAt(p.lane,photo||view===4?.85:0,photo||view===4?0:-7);
  camera.updateMatrixWorld();
  const at=(x,lane,z)=>({pos:new Vector3(lane,z,p.x-x)});
  const point=(x,lane,z=0)=>{
   const v=at(x,lane,z).pos.project(camera);
   return [(1+v.x)*w/2,(1-v.y)*h/2,v.z];
  };
  const weather=conditions(race.weather,race.time);
  const sky=g.createLinearGradient(0,0,0,h*.4);
  sky.addColorStop(0,weather.cloud>.6?'#617585':'#68b8e3');
  sky.addColorStop(1,race.weather==='dusk'?'#ffbf81':'#f9f4dc');
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  const horizon=Math.max(0,point(p.x+forward*10000,p.lane-side*10000)[1]);
  for(let i=0;i<2;i++){
   g.fillStyle=i?'#77956c':'#94ad9b';g.beginPath();g.moveTo(0,h);
   for(let x=0;x<=w+10;x+=10)g.lineTo(x,horizon-h*(.065-i*.034)*(1+.45*Math.sin(x*.019+i)+.35*Math.cos(x*.041)));
   g.lineTo(w,h);g.fill();
  }
  g.fillStyle='#9eae61';g.fillRect(0,horizon,w,h);
  // Clip ground strips at the camera plane before perspective division.
  function strip(a,b,left,right,color){
   const corners=[[a,left],[b,left],[b,right],[a,right]];
   const depth=([x,l])=>-at(x,l,0).pos.applyMatrix4(camera.matrixWorldInverse).z-.12;
   g.beginPath();
   for(let i=0;i<4;i++){
    const u=corners[i],v=corners[(i+1)%4],du=depth(u),dv=depth(v);
    if(du>=0){const [x,y]=point(...u);g.lineTo(x,y)}
    if((du>=0)!==(dv>=0)){
     const t=du/(du-dv),[x,y]=point(u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1]));
     g.lineTo(x,y);
    }
   }
   g.fillStyle=color;g.fill();
  }
  strip(p.x-128,p.x+128,-1.5,1.5,'#737b7f');
  const objects=[];
  for(let i=Math.floor(p.x/4)-32;i<=Math.floor(p.x/4)+32;i++){
   const a=i*4,m=c.metres(a),half=c.event.width(m)/2,stones=c.event.sector(m)?.stars;
   strip(a,a+4.02,-half-.3,half+.3,'#d7c6a3');
   strip(a,a+4.02,-half,half,stones?i%2?'#988b7e':'#928478':weather.wet>.4?'#52616a':i%2?'#747c80':'#71787c');
   if(!stones)strip(a,a+2,-.045,.045,'#faf1d4');
   else for(let j=0;j<8;j++)strip(a+j*.5,a+j*.5+.036,-half,half,'#635956');
   if(i%3===0)for(const sign of [-1,1])objects.push({x:a,lane:sign*(half+2+Math.sin(i)),tree:true});
  }
  if(Math.abs(c.goal-p.x)<120){
   const half=c.event.width(c.end)/2;
   strip(c.goal-.25,c.goal+.25,-half,half,'white');
   strip(c.goal-.045,c.goal+.045,-half,half,'#151921');
  }
  for(const r of race.pack){
   if(view===1&&r===p)continue;
   if(!photo&&!wide&&angle===0&&r.x<p.x-1.6)continue;
   objects.push(r);
  }
  const visible=[];
  for(const r of objects){
   const [x,y,d]=point(r.x,r.lane);
   if(d<0||d>=1)continue;
   const size=y-point(r.x,r.lane,1)[1];
   if(!(size>0&&size<h*.8)||x< -size*2||x>w+size*2||y<0||y>h+size*(r.tree?4:1.55))continue;
   visible.push({r,x,y,d,size});
  }
  visible.sort((a,b)=>b.d-a.d);
  for(const {r,x,y,size:s} of visible){
   if(r.tree){
    g.fillStyle='#645341';g.fillRect(x-s*.1,y-3*s,.2*s,3*s);
    oval(x,y-3.3*s,1.35*s,2.4*s,'#305e49');
    oval(x-.35*s,y-3.9*s,.95*s,1.76*s,'#578348');
   }else bike(r,r===p,x,y,s,side);
  }
  if(!photo&&!p.done)labels?.({...race,pack:visible.filter(o=>!o.r.tree).map(o=>o.r)},camera,at);
  if(race.graphics?.monitor!=='off'){
   frames++;
   const now=performance.now();
   if(now-since>=600){
    panel.textContent=Math.round(1000*frames/(now-since))+' FPS · Canvas 2D · '+w+' × '+h;
    frames=0;since=now;
   }
  }
 }
 render.canvas2d=true;
 return render;
}
