import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {buildStop} from './street-scenes.js?v=softmap4';
import {loadMarketModel} from './market-model.js?v=market3';

const surface=document.querySelector('.map-surface');
const map=document.getElementById('cart-map');
const pins=[...map.querySelectorAll('.cart-pin')];
const baseMap=surface.querySelector('.district-base');
const overviewImage=baseMap.getAttribute('src');
const lightColors={galleryFacade:0xf3f7fa,town:0xffffff,distant:0xfafcfe,studio:0xf5faff,windows:0xcddfec,frames:0xf5faff,shop:0xf8fcff,paving:0xf5f9fc,street:0xffffff,tyre:0x496177,cobalt:0x3469a4,steel:0xe4eff7,inkprint:0x789ab5,paper:0xffffff,panel:0xfcfeff};
const lineColors={galleryInk:0xc2d2dd,ink:0x6087a8,pale:0x9fb9cc,kerb:0xacc9db,datum:0xd4e4ef};
const route=[[18.45,7.60],[30.85,7.25],[27.05,-6.12],[19.35,-46.45],[-5.85,-41.6],[-37,-34.45],[-54.7,-32.6],[-89.8,-35.9],[-116.3,-39.85],[-112.05,-69.5],[-108.1,-98.5],[-107.15,-105.6],[-104.8,-122.9],[-99.8,-148.8],[-98.25,-158.9],[-105.4,-162.5],[-112.1,-166.05]];
const stations={A:[18.45,7.60,.34], C1:[-105.7,-103.3,-1.44], C2:[-112.1,-166.05,1.70]};
const figures=new Map();
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const axis=vec(0,1,0), center=vec(-40,2,83), overviewDirection=vec(.45,1.28,1).normalize();
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
const view={target:center.clone(),dir:overviewDirection.clone(),width:275};
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,900);
const scene=new T.Scene();scene.background=new T.Color(0xffffff);scene.fog=new T.Fog(0xffffff,275,520);
let districtModel,renderer,controls,frame=0,tween=null,selected='',previous=0,visible=false,loading=false,ready=false;
let elapsed=0,playing=false,manualZoom=1,wideSite=false;
const routeLayer=new T.Group();
let shown='', opacity=1, flightSerial=0;
function hintState(){
  const siteButton=map.querySelector('[data-site-frame]');
  siteButton.hidden=selected!=='A'||!ready;
  siteButton.setAttribute('aria-pressed',String(wideSite));
  siteButton.querySelector('[data-site-wide]').hidden=wideSite;
  siteButton.querySelector('[data-site-close]').hidden=!wideSite;
  map.querySelectorAll('[data-story-play]').forEach(b=>{
    b.hidden=selected!=='A';b.disabled=selected!=='A';b.setAttribute('aria-pressed',String(playing));
    b.querySelector('[data-play-label]').hidden=playing;
    b.querySelector('[data-pause-label]').hidden=!playing;
  });
}
function stopWidth(id){
  const aspect=surface.clientWidth/Math.max(1,surface.clientHeight);
  if(id==='A'&&wideSite)return Math.max(49,30*aspect);
  return id==='A'?Math.max(17.4,12.2*aspect):Math.max(5.65,3.95*aspect);
}
function placement(id){
  if(!id)return {target:center.clone(),dir:overviewDirection.clone(),width:275};
  const [x,y,yaw]=stations[id];
  const target=id==='A'?(wideSite?vec(4.5,4,-10.6):vec(6.10,1.8,-4.15)):vec(.08,1.49,-.18);
  const dir=id==='A'?vec(8,10,14):id==='C1'?vec(1.33,1.22,5.6):vec(-1.50,1.13,5.6);
  return {target:target.applyAxisAngle(axis,yaw).add(vec(x,.045,-y)),dir:dir.applyAxisAngle(axis,yaw).normalize(),width:stopWidth(id)};
}
function districtApproach(id){
  const [x,y]=stations[id];
  return {target:vec(x,2,-y),dir:overviewDirection.clone(),width:75};
}
function setLayer(id){
  shown=id;
  districtModel.visible=routeLayer.visible=!id;
  for(const [code,actor] of figures)actor.root.visible=code===id;
  controls.minAzimuthAngle=-Infinity;controls.maxAzimuthAngle=Infinity;
  controls.minPolarAngle=.13;controls.maxPolarAngle=Math.PI*.48;
  if(id){
    const dir=placement(id).dir;
    const yaw=Math.atan2(dir.x,dir.z),polar=Math.acos(dir.y);
    controls.minAzimuthAngle=yaw-.32;controls.maxAzimuthAngle=yaw+.32;
    controls.minPolarAngle=polar-.13;controls.maxPolarAngle=Math.min(1.48,polar+.09);
  }
}
function showOpacity(value){
  opacity=value;renderer.domElement.style.opacity=String(value);
}
function showFallback(){
  const title=selected?map.querySelector('#scene-title-'+selected):null;
  baseMap.src=selected?'assets/cart-route/still-'+selected.toLowerCase()+'.webp?v=softmap4':overviewImage;
  if(title)baseMap.setAttribute('aria-labelledby',title.id);else baseMap.removeAttribute('aria-labelledby');
  surface.classList.toggle('fallback-stop',!!selected);
  pins.forEach(pin=>{pin.hidden=!!selected;});
}
function currentPose(){
  return {target:controls.target.clone(),dir:camera.position.clone().sub(controls.target).normalize(),width:view.width/manualZoom};
}
function blendPose(a,b,t){
  const f=t*t*(3-2*t);
  view.target.lerpVectors(a.target,b.target,f);
  view.dir.lerpVectors(a.dir,b.dir,f).normalize();
  view.width=Math.exp(T.MathUtils.lerp(Math.log(a.width),Math.log(b.width),f));
  updateProjection();pose();
}
function beginFlight(id,instant){
  const start=currentPose(),end=placement(id),origin=shown;
  manualZoom=1;controls.enabled=false;
  const exit=origin?{...start,width:start.width*1.08}:id?districtApproach(id):end;
  const entry=id?{...end,width:end.width*1.14}:origin?districtApproach(origin):start;
  tween={at:performance.now(),length:instant?0:origin===id?380:origin&&id?650:1150,
    origin,id,start,end,exit,entry,initialOpacity:opacity};
  surface.dataset.view='moving';surface.dataset.mode=id?'street':'atlas';
  requestPaint();
}
function emitSelection(id,autoplay=true){
  wideSite=false;
  selected=id;elapsed=0;playing=id==='A'&&autoplay&&!reduce.matches&&surface.dataset.view!=='fallback';
  map.dataset.selected=id||'overview';map.querySelector('.route-intro').hidden=Boolean(id);
  map.querySelectorAll('.cart-scene').forEach(art=>art.hidden=art.id!=='cart-stop-'+id.toLowerCase());
  for(const link of map.querySelectorAll('[data-cart-stop]')){
    if(link.dataset.cartStop===id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  }
  map.querySelectorAll('[data-map-overview]').forEach(b=>{b.hidden=!id;b.disabled=!id;});
  hintState();if(!ready){if(surface.dataset.view==='fallback')showFallback();return;}
  const token=++flightSerial;
  tween=null;controls.enabled=false;surface.dataset.view='moving';
  surface.setAttribute('aria-busy','true');
  const loaded=figures.get(id)?.prepare?.();
  const start=()=>{if(token===flightSerial&&ready)beginFlight(id,reduce.matches);};
  if(loaded)loaded.then(start).catch(e=>{if(token===flightSerial){console.warn(e.message);releaseGraphics();}});else start();
}
function finishFlight(){
  showOpacity(1);
  controls.enabled=true;surface.dataset.view=selected||'overview';previous=0;map.querySelector('.map-surface').setAttribute('aria-busy','false');
}
function updateProjection(){
  const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
  const ratio=w/h,width=view.width/manualZoom;
  camera.left=-width/2;camera.right=width/2;camera.top=width/(ratio*2);camera.bottom=-camera.top;
  const cameraDistance=275;
  camera.near=shown?cameraDistance-40:.2;camera.far=cameraDistance+(shown?65:850);
  camera.updateProjectionMatrix();
  const fogFactor=shown && shown!=='A'?0:1;
  scene.fog.near=cameraDistance+T.MathUtils.lerp(1.85,21,fogFactor);
  scene.fog.far=cameraDistance+T.MathUtils.lerp(18,230,fogFactor);
}
function pose(){
  controls.target.copy(view.target);camera.position.copy(view.target).addScaledVector(view.dir,275);
  camera.lookAt(view.target);camera.updateMatrixWorld();controls.update();
}
function markers(){
  for(const pin of pins){
    const [x,y]=stations[pin.dataset.cartStop];const p=vec(x,.45,-y).project(camera);
    pin.style.left=((p.x+1)*50)+'%';pin.style.top=((1-p.y)*50)+'%';
    pin.hidden=!!selected||Math.abs(p.x)>.96||Math.abs(p.y)>.96;
  }
}
function requestPaint(){if(visible && !frame && ready)frame=requestAnimationFrame(draw);}
function draw(now){
  frame=0;if(!visible||!ready)return;
  const dt=previous?Math.min(.12,(now-previous)/1000):0;previous=now;
  if(tween){
    const f=tween,k=f.length?Math.min(1,Math.max(0,(now-f.at)/f.length)):1;
    // The survey and the street model describe different scales. Enter the local
    // scene only after the aerial camera has arrived and its image has faded.
    if(f.origin===f.id){
      blendPose(f.start,f.end,k);showOpacity(T.MathUtils.lerp(f.initialOpacity,1,k));
    }else if(k<.52){
      blendPose(f.start,f.exit,k/.52);
      showOpacity(f.initialOpacity*(1-T.MathUtils.smoothstep(k,.28,.52)));
    }else{
      if(shown!==f.id)setLayer(f.id);
      blendPose(f.entry,f.end,(k-.52)/.48);
      showOpacity(T.MathUtils.smoothstep(k,.52,.78));
    }
    if(k===1){tween=null;finishFlight();}
  } else if(selected && selected===shown && playing) {
    elapsed=Math.min(elapsed+dt,12);
    if(elapsed>=12){playing=false;hintState();}
  }
  if(shown==='A')figures.get('A').update(elapsed);
  camera.updateMatrixWorld();
  markers();renderer.render(scene,camera);
  if(tween||shown&&playing&&shown===selected)frame=requestAnimationFrame(draw);
}
async function model(url,isCart){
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
function addRoute(){
  const points=route.map(([x,y])=>vec(x,.22,-y));
  // Interrupted blue strips have a physical width at any viewing angle.
  const material=new T.MeshBasicMaterial({color:0x658eb2});
  let station=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],dir=points[i].clone().sub(a),len=dir.length();dir.normalize();
    for(let s=station;s<len;s+=2.75){
      const length=Math.min(1.66,len-s);if(length<.08)continue;
      const mark=new T.Mesh(new T.BoxGeometry(.37,.03,length),material);mark.position.copy(a).addScaledVector(dir,s+length*.5);mark.rotation.y=Math.atan2(dir.x,dir.z);routeLayer.add(mark);
    }
    station=(station-len)%2.75;if(station<0)station+=2.75;
  }
}
function releaseGraphics(){
  ready=false;cancelAnimationFrame(frame);frame=0;tween=null;
  surface.classList.remove('is-live');surface.removeAttribute('data-mode');surface.dataset.view='fallback';
  map.classList.remove('atlas-live');playing=false;hintState();
  pins.forEach(p=>{p.style.removeProperty('left');p.style.removeProperty('top');p.hidden=false;});
  showFallback();
  if(controls)controls.dispose();if(renderer){renderer.domElement.remove();renderer.dispose();}
}
async function init(){
  if(loading)return;loading=true;
  try{
    const preliminary=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
    renderer=preliminary;renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.outputColorSpace=T.SRGBColorSpace;
    const [district,cart]=await Promise.all([model('assets/cart-route/district-mesh.bin',false),model('assets/cart-route/cart-mesh.bin',true)]);
    districtModel=district;scene.add(district);
    const floor=new T.Mesh(new T.PlaneGeometry(1700,1700),new T.MeshBasicMaterial({color:0xffffff}));floor.rotation.x=-Math.PI/2;floor.position.y=-.20;scene.add(floor);
    addRoute();scene.add(routeLayer);
    for(const [id,[x,y,angle]] of Object.entries(stations)){
      const s=buildStop(id,cart,()=>Promise.all([loadMarketModel(renderer),model('assets/cart-route/gallery-context.bin',false)]));s.root.position.set(x,.045,-y);s.root.rotation.y=angle;s.root.visible=false;scene.add(s.root);figures.set(id,s);
    }
    renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-labelledby','map-controls-hint');
    surface.prepend(renderer.domElement);
    controls=new OrbitControls(camera,renderer.domElement);
    controls.enablePan=false;controls.enableZoom=false;controls.enableDamping=false;controls.rotateSpeed=.55;
    controls.minPolarAngle=.13;controls.maxPolarAngle=Math.PI*.48;
    controls.addEventListener('change',()=>{if(!tween)requestPaint();});
    renderer.domElement.addEventListener('webglcontextlost',()=>{releaseGraphics();});
    renderer.domElement.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;
      e.preventDefault();if(e.key==='+'||e.key==='-'){zoom(e.key==='+'?1.22:1/1.22);return;}
      if(tween)return;
      const sph=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if(e.key==='ArrowLeft')sph.theta-=.12;if(e.key==='ArrowRight')sph.theta+=.12;
      if(e.key==='ArrowUp')sph.phi-=.10;if(e.key==='ArrowDown')sph.phi+=.10;
      sph.phi=T.MathUtils.clamp(sph.phi,controls.minPolarAngle,controls.maxPolarAngle);
      camera.position.setFromSpherical(sph).add(controls.target);controls.update();requestPaint();
    });
    const size=()=>{if(!ready||!renderer.domElement.isConnected)return;renderer.setSize(surface.clientWidth,surface.clientHeight,false);if(shown && !tween)view.width=stopWidth(shown);if(tween?.id)tween.end.width=stopWidth(tween.id);updateProjection();requestPaint();};
    new ResizeObserver(size).observe(surface);
    ready=true;surface.classList.add('is-live');map.classList.add('atlas-live');surface.dataset.view='overview';
    size();pose();
    if(selected)emitSelection(selected,true);else {surface.dataset.mode='atlas';requestPaint();}
  }catch(error){console.warn('Street atlas unavailable:',error.message);releaseGraphics();}
}
function zoom(factor){
  if(!ready||tween||!controls.enabled)return;
  const maxZoom=shown==='A'?2.25:shown?1.26:1.9;
  manualZoom=T.MathUtils.clamp(manualZoom*factor,shown==='A' ? .36 : shown ? .88 : .74,maxZoom);
  updateProjection();requestPaint();
}
function currentHash(){return Object.keys(stations).find(s=>location.hash==='#cart-stop-'+s.toLowerCase())||'';}
const goToMap=()=>map.scrollIntoView({block:'start',behavior:'instant'});
function syncUrl(){
  if(location.hash==='#cart-map'||currentHash()){emitSelection(currentHash());goToMap();}
  else if(selected)emitSelection('',false);
}
map.addEventListener('click',e=>{
  const a=e.target.closest('[data-cart-stop],[data-map-overview],[data-story-play],[data-map-zoom],[data-site-frame]');
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(a.matches('[data-map-zoom]')){zoom(Number(a.dataset.mapZoom));return;}
  if(a.matches('[data-site-frame]')){
    if(!ready||shown!=='A'||selected!=='A'||tween)return;
    wideSite=!wideSite;hintState();beginFlight('A',reduce.matches);return;
  }
  if(a.matches('[data-story-play]')){
    if(!ready||selected!=='A')return;
    if(!playing&&elapsed>=12)elapsed=0;
    playing=!playing;previous=0;hintState();requestPaint();return;
  }
  e.preventDefault();const id=a.dataset.cartStop||'';
  const hash=id?'#cart-stop-'+id.toLowerCase():'#cart-map';
  if(location.hash!==hash) history.pushState(null,'',hash);
  emitSelection(id);
  if(matchMedia('(max-width: 780px)').matches || !id)goToMap();
  if(a.classList.contains('cart-pin'))map.querySelector('.cart-stop-list [data-cart-stop="'+id+'"]').focus({preventScroll:true});
});
window.addEventListener('hashchange',syncUrl);
reduce.addEventListener('change',()=>{if(reduce.matches){playing=false;if(tween)tween.length=0;hintState();requestPaint();}});
document.addEventListener('visibilitychange',()=>{previous=0;});
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;previous=0;
  if(visible){init();requestPaint();}else{cancelAnimationFrame(frame);frame=0;}
},{rootMargin:'200px'}).observe(surface);
emitSelection(currentHash());
if(currentHash()||location.hash==='#cart-map')requestAnimationFrame(goToMap);
