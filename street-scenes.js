import * as T from 'three';

const materials = new Map();
const geometries = {
  box: new T.BoxGeometry(1,1,1), rod: new T.CylinderGeometry(1,1,1,9),
  ball: new T.SphereGeometry(1,12,9), disc: new T.CircleGeometry(1,28)
};
const palette = {blue:0x365f8d, rail:0x7594a5, white:0xf1f0e5, ink:0x283e4d,
  wood:0xc7a787, stone:0xb6c8c7, glass:0xa6c2c5, shade:0x58737d, teal:0x507e83};
function material(color) {
  if (!materials.has(color)) materials.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
  return materials.get(color);
}
function part(g,geo,mat,x,y,z,sx,sy,sz) {
  const o=new T.Mesh(geo,typeof mat==='object'?mat:material(mat));
  o.position.set(x,y,z); o.scale.set(sx,sy,sz); g.add(o); return o;
}
const box=(g,x,y,z,w,h,d,c)=>part(g,geometries.box,c,x,y,z,w,h,d);
const ell=(g,x,y,z,w,h,d,c)=>part(g,geometries.ball,c,x,y,z,w,h,d);
const V=(x,y,z)=>new T.Vector3(x,y,z);
const up=V(0,1,0);
function connect(mesh,a,b,r) {
  const dir=b.clone().sub(a);
  mesh.position.copy(a).lerp(b,.5); mesh.scale.set(r,Math.max(.001,dir.length()),r);
  mesh.quaternion.setFromUnitVectors(up,dir.normalize());
}
function beam(g,a,b,r,c) {
  const mesh=part(g,geometries.rod,c,0,0,0,1,1,1);connect(mesh,V(...a),V(...b),r);return mesh;
}
function pedestal(g,x,z,w,d) {
  const shadow=part(g,geometries.disc,new T.MeshBasicMaterial({color:0x7393a3,transparent:true,opacity:.14,depthWrite:false}),x,.018,z,w, d,1);
  shadow.rotation.x=-Math.PI/2;
}
const printNames=['orchard','street','harbour'];
const textures=printNames.map(n=>{
  const t=new T.TextureLoader().load('assets/cart-route/print-'+n+'.svg');
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide});
});
const plane=new T.PlaneGeometry(1,1);
function print(g,x,y,z,w,h,k) { return part(g,plane,textures[k],x,y,z,w,h,1); }
function sign(g,x,y,z,w,h,text) {
  const canvas=document.createElement('canvas');canvas.width=600;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#365976';ctx.fillRect(0,0,600,128);
  ctx.strokeStyle='#cfddde';ctx.lineWidth=2;ctx.strokeRect(9,9,582,110);
  ctx.fillStyle='#fff9e8';ctx.font='52px "Microsoft YaHei", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,300,65);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  part(g,plane,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z,w,h,1);
}
function wornShutter(g,x,y,z,w,h) {
  box(g,x,y,z,w,h,.085,palette.teal);
  for(let j=0;j<8;j++)box(g,x,y-h*.39+j*h*.11,z+.06,w*.85,.021,.025,0x91b0ac);
}
function shop(g,isPickup) {
  const z=isPickup?-1.56:-2.15;
  box(g,0,1.52,z-.17,7.8,3.04,.30,0xe2e1d0);
  box(g,0,.16,z+.05,7.85,.30,.16,0x9aaeb0);
  for(let x=-3.75;x<=4;x+=1.88){
    box(g,x,1.52,z+.09,.16,3.06,.18,0xc1c8ba);
    box(g,x,.24,z+.1,.23,.43,.24,0xb2b9af);
    box(g,x,2.66,z+.1,.27,.095,.24,0xb2b9af);
  }
  box(g,0,2.97,z+.10,8.05,.15,.40,0xa7b9b5);
  box(g,0,3.09,z+.10,8.2,.07,.44,palette.rail);
  for(const x of [-2.76,2.78]){
    box(g,x,1.17,z+.012,1.45,2.25,.12,0x506a70);
    box(g,x,1.34,z+.104,1.28,1.6,.07,0xb8cbca);
    box(g,x,1.17,z+.16,.045,2.17,.04,palette.wood);
    for(const y of [.53,1.56,1.96])box(g,x,y,z+.16,1.33,.042,.05,palette.wood);
  }
  box(g,0,1.60,z+.035,3.34,1.53,.13,0x486677);
  box(g,0,1.62,z+.12,3.15,1.36,.055,isPickup?0x879f9a:0xbad1d0);
  box(g,0,.92,z+.22,3.55,.13,.46,palette.wood);
  sign(g,0,2.60,z+.25,2.0,.38,isPickup?'印 本 寄 售':'街 巷 选 画');
  if(isPickup){
    for(let i=0;i<6;i++){
      const x=-1.24+(i%3)*.53,y=1.26+Math.floor(i/3)*.42;
      box(g,x,y,z+.20,.48,.36,.13,0xb4aa91);box(g,x,y,z+.28,.15,.065,.012,palette.white);
    }
    wornShutter(g,1.18,1.6,z+.26,.52,1.34);
  } else {
    for(let j=0;j<3;j++) print(g,-.94+j*.9,1.60,z+.18,.62,.44,(j+1)%3);
    for(let j=0;j<6;j++)box(g,-1.25+j*.47,2.23,z+.38,.455,.13,.48,j%2?0xd4ddd5:palette.blue).rotation.x=.12;
  }
}
function bench(g,x,z) {
  box(g,x,.46,z,1.83,.09,.41,palette.wood);
  for(const dx of [-.68,.68])box(g,x+dx,.22,z,.085,.45,.34,palette.rail);
}
function pavilion(g) {
  const x=-2.15,z=-2.10;
  for(const dx of [-.73,.73])for(const dz of [-.72,.72])
    box(g,x+dx,1.96,z+dz,.075,3.92,.075,palette.rail);
  for(const y of [2.42,3.87]){
    box(g,x,y,z,1.59,.10,1.59,palette.white);
    for(const dz of [-.77,.77])box(g,x,y+.10,z+dz,1.62,.035,.045,palette.blue);
  }
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    const ring=part(g,new T.TorusGeometry(.46,.034,7,32),palette.blue,x+.757*Math.sin(a),3.13,z+.757*Math.cos(a),1,1,1);
    ring.rotation.y=a;
  }
  const roof=part(g,new T.ConeGeometry(1.24,.60,4),palette.blue,x,4.22,z,1,1,1);roof.rotation.y=Math.PI*.25;
  for(const xx of [-.9,2.95])for(const zz of [-2.97,-1.28])box(g,xx,1.27,zz,.055,2.54,.055,palette.rail);
  const awning=box(g,1.02,2.54,-2.12,3.96,.052,1.80,0xdeebe4);awning.rotation.x=-.06;
  for(let j=0;j<3;j++)print(g,-.32+j*.93,1.49,-2.46,.68,.48,j);
  beam(g,[-.9,1.91,-2.52],[2.95,1.91,-2.52],.025,palette.blue);
  bench(g,1.27,.79);
}
function shirtGeometry() {
  const pos=[],idx=[];const rings=[[.83,.185,.119],[1.04,.150,.117],[1.34,.205,.14],[1.43,.145,.095]];
  for(const [y,w,d] of rings) for(let i=0;i<10;i++){const a=i*Math.PI/5;pos.push(w*Math.cos(a),y,d*Math.sin(a));}
  for(let r=0;r<3;r++)for(let i=0;i<10;i++){const a=r*10+i,b=r*10+(i+1)%10;idx.push(a,b,b+10,a,b+10,a+10);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
}
const shirt=shirtGeometry();
function person(g,x,z,yaw,style) {
  const group=new T.Group();g.add(group);group.position.set(x,0,z);group.rotation.y=yaw;
  const c=style.coat,skin=style.skin||0xc9a58a,pants=style.pants||0x394b58;
  part(group,shirt,c,0,0,0,1,1,1);
  if(style.apron){box(group,0,1.08,.119,.27,.47,.018,style.apron);box(group,.013,.99,.134,.135,.097,.013,0x97b4b4);}
  box(group,0,1.43,0,.10,.13,.095,skin);
  const head=new T.Group();group.add(head);head.position.y=1.55;
  ell(head,0,0,0,.117,.143,.107,skin);ell(head,0,.056,-.020,.119,.105,.105,style.hair||palette.ink);
  ell(head,0,-.006,.102,.024,.029,.024,skin);
  for (const side of [-1,1]) {
    ell(head,side*.106,-.014,.000,.021,.036,.019,skin);
    ell(head,side*.047,.010,.091,.011,.007,.006,0x3f4140);
    box(head,side*.048,.029,.090,.038,.006,.008,style.hair||palette.ink).rotation.z=side*.08;
  }
  box(head,0,-.049,.095,.038,.005,.008,0x916e5f);
  if(style.bun)ell(head,0,.012,-.060,.124,.125,.085,style.hair||palette.ink);
  if(style.bun)ell(head,0,.075,-.125,.063,.065,.061,style.hair||palette.ink);
  if(style.cap){ell(head,0,.093,0,.128,.069,.126,style.cap);ell(head,0,.077,.084,.12,.014,.108,style.cap);}
  const legs=[];
  for(const side of [-1,1]){
    const hip=V(side*.086,.85,0),knee=V(side*.105,style.seated?.44:.44,style.seated?.36:.015),foot=V(side*.123,.09,style.seated?.35:(side*.10));
    if(style.seated){hip.y=.55;group.children[0].position.y=-.30;head.position.y=1.25;}
    beam(group,hip.toArray(),knee.toArray(),.089,pants);beam(group,knee.toArray(),foot.toArray(),.067,pants);ell(group,foot.x,.058,foot.z+.06,.087,.057,.145,palette.ink);
    legs.push(foot);
  }
  if(style.seated){for(const obj of group.children){if(obj.geometry===geometries.box && obj.position.y>1.40)obj.position.y-=.30;}}
  const shoulderY=style.seated?1.035:1.335;
  const arms=[-1,1].map(s=>{
    const a=V(s*.172,shoulderY,0),upper=part(group,geometries.rod,c,0,0,0,1,1,1);
    const fore=part(group,geometries.rod,skin,0,0,0,1,1,1),palm=ell(group,0,0,0,.043,.054,.042,skin);
    return {a,s,upper,fore,palm};
  });
  function hand(i,x,y,z){
    const {a,s,upper,fore,palm}=arms[i];const dest=V(x,y,z);
    const axis=dest.clone().sub(a);const dist=T.MathUtils.clamp(axis.length(),.085,.60);axis.normalize();
    const wrist=a.clone().addScaledVector(axis,dist);
    const bend=V(.55*s,-1,-.38);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const elbow=a.clone().addScaledVector(axis,dist*.5).addScaledVector(bend,Math.sqrt(Math.max(.002,.305**2-(dist*.5)**2)));
    connect(upper,a,elbow,.066);connect(fore,elbow,wrist,.043);palm.position.copy(wrist);return wrist;
  }
  function reach(i,point){
    const dest=V(...point).sub(group.position).applyAxisAngle(up,-group.rotation.y).divideScalar(group.scale.x);
    hand(i,dest.x,dest.y,dest.z);
  }
  function rest(){hand(0,-.21,shoulderY-.51,.09);hand(1,.21,shoulderY-.50,.08);}
  rest();pedestal(g,x,z,.23,.17);
  return {group,head,hand,reach,rest};
}
function framedPrint(g,w,h,k){
  const root=new T.Group();g.add(root);box(root,0,0,0,w,h,.014,palette.white);
  print(root,0,0,.009,w*.9,h*.86,k);print(root,0,0,-.009,w*.9,h*.86,k).rotation.y=Math.PI;
  return root;
}
function parcel(g,w,h) {
  const root=new T.Group();g.add(root);box(root,0,0,0,w,h,.035,0xd9c6a6);
  box(root,0,0,.023,.017,h,.007,palette.blue);box(root,0,-.04,.024,w,.013,.007,palette.blue);
  box(root,w*.22,h*.19,.026,.09,.046,.006,palette.white);return root;
}
function cartPrints(g) {
  print(g,-.273,1.358,-.292,.376,.265,0);print(g,.247,1.358,-.292,.376,.265,2);
  print(g,.182,1.070,.138,.36,.267,1).rotation.x=-.56;
  print(g,.790,1.030,-.015,.224,.165,2).rotation.x=-.37;
  print(g,-.352,.984,.157,.350,.097,2).rotation.x=-.32;
}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export function buildStop(id,cart) {
  const root=new T.Group();root.name='Stop '+id;
  root.add(cart.clone(true));cartPrints(root);pedestal(root,.02,0,1.04,.66);
  const st=id==='A'?0:id==='C1'?1:2;
  if(st===0)pavilion(root);else shop(root,st===2);
  // Each scene is staged around the real cart and its 0.9 m sales counter.
  const seller=person(root,st===2?.40:-.88,st===2?.36:.16,st===2?.91:1.1,{coat:st===1?0x4c697c:0x456c82,apron:0x314f68,bun:st!==1,cap:st===1?0x496071:null});
  const guest=person(root,st===0?1.38:st===1?.56:1.36,st===0?.83:st===1?1.04:1.16,st===0?-1.2:st===1?-2.55:-2.32,{coat:st===0?0xccbba0:st===1?0x8dabb0:0xb89a7b,seated:st===0,bun:st===1,cap:st===0?0x465e6b:null});
  if(st===0)person(root,2.16,.82,-.86,{coat:0x879b9b,seated:true,hair:0x606265});
  if(st===1){const passer=person(root,2.15,-.05,-.77,{coat:0xbcae90,cap:0x627172});passer.hand(0,-.25,1.21,.22);}
  const art=framedPrint(root,.45,.32,st), packet=parcel(root,.46,.34);
  const sleeve=new T.Group();root.add(sleeve);const fold=box(sleeve,0,0,0,.46,.18,.009,0xe6d7b9);
  const freeCard=st===1?framedPrint(root,.34,.24,2):null;
  function update(beat,t,time){
    const u=ease(t),bob=.009*Math.sin(time*2.1);
    seller.rest();guest.rest();seller.head.rotation.y=.14*Math.sin(time*.85);guest.head.rotation.y=.13*Math.cos(time*.73);
    art.visible=st!==2||beat<2;packet.visible=st===2&&beat>=1;sleeve.visible=st===2&&beat===1;
    if(st===0){
      const h=beat===0?mix(1.00,1.39,u):beat===1?1.39:mix(1.39,1.16,u);
      const x=beat===2?mix(-.55,-.22,u):-.55;art.position.set(x,h+bob,.53);art.rotation.set(-.08,beat===1?.18*Math.sin(time):.11,0);
      seller.reach(0,[x-.17,h-.08,.50]);seller.reach(1,[x+.14,h-.05,.52]);
      if(beat===1){guest.hand(0,-.11,1.20,.36+u*.09);guest.head.rotation.y=-.22*u;}
      if(beat===2){guest.hand(1,.10,1.05,.40);guest.head.rotation.x=.15*u;}
    } else if(st===1){
      const cx=beat===0?mix(-.34,-.49,u):beat===1?-.49:mix(-.49,-.18,u);
      const h=beat===0?mix(1.05,1.35,u):beat===2?mix(1.35,1.05,u):1.35;
      art.position.set(cx,h+bob,.48);art.rotation.set(-.08,.08,.03);
      seller.reach(1,[cx+.08,h-.08,.47]);seller.reach(0,[cx-.13,h-.04,.45]);
      const lift=beat===0?0:beat===1?u:1;
      freeCard.position.set(.53,mix(.96,1.22,lift),mix(.44,.80,lift));
      freeCard.rotation.set(mix(-1.08,-.30,lift),-.24,.04);
      guest.reach(0,[.47,freeCard.position.y,freeCard.position.z+.07]);if(beat===2)guest.hand(1,.09,1.29,.42);
    } else {
      const x=beat===0?mix(.65,.82,u):beat===1?.82:mix(.82,1.13,u);
      const h=beat===0?mix(1.12,.96,u):beat===1?.96:mix(.96,1.16,u);
      const z=beat===2?mix(.56,.93,u):.53;
      if(beat===0){art.position.set(x,h,z);art.rotation.set(mix(-.35,-1.50,u),.08,0);}
      if(beat===1){art.position.set(.82,.97,.53);art.rotation.set(-1.50,0,0);packet.position.set(.82,.975,.53);packet.rotation.set(-1.50,0,0);
        art.visible=t<.48;packet.visible=t>=.48;sleeve.position.set(.82,.99,.53);sleeve.rotation.x=-1.45;fold.rotation.x=mix(-1.55,0,u);}
      if(beat===2){packet.position.set(x,h+bob,z);packet.rotation.set(mix(-1.5,-.30,u),-.15,0);}
      seller.reach(1,[x-.13,h,z-.06]);seller.reach(0,[.70,h-.02,.55]);
      if(beat===0)guest.hand(1,.08,1.26,.39);
      if(beat===2){guest.reach(0,[x+.15,h,z+.02]);guest.reach(1,[x+.07,h-.09,z+.10]);}
    }
  }
  update(0,0,0);return {root,update};
}
