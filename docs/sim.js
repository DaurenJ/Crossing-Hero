const cities=['Tokyo','Paris','London','New York','Amsterdam','Singapore','Dubai','Astana']
const lanes=[6,2,4,4,4,4,6,6],leftHand=[0,2,5],duration=[90,60,65,72,75,70,80,85]
// Stable city IDs keep existing stars attached to the right place.
const tour=[1,2,5,3,4,6,7,0],diagonalSlope=.52
const lengths=[3.52,3.65,6.4,5.1,1.9,1.7,4.4,5.9,8]
const rand=Math.random,pick=a=>a[Math.floor(rand()*a.length)]
class Round{
 constructor(level,endless=false,fx=()=>{}){
 this.level=level;this.rank=tour.indexOf(level);this.diagonal=level===0;this.endless=endless;this.fx=fx;this.time=0;this.limit=duration[level]
 this.n=lanes[level];this.h=this.n*1.5;this.left=leftHand.includes(level)
 this.cars=0;this.people=0;this.goalP=[20,24,27,29,32,35,38,40][this.rank];this.goalC=[22,41,46,50,55,68,76,82][this.rank]
 this.rescue=9+rand()*2;this.rescueCount=0;this.deadline=0;this.slowDue=4;this.rushDue=7
 this.fastLimit=Math.floor(this.limit*.86);this.longest=0;this.patience=[8,10,11,13,13,15,16,20][this.rank]
 this.boostUntil=0;this.readyAt=0;this.bonus=0;this.chain=0;this.batchPeople=0;this.batchCars=0;this.clean=true
 this.stop=false;this.walk=false;this.errors=0;this.stress=0;this.wait=0;this.jam=0;this.alert=0;this.horn=0;this.stepSound=0;this.priority=false
 this.side=[];this.sideTime=0;this.streams=[];this.walkers=[];this.next=2;this.id=0
 for(let i=0;i<this.n;i++){
 let x=(i+.5)*3-this.h,l={x,dir:Math.sign(x)*(this.left?1:-1),cars:[],next:rand()*2}
 this.streams.push(l)
 const front=(this.diagonal?-9:-5)-i%3*3
 this.spawn(l,front,level===2&&i===0?2:i%2?1:0)
 this.spawn(l,front-11,0)
 }
 for(let i=0;i<4;i++)this.person(i%2?1:-1,true)
 }
 spawn(l,p,type){
 let t=type??pick([0,0,0,1,...(this.rank||this.endless?[2,4,5]:[]),...(this.rank>=2||this.time>65?[3,3]:[])])
 const prev=l.cars.at(-1)
 if(prev&&prev.p-prev.len<p+3)return false
 if(type==null&&this.time>=this.rescue&&!(this.level===4&&Math.abs(l.x)<2)){
 t=this.rescueCount++===0?6:pick([6,7])
 this.rescue=this.time+18+(this.n-2)*1.6+rand()*6
 }
 if(this.level===4&&Math.abs(l.x)<2)t=8
 if(this.level===2&&type==null&&Math.abs(l.x)>4&&this.time>=(l.busDue??6)&&t<6){
 t=2;l.busDue=this.time+12
 }
 let len=lengths[t]
 let max=(t===5?3.5:t>=6&&t<8?9:5+rand()*2.6)*(1+this.difficulty*.035)
 l.cars.push({t,len,p,max,v:max,delay:0,color:Math.floor(rand()*7),pass:false,scored:false})
 return true
 }
 get difficulty(){return this.rank+(this.endless?Math.min(13,this.time/18):0)}
 person(s,ready=false){
 let t=pick(this.level===1?[1,1,1,0,3]:[0,0,1,2,3,4,5,6,7]),id=this.id++
 let impatient=false,slow=false
 if(!ready&&this.time>=this.slowDue){slow=true;t=2;this.slowDue=this.time+19+rand()*5}
 else if(!ready&&this.time>=this.rushDue){impatient=true;t=3;this.rushDue=this.time+14+rand()*5}
 let row=this.walkers.filter(a=>a.s===s&&a.state<2).length
 this.walkers.push({id,s,t,impatient,slow,x:-s*(this.h+.75+Math.floor(row/2)%4*.97),z:this.diagonal?(ready?-diagonalSlope*(this.h+.75)-row*.87:-9):s*(ready?.54+row*.87:this.level===3?2.24:6+rand()*3),state:ready?1:0,speed:(slow?.73:impatient?1.24:1)*[2.62,3.1,2.24,3.32,2.45,2.3,2.55,2.78][t]*(.93+rand()*.16+(this.n-2)*.085),age:0,phase:rand()*6,odd:!ready&&!slow&&!impatient&&rand()<.086?pick([1,2,3]):0,pause:0})
 }
 fault(){
 if(this.alert>0)return
 this.clean=false;this.chain=0;this.alert=1.25;this.errors++;this.fx('brake')
 }
 line(l){return this.diagonal?-6.5:this.level===3&&l.dir===1?-7.6:-2.75}
 whistle(){
 if(this.rank===0||this.over||this.time<this.readyAt||!this.walkers.some(w=>w.state===2))return false
 this.boostUntil=this.time+2
 this.readyAt=this.time+5
 this.fx('whistle')
 return true
 }
 toggle(){
 if(this.over)return
 this.stop=!this.stop;if(!this.stop)this.deadline=0;this.walk=false;this.fx(this.stop?'stop':'go')
 if(!this.stop||this.side.length||this.walkers.some(w=>w.state===2))return
 for(let l of this.streams)for(let a of l.cars){
 if(a.scored||a.pass)continue
 let gap=this.line(l)-a.p
 if(gap<-.001||a.v>.25&&gap<a.v*a.v/16){
 a.pass=true
 }else if(gap<a.v*a.v/14.6&&a.v>5.5&&!this.priority&&(this.rank||this.time>12))this.fault()
 }
 }
 tick(dt){
 const motionDt=dt*1.08
 if(this.over)return
 this.time+=dt;this.alert-=dt;this.horn-=dt;this.stepSound-=dt
 const crossing=this.walkers.some(w=>w.state===2)
 const urgent=this.streams.some(l=>l.cars.some(a=>(a.t===6||a.t===7)&&!a.scored))
 if(urgent&&!this.priority)this.fx('siren')
 if(urgent&&this.stop){
 if(!this.deadline)this.deadline=this.time+3
 if(this.time>=this.deadline){
 this.fault();this.stop=false;this.deadline=0;this.fx('go')
 }
 }else this.deadline=0
 this.priority=urgent
 const held=this.stop||crossing||this.side.length>0
 let busy=false,oldest=0,stuck=0
 // Alternate rushes with gaps where the player can switch cleanly.
 const wave=Math.sin(this.time*.44+this.level)
 const intensity=Math.min(1,this.time/24)*(.20+.018*this.rank)
 for(let l of this.streams){
 l.next-=dt*(1+wave*intensity)
 if(l.next<=0&&this.spawn(l,-32))l.next=(this.rank?3.1+rand()*2.1:2.55+rand()*1.55)/(1+this.difficulty*.04)
 let leader=null
 for(let a of l.cars){
 let emergency=a.t===6||a.t===7

 if(!held&&a.p>this.line(l))a.pass=true
 let stop=held&&!a.pass&&!a.scored
 let limit=Math.min(stop?this.line(l):Infinity,leader?leader.p-leader.len-.75:Infinity)
 let gap=Math.max(0,limit-a.p)
 let target=Math.min(a.max,Math.sqrt(2*4.8*gap),leader?leader.v+gap*1.35:Infinity)
 a.v=Math.max(0,Math.min(a.v+motionDt*(a.len>5?3.35:5.25),Math.max(target,a.v-motionDt*8.3)))
 let advance=Math.min(gap,a.v*motionDt)
 if(advance<a.v*motionDt)a.v=0
 a.p+=advance
 if(a.v<.6&&a.p<0){a.delay+=dt;this.longest=Math.max(this.longest,a.delay);oldest=Math.max(oldest,a.delay*(emergency?1.65:1));stuck++
 if(a.delay>7&&this.horn<=0){this.fx('horn');this.horn=6}
 }
 else a.delay=0
 if(!a.scored&&a.p-a.len>(this.diagonal?6.25:this.level===3&&l.dir<0?7.6:2.3)){a.scored=true;this.cars++;this.batchCars++;this.fx('pass')}
 if(!a.scored&&(a.pass||a.p>this.line(l)+.01))busy=true
 leader=a
 }
 while(l.cars.length&&l.cars[0].p>42)l.cars.shift()
 }
 this.walk=this.stop&&!busy&&!urgent
 // Only release cross traffic while the main lanes are locked.
 if(this.level===3){
 this.sideTime-=dt
 if(this.walk&&this.sideTime<=0){
 this.side.push({p:-this.h-3.2,t:1,len:3.65,v:10,color:0});this.sideTime=1.12
 }
 for(let a of this.side)a.p+=a.v*motionDt
 while(this.side.length&&this.side[0].p>this.h+7){this.side.shift();this.cars++}
 }
 this.next-=dt*(1-wave*intensity)
 if(this.next<=0&&this.walkers.length<42){
 let s=rand()<.5?1:-1;this.person(s);if(rand()<.32)this.person(-s)
 this.next=(1.65+rand()*1.05)/(1+this.difficulty*.043)
 }
 let waiting=0,maxAge=0,actualAge=0
 for(let s of [-1,1]){
 let row=0,last=Infinity
 for(let w of this.walkers){
 if(w.s!==s)continue
 let old=w.x,oz=w.z
 if(w.state<2){
 let tx=-s*(this.h+.75+Math.floor(row/2)%4*.97),tz=this.diagonal?-diagonalSlope*(this.h+.75)-row%2*.87-Math.floor(row/8)*.92:s*(.52+row%2*.87+Math.floor(row/8)*.92)
 let dx=tx-w.x,dz=tz-w.z,r=Math.hypot(dx,dz),f=Math.min(1,w.speed*motionDt/(r||1))
 w.x+=dx*f;w.z+=dz*f
 w.state=r<.12?1:0
 if(w.state===1)w.queued=true
 if(w.queued)w.age+=dt
 if(this.walk&&row===0&&w.state===1&&last-w.x*s>1.34){w.state=2;w.z=this.diagonal?w.x*s*diagonalSlope:.6*s}
 else{row++;waiting++;actualAge=Math.max(actualAge,w.age);maxAge=Math.max(maxAge,w.age*(w.impatient?1.4:1))}
 }
 if(w.state===2){
 if(this.walk&&w.odd&&w.x*s>-.4&&!w.done){w.done=true;w.pause=w.odd===3?.58:1.1}
 if(this.time<this.boostUntil)w.pause=0
 if(!this.walk)w.pause=Math.min(w.pause,.16)
 w.pause-=dt
 let progress=w.x*s,room=last-progress-1.28
 // Only one diagonal occupies the middle of the X at a time.
 if(this.diagonal&&progress<=-1.25&&progress>-2&&this.walkers.some(other=>
 other.state===2&&other.s!==s&&Math.abs(other.x)<1.25))room=Math.min(room,-1.25-progress)
 if(w.pause<=0)w.x+=s*Math.max(0,Math.min(w.speed*motionDt*(this.walk?1:1.32)*(this.time<this.boostUntil?1.5:1)/(this.diagonal?Math.hypot(1,diagonalSlope):1),room))
 if(this.diagonal)w.z=w.x*s*diagonalSlope
 last=w.x*s
 if(last>this.h+1.05){w.state=3;this.people++;this.batchPeople++}
 else if(this.stepSound<0){this.fx('step');this.stepSound=.28}
 }else if(w.state===3){
 w.z+=(this.diagonal?1:s)*w.speed*motionDt*(Math.abs(w.x)>this.h+2.55?1:.18);w.x+=s*Math.max(0,Math.min(w.speed*motionDt,this.h+3.46-w.x*s))
 }
 w.moving=Math.abs(w.x-old)+Math.abs(w.z-oz)>.0001
 if(w.moving)w.phase+=motionDt*w.speed*4.1*(w.state===2&&this.time<this.boostUntil?1.5:1)
 }}
 this.walkers=this.walkers.filter(w=>w.state!==3||Math.abs(w.z)<(this.level===3?2.6:20))
 this.longest=Math.max(this.longest,actualAge)
 const pressure=this.endless?1+Math.min(.6,this.time/270):1
 this.wait=pressure*Math.max(maxAge/(this.diagonal?34:21+this.n*1.35),waiting/(19+this.n))
 this.jam=pressure*Math.max(oldest/(this.diagonal?34:20+this.n*1.35),stuck/(this.n*7))
 this.stress=Math.max(this.stress,this.wait,this.jam)
 // A clean cycle requires real throughput in both directions.
 if(this.wait>.82||this.jam>.82)this.clean=false
 if(!this.stop&&!this.side.length&&!this.walkers.some(w=>w.state===2)&&this.batchPeople>=2&&this.batchCars>=2){
 this.chain=this.clean?Math.min(5,this.chain+1):0
 this.bonus+=10*this.chain
 if(this.chain)this.fx('chain',this.chain)
 this.batchPeople=this.batchCars=0;this.clean=true
 }
 this.score=Math.max(0,this.people*15+this.cars*10+this.bonus-this.errors*25)
 if(this.errors>=5||this.wait>=1||this.jam>=1)this.over='loss'
 else if(!this.endless&&(this.time>=this.limit||(this.people>=this.goalP&&this.cars>=this.goalC))){
 this.over=this.people>=this.goalP&&this.cars>=this.goalC?'win':'loss'
 const efficient=this.time<=this.fastLimit+1e-8&&this.longest<=this.patience+1e-8
 this.stars=this.over!=='win'?0:this.errors>=2||this.stress>.88?1:!this.errors&&efficient?3:2
 }
 }
}
if(typeof module!=='undefined')module.exports=Round
