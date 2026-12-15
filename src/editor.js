// The track editor. Build a track from pieces or by dragging points, set width and height, place scenery, then test drive,
// save and share it. The maths (curve, checks, share codes) is in tracklib.js; this file is the 3D view and the controls.
// The build drops it into main() in game.html, so it shares everything declared there.
const ED=(()=>{const L=TrackLib,LIM=L.LIM,S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.5,900),TAU=Math.PI*2;
  const START={blank:{pts:[[-32,0,8,0],[-16,0,8,0],[0,0,8,0],[12,0,8,0]],start:2,open:true},
    oval:{pts:[[0,-22,8,0],[30,-22,8,0],[46,0,8,0],[30,22,8,0],[0,22,8,0],[-30,22,8,0],[-46,0,8,0],[-30,-22,8,0]],start:0},
    bridge:{pts:[[-70,-32,8,0],[-40,-32,8,0],[-18,-18,8,0],[0,0,8,0],[18,18,8,0],[40,32,8,0],[70,22,8,1],[80,0,8,2.4],[70,-22,8,3.6],[40,-32,8,4.2],[18,-18,8,4.2],[0,0,8,4.2],[-18,18,8,4.2],[-40,32,8,3.2],[-72,30,8,1.6],[-92,0,8,0],[-88,-24,8,0]],start:1}};
  // E: the track being edited. open: the loop isn't closed yet, and head is the direction its last piece points.
  let E=null,sel=null,tab='build',tool=null,size=11,built=false,dirtyRoad=false,dirtyItems=false,checkAt=0,probs=[],hist=[],fut=[],savedAs='',top=false,LEN=0;
  const ev={on:false},V3=THREE.Vector3,view={x:0,z:0,d:120,yaw:-Math.PI/2,pitch:.95},to=Object.assign({},view);

  // ---- Keeping it: every change goes to the draft, so closing the game never loses a track
  const snap=()=>JSON.stringify(E),load=s=>{E=JSON.parse(s)};
  function sane(o){const T=L.clean(o.T);T.name=L.cleanName(o.T.name);return{T,open:o.open===true,head:Number.isFinite(o.head)?+o.head:endHead(T),k:typeof o.k==='string'&&/^[a-z0-9]{1,12}$/.test(o.k)?o.k:null}}
  const endHead=T=>{const p=T.pts,n=p.length;return Math.atan2(p[n-1][1]-p[n-2][1],p[n-1][0]-p[n-2][0])};
  const draft=()=>store.set('hks-draft',E);
  function begin(kind){const t=START[kind];E={T:{name:'',theme:'hall',start:t.start,dir:1,pts:t.pts.map(p=>p.slice()),items:[]},open:!!t.open,head:0,k:null};sel=null;savedAs=''}
  // call before changing anything: remembers how it was
  function mark(tag){if(tag&&tag===mark.tag&&Date.now()-mark.t<900){mark.t=Date.now();return}mark.tag=tag;mark.t=Date.now();hist.push(snap());if(hist.length>150)hist.shift();fut=[]}
  function changed(o={}){dirtyRoad=true;if(o.items)dirtyItems=true;checkAt=performance.now()+(o.now?0:220);draft();ui()}
  function step(a,b){if(!a.length)return;b.push(snap());load(a.pop());mark.tag=null;sel=null;$('eName').value=E.T.name;changed({items:true,now:true})}

  // ---- Pieces: each one adds points to the open end. Angles grow clockwise on the map (x right, z down).
  const last=()=>E.T.pts[E.T.pts.length-1],n2=h=>[-Math.sin(h),Math.cos(h)];
  function arcPts(p,h,s,r,ang){const n=n2(h),c=[p[0]+n[0]*r*s,p[1]+n[1]*r*s],k=Math.max(1,Math.round(ang/(Math.PI/6))),o=[];for(let i=1;i<=k;i++){const q=n2(h+s*ang*i/k);o.push([c[0]-q[0]*r*s,c[1]-q[1]*r*s])}return o}
  const ahead=(p,h,d)=>[p[0]+Math.cos(h)*d,p[1]+Math.sin(h)*d];
  function add(list,head,dh=0){const P=E.T.pts,a=last().slice();if(P.length+list.length>LIM.pts){toast('That would be more than '+LIM.pts+' points, the limit for one track.');return false}
    let d=0,all=0,p=a;const D=list.map(q=>{all+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q;return all});
    list.forEach((q,i)=>{const u=D[i]/all;P.push([q[0],q[1],a[2],C.clamp(a[3]+dh*u,0,LIM.hMax)])});E.head=head;return true}
  const PCS=[['Left','M30 26V16a8 8 0 0 0-8-8H10',()=>turn(-1,Math.PI/2)],['Straight','M20 26V4',()=>line1(15)],['Right','M10 26V16a8 8 0 0 1 8-8H30',()=>turn(1,Math.PI/2)],
    ['Bend left','M25 27V18L14 5',()=>turn(-1,Math.PI/4)],['Long straight','M20 28V1',()=>line1(30)],['Bend right','M15 27V18L26 5',()=>turn(1,Math.PI/4)],
    ['Hairpin left','M28 27V12a8 8 0 0 0-16 0V27',()=>turn(-1,Math.PI)],['Chicane','M14 28V21L26 10V2',()=>chicane()],['Hairpin right','M12 27V12a8 8 0 0 1 16 0V27',()=>turn(1,Math.PI)],
    ['Climb','M5 24H12L28 8H35',()=>line1(24,2.2)],['Undo piece','M14 8L7 14L14 20M8 14H25a7 7 0 0 1 0 14H18',null],['Drop','M5 8H12L28 24H35',()=>line1(24,-2.2)]];
  const turn=(s,a)=>add(arcPts(last(),E.head,s,size,a),E.head+s*a);
  function line1(d,dh=0){const p=last(),h=E.head;if(dh<0&&p[3]<.01){toast('The road is already on the ground.');return false}if(dh>0&&p[3]>LIM.hMax-.1){toast('That is as high as a track can go.');return false}return add(dh?[ahead(p,h,d/2),ahead(p,h,d)]:[ahead(p,h,d)],h,dh)}
  function chicane(){const p=last(),h=E.head,r=Math.max(9,size),a=Math.PI/4,A=arcPts(p,h,1,r,a),m=ahead(A[A.length-1],h+a,5);return add([...A,m,...arcPts(m,h+a,-1,r,a)],h)}
  function piece(f){if(!f){step(hist,fut);return}const b=snap();if(!f()){load(b);return}hist.push(b);fut=[];sel=null;follow();changed()}
  // keep the open end in sight
  function follow(){const p=last(),v=new V3(p[0],p[3],p[1]).project(cam);if(Math.abs(v.x)>.72||Math.abs(v.y)>.72){to.x=p[0];to.z=p[1]}}
  // Join the open end to the start with two corners and a straight, trying several sizes and keeping the one that fits best.
  function closeLoop(){const P=E.T.pts,p0=last(),h0=E.head,p1=P[0],h1=Math.atan2(P[1][1]-p1[1],P[1][0]-p1[0]),mod=a=>{a=((a%TAU)+TAU)%TAU;return a>TAU-.03?0:a};let best=null;
    for(const r of[size,7,9,12,16,22])for(const s0 of[1,-1])for(const s1 of[1,-1]){const a=n2(h0),b=n2(h1),c0=[p0[0]+a[0]*r*s0,p0[1]+a[1]*r*s0],c1=[p1[0]+b[0]*r*s1,p1[1]+b[1]*r*s1],D=Math.hypot(c1[0]-c0[0],c1[1]-c0[1]);if(s0!==s1&&D<2*r)continue;
      const al=Math.atan2(c1[1]-c0[1],c1[0]-c0[0]),h=s0===s1?al:al+Math.asin(2*r*s0/D),a0=mod((h-h0)*s0),a1=mod((h1-h)*s1),sl=s0===s1?D:Math.sqrt(D*D-4*r*r),len=(a0+a1)*r+sl;let q=p0,O=[];
      if(a0>.03){O.push(...arcPts(q,h0,s0,r,a0));q=O[O.length-1]}if(sl>1){const k=Math.max(1,Math.ceil(sl/20));for(let i=1;i<=k;i++)O.push(ahead(q,h,sl*i/k));q=O[O.length-1]}if(a1>.03)O.push(...arcPts(q,h,s1,r,a1));
      O=O.filter((v,i)=>Math.hypot(v[0]-p1[0],v[1]-p1[1])>4&&Math.hypot(v[0]-p0[0],v[1]-p0[1])>2.5&&(!i||Math.hypot(v[0]-O[i-1][0],v[1]-O[i-1][1])>2.2));if(P.length+O.length>LIM.pts||best&&best[0]<1000&&len>=best[0])continue;
      let d=0,w=p0;const ds=O.map(v=>{d+=Math.hypot(v[0]-w[0],v[1]-w[1]);w=v;return d});d+=Math.hypot(p1[0]-w[0],p1[1]-w[1]);const N=O.map((v,i)=>{const u=ds[i]/d,e=u*u*(3-2*u);return[v[0],v[1],p0[2]+(p1[2]-p0[2])*u,p0[3]+(p1[3]-p0[3])*e]});
      const T=Object.assign({},E.T,{pts:[...P,...N]}),score=L.check(T).length*1000+len;if(!best||score<best[0])best=[score,T.pts]}
    if(!best){toast('There are too many points to close this loop. Delete a few first.');return}mark();E.T.pts=best[1];E.open=false;sel=null;tab='shape';changed({now:true});
    if(best[0]>=1000)toast('Closed, but the join needs some shaping by hand. The red marks show where.');frame()}

  // ---- The 3D view
  const G={},mats={};
  function build(){built=true;S.environment=ENVS.hall;S.background=new THREE.Color(0x0a0d10);S.add(new THREE.HemisphereLight(0xdfeaf5,0x30343a,.55));
    const sn=new THREE.DirectionalLight(0xfff2e0,1.25);sn.castShadow=true;sn.shadow.mapSize.set(2048,2048);Object.assign(sn.shadow.camera,{left:-140,right:140,top:140,bottom:-140,near:20,far:420});sn.shadow.bias=-.0004;sn.shadow.normalBias=.05;G.sun=sn;S.add(sn,sn.target);
    const gr=G.gr=(col,line,big,img)=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,1024,1024);if(img){for(let i=0;i<9;i++)g.drawImage(img,i%3*341.4,(i/3|0)*341.4,342,342);g.globalAlpha=.3;g.fillRect(0,0,1024,1024);g.globalAlpha=1}else for(let i=0;i<16000;i++){g.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+(Math.random()*.045).toFixed(3)+')';g.fillRect(Math.random()*1024,Math.random()*1024,2,2)}
      for(let i=0;i<5;i++){g.fillStyle=i?line:big;const p=i*204.8,w=i?2:5;g.fillRect(p,0,w,1024);g.fillRect(0,p,1024,w)}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(32,32);t.anisotropy=MAXANI;return new THREE.MeshStandardMaterial({map:t,roughness:.95,envMapIntensity:.25})};
    mats.hall=gr('#24282c','rgba(255,255,255,.09)','rgba(255,255,255,.2)');mats.outdoor=gr('#3a4a27','rgba(255,255,255,.1)','rgba(255,255,255,.22)');
    G.floor=new THREE.Mesh(new THREE.PlaneGeometry(800,800),mats.hall);G.floor.rotation.x=-Math.PI/2;G.floor.position.y=-.03;G.floor.receiveShadow=true;S.add(G.floor);
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#3c3e41';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){g.fillStyle='rgba('+(Math.random()<.5?'0,0,0':'255,255,255')+','+(Math.random()*.1).toFixed(3)+')';g.fillRect(Math.random()*256,Math.random()*256,1.6,1.6)}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANI;
    mats.road=new THREE.MeshStandardMaterial({map:t,roughness:.85,envMapIntensity:.4,side:THREE.DoubleSide});mats.wall=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,envMapIntensity:.5,side:THREE.DoubleSide});mats.side=new THREE.MeshStandardMaterial({color:0x8b8d8c,roughness:.9,side:THREE.DoubleSide});
    for(const k of['road','wall','side']){const m=G[k]=new THREE.Mesh(new THREE.BufferGeometry(),mats[k]);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;S.add(m)}
    // chequered line, driving arrow, the point handles and the red problem marks
    const q=document.createElement('canvas');q.width=32;q.height=256;const g2=q.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<2;j++){g2.fillStyle=(i+j)%2?'#111':'#fff';g2.fillRect(j*16,i*16,16,16)}const qt=new THREE.CanvasTexture(q);qt.encoding=THREE.sRGBEncoding;qt.magFilter=THREE.NearestFilter;
    G.line=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1),new THREE.MeshBasicMaterial({map:qt,polygonOffset:true,polygonOffsetFactor:-2}));const sh=new THREE.Shape();sh.moveTo(5,0);sh.lineTo(1.6,-1.9);sh.lineTo(1.6,-.7);sh.lineTo(-3,-.7);sh.lineTo(-3,.7);sh.lineTo(1.6,.7);sh.lineTo(1.6,1.9);
    G.arrow=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshBasicMaterial({color:0x19c3ff,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));G.lineG=new THREE.Group();G.lineG.add(G.line,G.arrow);for(const m of[G.line,G.arrow])m.rotation.x=-Math.PI/2;G.arrow.position.x=6;S.add(G.lineG);
    const dot=(fill,ring)=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.beginPath();g.arc(32,32,22,0,7);g.fillStyle=fill;g.fill();g.lineWidth=7;g.strokeStyle=ring;g.stroke();const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.SpriteMaterial({map:t,depthTest:false,sizeAttenuation:false,transparent:true})};
    mats.dot=dot('#10161c','#ffffff');mats.dotSel=dot('#19c3ff','#ffffff');mats.dotEnd=dot('#36d07a','#ffffff');mats.bad=dot('rgba(224,48,58,.45)','#ff4d57');G.dots=new THREE.Group();G.bads=new THREE.Group();G.items=new THREE.Group();G.dots.renderOrder=9;S.add(G.dots,G.bads,G.items);
    const rg=new THREE.Mesh(new THREE.RingGeometry(.92,1,64),new THREE.MeshBasicMaterial({color:0x19c3ff,side:THREE.DoubleSide,depthTest:false,transparent:true}));rg.rotation.x=-Math.PI/2;rg.visible=false;rg.renderOrder=8;G.ring=rg;S.add(rg)}
  const need=(file,name)=>need[file]||(need[file]=new Promise(ok=>{if(window[name])return ok(true);const s=document.createElement('script');s.src='assets/'+file;s.onload=()=>ok(!!window[name]);s.onerror=()=>{delete need[file];ok(false)};document.head.append(s)}));
  async function treePics(){if(treePics.ok)return true;if(!await need('outdoor.js','FSK_OUTDOOR'))return false;await Promise.all(['tree0','tree1','tree2','grass','asphalt'].map(k=>PIC[k]?0:new Promise(r=>{const im=new Image();im.onload=()=>{PIC[k]=im;r()};im.onerror=r;im.src=window.FSK_OUTDOOR[k]})));G.photo=()=>{mats.outdoor=G.gr('#3a4a27','rgba(255,255,255,.1)','rgba(255,255,255,.24)',PIC.grass);const t=new THREE.Texture(PIC.asphalt);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANI;t.needsUpdate=true;mats.tar=mats.road.clone();mats.tar.map=t;mats.tar.color.setRGB(1.7,2,2.15);mats.outdoor.color.setScalar(.62);dirtyRoad=true};if(built&&PIC.grass&&PIC.asphalt)G.photo();return treePics.ok=true}

  // One model of each kind is made the way the game makes it, then reused for every copy
  const protos={};
  function proto(kind,a){const key=kind==='tree'?'tree'+((a*2.55)%3|0)+'-'+Math.round(a*32/Math.PI):kind;if(protos[key])return protos[key];const g=new THREE.Group();let up=null;
    if(kind==='stand')crowd([[0,0,0]],g,false);else up=sceneryOf([[kind,0,0,kind==='tree'?a:0]],g,false);protos[key]={g,up,tree:kind==='tree'};return protos[key]}
  function copyOf(p){const g=new THREE.Group();for(const m of p.g.children){let c;if(m.isInstancedMesh){c=new THREE.InstancedMesh(m.geometry,m.material,m.count);c.instanceMatrix=m.instanceMatrix;c.instanceColor=m.instanceColor;c.customDepthMaterial=m.customDepthMaterial}else{c=new THREE.Mesh(m.geometry,m.material);c.position.copy(m.position);c.quaternion.copy(m.quaternion)}c.castShadow=m.castShadow;c.receiveShadow=m.receiveShadow;c.frustumCulled=false;g.add(c)}return g}
  function drawItems(){dirtyItems=false;const I=E.T.items;
    if(I.some(i=>i[0]==='tree')&&!treePics.ok)treePics().then(v=>{if(v)dirtyItems=true});if(I.some(i=>i[0]==='tyres')&&!window.FSK_TYRE)need('tyre.js','FSK_TYRE').then(v=>{if(v)dirtyItems=true});
    G.items.clear();I.forEach((it,i)=>{if(it[0]==='tree'&&!treePics.ok||it[0]==='tyres'&&!window.FSK_TYRE)return;const p=proto(it[0],it[3]),g=copyOf(p);g.userData={i,p};put(g,it);G.items.add(g)})}
  const put=(g,it)=>{g.position.set(it[1],0,it[2]);if(!g.userData.p.tree)g.rotation.y=it[3]};

  // ---- Road, kerbs-and-barriers and bridge sides, rebuilt whenever a point moves
  let R=null;
  function drawRoad(){dirtyRoad=false;const T=E.T,c=L.curve(T,!E.open,.7),n=c.x.length,cl=!E.open,at=i=>cl?C.wrap(i,n):C.clamp(i,0,n-1);R=c;LEN=0;
    const nx=[],nz=[],k=[];for(let i=0;i<n;i++){const a=at(i-1),b=at(i+1),dx=c.x[b]-c.x[a],dz=c.z[b]-c.z[a],l=Math.hypot(dx,dz)||1;nx.push(-dz/l);nz.push(dx/l);if(i||cl)LEN+=Math.hypot(c.x[i]-c.x[at(i-1)],c.z[i]-c.z[at(i-1)])}
    for(let i=0;i<n;i++){const a=at(i-2),b=at(i+2),x=nx[a]*nz[b]-nz[a]*nx[b],d=Math.hypot(c.x[b]-c.x[a],c.z[b]-c.z[a])||1;k.push(x/d)}// curvature, + towards the right-hand side
    const off=(i,s,e)=>{const r=c.w[i]/2+e,q=k[i]*s;return q>.02?Math.min(r,.97/q):r},P=(i,s,e,h)=>{const r=off(i,s,e);return[c.x[i]+nx[i]*s*r,c.h[i]+h,c.z[i]+nz[i]*s*r]};
    const rp=[],ru=[],wp=[],wc=[],sp=[],Q=(o,a,b,d,e)=>o.push(...a,...b,...d,...a,...d,...e),m=cl?n:n-1,red=[.45,.006,.012],wht=[.66,.68,.7];let d=0;
    for(let i=0;i<m;i++){const j=at(i+1),a=P(i,-1,0,0),b=P(i,1,0,0),e=P(j,1,0,0),f=P(j,-1,0,0);Q(rp,a,b,e,f);for(const v of[a,b,e,a,e,f])ru.push(v[0]/5,v[2]/5);
      const col=Math.floor(d/1.8)%2?red:wht;d+=Math.hypot(c.x[j]-c.x[i],c.z[j]-c.z[i]);
      for(const s of[1,-1]){const A=[P(i,s,0,0),P(i,s,.04,.5),P(i,s,.34,.5),P(i,s,.36,0)],B=[P(j,s,0,0),P(j,s,.04,.5),P(j,s,.34,.5),P(j,s,.36,0)];for(let q=0;q<3;q++){Q(wp,A[q],B[q],B[q+1],A[q+1]);for(let z=0;z<6;z++)wc.push(...col)}
        if(c.h[i]>.05||c.h[j]>.05){const lo=t=>c.h[t]>L.DECK.solid?-L.DECK.thick:-c.h[t]-.02;Q(sp,P(i,s,.36,0),P(i,s,.36,lo(i)),P(j,s,.36,lo(j)),P(j,s,.36,0))}}
      if(c.h[i]>L.DECK.solid&&c.h[j]>L.DECK.solid){const t=-L.DECK.thick;Q(sp,P(i,-1,.36,t),P(i,1,.36,t),P(j,1,.36,t),P(j,-1,.36,t))}}
    for(let i=0,next=0,s=0;i<n;i++){if(i)s+=.7;if(c.h[i]<L.DECK.solid+.3||s<next)continue;next=s+9;const x=c.x[i],z=c.z[i],h=c.h[i]-L.DECK.thick;if(c.x.some((v,j)=>c.h[j]<c.h[i]-1&&Math.hypot(v-x,c.z[j]-z)<c.w[j]/2+1))continue;for(let q=0;q<8;q++){const a=q/8*TAU,b=(q+1)/8*TAU;Q(sp,[x+Math.cos(a)*.4,0,z+Math.sin(a)*.4],[x+Math.cos(a)*.4,h,z+Math.sin(a)*.4],[x+Math.cos(b)*.4,h,z+Math.sin(b)*.4],[x+Math.cos(b)*.4,0,z+Math.sin(b)*.4])}}
    const set=(m,p,u,c)=>{m.geometry.dispose();const g=m.geometry=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(u)g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();if(m===G.road){const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i))}};
    set(G.road,rp,ru);set(G.wall,wp,null,wc);set(G.side,sp);
    {const j=Math.max(0,c.seg.indexOf(T.start)),dir=T.dir<0?Math.PI:0;G.lineG.position.set(c.x[j],c.h[j]+.03,c.z[j]);G.lineG.rotation.y=-Math.atan2(-nx[j],nz[j])+dir;G.line.scale.set(1,c.w[j],1)}
    G.dots.clear();T.pts.forEach((p,i)=>{const on=sel&&sel.t==='p'&&sel.i===i,s=new THREE.Sprite(on?mats.dotSel:E.open&&i===T.pts.length-1?mats.dotEnd:mats.dot);s.position.set(p[0],p[3]+.1,p[1]);s.scale.setScalar(on?.034:.025);s.renderOrder=9;G.dots.add(s)});
    G.floor.material=mats[T.theme];G.road.material=T.theme==='outdoor'&&mats.tar||mats.road;if(T.theme==='outdoor'&&!treePics.ok)treePics();S.background.setHex(T.theme==='outdoor'?0x7f98ab:0x0a0d10)}
  function runCheck(){checkAt=0;probs=E.open?[]:L.check(L.clean(E.T));G.bads.clear();for(const p of probs)if(p.at){const s=new THREE.Sprite(mats.bad);let h=0,b=1e9;if(R)for(let i=0;i<R.x.length;i++){const d=Math.hypot(R.x[i]-p.at[0],R.z[i]-p.at[1]);if(d<b){b=d;h=R.h[i]}}s.position.set(p.at[0],h+.1,p.at[1]);s.scale.setScalar(.07);G.bads.add(s)}ui()}
  function frame(){const X=E.T.pts.map(p=>p[0]),Z=E.T.pts.map(p=>p[1]),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Z),d=Math.max(...Z),v=Math.tan(cam.fov*Math.PI/360),asp=cam.aspect*(innerWidth<=760?1:Math.max(.4,1-420/innerWidth));to.x=(a+b)/2;to.z=(c+d)/2;to.d=C.clamp(Math.max((b-a+26)/2/v/asp,(d-c+26)/2/v*.95),45,620)}
  const focus=at=>{to.x=at[0];to.z=at[1];to.d=Math.min(to.d,70)};

  // ---- Controls
  const ray=new THREE.Raycaster(),pl=new THREE.Plane(new V3(0,1,0),0),V2=new THREE.Vector2();
  const ground=(x,y,h=0)=>{V2.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(V2,cam);pl.constant=-h;const o=new V3();return ray.ray.intersectPlane(pl,o)?[o.x,o.z]:null};
  const onScreen=(x,h,z)=>{const v=new V3(x,h,z).project(cam);return v.z<1?[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]:[-999,-999]};
  function hit(x,y,touch){let b=touch?30:17,o=null;E.T.pts.forEach((p,i)=>{const q=onScreen(p[0],p[3]+.1,p[1]),d=Math.hypot(q[0]-x,q[1]-y);if(d<b){b=d;o={t:'p',i}}});if(o)return o;
    b=touch?34:24;E.T.items.forEach((p,i)=>{for(const h of p[0]==='tree'||p[0]==='light'?[.5,3,6]:[.6]){const q=onScreen(p[1],h,p[2]),d=Math.hypot(q[0]-x,q[1]-y);if(d<b){b=d;o={t:'i',i}}}});if(o)return o;
    // the road itself, the highest bit under the pointer first
    if(R){let bi=-1,bh=-1;const n=R.x.length;for(let i=0;i<n;i++){if(R.h[i]<=bh)continue;const g=ground(x,y,R.h[i]);if(g&&Math.hypot(g[0]-R.x[i],g[1]-R.z[i])<R.w[i]/2){let d=1e9;for(let j=Math.max(0,i-12);j<Math.min(n,i+13);j++){const e=Math.hypot(g[0]-R.x[j],g[1]-R.z[j]);if(e<d){d=e;bi=j}}bh=R.h[i]}}if(bi>=0)return{t:'r',i:bi}}return null}
  const area=$('mainCard'),mine=e=>ev.on&&!e.target.closest('.page,#bar');const touches=new Map();let D=null,pinch=null;
  area.addEventListener('pointerdown',e=>{if(!mine(e))return;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();area.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
    if(touches.size===2){D=null;const [a,b]=[...touches.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2};return}
    const h=e.button===0&&!e.shiftKey?hit(e.clientX,e.clientY,e.pointerType==='touch'):null;D={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,h,rot:e.button===2||e.button===0&&e.shiftKey,moved:false};
    if(h&&h.t!=='r'&&!tool){sel=h;tab=h.t==='p'?'shape':'items';const q=h.t==='p'?E.T.pts[h.i]:E.T.items[h.i],g=h.t==='p'?ground(e.clientX,e.clientY,q[3]):ground(e.clientX,e.clientY);D.q=q;D.off=g?(h.t==='p'?[q[0]-g[0],q[1]-g[1]]:[q[1]-g[0],q[2]-g[1]]):[0,0];dirtyRoad=true;ui()}});
  area.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId)){if(mine(e)){const h=tool?null:hit(e.clientX,e.clientY);area.style.cursor=tool?'copy':h?h.t==='r'?'copy':'grab':''}else area.style.cursor='';return}
    touches.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&touches.size===2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),an=Math.atan2(b[1]-a[1],b[0]-a[0]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;to.d=C.clamp(to.d*pinch.d/Math.max(20,d),18,620);to.yaw+=Math.atan2(Math.sin(an-pinch.a),Math.cos(an-pinch.a));pan(x-pinch.x,y-pinch.y);pinch={d,a:an,x,y};return}
    if(!D)return;const dx=e.clientX-D.x,dy=e.clientY-D.y;if(!D.moved&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<5)return;
    if(!D.moved&&D.q)mark();D.moved=true;D.x=e.clientX;D.y=e.clientY;
    if(D.q){const h=D.h.t==='p'?D.q[3]:0,g=ground(e.clientX,e.clientY,h);if(!g)return;const X=C.clamp(g[0]+D.off[0],-300,300),Z=C.clamp(g[1]+D.off[1],-300,300);if(D.h.t==='p'){D.q[0]=X;D.q[1]=Z;if(E.open&&D.h.i>=E.T.pts.length-2)E.head=endHead(E.T);changed()}else{D.q[1]=X;D.q[2]=Z;const m=G.items.children.find(c=>c.userData.i===D.h.i);if(m)put(m,D.q);changed()}}
    else if(D.rot){to.yaw+=dx*.006;to.pitch=C.clamp(to.pitch+dy*.005,.25,1.54);top=false;ui()}else pan(dx,dy)});
  const end=e=>{if(!touches.delete(e.pointerId))return;if(touches.size<2)pinch=null;if(!D)return;const d=D;D=null;if(d.moved||e.type==='pointercancel')return;
    if(tool&&!d.rot){const g=ground(d.sx,d.sy);if(!g)return;if(E.T.items.length>=LIM.items){toast('That is the most scenery one track can have.');return}mark();E.T.items.push([tool,C.clamp(g[0],-300,300),C.clamp(g[1],-300,300),q64(tool==='tree'?Math.random()*TAU:aim(g))]);sel={t:'i',i:E.T.items.length-1};changed({items:true});return}
    if(d.h&&d.h.t==='r'){if(E.T.pts.length>=LIM.pts){toast('That is the most points one track can have.');return}const i=d.h.i,s=R.seg[i];if(E.open&&s>=E.T.pts.length-1)return;mark();E.T.pts.splice(s+1,0,[R.x[i],R.z[i],R.w[i],R.h[i]]);if(E.T.start>s)E.T.start++;sel={t:'p',i:s+1};tab='shape';changed();return}
    if(!d.h&&!d.rot&&sel){sel=null;dirtyRoad=true;ui()}};
  area.addEventListener('pointerup',end);area.addEventListener('pointercancel',end);area.addEventListener('contextmenu',e=>{if(mine(e))e.preventDefault()});
  area.addEventListener('wheel',e=>{if(!mine(e))return;e.preventDefault();const a=ground(e.clientX,e.clientY),k=Math.exp(C.clamp(e.deltaY,-240,240)*.0011),d=C.clamp(to.d*k,18,620),f=1-d/to.d;to.d=d;if(a){to.x+=(a[0]-to.x)*f;to.z+=(a[1]-to.z)*f}},{passive:false});
  function pan(dx,dy){const k=2*view.d*Math.tan(cam.fov*Math.PI/360)/innerHeight,s=Math.sin(view.yaw),c=Math.cos(view.yaw),up=dy*k/Math.max(.35,Math.sin(view.pitch));to.x=C.clamp(to.x+s*dx*k+c*up,-300,300);to.z=C.clamp(to.z-c*dx*k+s*up,-300,300)}
  // directions are kept in 64 steps, the same as in a share code
  const q64=a=>(Math.round(a/TAU*64)&63)*TAU/64;
  // new scenery faces the nearest bit of road
  function aim(g){let b=1e9,o=0;if(R)for(let i=0;i<R.x.length;i++){const d=Math.hypot(R.x[i]-g[0],R.z[i]-g[1]);if(d<b){b=d;o=Math.atan2(-(R.z[i]-g[1]),R.x[i]-g[0])}}return((o%TAU)+TAU)%TAU}
  function remove(){if(!sel)return;if(sel.t==='i'){mark();E.T.items.splice(sel.i,1);sel=null;changed({items:true});return}if(E.T.pts.length<=(E.open?2:LIM.minPts)){toast('A track needs at least '+LIM.minPts+' points.');return}
    mark();E.T.pts.splice(sel.i,1);if(E.T.start>=sel.i&&E.T.start>0)E.T.start--;E.head=endHead(E.T);sel=null;changed()}
  addEventListener('keydown',e=>{if(!ev.on||!$('share').hidden||/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName||'')&&e.target.type!=='range')return;const z=e.ctrlKey||e.metaKey;
    if(z&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?step(fut,hist):step(hist,fut)}else if(z&&e.code==='KeyY'){e.preventDefault();step(fut,hist)}else if((e.code==='Delete'||e.code==='Backspace')&&sel){e.preventDefault();remove()}});

  // ---- Panel
  const NAMES={tree:'Tree',tyres:'Tyres',cone:'Cone',banner:'Board',stand:'Grandstand',light:'Floodlight'},ICON={tree:'M20 28V18M20 18L11 18L20 3L29 18Z',tyres:'M12 25H28M12 17H28M12 9H28',cone:'M9 27H31M14 26L19 5H21L26 26',banner:'M6 7H34V19H6ZM12 19V27M28 19V27',stand:'M6 27H34V7L26 7V14H18V21H6Z',light:'M20 28V10M11 5H29V10H11Z'};
  const btn=(box,name,d,f)=>{const b=document.createElement('button');b.type='button';const s=mkSvg();s.setAttribute('viewBox','0 0 40 30');s.setAttribute('aria-hidden','true');const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.append(p);b.append(s,name);b.onclick=f;$(box).append(b);return b};
  const mkSvg=()=>document.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [n,d,f] of PCS){const b=btn('ePcs',n,d,()=>piece(f));if(!f)b.dataset.undo=1}
  const kinds={};for(const k of L.ITEMS)kinds[k]=btn('eKinds',NAMES[k],ICON[k],()=>{tool=tool===k?null:k;if(tool)sel=null;dirtyRoad=true;ui()});
  for(const b of $('eTabs').children)b.onclick=()=>{tab=b.dataset.v;tool=null;ui()};for(const b of $('eSize').children)b.onclick=()=>{size=+b.dataset.v;ui()};
  for(const b of $('eTheme').children)b.onclick=()=>{if(E.T.theme===b.dataset.v)return;mark();E.T.theme=b.dataset.v;changed()};
  const num=(id,f,tag)=>{$(id).oninput=()=>{mark(tag+(sel?sel.i:''));f(+$(id).value);changed({items:tag==='a'})}};
  num('eW',v=>{E.T.pts[sel.i][2]=v},'w');num('eH',v=>{E.T.pts[sel.i][3]=v},'h');num('eAW',v=>{for(const p of E.T.pts)p[2]=v},'aw');num('eA',v=>{E.T.items[sel.i][3]=q64(v*Math.PI/180)},'a');
  $('eStart').onclick=()=>{mark();E.T.start=sel.i;changed()};$('eDel').onclick=remove;$('eItDel').onclick=remove;$('eFlip').onclick=()=>{mark();E.T.dir=-E.T.dir;changed()};
  $('eUndo').onclick=()=>step(hist,fut);$('eRedo').onclick=()=>step(fut,hist);$('eClose').onclick=closeLoop;
  $('eReopen').onclick=()=>{mark();E.open=true;E.head=endHead(E.T);sel=null;changed()};
  $('eView').onclick=()=>{top=!top;to.pitch=top?1.54:.95;if(top)to.yaw=Math.round((to.yaw+Math.PI/2)/TAU)*TAU-Math.PI/2;ui()};
  $('eNew').onclick=()=>{$('eNewBox').hidden=!$('eNewBox').hidden};for(const b of $('eNewBox').children)b.onclick=()=>start(b.dataset.t);
  $('eName').oninput=()=>{E.T.name=$('eName').value;draft();ui()};
  function start(kind){if(E)hist.push(snap());fut=[];begin(kind);tab=E.open?'build':'shape';tool=null;$('eNewBox').hidden=true;$('eName').value='';changed({items:true,now:true});frame()}
  const key=()=>{try{return L.encode(Object.assign({},E.T,{name:L.cleanName(E.T.name)}))+(E.open?'o':'')}catch(e){return''}};
  function ui(){if(!E)return;const T=E.T,P=sel&&sel.t==='p'&&T.pts[sel.i],I=sel&&sel.t==='i'&&T.items[sel.i],set=(id,v)=>{if(document.activeElement!==$(id)||$(id).type==='range')$(id).value=v};
    for(const b of $('eTabs').children)press(b,b.dataset.v===tab);for(const d of document.querySelectorAll('[data-e]'))d.hidden=d.dataset.e!==tab;for(const b of $('eSize').children)press(b,+b.dataset.v===size);for(const b of $('eTheme').children)press(b,b.dataset.v===T.theme);
    $('eOpen').hidden=!E.open;$('eShut').hidden=E.open;$('ePt').hidden=!P;$('eNoPt').hidden=!!P;$('eIt').hidden=!I;$('eNoIt').hidden=!!I;for(const k in kinds)press(kinds[k],tool===k);$('eUndo').disabled=!hist.length;$('eRedo').disabled=!fut.length;$('eView').textContent=top?'3D view':'Top view';
    if(P){set('eW',P[2]);$('eWv').textContent=P[2].toFixed(1)+' m';set('eH',P[3]);$('eHv').textContent=P[3].toFixed(1)+' m';$('eStart').disabled=T.start===sel.i}if(I){const a=Math.round(I[3]*180/Math.PI)%360;set('eA',a);$('eAv').textContent=a+'°';$('eA').disabled=I[0]==='tree'}
    {const w=T.pts.reduce((a,p)=>a+p[2],0)/T.pts.length;set('eAW',w);$('eAWv').textContent=w.toFixed(1)+' m'}
    $('eNoIt').textContent=tool?'Click the ground to place it. Click the button again when you are done.':'Pick something, then click the ground to place it. Click one that is already there to move or turn it.';
    const sv=savedAs&&savedAs===key();$('eSave').textContent=sv?'Saved':'Save';G.ring&&(G.ring.visible=!!I);if(I&&G.ring){G.ring.position.set(I[1],.06,I[2]);G.ring.scale.setScalar((L.ITEM_R[I[0]]||1)+.5)}
    $('eLen').textContent=Math.round(LEN)+' m · '+T.pts.length+' of '+LIM.pts+' points'+(E.open?' · loop still open':probs.length?'':checkAt?'':' · ready to drive');
    const U=$('eProb');U.textContent='';for(const p of probs.slice(0,5)){const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=p.msg;if(p.at)b.onclick=()=>focus(p.at);li.append(b);U.append(li)}
    $('eDrive').disabled=E.open||!!probs.length}
  function save(){if(E.open){toast('Close the loop before saving. Your work is kept as a draft until then.');return null}if(checkAt)runCheck();E.T.name=L.cleanName(E.T.name)||'My track';$('eName').value=E.T.name;
    try{E.k=MINE.put(E.T,E.k)}catch(e){toast(e.message);return null}savedAs=key();draft();ui();return E.k}
  $('eSave').onclick=()=>{if(save())toast(probs.length?'Saved. It can be driven once the red marks are fixed.':'Saved in My tracks.')};
  $('eShare').onclick=()=>{if(E.open){toast('Close the loop before sharing.');return}if(checkAt)runCheck();if(probs.length){toast('Fix the red marks before sharing.');return}if(save())share(E.T)};
  $('eDrive').onclick=()=>{if(checkAt)runCheck();if(E.open||probs.length)return;const k=save();if(!k)return;try{sessionStorage.setItem('fsk-drive','1')}catch(e){}loadTrack('my:'+k,'editor',false)};

  function ready(){if(E)return;const d=store.get('hks-draft');try{E=sane(d);const r=E.k&&MINE.get(E.k);if(E.k&&!r)E.k=null;if(r)savedAs=L.encode(r.T);tab=E.open?'build':'shape'}catch(e){begin('blank')}$('eName').value=E.T.name}
  return Object.assign(ev,{size(){const w=innerWidth,h=innerHeight,ph=w<=760;cam.aspect=w/h;if(ph)cam.setViewOffset(w,h,0,h*.22,w,h);else cam.setViewOffset(w,h,-210,0,w,h);cam.updateProjectionMatrix()},
    show(v){if(v===ev.on)return;ev.on=v;area.style.cursor='';if(v){ready();if(!built)build();this.size();frame();Object.assign(view,to);dirtyRoad=dirtyItems=true;checkAt=1;tool=null;ui();$('visor').hidden=true}else{$('share').hidden=true}
      if(POST){const p=POST.comp.passes[0],U=POST.grade.uniforms;p.scene=v?S:scene;p.camera=v?cam:camera;U.exposure.value=v?.9:NIGHT.on?1.1:DAY.exp;U.helmet.value=0;U.speed.value=0;U.vig.value=v?0:.35;U.ca.value=v?0:.0022;U.grain.value=v?.008:.03}else renderer.toneMappingExposure=v?.9:NIGHT.on?1.1:DAY.exp},
    esc(){if(!$('share').hidden)$('share').hidden=true;else if(tool){tool=null;ui()}else if(sel){sel=null;dirtyRoad=true;ui()}},
    fresh(){start('blank')},open(r){if(E.k===r.k)return;if(E)hist.push(snap());fut=[];E={T:L.clean(r.T),open:false,head:0,k:r.k};E.head=endHead(E.T);sel=null;tab='shape';$('eName').value=E.T.name;savedAs=key();changed({items:true,now:true});frame()},
    // a deleted track stays open as an unsaved draft if it was being edited
    forget(k){ready();if(E.k===k){E.k=null;savedAs='';draft()}},
    S,cam,view,to,onScreen,state:()=>({E,probs,R,sel,LEN}),
    draw(dt){if(dirtyRoad)drawRoad();if(dirtyItems)drawItems();if(checkAt&&performance.now()>checkAt&&!(D&&D.moved))runCheck();const e=1-Math.exp(-dt*12);for(const k in view)view[k]+=(to[k]-view[k])*e;
      const cp=Math.cos(view.pitch),dy=Math.sin(view.pitch)*view.d;cam.position.set(view.x-Math.cos(view.yaw)*cp*view.d,dy,view.z-Math.sin(view.yaw)*cp*view.d);cam.lookAt(view.x,0,view.z);G.sun.position.set(view.x+90,170,view.z+60);G.sun.target.position.set(view.x,0,view.z);
      for(const g of G.items.children)if(g.userData.p.tree)g.children[0].rotation.y=Math.atan2(cam.position.x-g.position.x,cam.position.z-g.position.z)
      if(POST){POST.grade.uniforms.time.value=(performance.now()/1000)%1000;POST.comp.render()}else renderer.render(S,cam)}})})();
