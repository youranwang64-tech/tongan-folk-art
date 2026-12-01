import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {buildStop} from './street-scenes.js?v=pavilion2';

const surface=document.querySelector('.map-surface');
const map=document.getElementById('cart-map');
const pins=[...map.querySelectorAll('.cart-pin')];
const lightColors={town:0xffffff,distant:0xfafcfe,studio:0xf5faff,windows:0xcddfec,frames:0xf5faff,shop:0xf8fcff,paving:0xf5f9fc,street:0xffffff,tyre:0x496177,cobalt:0x3469a4,steel:0xe4eff7,inkprint:0x789ab5,paper:0xffffff,panel:0xfcfeff};
const lineColors={ink:0x6087a8,pale:0x9fb9cc,kerb:0xacc9db,datum:0xd4e4ef};
const route=[[18.45,7.60],[30.85,7.25],[27.05,-6.12],[19.35,-46.45],[-5.85,-41.6],[-37,-34.45],[-54.7,-32.6],[-89.8,-35.9],[-116.3,-39.85],[-112.05,-69.5],[-108.1,-98.5],[-107.15,-105.6],[-104.8,-122.9],[-99.8,-148.8],[-98.25,-158.9],[-105.4,-162.5],[-112.1,-166.05]];
const stations={A:[18.45,7.60,.34], C1:[-105.7,-103.3,-1.44], C2:[-112.1,-166.05,1.70]};
const figures=new Map(),districtPaint=[];
const white=new T.Color(0xffffff);
let districtVisibility=1;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const axis=vec(0,1,0), center=vec(-40,2,83), overviewDirection=vec(.45,1.28,1).normalize();
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
const speeds=4.8;
const view={target:center.clone(),dir:overviewDirection.clone(),width:275};
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,900);
const scene=new T.Scene();scene.background=new T.Color(0xffffff);scene.fog=new T.Fog(0xffffff,275,520);
let districtModel,renderer,controls,frame=0,tween=null,selected='',previous=0,visible=false,loading=false,ready=false;
let beat=0,elapsed=0,playing=false,manualZoom=1;
const sectionCut=new T.Plane(vec(0,0,1),2000), routeLayer=new T.Group();
const sceneButtons=()=>[...map.querySelectorAll('.scene-steps button')];
const currentPanel=()=>document.querySelector('#cart-stop-'+selected.toLowerCase());
function hintState(){
  map.querySelectorAll('[data-story-play]').forEach(b=>{
    b.setAttribute('aria-pressed',String(playing));
    b.querySelector('[data-play-label]').hidden=playing;
    b.querySelector('[data-pause-label]').hidden=!playing;
  });
}
function updateStory(){
  if(!selected)return;
  const panel=currentPanel();
  for(const [i,button] of [...panel.querySelectorAll('.scene-steps button')].entries()){
    button.setAttribute('aria-expanded',String(i===beat));button.parentElement.querySelector('p').hidden=i!==beat;
  }
  panel.style.setProperty('--story-progress',(elapsed/speeds*100)+'%');hintState();
}
function courtyardWidth(){
  return Math.max(9.12,7.23*surface.clientWidth/Math.max(1,surface.clientHeight));
}
function emitSelection(id,autoplay=true){
  selected=id;beat=0;elapsed=0;playing=Boolean(id)&&autoplay&&!reduce.matches&&surface.dataset.view!=='fallback';
  map.dataset.selected=id||'overview';map.querySelector('.route-intro').hidden=Boolean(id);
  map.querySelectorAll('.cart-scene').forEach(art=>art.hidden=art.id!=='cart-stop-'+id.toLowerCase());
  for(const link of map.querySelectorAll('[data-cart-stop]')){
    if(link.dataset.cartStop===id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
  }
  map.querySelectorAll('[data-map-overview]').forEach(b=>{b.hidden=!id;b.disabled=!id;});
  hintState();updateStory();if(!ready)return;
  const stop=figures.get(id);
  if(stop?.prepare)stop.prepare().then(requestPaint).catch(e=>console.warn(e.message));
  const prevView=surface.dataset.view;
  surface.dataset.view='moving';surface.dataset.mode=id?'street':'atlas';
  for(const [code,actor] of figures) actor.root.visible=code===id || (code===prevView);
  let toTarget=center.clone(),toDir=overviewDirection.clone(),toWidth=275;
  if(id){
    const [x,y,yaw]=stations[id],local=(id==='A'?vec(.35,2.58,-.85):vec(.02,1.43,.04));
    toTarget=local.applyAxisAngle(axis,yaw).add(vec(x,.04,-y));
    toDir=(id==='A'?vec(2.60,1.98,5.65):id==='C1'?vec(1.33,1.22,5.6):vec(-1.50,1.13,5.6)).applyAxisAngle(axis,yaw).normalize();
    toWidth=id==='A'?courtyardWidth():5.95;
    if(id!=='A' && surface.clientWidth/surface.clientHeight>1.55)toWidth*=1.12;
  }
  manualZoom=1;
  const fromDirection=camera.position.clone().sub(controls.target).normalize();
  tween={at:performance.now(),length:reduce.matches?0:(prevView==='moving'?1550:1950),target0:controls.target.clone(),dir0:fromDirection,width0:view.width,toTarget,toDir,toWidth,fromCode:prevView};
  controls.enabled=false; requestPaint();
}
function finishFlight(){
  for(const [code,actor] of figures)actor.root.visible=code===selected;
  controls.enabled=true;surface.dataset.view=selected||'overview';previous=0;map.querySelector('.map-surface').setAttribute('aria-busy','false');
}
function updateProjection(){
  const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
  const ratio=w/h,width=view.width/manualZoom;
  camera.left=-width/2;camera.right=width/2;camera.top=width/(ratio*2);camera.bottom=-camera.top;
  const cameraDistance=275;
  camera.near=Math.max(.2,cameraDistance-Math.max(3.9,width*.86));camera.far=cameraDistance+Math.max(56,width*2.7);
  camera.updateProjectionMatrix();
  const fogFactor=T.MathUtils.smoothstep(width,7,130);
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
    const u=k*k*(3-2*k);
    // Move across the district before descending. Between two street stops, pull up over the roofs.
    const cross=!!selected&&stations[f.fromCode] && selected!==f.fromCode;
    const pan=selected&&!cross?1-(1-u)**2:u;
    view.target.lerpVectors(f.target0,f.toTarget,pan);
    const a=new T.Spherical().setFromVector3(f.dir0), b=new T.Spherical().setFromVector3(f.toDir);
    const angle=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta));
    view.dir.setFromSphericalCoords(1,T.MathUtils.lerp(a.phi,b.phi,u)-(cross?.64*Math.sin(u*Math.PI):0),a.theta+angle*u);
    view.width=Math.exp(T.MathUtils.lerp(Math.log(f.width0),Math.log(f.toWidth),u)+(cross?2.25*Math.sin(Math.PI*u):0));
    updateProjection();pose();if(k===1){tween=null;finishFlight();}
  } else if(selected && playing) {
    elapsed+=dt;
    if(elapsed>=speeds){
      if(beat<2){beat++;elapsed=0;}
      else {playing=false;elapsed=speeds;}
      updateStory();
    }
  }
  if(selected){
    figures.get(selected).update(beat,Math.min(1,elapsed/(speeds*.8)),beat*speeds+elapsed,camera);
    currentPanel().style.setProperty('--story-progress',(elapsed/speeds*100)+'%');
  }
  camera.updateMatrixWorld();
  // Cut foreground building shells as we descend, like a live architectural section.
  // The surveyed pavements, the actual cart and the animated people stay intact.
  const w=view.width/manualZoom;
  routeLayer.visible=w>21;
  // Isolate the court at street level. Its original pavilion carries the local context.
  const atCourt=selected==='A'||tween?.fromCode==='A';
  const fromCourt=Math.hypot(view.target.x-stations.A[0],view.target.z+stations.A[1]);
  const context=atCourt?T.MathUtils.smoothstep(Math.max(w,fromCourt+9),23,65):1;
  if(context!==districtVisibility){
    districtModel.visible=context>0;
    for(const [mat,baseColor] of districtPaint)mat.color.lerpColors(white,baseColor,context);
    districtVisibility=context;
  }
  if (w<40) {
    const facing=camera.position.clone().sub(controls.target);facing.y=0;facing.normalize();
    const boundary=controls.target.clone().addScaledVector(facing,-1.6+Math.max(0,w-9)*1.4);
    sectionCut.setFromNormalAndCoplanarPoint(facing.negate(),boundary);
  } else {sectionCut.normal.set(0,1,0);sectionCut.constant=300;}
  markers();renderer.render(scene,camera);
  if(tween||selected&&playing)frame=requestAnimationFrame(draw);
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
    if(!isCart && !['street','paving','kerb'].includes(g.name))obj.material.clippingPlanes=[sectionCut];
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
  if(controls)controls.dispose();if(renderer){renderer.domElement.remove();renderer.dispose();}
}
async function init(){
  if(loading)return;loading=true;
  try{
    const preliminary=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
    renderer=preliminary;renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.outputColorSpace=T.SRGBColorSpace;
    const [district,cart]=await Promise.all([model('assets/cart-route/district-mesh.bin',false),model('assets/cart-route/cart-mesh.bin',true)]);
    districtModel=district;scene.add(district);
    for(const child of district.children)districtPaint.push([child.material,child.material.color.clone()]);
    const floor=new T.Mesh(new T.PlaneGeometry(1700,1700),new T.MeshBasicMaterial({color:0xffffff}));floor.rotation.x=-Math.PI/2;floor.position.y=-.20;scene.add(floor);
    addRoute();scene.add(routeLayer);
    for(const [id,[x,y,angle]] of Object.entries(stations)){
      const s=buildStop(id,cart);s.root.position.set(x,.045,-y);s.root.rotation.y=angle;s.root.visible=false;scene.add(s.root);figures.set(id,s);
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
    const size=()=>{if(!ready||!renderer.domElement.isConnected)return;renderer.setSize(surface.clientWidth,surface.clientHeight,false);if(selected==='A' && !tween)view.width=courtyardWidth();updateProjection();requestPaint();};
    new ResizeObserver(size).observe(surface);
    ready=true;surface.classList.add('is-live');map.classList.add('atlas-live');surface.dataset.view='overview';
    size();pose();
    if(selected)emitSelection(selected,true);else {surface.dataset.mode='atlas';requestPaint();}
  }catch(error){console.warn('Street atlas unavailable:',error.message);releaseGraphics();}
}
function zoom(factor){
  if(!ready||tween)return;manualZoom=T.MathUtils.clamp(manualZoom*factor,.74,1.9);updateProjection();requestPaint();
}
function currentHash(){return Object.keys(stations).find(s=>location.hash==='#cart-stop-'+s.toLowerCase())||'';}
const goToMap=()=>map.scrollIntoView({block:'start',behavior:'instant'});
function syncUrl(){
  if(location.hash==='#cart-map'||currentHash()){emitSelection(currentHash());goToMap();}
  else if(selected)emitSelection('',false);
}
map.addEventListener('click',e=>{
  const a=e.target.closest('[data-cart-stop],[data-map-overview],[data-story-play],[data-beat],[data-map-zoom]');
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(a.matches('[data-map-zoom]')){zoom(Number(a.dataset.mapZoom));return;}
  if(a.matches('[data-story-play]')){
    if(!ready)return;
    if(!playing && elapsed>=speeds && beat===2){beat=0;elapsed=0;}
    playing=!playing;previous=0;updateStory();requestPaint();return;
  }
  if(a.matches('[data-beat]')){
    beat=Number(a.dataset.beat);elapsed=reduce.matches?speeds*.72:0;playing=ready&&!reduce.matches;previous=0;
    updateStory();requestPaint();return;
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
