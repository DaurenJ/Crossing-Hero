const $=id=>document.getElementById(id),icon=name=>'<svg><use href="#'+name+'"/></svg>'
let save={stars:[],best:0,sound:true},game,mode='menu',arm=0,ac,noise,lastAudio=0
try{Object.assign(save,JSON.parse(localStorage.crossingHero1||'{}'))}catch{}
function persist(){try{localStorage.crossingHero1=JSON.stringify(save)}catch{}}
function audio(){
 if(!save.sound||!window.AudioContext)return
 if(!ac){ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume()
}
function fx(k){
 if(!ac||!save.sound)return
 let now=ac.currentTime
 if(k==='pass'&&now-lastAudio<.52)return
 if(k==='pass')lastAudio=now
 let [hz,end,len,vol,noisy]=({siren:[690,1060,.56,.034],whistle:[1710,2250,.24,.033],stop:[620,330,.17,.06],go:[440,920,.16,.055],horn:[325,307,.23,.03],pass:[690,240,.54,.033,true],step:[490,100,.082,.042,true],brake:[1900,870,.29,.054,true],win:[430,1250,.43,.062],loss:[222,88,.45,.055]})[k]
 let gain=ac.createGain(),o=noisy?ac.createBufferSource():ac.createOscillator(),f=o
 if(noisy){o.buffer=noise;f=ac.createBiquadFilter();f.type='bandpass';o.connect(f)}
 else o.type=k==='horn'?'triangle':'sine'
 f.frequency.setValueAtTime(hz,now);f.frequency.exponentialRampToValueAtTime(end,now+len)
 gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(vol,now+len*.32);gain.gain.exponentialRampToValueAtTime(.0001,now+len)
 f.connect(gain);gain.connect(ac.destination);o.start();o.stop(now+len)
}
// Preserve access granted by the old route, including the next unplayed city.
if(!save.route){
 save.legacyThrough=save.stars.some(Boolean)?Math.min(7,save.stars.filter(Boolean).length):-1
 save.route=2;persist()
}
const unlocked=()=>tour.find(id=>!save.stars[id])??tour.at(-1)
const accessible=id=>id<=save.legacyThrough||save.stars[id]||id===unlocked()
function init(level,infinite=false){
 $('postcard').hidden=true
 cancelHold()
 city=level;half=lanes[city]*1.5;game=new Round(city,infinite,fx);arm=0
 street();town()
 $('place').textContent=(tour.indexOf(city)+1)+' · '+cities[city]
 $('weather').className=['','warm','','','','','',''][city]
}
function menu(level=city){
 init(level);mode='menu';$('menu').hidden=false;$('modal').hidden=$('hud').hidden=true
 game.streams.forEach((l,i)=>{l.cars[0].p=game.line(l)-.25-i%2*1.5;l.cars[0].color=i%2?1:0;l.cars[1].p=l.cars[0].p-l.cars[0].len-3.5;l.cars[1].color=3+i%3})
}
function start(infinite=false,level=city){
 audio();init(level,infinite);if(!infinite)preparePhoto(level);last=performance.now();lastTap=-Infinity;mode='play';$('menu').hidden=$('modal').hidden=true;$('hud').hidden=false;hud()
}
function dialog(title,details,buttons,grid=false){
 $('modal').hidden=false;document.querySelector('h2').textContent=title
 $('details').innerHTML=details;$('details').className=grid?'grid':''
 $('options').replaceChildren()
 for(let [content,action,label] of buttons){
 let b=document.createElement('button');b.innerHTML=content;b.onclick=action;b.ariaLabel=label
 if(label==='Continue'||label==='Next')b.className='primary'
 $('options').append(b)}
}
const home=[icon('home'),()=>menu(game.over==='win'?unlocked():city),'Home'],retry=['↻',()=>start(game.endless),'Restart']
function pause(){
 if(mode!=='play')return
 cancelHold();mode='pause'
 dialog(cities[city],game.score+' pts'+(game.endless?' · Best '+save.best:'<br><small class="rating">'+starGoal(game)+'</small>'),[home,retry,[icon('play'),resume,'Continue']])
}
function resume(){last=performance.now();mode='play';$('modal').hidden=true;audio()}
let advanceAt=0
function advance(now){
 if(mode!=='end'||game.over!=='win'||document.hidden||now<advanceAt)return
 const next=tour[game.rank+1]
 if(next!=null&&accessible(next))start(false,next)
}
function end(){
 cancelHold();mode='end';let g=game,win=g.over==='win',buttons=[home,retry]
 if(win){
 save.stars[city]=Math.max(g.stars,save.stars[city]||0)
 advanceAt=performance.now()+3000
 persist();fx('win');showPhoto(city,true);return
 }else if(g.endless)save.best=Math.max(save.best,g.score)
 persist();fx('loss')
 let result=g.endless?'Best '+save.best+'<br>':''
 dialog(g.errors>=5?'5 × !':g.wait>=1?'Crowded!':g.jam>=1?'Traffic jam!':"Time’s up",result+g.score+' pts<br>'+icon('walk')+g.people+(g.endless?'':'/'+g.goalP)+'　'+icon('car')+g.cars+(g.endless?'':'/'+g.goalC),buttons)
}
$('choose').onclick=()=>{
 mode='map';dialog('World tour','',[home],true)
 tour.forEach((i,rank)=>{
 let name=cities[i]
 let b=document.createElement('button');b.disabled=!accessible(i)
 b.innerHTML=(rank+1)+' · '+name+'<em>'+(b.disabled?'🔒':'★'.repeat(save.stars[i]||0)+'☆'.repeat(3-(save.stars[i]||0)))+'</em>'
 b.onclick=()=>menu(i);$('details').append(b)})
}
$('start').onclick=()=>start();$('endless').onclick=()=>start(true);$('pauseBtn').onclick=pause
$('sound').classList.toggle('off',!save.sound)
$('sound').onclick=()=>{save.sound=!save.sound;$('sound').classList.toggle('off',!save.sound);audio();fx('go');persist()}
let lastTap=-Infinity
function toggle(){
 const now=performance.now()
 if(mode!=='play'||now-lastTap<105)return
 lastTap=now
 game.toggle()
 hud()
}
const holdMs=350
let press=null
function cancelHold(){
 if(press)clearTimeout(press.timer)
 press=null
}
function blow(){
 if(!press||press.used||mode!=='play')return
 press.used=true
 game.whistle()
 hud()
}
function beginPress(id){
 if(mode!=='play'||press)return
 if(!game.rank){toggle();return}
 press={id,start:performance.now(),used:false,timer:setTimeout(blow,holdMs)}
}
function finishPress(id){
 if(!press||press.id!==id)return
 if(performance.now()-press.start>=holdMs)blow()
 const tap=!press.used
 cancelHold()
 if(tap)toggle()
}
$('hud').addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('#pauseBtn'))return
 beginPress(e.pointerId)
 if(press?.id===e.pointerId)$('hud').setPointerCapture(e.pointerId)
})
$('hud').addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('pointerup',e=>finishPress(e.pointerId))
addEventListener('pointercancel',e=>{if(e.pointerId===press?.id)cancelHold()})
addEventListener('blur',cancelHold)
addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();finishPress('space')}})
$('switch').onclick=e=>{if(!e.detail)toggle()}
addEventListener('keydown',e=>{
 if(e.code==='Space'){e.preventDefault();if(e.repeat)return
 if(mode==='play')beginPress('space');else if(mode==='menu')start();else if(mode==='pause')resume();else if(mode==='end'){let next=tour[game.rank+1];if(game.over==='win'&&next!=null&&accessible(next))start(false,next);else start(game.endless)}}
 if(e.code==='Escape'&&!e.repeat){if(mode==='photo')return album();if(mode==='album')return menu();if(mode==='pause')resume();else pause()}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend()}else {last=performance.now();if(mode==='end'&&game.over==='win'){advanceAt=last+3000;audio()}}})
function set(id,v){if($(id).dataset.v!==v){$(id).innerHTML=v;$(id).dataset.v=v}}
const ru=/^(ru|kk)/i.test(navigator.language)
const bubbles=[]
function reactions(g){
 let count=0
 function mark(x,y,z,symbol,danger){
 const [px,py]=project(x,y,z)
 if(py<80||py>H-40||px<3||px>W-3)return
 let node=bubbles[count++]
 if(!node){
 node=document.createElement('span')
 bubbles.push(node);$('moods').append(node)
 }
 node.hidden=false
 if(node.textContent!==symbol)node.textContent=symbol
 node.classList.toggle('angry',danger)
 node.style.transform='translate('+Math.round(Math.min(W-19,Math.max(px,19))-16)+'px,'+Math.round(py-32)+'px)'
 }
 for(let s of [-1,1]){
 let head=null
 for(let p of g.walkers){
 if(p.s!==s)continue
 if(p.state===2&&p.slow)mark(p.x,2.1,p.z,'👵',false)
 if(p.state<2&&p.queued&&(!head||p.age>head.age))head=p
 }
 if(head){
 let age=head.age*(head.impatient?1.4:1)
 if(age>=4||head.impatient)mark(head.x,2.35,head.z,age>=g.patience?'😡':head.impatient?'⏱':'😟',age>=g.patience)
 }
 }
 for(const l of g.streams){
 for(const a of l.cars){
 if(a.scored)continue
 if(a.t===6||a.t===7){mark(l.x,2.6,l.dir*(a.p-a.len*.5),'🚨',true);break}
 if(a.delay>=4){mark(l.x,a.len>4?3.1:1.8,l.dir*(a.p-a.len*.5),a.delay>=g.patience?'😡':'📣',a.delay>=g.patience);break}
 }
 }
 for(let i=count;i<bubbles.length;i++)bubbles[i].hidden=true
}
function hud(){
 let g=game,sec=Math.max(0,Math.ceil(g.limit-g.time))
 set('p',g.people+(g.endless?'':'<small>/'+g.goalP+'</small>'));set('c',g.cars+(g.endless?'':'<small>/'+g.goalC+'</small>'))
 set('timer',g.endless?'∞ '+g.score:Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'))
 reactions(g)
 let clearing=(!g.stop||g.priority)&&(g.side.length||g.walkers.some(w=>w.state===2))
 const signal=g.walk?icon('walk')+' ✓':clearing||g.stop?'•••':icon('car')+' ↑↓'
 const cooldown=Math.ceil(g.readyAt-g.time)
 const teach=g.rank>0&&cooldown<=0&&g.walkers.some(w=>w.state===2)&&!g.deadline
 const hint=g.boostUntil>g.time?icon('walk')+' ×1.5':cooldown>0?'↻ '+cooldown+'s':teach?(ru?'Зажми экран — люди ускорятся':'Hold screen to speed up walkers'):''
 $('state').classList.toggle('teach',!!teach)
 set('state',teach?'☝ '+hint:signal+(hint?'　'+hint:''))
 $('state').style.color=teach?'#fff':g.walk?'#64fca1':clearing||g.stop?gold:'#8bdbff'
 const urgent=g.deadline?'🚑 GO · '+Math.max(1,Math.ceil(g.deadline-g.time)):'🚑 GO ✓'
 $('warning').classList.toggle('clear',g.priority&&!g.deadline&&g.alert<=0)
 set('warning',g.alert>0?'! −25　'+g.errors+'/5':g.priority?urgent:g.wait>.72?icon('walk')+' !':g.jam>.72?icon('car')+' !':'')
 $('switch').classList.toggle('go',g.stop);set('switch',g.stop?icon('car')+' GO':icon('walk')+' STOP')
}
let last=performance.now(),slow=0
function frame(now){
 advance(now)
 let dt=Math.max(0,Math.min(.25,(now-last)*.001));last=now
 if(mode==='menu'&&!dirty&&dt<.031){last-=dt;requestAnimationFrame(frame);return}
 if(mode==='play'||mode==='menu'||dirty){
 clock+=dt
 if(mode==='play'){
 for(let left=dt;left>0;left-=1/60)game.tick(Math.min(left,1/60))
 hud();if(game.over)end()
 }
 arm+=((game.stop||mode==='menu'?1:0)-arm)*Math.min(1,dt*12)
 moving.length=0
 for(let l of game.streams)for(let a of l.cars)car(l,a)
 for(let a of game.side)car({side:true,dir:1},a)
 for(let w of game.walkers)person(w)
 hero(arm);render()
 if(game.over==='win'&&mode==='end'&&!game.captured){
 game.captured=true
 saveStreetView(city)
 }
 if(mode==='play'&&dt>.032&&++slow>39&&dpr>1){dpr=Math.max(1,dpr-.35);slow=0;resize()}
 }
 requestAnimationFrame(frame)
}
menu(unlocked());requestAnimationFrame(frame)

function starGoal(g,result=false){
 const unit=ru?' с':'s'
 const parts=[]
 if(!result||g.errors)parts.push(result?(ru?'Ошибки ':'Errors ')+g.errors:ru?'Без ошибок':'No errors')
 if(!result||g.time>g.fastLimit+1e-8)parts.push((result?Math.ceil(g.time)+' / ':'≤ ')+g.fastLimit+unit)
 if(!result||g.longest>g.patience+1e-8)parts.push((ru?'Ожидание ':'Wait ')+(result?Math.ceil(g.longest)+' / ':'≤ ')+g.patience+unit)
 return '★★★  '+parts.join(' · ')
}
