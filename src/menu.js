// The menu: pages, track picker, garage with its live kart, online room, lap times, settings, and starting and stopping
// sessions. The build drops this file into main() in game.html, so it shares everything declared there.
const esc=s=>String(s).replace(/[<>&"]/g,'');
function toast(t,sec=4){const el=$('toast');el.textContent=t;el.hidden=!t;clearTimeout(toast.t);toast.t=setTimeout(()=>{el.hidden=true},sec*1000)}
const press=(el,v)=>el.setAttribute('aria-pressed',v?'true':'false');
const trackName=t=>t.my?t.my.name:t.city+(t.no?' '+t.no:''),trackPlace=t=>t.my?'Your track':t.st+(t.no?' · track '+t.no:'');
// the page reloads on the new track, then comes back to the same menu page
function loadTrack(v,page='drive',rev=REV){store.set('hks-track',v);store.set('hks-rev',rev);try{sessionStorage.setItem('fsk-page',page);if(NET.room&&NET.room!=='LOBBY')sessionStorage.setItem('fsk-room',JSON.stringify([NET.room,NET.joinedAt]))}catch(e){}// changing track keeps your place in the room
  const c=CITIES.find(t=>t.id===v),r=v.startsWith('my:')&&MINE.get(v.slice(3));if(c&&c.kart)store.set('hks-class',c.kart);// the kart that track really runs
  $('bootMsg').textContent='Building '+(c?trackName(c):r?r.T.name:'the track')+'…';$('boot').hidden=false;setTimeout(()=>location.reload(),30)}
// little map of a track from its outline [x, z, x, z, …]; the first point is the start line
function outline(svg,o,w){const X=o.filter((_,i)=>i%2===0),Z=o.filter((_,i)=>i%2===1),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Z),d=Math.max(...Z),S=Math.max(b-a,d-c)+w*2,lw=Math.max(3.2,w/S*100);
  const P=X.map((x,i)=>[50+(x-(a+b)/2)/S*100,50+(Z[i]-(c+d)/2)/S*100]),q=P[1],dx=q[0]-P[0][0],dy=q[1]-P[0][1],l=Math.hypot(dx,dy)||1,h=lw*.95;
  svg.setAttribute('viewBox','0 0 100 100');svg.innerHTML='<path class="rd" stroke-width="'+lw.toFixed(2)+'" d="M'+P.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z"/><path class="st" stroke-width="3" d="M'+(P[0][0]-dy/l*h).toFixed(1)+' '+(P[0][1]+dx/l*h).toFixed(1)+'L'+(P[0][0]+dy/l*h).toFixed(1)+' '+(P[0][1]-dx/l*h).toFixed(1)+'"/>'}
const myOutline=T=>{const R=TrackLib.build(T),o=[],n=R.x.length,s=Math.max(1,n/90);for(let i=0;i<n;i+=s)o.push(R.x[i|0],R.z[i|0]);return{o,w:R.w.reduce((a,b)=>a+b,0)/n*2,len:Math.round(R.length)}};
const mkSvg=()=>document.createElementNS('http://www.w3.org/2000/svg','svg');
const bestLap=(id,cls)=>{const s=store.get('hks-ghost-'+(id==='houston-v24'?'v24':id==='houston-v24r'?'v24r':id)+'-'+cls);return s&&s.lap?s.lap:null};

// ---- Garage: the real kart model in a small studio of its own, drawn with the game's renderer
var garageDirty=false;
const GAR=(()=>{const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.05,60),O={on:false,yaw:.72,pitch:.2,dist:4.3,idle:9,look:new THREE.Vector3(0,.34,0),to:new THREE.Vector3(0,.34,0),zoom:1,zTo:1};let kart=null,mir=null,built=false,due=false,drag=null;
  S.background=new THREE.Color(0x08090b);
  function build(){built=true;S.environment=ENVS.hall;const n=1024,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle='#3a3c40';g.fillRect(0,0,n,n);
    for(let i=0;i<900;i++){const r=20+Math.random()*110,x=Math.random()*n,y=Math.random()*n,v=Math.random()<.5?0:255,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba('+v+','+v+','+v+',.022)');q.addColorStop(1,'rgba('+v+','+v+','+v+',0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
    for(let i=0;i<9000;i++){g.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+(Math.random()*.06).toFixed(3)+')';g.fillRect(Math.random()*n,Math.random()*n,1.5,1.5)}
    g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2;g.strokeRect(1,1,n-2,n-2);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,5);t.anisotropy=MAXANI;
    // the floor lets a faint mirror image of the kart through, like polished concrete
    const fl=new THREE.Mesh(new THREE.CircleGeometry(10,64),new THREE.MeshStandardMaterial({map:t,roughness:.55,metalness:0,envMapIntensity:.5,transparent:true,opacity:.9}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;fl.renderOrder=1;S.add(fl);
    const wc=document.createElement('canvas');wc.width=8;wc.height=256;const w=wc.getContext('2d'),q=w.createLinearGradient(0,0,0,256);q.addColorStop(0,'#050608');q.addColorStop(.72,'#14181d');q.addColorStop(.93,'#23282e');q.addColorStop(1,'#1a1d21');w.fillStyle=q;w.fillRect(0,0,8,256);const wt=new THREE.CanvasTexture(wc);wt.encoding=THREE.sRGBEncoding;
    const wall=new THREE.Mesh(new THREE.CylinderGeometry(10,10,7,64,1,true),new THREE.MeshBasicMaterial({map:wt,side:THREE.BackSide,fog:false}));wall.position.y=3.5;S.add(wall);
    const key=new THREE.SpotLight(0xfff1e0,1.5,0,.62,.7,2);key.position.set(2.6,4.6,2.4);key.target.position.set(0,.2,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0002;key.shadow.normalBias=.01;key.shadow.radius=4;key.shadow.camera.near=1;key.shadow.camera.far=12;S.add(key,key.target);
    const rim=new THREE.SpotLight(0x9fd0ff,1.1,0,.7,.8,2);rim.position.set(-3.4,3.2,-3.2);rim.target.position.set(0,.3,0);S.add(rim,rim.target);S.add(new THREE.HemisphereLight(0xdfe8f2,0x15171a,.28))}
  function dress(){due=false;const mk=()=>{const g=kartMesh(hex(GARAGE.base),false,{liv:GARAGE});scene.remove(g);return g};for(const m of [kart,mir])if(m){S.remove(m.parent===S?m:m.parent);dropKart(m)}
    kart=mk();S.add(kart);mir=mk();mir.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=false;if(m.material.polygonOffset)m.visible=false}});const f=new THREE.Group();f.scale.y=-1;f.add(mir);S.add(f);
    for(const m of [kart,mir]){poseKart({vx:0,r:0,ax:0,delta:.12},m);for(const w of m.userData.wheels)if(w.front)w.piv.rotation.y=.12}}
  function size(){const w=innerWidth,h=innerHeight,ph=w<=760;cam.aspect=w/h;cam.fov=ph?44:32;if(ph)cam.setViewOffset(w,h,0,h*.24,w,h);else cam.setViewOffset(w,h,-Math.min(220,w*.16),0,w,h);cam.updateProjectionMatrix()}
  const area=$('mainCard'),inView=e=>O.on&&!e.target.closest('.page,#bar');
  area.addEventListener('pointerdown',e=>{if(!inView(e))return;drag={x:e.clientX,y:e.clientY};area.setPointerCapture(e.pointerId)});
  area.addEventListener('pointermove',e=>{if(!drag)return;O.yaw-=(e.clientX-drag.x)*.008;O.pitch=C.clamp(O.pitch+(e.clientY-drag.y)*.005,.03,1.2);drag={x:e.clientX,y:e.clientY};O.idle=0});
  for(const n of['pointerup','pointercancel'])area.addEventListener(n,()=>{drag=null});
  area.addEventListener('wheel',e=>{if(!inView(e))return;e.preventDefault();O.zTo=C.clamp(O.zTo*Math.exp(e.deltaY*.0011),.42,1.5);O.idle=0},{passive:false});
  const calm=(()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){return false}})();
  return{O,S,cam,size,dress(){due=true},focus(h){O.to.set(0,h?.62:.34,0);O.zTo=h?.55:1},get kart(){return kart},
    show(v){if(v===O.on)return;O.on=v;if(v){if(!built)build();size();due=true;this.focus(false)}if(POST){const p=POST.comp.passes[0];p.scene=v?S:scene;p.camera=v?cam:camera}
      const x=v?.92:NIGHT.on?1.1:DAY.exp;if(POST){const U=POST.grade.uniforms;U.exposure.value=x;U.helmet.value=0;U.speed.value=0;U.vig.value=.35}else renderer.toneMappingExposure=x;if(v)$('visor').hidden=true},
    draw(dt){if(due)dress();O.idle+=dt;if(!calm&&O.idle>4&&!drag)O.yaw+=dt*.16;const e=1-Math.exp(-dt*6);O.look.lerp(O.to,e);O.zoom+=(O.zTo-O.zoom)*e;const d=O.dist*O.zoom,cp=Math.cos(O.pitch);cam.position.set(O.look.x+Math.cos(O.yaw)*cp*d,Math.max(.06,O.look.y+Math.sin(O.pitch)*d),O.look.z+Math.sin(O.yaw)*cp*d);cam.lookAt(O.look);
      if(POST){POST.grade.uniforms.time.value=(performance.now()/1000)%1000;POST.comp.render()}else renderer.render(S,cam)}}})();
// base, accent, livery, helmet, helmet accent, helmet design, suit
const PRESETS=[['#ff6a00','#ffd400','carbon','#111216','#ff6a00','flames','#ff6a00'],['#e21b2b','#f4f4f4','gloss','#f4f4f4','#e21b2b','stripes','#e21b2b'],['#1557ff','#19c3ff','split','#0d1a3a','#19c3ff','split','#1557ff'],['#17191c','#36d07a','stealth','#17191c','#36d07a','solid','#17191c'],['#f2f2f2','#e21b2b','split','#f2f2f2','#1557ff','checker','#1b1d21'],['#ffd400','#111216','gloss','#ffd400','#111216','checker','#111216'],['#7a2cff','#ff3fa4','gloss','#ff3fa4','#7a2cff','flames','#7a2cff']];
{const IN={gBase:'base',gAcc:'acc',gNum:'num',gHelm:'helm',gHelmA:'helmA',gSuit:'suit'},SG={gStyle:'style',gHD:'hd'},DRV=new Set(['gHelm','gHelmA','gHD','gSuit']);
  const save=()=>{store.set('hks-garage',GARAGE);GAR.dress();garageDirty=true},show=()=>{for(const id in IN)$(id).value=GARAGE[IN[id]];for(const id in SG)for(const b of $(id).children)press(b,b.dataset.v===GARAGE[SG[id]])};
  for(const id in IN){const el=$(id),key=IN[id];el.oninput=()=>{if(key==='num'){const v=parseInt(el.value);if(!(v>=1&&v<=99))return;GARAGE.num=v}else GARAGE[key]=el.value;save()};el.onblur=show;el.onfocus=()=>GAR.focus(DRV.has(id))}
  for(const id in SG)for(const b of $(id).children)b.onclick=()=>{GARAGE[SG[id]]=b.dataset.v;GAR.focus(DRV.has(id));save();show()};
  const wear=p=>{['base','acc','style','helm','helmA','hd','suit'].forEach((k,i)=>{GARAGE[k]=p[i]});GAR.focus(false);save();show()};
  PRESETS.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.style.background='linear-gradient(115deg,'+p[0]+' 0 62%,'+p[1]+' 62%)';b.setAttribute('aria-label','Colour scheme '+(i+1));b.onclick=()=>wear(p);$('gPresets').append(b)});
  const pick=a=>a[Math.random()*a.length|0],col=()=>'#'+new THREE.Color().setHSL(Math.random(),.6+Math.random()*.4,.28+Math.random()*.32).getHexString();
  $('gRandom').onclick=()=>{const a=col(),b=pick([col(),'#f2f2f2','#111216']);GARAGE.num=1+(Math.random()*99|0);wear([a,b,pick(['carbon','gloss','split','stealth']),pick([a,b,'#f2f2f2','#111216']),pick([a,b]),pick(['stripes','flames','checker','split']),pick([a,b,'#17191c'])])};
  $('gReset').onclick=()=>{Object.assign(GARAGE,GARAGE_DEF);GAR.focus(false);save();show()};show()}

// ---- Pages
const PAGES=[...document.querySelectorAll('.page')];let page='drive';
function go(p){page=p;for(const s of PAGES)s.hidden=s.dataset.page!==p;for(const b of $('tabs').children){if(b.dataset.go===p){b.setAttribute('aria-current','page');b.scrollIntoView({block:'nearest',inline:'nearest'})}else b.removeAttribute('aria-current')}
  $('menu').classList.toggle('wide',PAGES.find(s=>s.dataset.page===p).classList.contains('wide'));$('menu').classList.toggle('gar',p==='garage');$('menu').classList.toggle('edt',p==='editor');if(p!=='editor')ED.show(false);GAR.show(p==='garage');if(p==='editor')ED.show(true);
  if(p==='tracks')drawTracks();if(p==='times'){refreshLB();drawMine()}if(p==='online')netUI()}
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>go(b.dataset.go);
function setMenu(v){$('menu').hidden=v==='off';$('mainCard').hidden=v!=='menu';$('results').hidden=v!=='results';$('menu').classList.toggle('over',v==='results');document.body.classList.toggle('inmenu',v!=='off');GAR.show(v==='menu'&&page==='garage');ED.show(v==='menu'&&page==='editor')}

// ---- Drive page
let TESTING=false,want='practice',over=true;// over: there is no session to go back to
const MODE_HINT={practice:()=>raceLaps+' laps against the clock. Your best lap comes back as a ghost.',race:()=>raceLaps+' laps against five AI drivers.'};
const CLS_HINT={adult:'20 hp, 35 mph. The standard rental kart.',super:'Grip builds with speed. The fastest kart here.',junior:'Detuned motor, 20 mph governor.',petrol:'9 hp petrol rental kart. Slow to build speed, so carry it.',drift:'Hard rear tyres that slide on the throttle.'};
function setMode(m){want=m;press($('mPrac'),m==='practice');press($('mRace'),m==='race');$('raceOpts').hidden=$('oStand').hidden=$('oRev').hidden=m!=='race';$('oGhost').hidden=m!=='practice';$('modeHint').textContent=MODE_HINT[m]();if(!running||over)mode=m;driveUI()}
function leaveSession(){over=true;driveUI()}
function driveUI(){const can=running&&!over;$('bResume').hidden=!can;$('bResume').textContent=mode==='online'?'Back to the race':'Resume';$('go').textContent=can?'Start again':want==='race'?'Start race':'Drive';netUI()}
$('mPrac').onclick=()=>{if(want!=='practice')leaveSession();setMode('practice')};$('mRace').onclick=()=>{if(want!=='race')leaveSession();setMode('race')};
// the petrol kart always sounds like itself; the others use the engine picked under Settings
function engineSound(){AudioK.setEngine(kclass==='petrol'?'single':store.get('hks-engine')||'v10')}
function setClass(c,quiet){if(c!==kclass&&!quiet)leaveSession();kclass=c;store.set('hks-class',c);for(const b of document.querySelectorAll('[data-cls]'))press(b,b.dataset.cls===c);$('clsHint').textContent=CLS_HINT[c];engineSound();showMyBest()}
for(const b of document.querySelectorAll('[data-cls]'))b.onclick=()=>setClass(b.dataset.cls);
{const c=store.get('hks-class');if(typeof c==='string'&&CLS_HINT[c])kclass=c}
$('tName').textContent=trackName(SEL);$('tSub').textContent=[trackPlace(SEL),(SEL.len||Math.round(LEN))+' m'+(REV?', reversed':'')].join(' · ');
{const m=SEL.my?myOutline(SEL.my):SEL;outline($('tMap'),m.o,m.w)}
if(SEL.rec)$('recReal').querySelector('b').textContent=fmt(SEL.rec);else $('recReal').hidden=true;
function showMyBest(){$('myBest').textContent=fmt(bestLap(TRACKID,kclass));if(page==='times')refreshLB();driveUI()}
press($('oDir'),REV);$('oDir').onclick=()=>loadTrack(SEL.my?'my:'+SEL.key:SEL.id,'drive',!REV);
press($('oRev'),revGrid);$('oRev').onclick=()=>{revGrid=!revGrid;store.set('hks-revgrid',revGrid);press($('oRev'),revGrid)};
let GHOSTON=store.get('hks-ghost-on')!==false;press($('oGhost'),GHOSTON);$('oGhost').onclick=()=>{GHOSTON=!GHOSTON;store.set('hks-ghost-on',GHOSTON);press($('oGhost'),GHOSTON)};
press($('oStand'),standStart);$('oStand').onclick=()=>{standStart=!standStart;store.set('hks-stand',standStart);press($('oStand'),standStart)};
$('oNight').onclick=()=>{NIGHT.set(!NIGHT.on);press($('oNight'),NIGHT.on)};
const AIN=v=>v<20?'Rookie':v<45?'Casual':v<65?'Club racer':v<85?'Pro':v<=100?'Alien':v<120?'Legend':'Unbeatable';
$('aiLvl').value=aiLevel;$('aiName').textContent=AIN(aiLevel)+' · '+aiLevel;
$('aiLvl').oninput=e=>{aiLevel=+e.target.value;$('aiName').textContent=AIN(aiLevel)+' · '+aiLevel;store.set('hks-ai',aiLevel)};

// ---- Tracks page
let tView=SEL.my?'mine':'real';
function drawTracks(){const G=$('tGrid'),f=$('tFind').value.trim().toLowerCase();G.textContent='';for(const b of $('tFilter').children)press(b,b.dataset.f===tView);$('tFind').hidden=tView!=='real';$('tImport').hidden=tView==='real';
  const card=(name,sub,map,on,pick)=>{const b=document.createElement('button');b.type='button';b.className='tcard'+(on?' on':'');if(map){const s=mkSvg();outline(s,map.o,map.w);b.append(s)}const t=document.createElement('b');t.textContent=name;b.append(t);for(const x of sub)if(x[0]){const s=document.createElement('span');s.textContent=x[0];if(x[1])s.className='mine';b.append(s)}b.onclick=pick;G.append(b);return b};
  if(tView!=='real'){drawMyTracks();return}
  const L=CITIES.filter(t=>!f||(t.city+' '+t.st).toLowerCase().includes(f));$('tNote').textContent=f?(L.length?L.length+(L.length===1?' track':' tracks')+' found':'No track there. Try another city or a two-letter state, like CA.'):CITIES.length+' layouts traced from the real tracks. Tracks with no known lap record have an estimated size.';
  for(const t of L){const b=bestLap(t.id+(REV?'r':''),kclass);card(trackName(t),[[t.st+' · '+t.len+' m'+(t.theme==='outdoor'?' · outdoor':'')],[b?'Your best '+fmt(b):t.rec?'Real record '+fmt(t.rec):t.est?'Estimated size':'',!!b]],t,!SEL.my&&t.id===SEL.id,()=>{if(!SEL.my&&t.id===SEL.id)go('drive');else loadTrack(t.id)})}}
$('tFind').oninput=drawTracks;for(const b of $('tFilter').children)b.onclick=()=>{tView=b.dataset.f;drawTracks()};
function drawMyTracks(){const L=MINE.list(),G=$('tGrid');$('tNote').textContent='Tracks you build, and tracks friends share with you. They are saved on this device.';
  const n=document.createElement('button');n.type='button';n.className='tcard new';n.innerHTML='<b>Build a new track</b>';n.onclick=()=>{go('editor');ED.fresh()};G.append(n);
  for(const r of L){const bad=TrackLib.check(r.T).length,id=TrackLib.idOf(r.T),best=bestLap(id+(REV?'r':''),kclass),on=SEL.key===r.k;let m=null;try{m=myOutline(r.T)}catch(e){}
    const c=document.createElement('div'),b=document.createElement('button'),t=document.createElement('b'),a=document.createElement('div');c.className='tcard'+(on?' on':'');b.type='button';b.className='tmain';if(m){const s=mkSvg();outline(s,m.o,m.w);b.append(s)}t.textContent=r.T.name;b.append(t);
    for(const [x,k] of [[bad?'Not finished yet':m.len+' m'+(r.T.theme==='outdoor'?' · outdoor':'')],[best?'Your best '+fmt(best):'',1]])if(x){const s=document.createElement('span');s.textContent=x;if(k)s.className='mine';b.append(s)}
    b.onclick=()=>{if(bad){go('editor');ED.open(r)}else if(on)go('drive');else loadTrack('my:'+r.k)};a.className='tacts';
    for(const [x,f] of [['Edit',()=>{go('editor');ED.open(r)}],['Share',()=>share(r.T)],['Delete',function(){if(this.dataset.sure){MINE.del(r.k);ED.forget(r.k);drawTracks();toast(r.T.name+' deleted.')}else{this.dataset.sure=1;this.textContent='Sure?';setTimeout(()=>{delete this.dataset.sure;this.textContent='Delete'},3000)}}]]){const q=document.createElement('button');q.type='button';q.textContent=x;q.setAttribute('aria-label',x+' '+r.T.name);q.onclick=f;a.append(q)}
    c.append(b,a);G.append(c)}}
$('tImport').onsubmit=e=>{e.preventDefault();try{const T=TrackLib.decode($('tCode').value);MINE.add(T);$('tCode').value='';drawTracks();toast(T.name+(TrackLib.check(T).length?' added. It isn\'t finished, so open it in the editor first.':' added.'))}catch(x){toast(x.message+'.')}};
// ---- Sharing: a code holds the whole track, and the link opens the web version straight on it
const WEB='https://4d1t-codezz.github.io/full-send-karting/';
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();return ok}}
function share(T){const code=TrackLib.encode(T),link=WEB+'#t='+code;$('shTitle').textContent='Share '+TrackLib.clean(T).name;$('shNote').textContent='The link opens the track in a browser. The code can be pasted under Tracks, My tracks.';$('shCode').value=code;$('share').hidden=false;
  $('shLink').onclick=async()=>toast(await copyText(link)?'Link copied.':'Copying is blocked here. Select the code and copy it.');$('shCopy').onclick=async()=>toast(await copyText(code)?'Code copied.':'Copying is blocked here. Select the code and copy it.');$('shLink').focus()}
$('shClose').onclick=()=>{$('share').hidden=true};$('share').onclick=e=>{if(e.target===$('share'))$('share').hidden=true};

// ---- Online page
$('dName').value=NET.name;$('dName').oninput=e=>{NET.name=e.target.value.trim().slice(0,16);store.set('hks-name',NET.name)};
function netUI(){const g=$('goNet');$('netTrack').textContent=trackName(SEL)+(REV?', reversed':'')+', '+C.KARTS[kclass].name+' karts. Quick race finds drivers on this track. A room with a code races on whatever track its host has picked.';
  for(const id of['bQuick','bCreate','bJoin','roomCode'])$(id).disabled=!NET.on;
  $('netSwitch').hidden=true;
  if(!NET.on){$('netStatus').textContent='online play is not set up in this build';g.textContent='Online unavailable';g.disabled=true;$('netPlayers').textContent='';return}
  $('netStatus').textContent=NET.room?(NET.room==='LOBBY'?'quick race':'code '+NET.room)+' · '+(NET.status||''):'not connected';
  const host=NET.members[0],th=host&&!NET.host?memberTrack(host):null,on=NET.members.filter(NET.here),away=NET.members.length-on.length;
  $('netPlayers').innerHTML=NET.members.map((m,i)=>'<li>'+(i===0?'★ ':'')+esc(m.name||'Driver')+(m.id===NET.id?' (you)':'')+(NET.here(m)?'':' <small>on '+esc((memberTrack(m)||{name:'another track'}).name)+'</small>')+'</li>').join('');
  const sw=!!host&&!NET.host&&!NET.here(host);if(sw){$('netSwitch').hidden=false;$('netSwMsg').textContent=th?'This room is racing on '+th.name+'.':'This room is on a track your version of the game doesn\'t have.';$('netSw').hidden=!th;$('netSw').textContent=th?'Switch to '+th.name:'';$('netSw').onclick=()=>switchTo(th)}
  g.disabled=!NET.room||!NET.host;g.textContent=!NET.room?'Join a room first':NET.host?'Start race ('+Math.min(6,on.length)+(on.length===1?' driver)':' drivers)'):sw?'Switch track to race':'Waiting for the host to start';
  if(NET.host&&away){$('netSwitch').hidden=false;$('netSw').hidden=true;$('netSwMsg').textContent=(away===1?'One driver still has':away+' drivers still have')+' to switch to your track. They miss the race if you start now.'}}
// what another driver says they are on: only ever a track this game knows, or a custom one that passes every check
function memberTrack(m){if(m.sel==='my'){const c=String(m.code||'').slice(0,TrackLib.LIM.code);if(memberTrack.c!==c){memberTrack.c=c;memberTrack.T=null;try{const T=TrackLib.decode(c);if(!TrackLib.check(T).length)memberTrack.T=T}catch(e){}}const T=memberTrack.T;return T?{T,rev:!!m.rev,name:T.name+(m.rev?', reversed':'')}:null}
  const t=CITIES.find(t=>t.id===m.sel);return t?{id:t.id,rev:!!m.rev,name:trackName(t)+(m.rev?', reversed':'')}:null}
function switchTo(t){let v=t.id;if(t.T){try{v='my:'+MINE.add(t.T)}catch(e){toast(e.message);return}}loadTrack(v,'online',t.rev)}
NET.onChange=netUI;NET.onStart=p=>{if(CLS_HINT[p.cls])setClass(p.cls,true);mode='online';startSession()};
const code6=()=>Array.from({length:6},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*31|0]).join('');
const joinRoom=c=>{if(!NET.name){$('dName').focus();toast('Enter a driver name first.');return}$('roomCode').value=c==='LOBBY'?'':c;NET.join(c);netUI()};
$('bJoin').onclick=()=>{if(!$('roomCode').value.trim()){$('roomCode').focus();return}joinRoom($('roomCode').value)};$('bCreate').onclick=()=>joinRoom(code6());$('bQuick').onclick=()=>joinRoom('LOBBY');
$('goNet').onclick=()=>{if(NET.host)NET.startRace(kclass)};
try{const r=JSON.parse(sessionStorage.getItem('fsk-room'));sessionStorage.removeItem('fsk-room');if(r&&NET.on&&NET.name){$('roomCode').value=r[0];NET.join(String(r[0]),+r[1]||0)}}catch(e){}

// ---- Lap times page
async function refreshLB(){const body=$('lbBody'),note=$('lbNote'),cls=kclass;$('lbClass').textContent=trackName(SEL)+(REV?', reversed':'')+', '+C.KARTS[cls].name;
  const say=t=>{body.textContent='';note.textContent=t};
  if(SEL.my)return say('Tracks you make have no world leaderboard. Your own best laps are saved on this device.');
  if(!NET.on)return say('The world leaderboard is not set up in this build. Your own best laps are still saved on this device.');
  say('Loading…');try{const rows=await NET.top(cls);if(cls!==kclass)return;body.innerHTML=(rows||[]).map((r,i)=>'<tr class="'+(r.player===NET.id?'me':'')+'"><td>'+(i+1)+'</td><td>'+esc(r.name)+'</td><td>'+fmt(r.lap_ms/1000)+'</td></tr>').join('');
    const s=bestLap(TRACKID,cls);let mine='';if(s){const rk=await NET.rank(cls,Math.round(s*1000));if(rk)mine=' Your best '+fmt(s)+' ranks #'+rk+'.'}if(cls!==kclass)return;
    note.textContent=(rows&&rows.length?'Best lap per driver, all players.':'No laps yet: set the first one.')+(NET.name?mine:' Enter a driver name on the Online page to post your laps.')}catch(e){if(cls===kclass)say('Could not reach the leaderboard right now.')}}
function drawMine(){const B=$('mineBody');B.textContent='';const ids=[...CITIES.map(t=>[t.id,trackName(t)]),...MINE.list().map(r=>[TrackLib.idOf(r.T),r.T.name])],seen=new Set();let n=0;
  for(const [id,nm] of ids)for(const r of['','r'])for(const c in CLS_HINT){const k=id+r+c;if(seen.has(k))continue;seen.add(k);const b=bestLap(id+r,c);if(!b)continue;n++;const tr=document.createElement('tr');for(const [x,cl] of [[nm+(r?', reversed':'')],[C.KARTS[c].name],[fmt(b),'t']]){const td=document.createElement('td');td.textContent=x;if(cl)td.className=cl;tr.append(td)}B.append(tr)}
  $('mineNote').textContent=n?'From practice sessions on this device.':'Finish a clean lap in practice and it shows up here.'}

// ---- Settings page
for(const [id,key] of [['vMaster','master'],['vEngine','engine'],['vFx','fx']]){const el=$(id);el.value=Math.round(VOL[key]*100);el.oninput=()=>{VOL[key]=el.value/100;store.set('hks-vol',VOL);AudioK.setVol()}}
{const set=u=>{if(GFX.ultra===u)return;store.set('hks-gfx',u?'ultra':'fast');try{sessionStorage.setItem('fsk-page','settings')}catch(e){}location.reload()};press($('gUltra'),GFX.ultra);press($('gFast'),!GFX.ultra);$('gUltra').onclick=()=>set(true);$('gFast').onclick=()=>set(false)}
{const eng=store.get('hks-engine')||'v10';engineSound();const bs=[...document.querySelectorAll('#engOpts .opt')];const mark=k=>bs.forEach(b=>press(b,b.dataset.eng===k));mark(eng);
 bs.forEach(b=>b.onclick=()=>{const k=b.dataset.eng;store.set('hks-engine',k);engineSound();mark(k)})}

// ---- Sessions
const unfocus=()=>{const a=document.activeElement;if(a&&a.blur)a.blur()};
function startSession(){if(TOUR.on&&mode!=='practice')TOUR.end();TUNE.mark();Object.assign(START,{held:false,goT:null,jumpUntil:0,waiting:false});HC.psiF=null;endT=null;raceDone=false;over=false;garageDirty=false;setMenu('off');setup();running=true;paused=false;camInit=false;camMode=0;$('bCam').textContent=CAMN[0];['timing','pos','dash','map','tools'].forEach(id=>$(id).hidden=false);
  let coarse=false;try{coarse=matchMedia('(pointer:coarse)').matches}catch(e){}$('touch').hidden=!coarse;
  $('lights').hidden=!isRace()||FORM.on;$('lights').querySelectorAll('i').forEach(i=>i.className='');resize();AudioK.start();
  if(mode==='practice')flash('Out lap','Cross the line to start timing');unfocus()}
$('go').onclick=()=>{if(TESTING){$('bMenu').textContent='Menu';$('toMenu').textContent='Menu';TESTING=false}TOUR.end();mode=want;startSession()};
function resume(){if(!running||over)return;if(garageDirty&&player){garageDirty=false;const m=kartMesh(COLORS[0],false,{liv:inFleet(GARAGE,COLORS[0])});scene.remove(player.mesh);dropKart(player.mesh);player.mesh=m}setMenu('off');paused=false;drawVisor();unfocus()}
$('bResume').onclick=resume;
$('again').onclick=()=>{if(mode==='online'){go('online');setMenu('menu');showMyBest();return}startSession()};
$('toMenu').onclick=()=>{if(TESTING){leaveTest();return}TOUR.end();running=false;paused=true;over=true;camInit=false;note('');flash('');$('visor').hidden=true;go(mode==='online'?'online':'drive');setMenu('menu');showMyBest()};
function restart(){if(mode==='online')return;startSession();flash('Restart',HASPIT?'Back to the grid':'From the top');TOUR.again()}
// a test drive from the track editor goes straight back there
function leaveTest(){running=false;paused=true;over=true;camInit=false;note('');flash('');$('visor').hidden=true;go('editor');setMenu('menu')}
function showMenu(){if(!running)return;if(TESTING){leaveTest();return}paused=mode!=='online';$('visor').hidden=true;go('drive');setMenu('menu');showMyBest()}
function renderResults(){const st=standings();$('resBody').innerHTML=st.map((k,i)=>'<tr class="'+(k===player?'me':'')+'"><td>P'+(i+1)+'</td><td>'+esc(k.name)+'</td><td>'+(k.finished?fmt(k.finishT):'running')+'</td><td>best '+fmt(k.best)+'</td></tr>').join('')}
function showResults(){TOUR.end();paused=true;over=true;renderResults();$('again').textContent=mode==='online'?'Back to the room':'Race again';setMenu('results')}
$('bCam').onclick=cycleCam;$('bReset').onclick=resetPlayer;$('bMute').onclick=toggleMute;$('bMenu').onclick=showMenu;
TESTING=(()=>{try{const v=sessionStorage.getItem('fsk-drive');sessionStorage.removeItem('fsk-drive');return v==='1'&&!!SEL.my}catch(e){return false}})();if(TESTING){$('bMenu').textContent='Editor';$('toMenu').textContent='Back to the editor'}
// Behind the menu, before a session: the camera glides round the empty track.
const FLY={s:0,p:null,l:null};function flyover(dt){FLY.s=(FLY.s+dt*2.2)%LEN;const at=s=>{const i=sIdx(s%LEN);return V(tr.x[i],tr.y[i],hAt(i))},a=at(FLY.s),b=at(FLY.s+11);if(!FLY.p){FLY.p=a.clone();FLY.l=b.clone()}const e=dt?1-Math.exp(-dt*1.4):1;FLY.p.lerp(a,e);FLY.l.lerp(b,e);
  camera.fov=58;camera.position.set(FLY.p.x,FLY.p.y+2.05,FLY.p.z);camera.lookAt(FLY.l.x,FLY.l.y+.5,FLY.l.z);camera.updateProjectionMatrix()}
