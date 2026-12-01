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
const reader=new T.TextureLoader(),cutouts=new Map();
const hands={1:[.238,.747],3:[.292,.532],4:[.20,.49],6:[-.320,.727]};
const figureSheet=new T.PlaneGeometry(1,1).translate(0,.5,0);
function figure(g,id,x,z,height,yaw,flip=false){
  if(!cutouts.has(id)){
    const texture=reader.load('assets/cart-route/figure-'+id+'.svg');
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    cutouts.set(id,new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,transparent:true,alphaTest:.35}));
  }
  const body=new T.Mesh(figureSheet,cutouts.get(id));
  body.position.set(x,.012,z);body.rotation.y=yaw;body.scale.set(flip?-height:height,height,1);
  g.add(body);
  const [hx,hy]=hands[id];
  return V(hx*body.scale.x,hy*height,0).applyAxisAngle(up,yaw).add(body.position);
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
function holdPrint(item,palm,yaw,offset,tilt){
  item.position.copy(palm).add(V(offset,.035,.022).applyAxisAngle(up,yaw));
  item.rotation.set(tilt,yaw,0,'YXZ');
}
export function buildStop(id,cart,loadSite){
  const root=new T.Group();root.name='Stop '+id;
  const display=new T.Group();root.add(display);display.add(cart.clone(true));cartPrints(display);
  if(id==='A'){
    display.position.set(3.05,.008,-5.0);
    const hand=figure(display,1,-.96,.36,1.70,.18);
    const art=framedPrint(display,.46,.33,0);
    function update(time){
      const yaw=.18+.075*Math.sin(time*.48);
      holdPrint(art,hand,yaw,.17,-.15);
    }
    update(0);
    box(root,6.25,-.084,-4,12.5,.16,8,0xf6f9fc);
    let prepared;
    function prepare(){
      prepared??=loadSite().then(([market,gallery])=>{
        root.add(gallery,market);
        const lining=box(root,2.05,3.46,-6.43,1.17,1.0,1.17,0xf6fafd);
        lining.children[0].visible=false;
      }).catch(error=>{prepared=null;throw error;});
      return prepared;
    }
    return {root,prepare,update};
  }
  const pickup=id==='C2';
  shop(root,pickup);
  if(pickup){
    const yaw=-.26;
    const seller=figure(root,1,.61,.58,1.70,yaw);
    const buyer=figure(root,6,1.94,.64,1.71,yaw);
    const packet=parcel(root,.44,.32);
    packet.position.copy(seller).lerp(buyer,.5);
    packet.rotation.set(-.19,yaw,0,'YXZ');
  }else{
    const yaw=.24;
    const seller=figure(root,1,-1.01,.20,1.70,yaw);
    const buyer=figure(root,3,1.19,.64,1.72,yaw,true);
    figure(root,4,2.23,-.54,1.69,yaw);
    holdPrint(framedPrint(root,.46,.33,1),seller,yaw,.17,-.12);
    holdPrint(framedPrint(root,.33,.24,2),buyer,yaw,-.12,-.28);
  }
  return {root};
}
