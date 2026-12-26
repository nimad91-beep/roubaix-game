import * as T from 'three';
export function rng(seed){
 let x=seed|0;
 return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);
}
const rand=rng(141);
function paint(w,h,draw,grain=0){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d',{willReadFrequently:true});draw(g,w,h);
 if(grain){
  const img=g.getImageData(0,0,w,h),p=img.data;
  for(let i=0;i<p.length;i+=4){
   const d=(rand()+rand()-1)*grain;
   for(let j=0;j<3;j++)p[i+j]+=d;
  }
  g.putImageData(img,0,0);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
const rect=(g,c,...args)=>{g.fillStyle=c;g.fillRect(...args)};
export function art(){
 const road=paint(512,512,g=>{
  rect(g,'#787777',0,0,512,512);
  for(let i=0;i<800;i++)rect(g,'#37393909',rand()*512,rand()*512,rand()*18,rand()*85);
  for(let x of [51,453])rect(g,'#eeeada',x,0,6,512);
  rect(g,'#f8f6df',252,0,8,194);
 },50);
 const pave=paint(1024,1024,g=>{
  rect(g,'#4b4539',0,0,1024,1024);
  for(let j=0;j<26;j++){
   let x=-rand()*53;
   while(x<1024){
    let w=38+rand()*39,h=39-rand()*6,y=j*1024/26+rand()*4;
    g.save();g.translate(x+w/2,y+h/2);g.rotate((rand()-.5)*.16);
    const v=36+rand()*32;
    const gradient=g.createLinearGradient(0,-h/2,0,h/2);
    for(const [t,l] of [[0,v+16],[.14,v],[.8,v-3],[1,v-24]])gradient.addColorStop(t,'hsl('+(26+rand()*22)+' 9% '+l+'%)');
    g.fillStyle=gradient;g.shadowColor='#252119';g.shadowBlur=0;g.shadowOffsetY=3;
    g.beginPath();g.roundRect(-w/2,-h/2,w-2,h,4+rand()*8);g.fill();g.restore();x+=w;
   }
  }
  for(let x of [65,850,457])for(let i=0;i<7000;i++)rect(g,'#65593448',x+rand()*119,rand()*1024,rand()*5,rand()*10);
 },62);
 const turf=paint(512,512,g=>{
  rect(g,'#b3b58a',0,0,512,512);
  for(let i=0;i<35000;i++)rect(g,rand()<.5?'#373e1e43':'#f9fac53a',rand()*512,rand()*512,2,rand()*18);
 },46);
 const concrete=paint(512,512,g=>{
  rect(g,'#cabbaa',0,0,512,512);rect(g,'#75ceef',0,0,36,512);
  for(const [x,c] of [[54,'#262522'],[119,'#b63226'],[370,'#487abd']])rect(g,c,x,0,3,512);
  rect(g,'#0002',0,0,512,2);
 },22);
 const tree=paint(768,1024,g=>{
  function branch(x,y,a,l,d){
   const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;
   g.strokeStyle=d>4?'#41392b':'#504431';g.lineWidth=.7+d**2*.52;
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
   if(d>0){
    for(let i of [-1,0,1])branch(X,Y,a*.84+i*(.29+rand()*.54),l*(.61+rand()*.18),d-1);
   }else{
    for(let n=0;n<18;n++){
     g.fillStyle='hsl('+(72+rand()*24)+' 39% '+(12+rand()*24+X*.016-Y*.011)+'%)';
     g.beginPath();g.ellipse(X+rand()*55-26,Y+rand()*52-33,2+rand()*8,2+rand()*6,rand()*3,0,7);g.fill();
    }
   }
  }
  g.translate(384,1024);g.scale(.65,.84);branch(0,0,0,270,7);
 },21);
 const crowd=paint(1024,256,g=>{
  for(let j=0;j<3;j++)for(let x=rand()*24;x<1024;x+=44+rand()*18){
   const y=44+rand()*25+j*15,skin=['#bf8661','#f5c29b','#96634b'][Math.floor(rand()*3)];
   const shirt=['#22262d','#302f2b','#294361','#c11c24','#ece9df','#e5bc23','#101928'][Math.floor(rand()*7)];
   rect(g,'#202331',x-19,y+70,16,130);rect(g,'#2e3442',x+4,y+70,15,130);
   g.fillStyle=shirt;g.beginPath();g.roundRect(x-24,y+12,48,90,13);g.fill();
   g.fillStyle=skin;g.beginPath();g.ellipse(x,y,13,17,0,0,7);g.fill();
   rect(g,'#261e19',x-13,y-12,26,6);if(rand()<.4)rect(g,'#242329',x-11,y-3,22,5);
   else {rect(g,'#442e23',x-7,y,3,2);rect(g,'#442e23',x+5,y,3,2)}
   rect(g,'#784637',x-4,y+9,8,2);
   if(rand()<.4)rect(g,shirt,x-14,y-19,32,12);
   for(let s of [-1,1]){
    const h=rand()<.18?-35:65;
    g.strokeStyle=shirt;g.lineWidth=13;g.beginPath();g.moveTo(x+s*18,y+24);g.lineTo(x+s*29,y+h);g.stroke();
    rect(g,skin,x+s*29-5,y+h-5,10,13);
    if(h<0&&s===1)rect(g,'#111',x+22,y+h-11,13,16);
    rect(g,'#ffffff25',x-17,y+20,7,60);
   }
  }
 },33);
 const house=paint(512,512,g=>{
  rect(g,'#914d3e',0,0,512,512);
  for(let j=0;j<64;j++)for(let i=-1;i<26;i++)rect(g,rand()<.5?'#49251a48':'#f9db9930',i*21+j%2*10,j*8,20,7);
  for(let j of [65,281])for(let x of [49,213,377]){
   const h=x===213&&j===281?240:139;
   rect(g,'#ede5d3',x-7,j-8,105,h+16);rect(g,'#303b42',x,j,90,h);
   rect(g,'#dcd6c8',x+43,j,4,h);rect(g,'#dcd6c8',x,j+39,90,5);rect(g,'#fdfcf7',x-12,j+h,114,10);
  }
 },23);
 const shadow=paint(128,128,g=>{
  const a=g.createRadialGradient(64,64,2,64,64,64);a.addColorStop(0,'#18120ddd');a.addColorStop(1,'#18120d00');rect(g,a,0,0,128,128);
 });
 const sky=paint(1024,512,(g,w,h)=>{
  const a=g.createLinearGradient(0,0,0,290);a.addColorStop(0,'#447baa');a.addColorStop(.64,'#94bbd2');a.addColorStop(.92,'#f3eee1');a.addColorStop(1,'#d8dbcc');rect(g,a,0,0,w,h);
  g.filter='none';
  for(let i=0;i<95;i++){
   let x=rand()*w,y=100+rand()*151;
   for(let j=0;j<11;j++){g.fillStyle='#fffcf334';g.beginPath();g.ellipse(x+rand()*81,y+rand()*14,8+rand()*30,3+rand()*11,0,0,7);g.fill()}
  }
 });
 return {road,pave,turf,tree,crowd,house,concrete,shadow,sky};
}
export function label(text,bg='#123c72',fg='#ffffff'){
 return paint(1024,128,g=>{
  rect(g,bg,0,0,1024,128);g.textAlign='center';g.fillStyle=fg;g.font='900 72px sans-serif';g.fillText(text,512,90,974);
 });
}
