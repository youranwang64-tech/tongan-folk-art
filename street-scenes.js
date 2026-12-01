import * as T from 'three';

const materials = new Map();
const geometries = {
  box: new T.BoxGeometry(1,1,1), rod: new T.CylinderGeometry(1,1,1,9)
};
const palette = {blue:0x3269a7, rail:0xe7f1f8, white:0xffffff, ink:0x315671,
  wood:0xeff6fb, stone:0xf3f8fc, glass:0xe2eff8, shade:0xa5c5db, teal:0xd8e9f5};
function material(color) {
  if (!materials.has(color)) materials.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  return materials.get(color);
}
const boxEdges=new T.EdgesGeometry(geometries.box);
const railPen=new T.LineBasicMaterial({color:0x7095b1});
function part(g,geo,mat,x,y,z,sx,sy,sz) {
  const o=new T.Mesh(geo,typeof mat==='object'?mat:material(mat));
  if(geo===geometries.box) o.add(new T.LineSegments(boxEdges,railPen));
  o.position.set(x,y,z); o.scale.set(sx,sy,sz); g.add(o); return o;
}
const box=(g,x,y,z,w,h,d,c)=>part(g,geometries.box,c,x,y,z,w,h,d);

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
const printNames=['orchard','street','harbour'];
const textures=printNames.map(n=>{
  const t=new T.TextureLoader().load('assets/cart-route/print-'+n+'.svg?v=blueink1');
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide});
});
const plane=new T.PlaneGeometry(1,1);
function print(g,x,y,z,w,h,k) { return part(g,plane,textures[k],x,y,z,w,h,1); }
function sign(g,x,y,z,w,h,text) {
  const canvas=document.createElement('canvas');canvas.width=600;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#376b9f';ctx.fillRect(0,0,600,128);
  ctx.strokeStyle='#cbdfee';ctx.lineWidth=2;ctx.strokeRect(9,9,582,110);
  ctx.fillStyle='#ffffff';ctx.font='52px "Microsoft YaHei", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,300,65);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  part(g,plane,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),x,y,z,w,h,1);
}
function wornShutter(g,x,y,z,w,h) {
  box(g,x,y,z,w,h,.085,palette.teal);
  for(let j=0;j<8;j++)box(g,x,y-h*.39+j*h*.11,z+.06,w*.85,.021,.025,0xf9fcff);
}
function shop(g,isPickup) {
  const z=isPickup?-1.56:-2.15;
  // Give the shop a full building behind the joinery, including both adjoining bays.
  // The threshold, cart and people's feet all share the top of the pavement at y = 0.
  box(g,0,2.92,z-3.18,18,5.84,6.0,0xf7fafc);
  box(g,0,-.095,z+1.50,21,.18,5.8,0xf5f9fc);
  box(g,0,-.14,z+4.46,21,.08,.14,0xdce8f0);
  for(const x of [-7.3,-5.4,-2.8,0,2.8,5.4,7.3]){
    box(g,x,4.23,z-.15,1.15,1.50,.12,0xe5eff6);
    box(g,x,4.23,z-.073,1.02,1.35,.045,0xf7fbfe);
    box(g,x,4.23,z-.04,.045,1.35,.035,palette.rail);
    box(g,x,3.47,z-.035,1.28,.068,.27,palette.wood);
  }
  for(const x of [-6.3,6.3]){
    box(g,x,1.50,z-.02,4.44,3,.27,0xf9fbfd);
    box(g,x,2.97,z+.08,4.48,.15,.36,palette.rail);
    wornShutter(g,x,1.22,z+.18,1.45,2.34);
  }
  box(g,0,1.52,z-.17,7.8,3.04,.30,0xffffff);
  box(g,0,.16,z+.05,7.85,.30,.16,0xe6f0f7);
  for(let x=-3.75;x<=4;x+=1.88){
    box(g,x,1.52,z+.09,.16,3.06,.18,0xf7fbfd);
    box(g,x,.24,z+.1,.23,.43,.24,0xe3eff6);
    box(g,x,2.66,z+.1,.27,.095,.24,0xe3eff6);
  }
  box(g,0,2.97,z+.10,8.05,.15,.40,0xeff7fb);
  box(g,0,3.09,z+.10,8.2,.07,.44,palette.rail);
  for(const x of [-2.76,2.78]){
    box(g,x,1.17,z+.012,1.45,2.25,.12,0xd0e3f0);
    box(g,x,1.34,z+.104,1.28,1.6,.07,0xedf6fb);
    box(g,x,1.17,z+.16,.045,2.17,.04,palette.wood);
    for(const y of [.53,1.56,1.96])box(g,x,y,z+.16,1.33,.042,.05,palette.wood);
  }
  box(g,0,1.60,z+.035,3.34,1.53,.13,0xc5ddeb);
  box(g,0,1.62,z+.12,3.15,1.36,.055,isPickup?0xedf5fa:0xf6fafd);
  box(g,0,.92,z+.22,3.55,.13,.46,palette.wood);
  sign(g,0,2.60,z+.25,2.0,.38,isPickup?'印 本 寄 售':'街 巷 选 画');
  if(isPickup){
    for(let i=0;i<6;i++){
      const x=-1.24+(i%3)*.53,y=1.26+Math.floor(i/3)*.42;
      box(g,x,y,z+.20,.48,.36,.13,0xe9f2f8);box(g,x,y,z+.28,.15,.065,.012,palette.white);
    }
    wornShutter(g,1.18,1.6,z+.26,.52,1.34);
  } else {
    for(let j=0;j<3;j++) print(g,-.94+j*.9,1.60,z+.18,.62,.44,(j+1)%3);
    for(let j=0;j<6;j++)box(g,-1.25+j*.47,2.23,z+.38,.455,.13,.48,j%2?0xfafdff:palette.blue).rotation.x=.12;
  }
}
function bench(g,x,z) {
  box(g,x,.46,z,1.83,.09,.41,palette.wood);
  for(const dx of [-.68,.68])box(g,x+dx,.22,z,.085,.45,.34,palette.rail);
}
// Use the same drawing and UVs as the courtyard model on the opening screen.
async function loadPavilion(g) {
  const base='assets/bell-tower/';
  const response=await fetch(base+'model.json?v=courtyard-story4');
  if(!response.ok)throw Error('Courtyard model '+response.status);
  const {materials:styles,batches}=await response.json();
  const pieces=batches.filter(b=>/^(08_|09_|10_|11_|13_)/.test(b.name) && b.material!=='People');
  const colors={Frame:0xe0ecf4,Trim:0xc0d5e4,PaleCanvas:0xf6fafd,Canvas:0x3b6fa6,TowerInk:0x3a6b96};
  const paints=new Map(),loader=new T.TextureLoader();
  await Promise.all([...new Set(pieces.map(b=>b.material))].map(async key=>{
    const source=styles[key],map=source.map?await loader.loadAsync(base+source.map):null;
    if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;}
    paints.set(key,new T.MeshBasicMaterial({color:colors[key]??0xffffff,map,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  }));
  const original=new T.Group();
  // Lining behind the four original open rings keeps opposite faces from reading through.
  const lining=new T.Mesh(new T.BoxGeometry(1.17,1.00,1.17),[
    material(0xf6fafd),material(0xf5f9fc),material(0xffffff),material(0xf5f9fc),material(0xffffff),material(0xf8fbfd)
  ]);
  lining.position.set(2.05,3.46,-6.43);original.add(lining);
  const drawingInk=new T.LineBasicMaterial({color:0x7298b3});
  for(const batch of pieces){
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));geom.setIndex(batch.i);
    if(batch.uv.length)geom.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
    original.add(new T.Mesh(geom,paints.get(batch.material)));
    if(!batch.uv.length && batch.material!=='TowerInk'){
      original.add(new T.LineSegments(new T.EdgesGeometry(geom,38),drawingInk));
    }
  }
  const court=new T.Group();court.rotation.y=1.46;court.position.set(-2.48,0,-2.55);
  original.position.set(-2.05,0,6.43);court.add(original);g.add(court);
}
const sheet = new T.PlaneGeometry(1,1,24,28).translate(0,.5,0);
const flatPoints=sheet.getAttribute('position').array;
const reader=new T.TextureLoader(), cutouts=new Map();
const hands={1:[.238,.747],3:[.292,.532],4:[.20,.49],6:[-.320,.727],seated:[.315/1.28,.77/1.28]};
function figure(g,id,x,z,height,flip=false) {
  if(!cutouts.has(id)){
    const texture=reader.load('assets/cart-route/figure-'+id+'.svg');
    texture.colorSpace=T.SRGBColorSpace; texture.anisotropy=4;
    cutouts.set(id,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,alphaTest:.35,fog:false}));
  }
  const group=new T.Group(),body=new T.Mesh(sheet.clone(),cutouts.get(id));
  const vertices=body.geometry.getAttribute('position');
  body.geometry.boundingSphere=new T.Sphere(V(0,.50,0),.93);
  body.scale.set(flip?-height:height,height,1);
  group.add(body);g.add(group);group.position.set(x,.012,z);
  const [hx,hy]=hands[id], sign=Math.sign(hx);
  let dx=0,dy=0,lean=0;
  // Deform the original flat artwork only near the extended arm. The feet stay planted.
  function pose(yaw,reach=0,lift=0,tilt=0,walk=0) {
    group.rotation.y=yaw;group.position.x=x+walk;body.rotation.z=tilt;
    dx=reach;dy=lift;lean=tilt;
    for(let i=0;i<vertices.count;i++){
      const px=flatPoints[3*i],py=flatPoints[3*i+1];
      const w=T.MathUtils.smoothstep(px*sign,.02,Math.abs(hx)*.88)
        *(1-T.MathUtils.smoothstep(Math.abs(py-hy),.055,.23));
      vertices.setXY(i,px+reach*w,py+lift*w);
    }
    vertices.needsUpdate=true;
  }
  function palm() {
    const point=V((hx+dx)*body.scale.x,(hy+dy)*height,0);
    point.applyAxisAngle(V(0,0,1),lean).applyAxisAngle(up,group.rotation.y).add(group.position);
    return point;
  }
  return {pose,palm};
}

function framedPrint(g,w,h,k){
  const root=new T.Group();g.add(root);box(root,0,0,0,w,h,.014,palette.white);
  print(root,0,0,.009,w*.9,h*.86,k);print(root,0,0,-.009,w*.9,h*.86,k).rotation.y=Math.PI;
  return root;
}
function parcel(g,w,h) {
  const root=new T.Group();g.add(root);box(root,0,0,0,w,h,.035,0xf7fafd);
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
  root.add(cart.clone(true));cartPrints(root);
  const st=id==='A'?0:id==='C1'?1:2;
  if(st===0){
    box(root,0,-.095,-1,15,.18,12,0xf5f9fc);
    bench(root,1.27,1.10);
  }else shop(root,st===2);
  const seller=st===0?figure(root,1,-1.03,.43,1.70):st===1?figure(root,1,-1.01,.20,1.70):figure(root,1,.61,.58,1.70);
  const guest=st===0?figure(root,'seated',.83,1.17,1.28,true):st===1?figure(root,3,1.19,.64,1.72,true):figure(root,6,1.94,.64,1.71);
  const neighbour=st===0?figure(root,'seated',1.76,1.17,1.28,true):null;
  const walker=st===1?figure(root,4,2.23,-.54,1.69):null;
  const art=framedPrint(root,.46,.33,st), packet=parcel(root,.44,.32);
  const sleeve=new T.Group();root.add(sleeve);const fold=box(sleeve,0,0,0,.44,.17,.012,0xe4eef5);
  const other=st===1?framedPrint(root,.33,.24,2):null;
  const right=V(1,0,0),forward=V(0,0,1);
  function held(obj,palm,dir,yaw,tilt,xTilt=-.12){
    obj.position.copy(palm).addScaledVector(right,dir).addScaledVector(forward,.023);
    obj.position.y+=.060;
    obj.rotation.set(0,yaw,0,'YXZ');obj.rotateX(xTilt);obj.rotateZ(tilt);
  }
  function update(beat,t,time,camera){
    const u=ease(t), wav=Math.sin(time*1.28);
    let yaw=st===2?-.26:.24;
    if(camera) yaw=Math.atan2(camera.position.x-root.position.x,camera.position.z-root.position.z)-root.rotation.y;
    right.set(Math.cos(yaw),0,-Math.sin(yaw));forward.set(Math.sin(yaw),0,Math.cos(yaw));
    art.visible=st!==2||beat===0;packet.visible=st===2&&beat>0;sleeve.visible=st===2&&beat===1;
    if(st===0){
      const lift=beat===0?mix(-.115,.055,u):beat===1?.055:mix(.055,-.045,u);
      const pass=beat===2?u:0;
      seller.pose(yaw,.025+pass*.075,lift,-.015-pass*.030,pass*.34);
      guest.pose(yaw,-.012+pass*.055,beat===1?.095*Math.sin(Math.PI*u):pass*.035,.018+pass*.09);
      neighbour.pose(yaw,0,.009*wav,.03);
      held(art,seller.palm(),.145,yaw+.12*Math.sin(time*.55),.064);
    } else if(st===1){
      const show=beat===0?u:beat===1?1:1-u;
      seller.pose(yaw,.026,-.092+show*.145,-.025+.018*show);
      guest.pose(yaw,.033,beat===0?-.015:beat===1?mix(-.015,.09,u):.09-.06*u,.042);
      walker.pose(yaw,0,0,-.012,.16*Math.sin(time*.22));
      held(art,seller.palm(),.135,yaw-.18,.045,-.14);
      const lift=beat===0?0:beat===1?u:1;
      const p=guest.palm();
      held(other,p,-.085,yaw+.12,-.045,mix(-1.22,-.22,lift));
    } else{
      const low=beat===0?u:beat===1?1:1-u;
      const transfer=beat===2?u:0;
      seller.pose(yaw,.017+.050*transfer,-.16*low,-.015);
      guest.pose(yaw,-.018-.025*transfer,-.035+.022*transfer,.045*transfer);
      const give=seller.palm(), receive=guest.palm();
      if(beat===0)held(art,give,.12,yaw,.025,mix(-.30,-1.23,u));
      if(beat===1){
        held(packet,give,.12,yaw,0,-1.23);
        sleeve.position.copy(packet.position).addScaledVector(forward,.014);sleeve.position.y+=.006;
        sleeve.rotation.copy(packet.rotation);fold.rotation.x=mix(-1.48,0,u);
      }
      if(beat===2){
        const p=give.lerp(receive,transfer);
        held(packet,p,mix(.12,-.105,transfer),yaw-.08,0,mix(-1.23,-.16,u));
      }
    }
  }
  let prepared;
  function prepare() {
    if(!prepared)prepared=loadPavilion(root).catch(error=>{prepared=null;throw error;});
    return prepared;
  }
  update(0,0,0);return {root,update,prepare:st===0?prepare:null};
}
