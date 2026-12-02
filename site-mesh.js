import * as T from 'three';
const lineColors={railInk:0x8eabc0,galleryInk:0xc2d2dd,ink:0x6087a8,pale:0x9fb9cc,kerb:0xacc9db,datum:0xd4e4ef};
const lightColors={railFaces:0xd9e6ef,galleryFacade:0xf3f7fa,town:0xffffff,distant:0xfafcfe,studio:0xf5faff,windows:0xcddfec,frames:0xf5faff,shop:0xf8fcff,paving:0xf5f9fc,street:0xffffff,tyre:0x496177,cobalt:0x3469a4,steel:0xe4eff7,inkprint:0x789ab5,paper:0xffffff,panel:0xfcfeff};
export async function model(url,isCart=false){
  const res=await fetch(url);if(!res.ok)throw Error('Model '+res.status);
  const bytes=await res.arrayBuffer(), offset=new DataView(bytes).getUint32(0,true), base=4+offset;
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,offset)));
  const parent=new T.Group();
  for(const g of meta.groups){
    const q=new Int16Array(bytes,base+g.positions[0],g.positions[1]),p=new Float32Array(q.length);
    for(let i=0;i<p.length;i++)p[i]=q[i]*meta.unit;
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(p,3));
    geom.setIndex(new T.BufferAttribute(new Uint32Array(bytes,base+g.indices[0],g.indices[1]),1));
    let obj;
    if(g.lines){
      obj=new T.LineSegments(geom,new T.LineBasicMaterial({color:lineColors[g.name],transparent:true,opacity:g.name==='ink'?.85:.74,depthWrite:false}));
    }else{
      const mat=new T.MeshBasicMaterial({color:lightColors[g.name]??0xf5faff,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
      obj=new T.Mesh(geom,mat);
      if(isCart && ['panel','paper','steel','cobalt'].includes(g.name)){
        const edge=new T.LineSegments(new T.EdgesGeometry(geom,40),new T.LineBasicMaterial({color:g.name==='cobalt'?0x25537c:0x6289a9,transparent:true,opacity:.84}));
        parent.add(edge);
      }
    }
    parent.add(obj);
  }
  return parent;
}
