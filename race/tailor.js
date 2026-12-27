import * as T from 'three';

// Rings describe an elliptical section normal to a limb's long axis.
// Each row holds axial position, half-width, depth, and fore/aft offset.
export function form(rings,n=16){
 const g=new T.BufferGeometry(),positions=[],uv=[],faces=[];
 for(let j=0;j<rings.length;j++){
  const [y,w,d,z=0]=rings[j];
  for(let i=0;i<=n;i++){
   const a=(i/n-.5)*Math.PI*2;
   positions.push(-w*Math.sin(a),y,z-d*Math.cos(a));
   uv.push(i/n,(y-rings[0][0])/(rings.at(-1)[0]-rings[0][0]));
   if(j&&i){
    const t=j*(n+1)+i;
    faces.push(t-n-2,t-n-1,t,t-n-2,t,t-1);
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();
 return g;
}
export function jersey(r,ronde){
 const c=document.createElement('canvas');c.width=384;c.height=256;
 const g=c.getContext('2d');g.scale(.5,.5);
 function rect(color,...p){g.fillStyle=color;g.fillRect(...p)}
 function print(text,size,x,y,w,color){
  g.fillStyle=color;g.font='italic 1000 '+size+'px Arial';g.textAlign='center';g.fillText(text,x,y,w);
 }
 const champ=r.bib===1,base=champ?'#faf8f3':r.team.color,trim=r.team.accent;
 const ink=new T.Color(base).getHSL({}).l>.68?'#171822':'#fff';
 rect(base,0,0,768,512);
 for(const x of [133,558]){
  rect(trim,x,0,78,512);rect('#10141b',x+31,0,18,512);
 }
 if(champ)['#1986c9','#de2426','#151516','#ffcc15','#1e9d52'].forEach((col,i)=>rect(col,0,166+i*19,768,19));
 else{
  rect(trim,0,180,768,19);rect(ink,0,204,768,4);
 }
 for(const x of [0,768]){
  rect('#151c2660',x-3,24,6,400);
  print(r.team.name.split('–')[0].toUpperCase(),45,x,116,216,ink);
  print(r.team.name.split('–').slice(1).join(' ').toUpperCase(),21,x,145,176,ink);
  print('PRO CYCLING',17,x,235,152,ink);
  for(const k of [-1,1])rect(ink,x+k*84-17,66,34,8);
 }
 rect('#121622',0,424,768,88);
 rect('#15152440',217,241,334,156);
 for(const x of [225,330,438,542])rect('#ffffff60',x,239,2,160);
 for(const x of [239,390]){
  rect('#faf9ee',x,257,137,123);rect('#134575',x,257,137,26);
  print(ronde?'RONDE':'ROUBAIX',19,x+68,277,125,'white');
  print(r.bib,87,x+68,365,128,'#111720');
 }
 print(r.team.name.split('–')[0].toUpperCase(),55,384,146,265,ink);
 print(r.team.name.split('–').slice(1).join(' ').toUpperCase(),21,384,172,226,ink);
 print('R A C I N G',15,384,80,170,ink);
 const grad=g.createLinearGradient(0,0,768,0);
 for(let i=0;i<=80;i++)grad.addColorStop(i/80,'rgba(16,21,30,'+(.055+.05*Math.sin(i*1.67))+')');
 rect(grad,0,0,768,512);
 for(let i=0;i<512;i+=4)rect('#131a2912',0,i,768,1);
 // Shallow sewn folds from the side panels and spray from the back wheel.
 for(let i=0;i<22;i++){
  const side=i%2?1:-1,x=384+side*167,y=121+i*13;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-side*42,y+13,x-side*(54+35*Math.cos(i)),y-6);
  g.lineTo(x,y+7);g.fillStyle='#11131e26';g.fill();
  g.strokeStyle='#ffffff1a';g.stroke();
 }
 let seed=r.bib+1;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<880;i++){
  const w=.5+rand()**3*3;
  g.fillStyle=i%3?'#49362665':'#c3ac8d70';
  g.fillRect(384+(rand()-rand())*215,430-340*rand()**2,w,w*1.35);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

export function bibShorts(r){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=256;
 const g=canvas.getContext('2d');
 g.fillStyle='#191d29';g.fillRect(0,0,768,256);
 const mid=g.createLinearGradient(0,0,0,256);
 mid.addColorStop(0,'#1c1e28');mid.addColorStop(.58,'#303342');mid.addColorStop(1,'#111420');
 g.fillStyle=mid;g.fillRect(208,0,352,256);
 for(const side of [-1,1]){
  g.save();g.translate(384,0);g.scale(side,1);
  g.beginPath();g.moveTo(107,0);g.bezierCurveTo(115,106,65,123,76,256);
  g.lineTo(198,256);g.lineTo(198,0);g.closePath();
  g.fillStyle='#11151c';g.fill();g.strokeStyle='#525461';g.lineWidth=2;g.stroke();
  g.setLineDash([2,3]);g.translate(4,0);g.lineWidth=1;g.stroke();g.restore();
 }
 g.fillStyle='#f6f1e7';g.textAlign='center';g.font='italic 900 29px Arial';
 g.fillText(r.team.name.split('–').at(-1).toUpperCase(),384,99,154);
 g.fillStyle=r.team.accent;g.fillRect(347,107,74,3);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
