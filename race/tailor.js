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
// Lay out the front and back from the same cutting pattern at both LODs.
// The UV seam is the front zip. The rider's back is centred at x=384.
export function printKit(g,r,ronde,detail){
 function rect(color,...p){g.fillStyle=color;g.fillRect(...p)}
 function print(text,size,x,y,w,color){
  g.fillStyle=color;g.font='italic 900 '+size+'px Arial';g.textAlign='center';g.fillText(text,x,y,w);
 }
 const champ=r.bib===1,name=r.team.name,trim=r.team.accent;
 const trek=name.startsWith('Lidl'),blue=trek&&!ronde&&r.bib===21;
 const base=champ?'#faf8f3':blue?'#1460a7':r.team.color;
 const yellow=name.startsWith('Visma'),denim=name.startsWith('Alpecin')&&!champ;
 const dye=new T.Color(base);
 const ink=.2126*dye.r+.7152*dye.g+.0722*dye.b>.43?'#171822':'#fff';
 const [title,...secondary]=name.toUpperCase().split('–');
 const partner=secondary.join(' ');
 rect(base,0,0,768,512);
 if(trek||denim){
  rect(trek?'#182743':'#154176',0,89,768,115);
  rect(trek?trim:'#db3437',0,94,768,76);
  if(denim){
   rect('#84182b',0,102,768,61);
   if(detail)for(let y=0;y<420;y+=4)rect('#efebe829',0,y,768,1);
  }
 }else if(champ){
  ['#1986c9','#de2426','#151516','#ffcc15','#1e9d52'].forEach((col,i)=>rect(col,0,169+i*16,768,16));
 }else if(yellow){
  for(const x of [0,384,768]){
   g.save();g.translate(x,0);
   g.beginPath();g.moveTo(-160,0);g.lineTo(160,0);g.lineTo(0,51);g.closePath();g.fillStyle=trim;g.fill();g.restore();
   for(let j=0;j<12;j++)rect(trim,x-144+j*24,190,17,7);
  }
 }else{
  const fade=g.createLinearGradient(0,0,0,425);
  fade.addColorStop(0,trim);fade.addColorStop(.21,base);fade.addColorStop(.47,base);fade.addColorStop(1,trim);
  rect(fade,0,0,768,424);
  rect(trim,0,184,768,13);rect(ink,0,202,768,4);
 }
 for(const x of [192,576]){
  rect(trim,x-35,0,70,512);rect('#10141b',x-11,0,22,512);
  if(detail){
   g.save();g.translate(x,220);g.rotate(-Math.PI/2);
   print(title,23,0,8,194,'#fff');g.restore();
  }
 }
 for(const x of [0,384,768]){
  if(detail){
   for(const k of [-1,1]){
    print('///',22,x+99*k,78,43,ink);
    rect(ink,x+99*k-18,83,36,2);
   }
   print(partner||'PRO CYCLING',20,x,denim||trek?193:163,175,denim||trek?'#fff':ink);
   print('R A C I N G',13,x,66,100,ink);
  }
  print(title,55,x,151-(denim||trek?0:16),x===384?257:222,trek?'#153158':ink);
 }
 rect('#121622',0,423,768,89);
 if(detail){
  rect('#15152440',217,241,334,156);
  const lip=g.createLinearGradient(0,232,0,250);
  lip.addColorStop(0,'#00000000');lip.addColorStop(.53,'#0a14209a');lip.addColorStop(.62,'#ffffff90');lip.addColorStop(1,'#ffffff00');
  rect(lip,215,232,338,18);
  for(const x of [225,330,438,542])rect('#ffffff60',x,239,2,160);
 }
 for(const sign of [-1,1]){
  g.save();g.translate(384+sign*79,320);
  g.rotate(sign*(.051+.047*Math.sin(r.bib*7+sign)));
  rect('#10141b80',-70,-62,144,133);
  rect('#faf9ee',-70,-65,140,130);
  rect(ronde?'#e7bb25':'#134575',-70,-65,140,27);
  if(detail)print(r.italy?'SANREMO':ronde?'RONDE':'ROUBAIX',19,0,-44,110,ronde?'#221a0c':'#fff');
  g.font='900 96px Arial';g.textAlign='center';g.fillStyle='#10141d';g.fillText(r.bib,0,48,125);
  if(detail){
   const paper=g.createLinearGradient(-70,0,70,40);
   for(let i=0;i<17;i++)paper.addColorStop(i/16,i%2?'#ffffff07':'rgba(42,32,28,'+(.085+.08*Math.sin(i*12+r.bib))+')');
   rect(paper,-70,-65,140,130);
   for(const x of [-60,60])for(const y of [-56,56]){
    rect('#231d25',x-6,y-2,12,5);rect('#d7dce0',x-4,y-2,8,2);
   }
  }
  g.restore();
 }
}
export function jersey(r,ronde,scale=.5){
 const c=document.createElement('canvas');c.width=768*scale;c.height=512*scale;
 const g=c.getContext('2d');g.scale(scale,scale);
 function rect(color,...p){g.fillStyle=color;g.fillRect(...p)}
 printKit(g,r,ronde,true);
 for(const x of [0,768]){
  rect('#0c0d1770',x-4,38,8,389);
  for(let y=47;y<420;y+=5)rect('#f4f4f477',x-2,y,4,2);
 }
 const grad=g.createLinearGradient(0,0,768,0);
 for(let i=0;i<=80;i++)grad.addColorStop(i/80,'rgba(16,21,30,'+(.055+.05*Math.sin(i*1.67))+')');
 rect(grad,0,0,768,512);
 for(let i=0;i<512;i+=4)rect('#131a2912',0,i,768,1);
 // Raglan panels wrap the shoulder blades. Keep the centre clear for
 // sponsor type and the two race numbers, even on smaller atlas copies.
 for(const side of [-1,1]){
  g.save();g.translate(384,0);g.scale(side,1);
  function seam(dx){
   g.beginPath();g.moveTo(68+dx,0);
   g.bezierCurveTo(87+dx,52,153+dx,63,160+dx,143);
   g.bezierCurveTo(166+dx,200,146+dx,219,165+dx,290);
  }
  seam(0);g.lineTo(191,308);g.lineTo(191,0);g.closePath();
  const panel=g.createLinearGradient(98,0,178,0);
  panel.addColorStop(0,'#00001210');panel.addColorStop(1,'#00001266');
  g.fillStyle=panel;g.fill();
  seam(0);g.lineWidth=5;g.strokeStyle='#10152387';g.stroke();
  seam(-3);g.lineWidth=2;g.strokeStyle=r.team.accent;g.stroke();
  seam(4);g.setLineDash([3,3]);g.lineWidth=1.5;g.strokeStyle='#ffffff91';g.stroke();
  g.restore();
 }
 // Folded pocket openings cast a narrow shadow under the elastic.
 for(const x of [225,330,438]){
  g.beginPath();g.moveTo(x,239);g.quadraticCurveTo(x+52,243+(x===330?9:3),x+104,239);
  g.lineWidth=6;g.strokeStyle='#0a0c1a70';g.stroke();
  g.lineWidth=2;g.strokeStyle='#ffffff94';g.stroke();
 }
 g.lineWidth=1;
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

export function bibShorts(r,scale=1){
 const canvas=document.createElement('canvas');canvas.width=768*scale;canvas.height=256*scale;
 const g=canvas.getContext('2d');g.scale(scale,scale);
 g.fillStyle='#191d29';g.fillRect(0,0,768,256);
 const mid=g.createLinearGradient(0,0,0,256);
 mid.addColorStop(0,'#1c1e28');mid.addColorStop(.58,'#303342');mid.addColorStop(1,'#111420');
 g.fillStyle=mid;g.fillRect(208,0,352,256);
 for(const side of [-1,1]){
  g.save();g.translate(384,0);g.scale(side,1);
  g.beginPath();g.moveTo(107,0);g.bezierCurveTo(115,106,65,123,76,256);
  g.lineTo(198,256);g.lineTo(198,0);g.closePath();
  const panel=g.createLinearGradient(78,0,190,0);
  panel.addColorStop(0,'#131622');panel.addColorStop(.64,'#262b39');panel.addColorStop(1,'#11141d');
  g.fillStyle=panel;g.fill();g.strokeStyle='#666975';g.lineWidth=2;g.stroke();
  g.setLineDash([2,3]);g.translate(4,0);g.lineWidth=1;g.stroke();g.restore();
 }
 for(const x of [233,502]){
  g.fillStyle=r.team.accent;g.fillRect(x,55,33,5);
  g.fillStyle='#d5dadf';g.fillRect(x,63,33,2);
 }
 g.fillStyle='#f6f1e7';g.textAlign='center';g.font='italic 900 29px Arial';
 g.fillText(r.team.name.split('–').at(-1).toUpperCase(),384,99,154);
 g.fillStyle=r.team.accent;g.fillRect(347,107,74,3);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
