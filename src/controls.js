// Controls: what each action is bound to, the list on the Settings page where keys can be changed, the steady camera
// switch and the first-drive walkthrough. Inlined into game.html at build time, ahead of the input code.

// ---- Keys. Every action has up to three; changes are saved on this device under hks-keys (only what differs from standard).
const ACTS={
  up:{n:'Throttle',d:['KeyW','ArrowUp']},
  dn:{n:'Brake',s:'Hold it at a standstill to reverse',d:['KeyS','ArrowDown','Space']},
  lf:{n:'Steer left',d:['KeyA','ArrowLeft']},
  rt:{n:'Steer right',d:['KeyD','ArrowRight']},
  lookL:{n:'Look left',d:['KeyQ']},
  lookR:{n:'Look right',d:['KeyE']},
  cam:{n:'Change camera',s:'Helmet, chase, trackside, broadcast',d:['KeyC']},
  steady:{n:'Steady camera on or off',s:'No shaking, bouncing or tilting in the helmet view',d:['KeyB']},
  reset:{n:'Reset kart',s:'The marshal puts you back on the track',d:['KeyR']},
  restart:{n:'Restart the session',s:'Not in online races',d:['KeyT']},
  mute:{n:'Sound on or off',d:['KeyM']}};
const BIND=(()=>{const MAX=3,okCode=c=>typeof c==='string'&&/^[A-Z][A-Za-z0-9]{1,24}$/.test(c)&&!/^(Escape|F\d+|Meta|OS|Control|Alt|ContextMenu|CapsLock|NumLock|ScrollLock|PrintScreen|Pause|Tab|Unidentified)/.test(c);
  const map={},std=()=>{for(const a in ACTS)map[a]=ACTS[a].d.slice()};std();
  {const v=store.get('hks-keys');if(v&&typeof v==='object'&&!Array.isArray(v)){for(const a in ACTS)if(Array.isArray(v[a]))map[a]=[...new Set(v[a].filter(okCode))].slice(0,MAX);
    // a key that does two things after an update keeps the job the player gave it
    for(const a in ACTS)if(Array.isArray(v[a]))for(const b in ACTS)if(b!==a&&!Array.isArray(v[b]))map[b]=map[b].filter(c=>!map[a].includes(c))}}
  const same=a=>map[a].join()===ACTS[a].d.join(),save=()=>{const o={};let n=0;for(const a in ACTS)if(!same(a)){o[a]=map[a];n++}if(n)store.set('hks-keys',o);else try{localStorage.removeItem('hks-keys')}catch(e){}};
  let lay=null;try{navigator.keyboard.getLayoutMap().then(m=>{lay=m;keysUI()}).catch(()=>{})}catch(e){}
  const NM={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Space',Enter:'Enter',Backspace:'Backspace',Delete:'Del',Insert:'Ins',Home:'Home',End:'End',PageUp:'Pg Up',PageDown:'Pg Dn',ShiftLeft:'L Shift',ShiftRight:'R Shift',NumpadEnter:'Num Enter',NumpadAdd:'Num +',NumpadSubtract:'Num −',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backquote:'`'};
  // the letter printed on the player's own keyboard where the browser can tell, else the US one
  const label=c=>{const m=/^(Key|Digit|Numpad)([A-Z0-9])$/.exec(c),l=lay&&!/^(Arrow|Numpad)/.test(c)&&lay.get(c);if(l&&l.trim()&&l.length===1)return l.toUpperCase();return m?(m[1]==='Numpad'?'Num ':'')+m[2]:NM[c]||c.replace(/([a-z])([A-Z])/g,'$1 $2')};
  return{map,MAX,okCode,label,held:a=>map[a].some(c=>keys[c]),is:(a,c)=>map[a].includes(c),used:c=>Object.keys(ACTS).find(a=>map[a].includes(c))||null,
    changed:()=>Object.keys(ACTS).some(a=>!same(a)),standard(){std();save();keysUI()},
    // puts a key on an action (in place of its i-th key, or as one more) and takes it off whatever had it; returns that action
    set(a,i,c){const was=this.used(c);if(was===a&&map[a][i]===c)return null;for(const b in ACTS)map[b]=map[b].map((k,j)=>k===c&&!(b===a&&j===i)?null:k);
      if(i<map[a].length)map[a][i]=c;else map[a].push(c);for(const b in ACTS)map[b]=map[b].filter(Boolean);save();keysUI();return was&&was!==a?was:null},
    drop(a,i){map[a].splice(i,1);save();keysUI()}}})();

// ---- Steady camera: for anyone the shaking makes feel unwell. Only the picture changes, the kart drives the same.
let STEADY=store.get('hks-steady');if(typeof STEADY!=='boolean')try{STEADY=matchMedia('(prefers-reduced-motion:reduce)').matches}catch(e){STEADY=false}
function setSteady(v,say){STEADY=v;store.set('hks-steady',v);press($('oSteady'),v);if(say)flash('Steady camera '+(v?'on':'off'),v?'No shaking, bouncing or tilting':'')}
press($('oSteady'),STEADY);$('oSteady').onclick=()=>setSteady(!STEADY);

// ---- The list on the Settings page
const kbd=(t,cls)=>{const k=document.createElement('kbd');k.textContent=t;if(cls)k.className=cls;return k};
const CAP={a:null,i:0};// the key being set, if any
function keysUI(){const T=$('keyRows');if(!T)return;T.textContent='';
  for(const a in ACTS){const tr=document.createElement('tr'),n=document.createElement('td'),k=document.createElement('td');n.textContent=ACTS[a].n;if(ACTS[a].s){const s=document.createElement('small');s.textContent=ACTS[a].s;n.append(s)}
    const L=BIND.map[a],slot=(i,t,cls,say)=>{const on=CAP.a===a&&CAP.i===i,b=document.createElement('button');b.type='button';b.className='key '+(on?'wait':cls);b.textContent=on?'Press a key':t;b.setAttribute('aria-label',ACTS[a].n+': '+(on?'press a key now':say));b.dataset.a=a;b.dataset.i=i;b.onclick=()=>{if(on)capEnd();else{CAP.a=a;CAP.i=i;capUI()}};k.append(b)};
    L.forEach((c,i)=>slot(i,BIND.label(c),'',BIND.label(c)+', change'));if(L.length<BIND.MAX)slot(L.length,L.length?'+':'Not set',L.length?'add':'none',L.length?'add another key':'not set, choose a key');
    tr.append(n,k);T.append(tr)}
  $('keyStd').hidden=!BIND.changed();$('keyDel').hidden=!(CAP.a&&CAP.i<BIND.map[CAP.a].length);
  for(const [id,a] of [['bCam','cam'],['bReset','reset'],['bMute','mute']]){const c=BIND.map[a][0],el=$(id);if(c)el.dataset.key=BIND.label(c);else delete el.dataset.key;el.title=ACTS[a].n+(c?' ('+BIND.label(c)+')':'')}
  $('bMenu').dataset.key='Esc';if(TOUR.on)TOUR.draw()}
function capUI(){keysUI();const b=$('keyRows').querySelector('.wait');if(b)b.focus()}
function capEnd(){if(!CAP.a)return;const a=CAP.a,i=CAP.i;CAP.a=null;keysUI();const b=[...$('keyRows').querySelectorAll('.key')].find(x=>x.dataset.a===a&&+x.dataset.i===i);if(b)b.focus()}
// runs before every other key handler, so the key being chosen does nothing else
addEventListener('keydown',e=>{if(!CAP.a)return;if(e.code==='Tab'){capEnd();return}e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(e.code==='Escape'){capEnd();return}
  if(!BIND.okCode(e.code)){toast(e.code?'That key can\'t be used. Pick another one.':'The game can\'t read that key. Pick another one.');return}
  const a=CAP.a,was=BIND.set(a,CAP.i,e.code);capEnd();if(was)toast(BIND.label(e.code)+' was on "'+ACTS[was].n+'". It\'s now "'+ACTS[a].n+'".'+(BIND.map[was].length?'':' "'+ACTS[was].n+'" has no key any more.'),6)},true);
addEventListener('keyup',e=>{if(e.target&&e.target.classList&&e.target.classList.contains('key')&&e.code==='Space')e.preventDefault()},true);
addEventListener('pointerdown',e=>{if(CAP.a&&!(e.target.closest&&e.target.closest('.key,#keyDel')))capEnd()},true);
$('keyDel').onclick=()=>{if(CAP.a){const a=CAP.a,i=CAP.i;CAP.a=null;BIND.drop(a,i)}};
$('keyStd').onclick=()=>{CAP.a=null;BIND.standard();toast('All keys are back to standard.')};

// Keep controller focus inside the current dialog or menu page.
function padFocus(el){
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'center',inline:'nearest'});
  el.classList.add('padFocus');
  el.addEventListener('blur',()=>el.classList.remove('padFocus'),{once:true});
}
function padMenu(dir,accept,back,start,tab){
  const root=['share','hello','results','mainCard'].map($).find(el=>!el.hidden);
  if(!root)return;
  if(CAP.a){capEnd();return}
  if(back){
    if(root===$('share'))$('shClose').click();
    else if(root===$('hello'))TOUR.skip();
    else if(root===$('results'))$('toMenu').click();
    else if(page!=='drive'){go('drive');padFocus($('bResume').hidden?$('go'):$('bResume'))}
    else resume();
    return;
  }
  if(root===$('mainCard')){
    if(start&&running&&!over){resume();return}
    if(tab){
      const tabs=[...$('tabs').children];
      const i=tabs.findIndex(b=>b.dataset.go===page);
      const next=tabs[(i+tab+tabs.length)%tabs.length];
      next.click();padFocus(next);return;
    }
  }
  const items=[...root.querySelectorAll('button:enabled,input[type=range]:enabled')]
    .filter(el=>el.getClientRects().length);
  if(!items.length)return;
  const current=items.includes(document.activeElement)?document.activeElement:
    items.find(el=>['bResume','go','helloGo','again','shClose'].includes(el.id))||
    items.find(el=>el.closest('.page'))||items[0];
  if(accept||start){
    padFocus(current);
    current.click();
    return;
  }
  const horizontal=Math.abs(dir)===1;
  if(horizontal&&current.type==='range'){
    dir>0?current.stepUp():current.stepDown();
    current.dispatchEvent(new Event('input',{bubbles:true}));
    current.dispatchEvent(new Event('change',{bubbles:true}));
    return;
  }
  // Prefer controls in the same row or column, including offscreen rows.
  const r=current.getBoundingClientRect();
  let best=current,score=Infinity;
  for(const el of items){
    const t=el.getBoundingClientRect();
    const dx=(t.left+t.right-r.left-r.right)/2,dy=(t.top+t.bottom-r.top-r.bottom)/2;
    const along=(horizontal?dx:dy)*Math.sign(dir);
    if(along<2)continue;
    const across=Math.abs(horizontal?dy:dx);
    const gap=Math.max(0,horizontal?Math.max(t.top-r.bottom,r.top-t.bottom):Math.max(t.left-r.right,r.left-t.right));
    const cost=along+across*.35+gap*3;
    if(cost<score){best=el;score=cost}
  }
  padFocus(best);
}

const PAD={was:[],used:false,look:0,dir:0,repeat:0,gp:null,poll(){
  let gp=null;
  try{gp=navigator.getGamepads&&Array.from(navigator.getGamepads()).find(g=>g&&g.connected)}catch(e){}
  if(!gp||!this.gp||gp.index!==this.gp.index){
    this.was=[];this.look=0;this.used=false;this.dir=0;
  }
  this.gp=gp;
  if(!gp)return;
  const b=i=>!!gp.buttons[i]?.pressed;
  const hit=i=>{const n=b(i),h=n&&this.was[i]===false;this.was[i]=n;return h};
  const a=hit(0),back=hit(1),x=hit(2),y=hit(3),lb=hit(4),rb=hit(5),start=hit(9);
  const sx=gp.axes[0]||0,sy=gp.axes[1]||0;
  if(gp.buttons.some(x=>x.pressed||x.value>.3)||Math.abs(sx)>.4)this.used=true;
  this.look=(b(4)?1:0)-(b(5)?1:0);
  if(!$('menu').hidden){
    const dir=b(12)?-2:b(13)?2:b(14)?-1:b(15)?1:
      Math.max(Math.abs(sx),Math.abs(sy))<.55?0:Math.abs(sx)>Math.abs(sy)?Math.sign(sx):2*Math.sign(sy);
    const now=performance.now(),move=dir&&(dir!==this.dir||now>=this.repeat);
    if(move)this.repeat=now+(dir===this.dir?120:380);
    this.dir=dir;
    if(move||a||back||start||lb||rb)padMenu(dir,a,back,start,Number(rb)-Number(lb));
    return;
  }
  this.dir=0;
  if(start){showMenu();return}
  if(!running||paused)return;
  if(y)cycleCam();
  if(x)resetPlayer();
  if(a&&TOUR.on)TOUR.next();
}};
// ---- Walkthrough: a practice session with one thing to try at a time. It's offered once, and always there on the Drive page.
const TOUR=(()=>{const T={on:false,i:0,ok:0,m:{}};
  const pad=()=>PAD.used,touchy=()=>!$('touch').hidden&&!pad();
  // [title, words on keys, on a gamepad, on a touch screen, done when, show only if]
  const S=[
   ['Go','Hold {up} to drive.','Hold the right trigger to drive.','Hold GO to drive.',()=>player.vx>3.5],
   ['Steer','Use {lf} and {rt}. Try one of each.','Use the left stick. Try both ways.','Use ◀ and ▶. Try one of each.',dt=>{const m=T.m;if(player.steer>.12)m.l=(m.l||0)+dt;if(player.steer<-.12)m.r=(m.r||0)+dt;return m.l>.15&&m.r>.15}],
   ['Brake','Press {dn}. Brake in a straight line before the corner, then turn in. Holding it at a standstill reverses.','Squeeze the left trigger. Brake in a straight line before the corner, then turn in. Holding it at a standstill reverses.','Press BRAKE. Do it in a straight line before the corner, then turn in. Holding it at a standstill reverses.',dt=>{const m=T.m;if(player.brake>.3&&Math.abs(player.vx)>1)m.b=(m.b||0)+dt;return m.b>.3}],
   ['Look around','Hold {lookL} or {lookR} to see who is next to you.','Hold a shoulder button to see who is next to you.','',()=>Math.abs(HC.look)>.8,()=>!touchy()],
   ['Change the view','Press {cam} to go through helmet, chase, trackside and broadcast cameras.','Press Y (or triangle) to go through helmet, chase, trackside and broadcast cameras.','Tap the camera button on the right to go through helmet, chase, trackside and broadcast cameras.',dt=>{const m=T.m;if(camMode!==m.cam){m.cam=camMode;m.ct=0;m.mv=1}if(m.mv&&camMode<2)m.ct+=dt;return m.ct>1.5}],
   ['Stuck?','Press {reset} and the marshal puts you back on the track, facing the right way.','Press X (or square) and the marshal puts you back on the track, facing the right way.','Tap RESET and the marshal puts you back on the track, facing the right way.',()=>T.m.reset],
   ['Feeling queasy?','Press {steady} to switch a steady camera on or off: no shaking, bouncing or tilting in the helmet view. It\'s also in Settings.','The steady camera in Settings stops the shaking, bouncing and tilting in the helmet view.','The steady camera in Settings stops the shaking, bouncing and tilting in the helmet view.',()=>!pad()&&!touchy()&&STEADY!==T.m.steady],
   ['Set a lap','Cross the line to start the clock. Your best lap comes back as a ghost to chase. {esc} pauses: tracks, garage and races are in there, and Settings is where you change any key.','Cross the line to start the clock. Your best lap comes back as a ghost to chase. Start pauses: tracks, garage, races and settings are in there.','Cross the line to start the clock. Your best lap comes back as a ghost to chase. MENU pauses: tracks, garage, races and settings are in there.',()=>false]];
  const shown=()=>S.filter(s=>!s[5]||s[5]());
  function enter(){T.ok=0;T.m={cam:camMode,steady:STEADY,reset:false};T.draw()}
  T.draw=()=>{const L=shown(),s=S[T.i],P=$('tourTxt'),last=T.i===S.length-1,d=pad()?2:touchy()?3:1;T.d=d;$('tourN').textContent=(L.indexOf(s)+1)+' of '+L.length;$('tourT').textContent=s[0];P.textContent='';
    for(const part of s[d].split(/(\{\w+\})/)){const m=/^\{(\w+)\}$/.exec(part);if(!m){P.append(part);continue}const L2=m[1]==='esc'?['Esc']:BIND.map[m[1]].map(BIND.label);if(!L2.length){P.append('(no key set)');continue}L2.forEach((t,j)=>{if(j)P.append(j===L2.length-1?' or ':', ');P.append(kbd(t))})}
    $('tourNext').textContent=last?'Got it':T.ok?'Good':'Next';$('tourEnd').hidden=last;$('tour').classList.toggle('done',T.ok>0)};
  T.start=()=>{store.set('hks-tour',1);$('hello').hidden=true;if(TESTING){$('bMenu').textContent='Menu';$('toMenu').textContent='Menu';TESTING=false}setMode('practice');mode='practice';T.on=true;T.i=0;startSession();$('tour').hidden=false;document.body.classList.add('touring');enter()};
  T.end=()=>{if(!T.on)return;T.on=false;$('tour').hidden=true;document.body.classList.remove('touring')};
  T.next=()=>{if(!T.on)return;do T.i++;while(T.i<S.length&&S[T.i][5]&&!S[T.i][5]());if(T.i>=S.length){T.end();return}enter()};
  T.tick=dt=>{if(!T.on)return;if((pad()?2:touchy()?3:1)!==T.d){if(S[T.i][5]&&!S[T.i][5]())return T.next();T.draw()}
    if(T.ok){T.ok-=dt;if(T.ok<=0)T.next();return}if(S[T.i][4](dt)){T.ok=T.i===0?.7:1.1;T.draw()}};
  T.again=()=>{if(T.on)enter()};
  T.did=a=>{T.m[a]=true};
  $('tourNext').onclick=()=>{T.next();document.activeElement.blur()};$('tourEnd').onclick=()=>{T.end();document.activeElement.blur()};
  $('oTour').onclick=$('sTour').onclick=T.start;$('helloGo').onclick=T.start;
  T.skip=()=>{store.set('hks-tour',1);$('hello').hidden=true};$('helloNo').onclick=T.skip;
  // offered on the very first visit; anyone with laps, a name or settings from before already knows how to drive
  T.offer=()=>{if(TESTING||store.get('hks-tour'))return;let old=false;try{for(let i=0;i<localStorage.length;i++)if(/^hks-(trackbest|ghost-(?!on)|name|garage|tune|best)/.test(localStorage.key(i)))old=true}catch(e){old=true}if(old)return;$('hello').hidden=false;$('helloGo').focus()};
  return T})();
keysUI();
