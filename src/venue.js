// ---- A real venue around its track (tracks.json: "venue"), instead of the standard hall. Everything here was placed from
// onboard videos: which stretches have tyres, stacked tyres or pipes, the carpeted islands, the parked race cars, the walls.
// Places round the lap are in 900ths of a lap from the start line; side 1 is the driver's left, -1 the right.
const VENUE=SEL.venue!=='bayswater'?null:(()=>{
 const at=f=>{const j=Math.round((REV?900-f:f)/900*N)%N;return j},lapOf=i=>{const f=i/N*900;return REV?(900-f)%900:f},L=REV?-1:1;
 // barrier rows by side; anywhere not listed has two stacked pipes
 const TYRES={1:[[0,76],[126,160],[215,432],[540,578],[610,652],[696,795],[828,900]],'-1':[[452,480],[517,600],[655,700],[736,775],[817,826]]},STACKS={1:[],'-1':[[76,114],[320,384]]};
 const kind=(i,side)=>{const f=lapOf(i),has=T=>T[side*L].some(([a,b])=>f>=a&&f<=b);return has(STACKS)?'stack':has(TYRES)?'tyre':'pipe'};
 // green carpet covers the islands: any floor with road somewhere on all four sides of it
 {const {w,h}=FLOOR,G=FIELD.road,X=[],Z=[];for(let z=0;z<h;z++)for(let x=0;x<w;x++)if(G[z*w+x]){(X[z]=X[z]||[x,x])[1]=x;(Z[x]=Z[x]||[z,z])[1]=z}
  for(let z=0;z<h;z++)for(let x=0;x<w;x++)FIELD.blue[z*w+x]=!G[z*w+x]&&X[z]&&Z[x]&&x>X[z][0]&&x<X[z][1]&&z>Z[x][0]&&z<Z[x][1]?1:0}
 // the first corner and the straight before it are a darker, shinier concrete than the rest
 const dark=[];for(let f=850;f<=930;f+=3){const j=at(f%900);dark.push([tr.x[j],-tr.y[j]])}
 const shade=(x,z)=>{let d=1e9;for(const p of dark){const q=(p[0]-x)**2+(p[1]-z)**2;if(q<d)d=q}d=Math.sqrt(d);return d<4?1:d>9?0:(9-d)/5};
 // a point just behind the barrier on the driver's right, [x, z]
 const TRW=(j,off=.75)=>{const s=-L,d=tr.field.W[j]+off;return[tr.x[j]+tr.nx[j]*s*d,-(tr.y[j]+tr.ny[j]*s*d)]};
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=MAXANI;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
 const std=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness}),glow=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)});
 const add=(m,x,y,z,ry=0)=>{m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m},box=(w,h,d,m,x,y,z,ry)=>{const b=add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),x,y,z,ry);b.castShadow=b.receiveShadow=true;return b};
 const many=(geo,mat,M,shadow=true)=>{if(!M.length)return;const im=new THREE.InstancedMesh(geo,mat,M.length);M.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=shadow;im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im};

 function barriers(){const tyres=[],leds=[],pos=[],ix=[],E=new THREE.Euler(),Q4=new THREE.Quaternion(),ONE=new THREE.Vector3(1,1,1),R=.29,H=.2;
   const tyre=(x,y,z)=>{E.set((Math.random()-.5)*.05,Math.random()*6.3,(Math.random()-.5)*.05);tyres.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),Q4.setFromEuler(E).clone(),ONE))};
   TrackLib.walls(tr).forEach((wall,w)=>{const side=w?-1:1,q=wall.q;let next=0,s=0,led=0;
     for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=kind(a[6],side);
       if(k==='pipe'){next=s+l;const n=8;for(const [y,r] of[[.13,.13],[.38,.12]]){const o=pos.length/3;for(const e of[a,b])for(let v=0;v<n;v++){const t=v/n*Math.PI*2,u=.13+Math.cos(t)*r;pos.push(e[0]+e[3]*u,y+Math.sin(t)*r,-(e[1]+e[4]*u))}
           for(let v=0;v<n;v++){const p=o+v,p2=o+(v+1)%n;ix.push(p,p+n,p2,p2,p+n,p2+n)}}
         if(s>led){led=s+3.2;leds.push(new THREE.Matrix4().compose(new THREE.Vector3(a[0]+a[3]*.01,.385,-(a[1]+a[4]*.01)),Q4.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(b[1]-a[1],b[0]-a[0])).clone(),ONE))}}
       else while(next<s+l){const t=Math.max(0,(next-s)/l),x=a[0]+(b[0]-a[0])*t+a[3]*R,z=-(a[1]+(b[1]-a[1])*t+a[4]*R);for(let h=0;h<(k==='stack'?5:1);h++)tyre(x+(h?(Math.random()-.5)*.05:0),h*H,z+(h?(Math.random()-.5)*.05:0));next+=R*2+.015}
       s+=l}});
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
   const pipe=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x17191c,roughness:.42,side:THREE.DoubleSide}));pipe.castShadow=pipe.receiveShadow=true;scene.add(pipe);
   const prof=[[.17,.03],[.19,0],[.26,.005],[.288,.04],[R,.1],[.288,.16],[.26,.195],[.19,.2],[.17,.17]].map(p=>new THREE.Vector2(...p));
   many(new THREE.LatheGeometry(prof,18),new THREE.MeshStandardMaterial({color:0x1b1c1e,roughness:.86,side:THREE.DoubleSide}),tyres);
   many(new THREE.BoxGeometry(.3,.035,.02),glow(.15,2.4,.7),leds,false)}

 // a parked race car: a side profile given width, dark glass above it and a painted door number
 function car({x,z,a,base,acc,num,hatch}){const g=new THREE.Group(),paint=new THREE.MeshPhysicalMaterial({color:base,roughness:.35,clearcoat:.8,clearcoatRoughness:.15,envMapIntensity:.7}),trim=std(acc,.4),blk=std(0x101113,.6),S=new THREE.Shape();
   S.moveTo(-2.15,.3);S.lineTo(-2.2,.6);S.lineTo(hatch?-2.05:-2.12,.9);S.lineTo(-1.3,.95);S.lineTo(.95,.92);S.lineTo(1.95,.78);S.lineTo(2.18,.6);S.lineTo(2.2,.26);S.lineTo(1.72,.26);S.absarc(1.34,.3,.38,0,Math.PI,false);S.lineTo(-.94,.24);S.absarc(-1.32,.3,.38,0,Math.PI,false);S.closePath();
   const mesh=(geo,m,px=0,py=0,pz=0)=>{const q=new THREE.Mesh(geo,m);q.position.set(px,py,pz);q.castShadow=q.receiveShadow=true;g.add(q);return q},ex=(s,d,b)=>new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,curveSegments:10}).translate(0,0,-d/2);
   mesh(ex(S,1.62,.05),paint);const T=new THREE.Shape(),back=hatch?-2.0:-1.42;T.moveTo(back,.95);T.lineTo(back+.42,1.33);T.lineTo(.12,1.36);T.lineTo(.92,.93);T.closePath();mesh(ex(T,1.32,.06),new THREE.MeshPhysicalMaterial({color:0x0c0f12,roughness:.08,clearcoat:1}));
   mesh(new THREE.BoxGeometry(.12-back-.36,.05,1.36),paint,(back+.48)/2,1.4,0);for(const s of[-1,1]){for(const [u,y,r,l] of[[.52,1.17,-.5,.95],[back+.24,1.15,.72,.6],[-.45,1.16,1.5,.42]]){const p=mesh(new THREE.BoxGeometry(l,.07,.03),paint,u,y,s*.72);p.rotation.z=r}
     mesh(new THREE.BoxGeometry(4,.12,.03),trim,0,.42,s*.865);for(const u of[-1.32,1.34]){const w=mesh(new THREE.CylinderGeometry(.31,.31,.24,24),blk,u,.31,s*.74);w.rotation.x=Math.PI/2;const r=mesh(new THREE.CylinderGeometry(.2,.2,.02,20),std(0xd6d9dc,.35,.5),u,.31,s*.87);r.rotation.x=Math.PI/2}
     const n=mesh(new THREE.PlaneGeometry(.62,.42),new THREE.MeshStandardMaterial({map:canvas(192,130,(c,w,h)=>{c.fillStyle='#f4f5f6';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='italic 800 112px "Saira Condensed",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(num,w/2,h/2+6)}),roughness:.5}),-.1,.68,s*.875);if(s<0)n.rotation.y=Math.PI;
     mesh(new THREE.BoxGeometry(.05,.13,.34),glow(.9,.92,.85),2.12,.66,s*.55);mesh(new THREE.BoxGeometry(.05,.12,.36),std(0x9c1016,.3),hatch?-2.12:-2.2,.72,s*.58)}
   mesh(new THREE.BoxGeometry(1.1,.012,.5),trim,1.42,.89,0).rotation.z=-.125;mesh(new THREE.BoxGeometry(.3,.05,1.6),blk,2.14,.24,0);mesh(new THREE.BoxGeometry(.3,.04,1.4),trim,-2.05,hatch?1.38:1.14,0);
   g.scale.setScalar(.94);g.position.set(x,0,z);g.rotation.y=a;scene.add(g)}

 function build(){const W=HALL.W,D=HALL.D,HT=HALL.HT,x0=cx-W/2,x1=cx+W/2,z0=-cy-D/2,z1=-cy+D/2,orange=std(0xc8431c,.55),black=std(0x121315,.75),blue=std(0x1d3f86,.5,.3),steel=std(0x6c7278,.5,.6);
   barriers();CARS.forEach(car);
   const noise=(c,w,h,n,a)=>{for(let i=0;i<n;i++){c.fillStyle='rgba('+(Math.random()<.6?'0,0,0':'255,255,255')+','+(Math.random()*a).toFixed(3)+')';c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*5,1+Math.random()*3)}};
   const brick=canvas(512,512,(c,w,h)=>{c.fillStyle='#38383a';c.fillRect(0,0,w,h);for(let y=0;y<32;y++)for(let x=-1;x<9;x++){const v=62+Math.random()*14|0;c.fillStyle='rgb('+v+','+v+','+(v+2)+')';c.fillRect(x*64+(y%2)*32+1,y*16+1,62,14)}noise(c,w,h,1200,.08)});
   const ribs=(col,dk)=>canvas(256,256,(c,w,h)=>{for(let x=0;x<w;x++){const s=.5+.5*Math.sin(x/w*Math.PI*16);c.fillStyle=s>.4?col:dk;c.fillRect(x,0,1,h)}noise(c,w,h,500,.06)});
   const face=(w,h,tex,rx,ry,x,y,z,r,o={})=>{const t=tex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);const m=add(new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial(Object.assign({map:t,roughness:.8},o))),x,y,z,r);m.receiveShadow=true;return m};
   const white=ribs('#d9dcd9','#b3b7b5'),dkroof=ribs('#8a8f92','#686d70'),shutter=canvas(64,256,(c,w,h)=>{for(let y=0;y<h;y+=8){c.fillStyle='#8b9196';c.fillRect(0,y,w,8);c.fillStyle='#636a70';c.fillRect(0,y+6,w,2)}});
   // south and east: brick painted black; north and west: white sheeting with roller doors and a strip of windows
   face(W,HT,brick,W/4,HT/4,cx,HT/2,z1,Math.PI);face(D,HT,brick,D/4,HT/4,x1,HT/2,-cy,-Math.PI/2);face(W,HT,white,W/4,1,cx,HT/2,z0,0);face(D,HT,white,D/4,1,x0,HT/2,-cy,Math.PI/2);
   for(const u of[.1,.24,.38]){face(5,4.4,shutter,1,1,x0+W*u,2.2,z0+.04,0,{metalness:.4,roughness:.5})}for(const u of[.12,.26])face(5,4.4,shutter,1,1,x0+.04,2.2,z0+D*u,Math.PI/2,{metalness:.4,roughness:.5});
   const win=glow(2.1,2.25,2.4);add(new THREE.Mesh(new THREE.PlaneGeometry(W*.46,1.1),win),x0+W*.26,HT-1.5,z0+.05);add(new THREE.Mesh(new THREE.PlaneGeometry(D*.8,1.1),win),x0+.05,HT-1.5,-cy,Math.PI/2);
   const roof=face(W,D,dkroof,W/4,D/6,cx,HT,-cy,0);roof.rotation.x=Math.PI/2;
   // skylight sheets, roof beams, wall columns, and the posts that stand in the islands: orange with a black base
   const sky=[],beam=[],post=[],base=[],M4=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z);for(let x=x0+9;x<x1-4;x+=12)for(let z=z0+10;z<z1-4;z+=16)sky.push(M4(x,HT-.03,z));many(new THREE.BoxGeometry(1.1,.03,6),glow(1.5,1.55,1.6),sky,false);
   for(let z=z0+6;z<z1-2;z+=9){beam.push(M4(cx,HT-.55,z));post.push(M4(x1-.2,HT/2,z));post.push(M4(x0+.2,HT/2,z))}many(new THREE.BoxGeometry(W,.42,.2),blue,beam);
   for(let x=x0+6;x<x1-2;x+=9)post.push(M4(x,HT/2,z1-.2));
   const inner=[];for(let x=x0+9;x<x1-6;x+=1)for(let z=z0+8;z<z1-6;z+=1)if(C.sdf(tr.cfield,x,-z)<-.75&&!inner.some(p=>Math.hypot(p[0]-x,p[1]-z)<13)&&!CARS.some(k=>Math.hypot(k.x-x,k.z-z)<3.1))inner.push([x,z]);
   for(const [x,z] of inner){post.push(M4(x,HT/2,z));base.push(M4(x,1.1,z))}many(new THREE.BoxGeometry(.28,HT,.28),orange,post);many(new THREE.BoxGeometry(.52,2.2,.52),black,base);
   // flags hung between the posts
   const FC=[0xf4f4f4,0xd52b2b,0x1f57c4,0xe9c21c,0x1c1d20,0x2a9a4c],flags=[[],[],[],[],[],[]];inner.forEach(([x,z],i)=>{const o=inner.slice(i+1).filter(p=>Math.hypot(p[0]-x,p[1]-z)<20).slice(0,1)[0];if(!o)return;const l=Math.hypot(o[0]-x,o[1]-z),r=-Math.atan2(o[1]-z,o[0]-x);for(let u=1.2;u<l-1;u+=1.35){const m=new THREE.Matrix4().makeRotationY(r);m.setPosition(x+(o[0]-x)*u/l,4.35,z+(o[1]-z)*u/l);flags[(u*10+i|0)%6].push(m)}});
   flags.forEach((F,i)=>many(new THREE.PlaneGeometry(1,.7),new THREE.MeshStandardMaterial({color:FC[i],roughness:.9,side:THREE.DoubleSide}),F));
   // framed posters along the black walls
   {const P=[[],[],[],[]];let i=0;for(let z=z0+8;z<z1-3;z+=4.5)P[i++%4].push(M4(x1-.08,2.9+(i%2)*.35,z));P.forEach((A,k)=>many(new THREE.BoxGeometry(.05,.8,1.25),std([0xe8e9ea,0xb4262c,0x2c5fae,0xd9b32a][k],.6),A,false))}
   // lamps, plus the small coloured spots along the black walls
   const lm=HALL.lm=glow(9,8.9,8.6),lamp=LIGHTS.map(([x,z])=>M4(x,HALL.LY,z));many(new THREE.CylinderGeometry(.2,.3,.16,16),lm,lamp,false);many(new THREE.CylinderGeometry(.05,.2,.26,16),steel,LIGHTS.map(([x,z])=>M4(x,HALL.LY+.2,z)),false);
   const spots=[[],[]];for(let z=z0+4,i=0;z<z1;z+=4.5,i++)spots[i%2].push(M4(x1-.3,3.6,z));for(let x=x0+4,i=0;x<x1;x+=4.5,i++)spots[i%2].push(M4(x,3.6,z1-.3));many(new THREE.SphereGeometry(.07,8,6),glow(2.4,.5,5),spots[0],false);many(new THREE.SphereGeometry(.07,8,6),glow(5,.35,.3),spots[1],false);
   // start gantry with its lights, over the line and square to the straight
   {const j=0,x=tr.x[j],z=-tr.y[j],a=Math.atan2(tr.ny[j],tr.nx[j]),w=tr.field.W[j]+.7,g=new THREE.Group();const b=(l,h,d,m,px,py,pz)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(l,h,d),m);q.position.set(px,py,pz);q.castShadow=true;g.add(q)};
     for(const s of[-1,1]){b(.34,4.1,.34,black,s*w,2.05,0)}for(const y of[3.5,4.1])for(const d of[-.2,.2])b(w*2,.07,.07,black,0,y,d);for(let u=-w+.3;u<w;u+=.6)b(.05,.62,.05,black,u,3.8,0);
     const back=REV?-1:1,sign=canvas(1024,128,(c,W2,h)=>{c.fillStyle='#0c0d0f';c.fillRect(0,0,W2,h);c.fillStyle='#f2f4f5';c.font='800 92px "Saira Condensed",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('START / FINISH',W2/2,h/2+6)});
     for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(4,.5),new THREE.MeshStandardMaterial({map:sign,roughness:.6}));p.position.set(0,3.8,s*.25);p.rotation.y=s<0?Math.PI:0;g.add(p)}
     for(const s of[-1,1]){b(.3,.8,.2,black,s*1.6,3.05,0);[glow(3,.1,.08),glow(1.1,.6,.05),glow(.05,1,.2)].forEach((m,i)=>{for(const f of[-1,1]){const l=new THREE.Mesh(new THREE.CircleGeometry(.09,16),m);l.position.set(s*1.6,3.3-i*.25,f*.11);l.rotation.y=f<0?Math.PI:0;g.add(l)}})}
     g.position.set(x,0,z);g.rotation.y=a;scene.add(g)}
   // the black wall the road follows after the first corner; it ends where the road jogs right
   {const p=[];for(let f=41;f<=65;f+=2){const j=at(f),k=TRW(j);p.push(k)}for(let i=0;i<p.length-1;i++){const [ax,az]=p[i],[bx,bz]=p[i+1],l=Math.hypot(bx-ax,bz-az);box(l+.05,4.6,.2,black,(ax+bx)/2,2.3,(az+bz)/2,-Math.atan2(bz-az,bx-ax))}}
   // pit entry gantry off the top hairpin
   {const j=at(742),[x,z]=TRW(j,2.4),a=Math.atan2(tr.ny[j],tr.nx[j]);const g=new THREE.Group(),b=(l,h,d,px,py)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(l,h,d),black);q.position.set(px,py,0);q.castShadow=true;g.add(q)};b(.14,3.3,.14,-1.9,1.65);b(.14,3.3,.14,1.9,1.65);b(3.9,.12,.12,0,3.3);
     const sign=canvas(512,96,(c,w,h)=>{c.fillStyle='#f2f4f5';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='800 78px "Saira Condensed",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('PIT ENTRY',w/2,h/2+5)});for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.5),new THREE.MeshStandardMaterial({map:sign,roughness:.6}));p.position.set(0,2.95,s*.08);p.rotation.y=s<0?Math.PI:0;g.add(p)}
     g.position.set(x,0,z);g.rotation.y=a;scene.add(g)}
   // the pit building beside the straight: cream upper wall, windows onto the track, black fence in front
   {const px=x0+3.4,len=46,pz=-tr.y[0]+4;box(6.8,3,len,std(0xcdbf9f,.85),px,HT-1.5-1.2,pz);box(.1,1.25,len,black,x0+9.4,.62,pz);for(let z=pz-len/2+2;z<pz+len/2;z+=4)add(new THREE.Mesh(new THREE.PlaneGeometry(3,1),glow(1.1,1,.85)),x0+6.85,HT-2.6,z,Math.PI/2)}}
 // spare karts lined up in the pits
 function karts(){for(let i=0;i<9;i++){const x=cx-HALL.W/2+8,z=-tr.y[0]-12+i*2.6;if(C.sdf(tr.cfield,x+1,-z)>-1.2)continue;const m=kartMesh(0x1c9ad6,false,{empty:true,liv:Object.assign({num:11+i,helm:'#f2f2f2',suit:'#22262c'},RENTAL)});m.position.set(x,0,z);m.rotation.y=-.5}}
 // x, z, bearing, paint: where each one stands and which way it faces
 const CARS=[[21.3,30.3,1.3,0x1f3f96,0xb3202b,5],[20.6,35.2,1.4,0xc22a2a,0xf2f2f2,28],[19.2,40,1.2,0xaab0ae,0x8d9391,64],[30,18.3,2.9,0xf0f1f2,0x2a5fb8,3],[8.2,16.7,3.4,0xe4e21a,0x121314,11],[-5.4,15.5,1.65,0x1b46b0,0xf2f2f2,17],[-6.4,3.6,1.85,0xf3f3f1,0xd32a22,8],
  [-3,-40.6,2.76,0xc01c22,0xf2f2f2,1],[3.2,-38.7,2.85,0x9d1a1e,0x2a0c0d,70],[-24.9,-40,2,0xf4f4f2,0x1d9150,2,1],[2.2,-15.4,3.02,0x1f9a4d,0xf1f1ee,34]].map(([x,z,a,base,acc,num,hatch])=>({x,z,a,base,acc,num,hatch}));
 return{shade,build,karts}})();
