import * as T from 'three';

import {model} from './site-mesh.js?v=gallery6';

let modelData;
export async function loadMarketModel(renderer) {
  const base='assets/bell-tower/';
  modelData??=fetch(base+'model.json?v=gallery6').then(response=>{
    if(!response.ok)throw Error('Courtyard model: '+response.status);
    return response.json();
  }).catch(error=>{modelData=null;throw error;});
  const [{materials,batches},building,rails]=await Promise.all([modelData,model('assets/cart-route/gallery-context.bin'),model('assets/cart-route/gallery-rails.bin')]);
  const loader=new T.TextureLoader(),palette=new Map();
  await Promise.all(Object.entries(materials).map(async ([key,style])=>{
    const map=style.map?await loader.loadAsync(base+style.map):null;
    if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
    const color=map?new T.Color(0xffffff):new T.Color().setRGB(...style.color,T.SRGBColorSpace);
    if(key==='ContextLine')color.setHex(0xfafcfd);
    palette.set(key,new T.MeshBasicMaterial({map,color,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
  }));
  const edgeInk=new T.LineBasicMaterial({color:0x5a8bac,transparent:true,opacity:.59});
  const backdropInk=new T.LineBasicMaterial({color:0xa7c7d9,transparent:true,opacity:.70});
  const market=new T.Group();
  market.add(building,rails);
  for(const batch of batches){
    if(batch.name==='01_Existing_Gallery')continue;
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));geom.setIndex(batch.i);
    if(batch.uv.length)geom.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
    const face=new T.Mesh(geom,palette.get(batch.material));
    face.name=batch.name;market.add(face);
    if(!batch.uv.length&&!batch.name.includes('Visitors')){
      market.add(new T.LineSegments(new T.EdgesGeometry(geom,28),batch.name.startsWith('01_')?backdropInk:edgeInk));
    }
  }
  return market;
}
