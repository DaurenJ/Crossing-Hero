const T=THREE,canvas=document.querySelector('canvas'),scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,10,-10,.1,250)
cam.position.set(10,64,60);cam.lookAt(0,0,0);cam.updateMatrixWorld()
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false}),renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true}):null
const ctx=gl?null:canvas.getContext('2d'),base=document.createElement('canvas')
const sun=new T.DirectionalLight(0xfff2d9,2.04)
sun.position.set(-5,10,4);scene.add(new T.HemisphereLight(0xfffaff,0xafaad9,1.77),sun)
const meshes={},mat=new T.MeshLambertMaterial(),dummy=new T.Object3D(),tint=new T.Color()
const geometries={b:new T.BoxGeometry(),o:new T.SphereGeometry(.5,10,7),c:new T.CylinderGeometry(.5,.5,1,12),f:new T.DodecahedronGeometry(.5)}
const sprites=new Map()
let fixed=[],moving=[],list=fixed,unit,scale,W,H,dpr=1.7,dirty=true,half=3,city=0,clock=0
const pool=[]
function group(x,z,a=0,y=0,s=1){
 if(list===moving){
 unit=pool[moving.length]??={items:[],parts:[]}
 unit.items.length=0
 }else unit={items:[]}
 unit.key=null;unit.x=x;unit.z=z;unit.y=y;unit.s=s;unit.a=a;unit.sin=Math.sin(a);unit.cos=Math.cos(a);list.push(unit)
}
function part(x,y,z,w,h,d,col,k='b'){
 let u=unit,s=u.s
 let q=u.parts?(u.parts[u.items.length]??=[]):[]
 q[0]=u.x+s*(x*u.cos+z*u.sin);q[1]=u.y+y*s;q[2]=u.z+s*(z*u.cos-x*u.sin);q[3]=w*s;q[4]=h*s;q[5]=d*s;q[6]=col;q[7]=k;q[8]=u.a;u.items.push(q)
}
function ball(x,y,z,w,h,d,c){part(x,y,z,w,h,d,c,'o')}
function post(x,y,z,w,h,c){part(x,y,z,w,h,w,c,'c')}
const ink='#233955',white='#fff9e8',gold='#ffbd19',red='#ff4546',glass='#38617b'
function shadow(x,z,w,d,y=.03){ball(x+.1,y,z-.06,w,.014,d,'#36466c')}
function resize(){
 sprites.clear()
 cam.position.set([0,3,6,7].includes(city)?3:7,64,60)
 cam.lookAt(0,0,0);cam.updateMatrixWorld()
 W=innerWidth;H=innerHeight
 let height=Math.max(19+half*1.05,(half*2+(city===0||city===3||city===6?12.6:10.2))*H/W,W/H*5),width=height*W/H
 Object.assign(cam,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});cam.updateProjectionMatrix()
 let r=Math.min(devicePixelRatio||1,dpr,2000/Math.max(W,H))
 scale=W/width
 if(gl){renderer.setPixelRatio(r);renderer.setSize(W,H,false)}
 else{canvas.width=base.width=W*r;canvas.height=base.height=H*r}
 dirty=true
}
addEventListener('resize',resize)
const m=cam.matrixWorldInverse.elements
function project(x,y,z){return [W/2+(m[0]*x+m[4]*y+m[8]*z)*scale,H/2-(m[1]*x+m[5]*y+m[9]*z)*scale]}
function batch(groups,prefix){
 for(let key in meshes)if(key.startsWith(prefix))meshes[key].count=0
 for(let u of groups)for(let [x,y,z,w,h,d,col,k,a] of u.items){
 let sh=col==='#36466c',key=prefix+(sh?'s':k)
 let mesh=meshes[key]
 if(!mesh){
 mesh=meshes[key]=new T.InstancedMesh(geometries[k],sh?new T.MeshBasicMaterial({transparent:true,opacity:.25,depthWrite:false}):mat,4096)
 mesh.frustumCulled=false;mesh.count=0;scene.add(mesh)}
 dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.set(w,h,d);dummy.updateMatrix()
 mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.set(col))
 }
 for(let key in meshes)if(key.startsWith(prefix)){let o=meshes[key];o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true}
}
// Canvas projection for devices where a WebGL context is unavailable.
const shades=new Map()
function shade(c,v){let key=c+v;if(!shades.has(key))shades.set(key,'rgb('+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*v)).join(',')+')');return shades.get(key)}
function paint(g,groups,ox=0,oy=0){
 g.setTransform(canvas.width/W,0,0,canvas.height/H,ox,oy)
 function poly(p,c){g.fillStyle=c;g.beginPath();for(let [x,y] of p)g.lineTo(x,y);g.closePath();g.fill();g.strokeStyle=c;g.lineJoin='round';g.lineWidth=.65;g.stroke()}
 for(let u of groups)for(let [x,y,z,w,h,d,c,k,a] of u.items){
 let [X,Y]=project(x,y,z)
 if(g.canvas===base&&(X+scale*(w+d)<0||X-scale*(w+d)>W||Y+scale*(h+d+w)<0||Y-scale*(h+d+w)>H))continue
 if(k!=='b'){
 let rx=w*scale/2,ry=Math.hypot(h*m[5],d*m[9])*scale/2
 if(k==='c'){ry=d*.35*scale;g.fillStyle=shade(c,.77);g.fillRect(X-rx,Y-h*scale*.36,2*rx,h*scale*.72);Y-=h*scale*.36}
 g.beginPath();g.ellipse(X,Y,rx,ry,0,0,7)
 if(c==='#36466c')g.fillStyle='rgba(29,44,73,.26)'
 else if(rx>3){let l=g.createLinearGradient(X-rx,Y-ry,X+rx*.5,Y+ry);l.addColorStop(0,shade(c,1.15));l.addColorStop(.48,c);l.addColorStop(1,shade(c,.72));g.fillStyle=l}
 else g.fillStyle=c
 g.fill();continue}
 let cs=Math.cos(a),sn=Math.sin(a),P=[]
 for(let [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])P.push(project(x+(i*w*cs+j*d*sn)/2,y+h/2,z+(j*d*cs-i*w*sn)/2))
 if(h>.035)for(let i=0;i<4;i++){
 let A=P[i],B=P[(i+1)%4],dy=h*scale*m[5]
 if(A[0]>B[0])poly([A,B,[B[0],B[1]+dy],[A[0],A[1]+dy]],shade(c,Math.abs(B[0]-A[0])<Math.abs(B[1]-A[1])?.66:.83))}
 poly(P,c)
 }
}
function sprite(u){
 let [x,y]=project(u.x,u.y,u.z),r=canvas.width/W,q=canvas.height/H
 if(x< -scale*6||x>W+scale*6||y< -scale*6||y>H+scale*6)return
 if(!u.key){paint(ctx,[u]);ctx.resetTransform();return}
 let buffer=sprites.get(u.key)
 if(!buffer){
 buffer=document.createElement('canvas')
 let vehicle=u.key[0]==='v',size=vehicle?u.size:3.1
 buffer.width=Math.ceil(scale*r*(vehicle?(u.side?size+2:4.9):size))
 buffer.height=Math.ceil(scale*q*(vehicle?size+5:5.6))
 paint(buffer.getContext('2d'),[u],buffer.width/2-x*r,buffer.height/2-y*q)
 if(sprites.size>=96)sprites.delete(sprites.keys().next().value)
 sprites.set(u.key,buffer)
 }
 ctx.drawImage(buffer,Math.round(x*r-buffer.width/2),Math.round(y*q-buffer.height/2))
}
function render(){
 if(gl){if(dirty)batch(fixed,'a');batch(moving,'d');renderer.render(scene,cam)}
 else{if(dirty)paint(base.getContext('2d'),fixed)
 ctx.resetTransform();ctx.drawImage(base,0,0)
 moving.sort((a,b)=>a.z-b.z+.167*(a.x-b.x));for(let u of moving)sprite(u)}
 dirty=false
}
function street(){
 fixed=[];list=fixed;group(0,0)
 part(0,-.25,0,160,.4,150,'#8ccb82')
 part(0,-.06,0,half*2,.12,140,['#566077','#65626a','#515461','#434e63','#786d68','#747981','#646978','#697587'][city])
 for(let i=-half+3;i<half;i+=3)for(let z=-42;z<43;z+=3)if(Math.abs(z)>(city===0?6:3))part(i,.009,z,.095,.015,1.5,i?white:gold)
 if(city===0){
 for(let s of [-1,1])for(let j=0;j<11;j++)part(s*(half-1.2),.021,j*.73-3.65,1.45,.012,.39,white)
 for(let dir of [-1,1]){
 for(let j=-12;j<=12;j++){
 const x=j*.705
 if(dir<0&&Math.abs(j)<2)continue
 group(x,x*dir*diagonalSlope,-dir*Math.atan(diagonalSlope))
 part(0,.015+dir*.003,0,.48,.015,1.85,white)
 }}
 group(0,0)
 }else for(let i=-half+.45;i<half-.2;i+=.77)part(i,.012,0,.47,.02,3.6,white)
 for(let s of [-1,1]){
 if(city!==2)part(s*(half-.16),.01,0,.08,.018,120,white)
 part(s*half/2,.012,city===0?-s*6.5:city===3&&s<0?-7.55:(leftHand.includes(city)?-s:s)*2.65,half-.4,.02,.2,white)
 part(s*(half+2.65),.055,0,5.3,.23,120,'#dcd7ce')
 for(let z=-40;z<=40;z+=1.6){
 part(s*(half+.13),.185,z,.26,.08,1.55,white)
 part(s*(half+2.7),.175,z,4.85,.01,.025,'#bebdc0')}
 if(city===0){for(let d of [-1,1])part(s*(half+.46),.2,d*half*diagonalSlope,.45,.06,2,gold)}
 else part(s*(half+.46),.2,0,.45,.06,3.55,gold)
 }
 if(city===1){
 for(let b of [-1,1])for(let i=0;i<3;i++)part(b*1.5,.02,b*(6+i*.46),2.32,.015,.19,gold)
 }
 if(city===3){
 part(0,.207,-5.48,120,.04,3.45,'#535e74')
 for(let b of [-1,1])part(0,.233,-5.48+b*1.57,120,.01,.095,white)}
 list=moving;resize()
}
function hero(up){
 group(-half-1.41,3.02,.5,.22,1.32);shadow(0,0,1.24,.8)
 for(let s of [-1,1])part(.16*s,.25,0,.24,.5,.32,ink)
 part(0,.72,0,.64,.61,.43,gold);part(0,.72,0,.67,.12,.45,white)
 ball(0,1.29,0,.91,.85,.8,'#ffb77e')
 for(let s of [-1,1])ball(.16*s,1.31,.38,.07,.13,.06,ink)
 post(0,1.64,0,.94,.22,ink);part(0,1.56,.39,.73,.08,.41,ink)
 post(0,1.71,0,.96,.06,white);post(0,1.777,0,.94,.06,ink);ball(0,1.65,.47,.15,.14,.08,gold)
 ball(-.42,.73,0,.29,.46,.34,white);ball(.55,.9+up*.3,0,.33,.34,.34,white)
 post(.61,1.02+up*.6,0,.07,1,ink)
 let [x,y]=project(-half-.35,1.21+up*1.3,2.68)
 Object.assign(document.querySelector('#sign').style,{left:x+'px',top:y+'px',opacity:up<.35?.18:1,width:scale*1.17+'px',fontSize:scale*.31+'px',transform:'translate(-50%,-50%) rotate('+(up-1)*25+'deg)'})
}
const colors=['#ff5546','#3abcff','#fffbeb','#37d8bc','#a493ed','#ff953e','#2789f6']
function car(l,a){
 let z=l.dir*(a.p-a.len/2),t=a.t,d=a.len
 if(Math.abs(z)>H/scale*.75+6)return
 if(l.side)group(z,-5.48,Math.PI/2,.235);else group(l.x,z,l.dir===1?0:Math.PI)
 if(!gl){unit.key='v'+[l.side?2:l.dir,t,t===0||t===2||t===3?a.color:0,a.v<1,t>=6&&t<8&&Math.sin(clock*16)>0].join('/');unit.size=d;unit.side=l.side}
 let c=t===1?gold:t===6?white:t===7||t===2&&city===2?red:t===8?'#27b9e9':colors[a.color]
 let big=d>4,w=big?2.17:1.94,h=big?2.04:1.22
 if(t===8)c='#f4f5ed'
 if(city===2&&t===2){
 part(0,1.5,0,w,1.15,d,red)
 part(0,1.83,0,w+.02,.51,d+.02,glass)
 h=3.09
 }
 shadow(0,0,w*1.37,d*1.22)
 if(t===4||t===5){
 for(let s of [-1,1])ball(0,.31,s*.63,.19,.66,.66,ink)
 part(0,.6,0,t===4?.6:.17,.34,1.36,c)
 part(0,.99,.56,.73,.1,.12,ink);part(0,1,0,.56,.7,.49,c)
 ball(0,1.59,0,.66,.65,.69,t===4?ink:gold);part(0,1.57,.31,.48,.21,.16,glass);return
 }
 for(let s of [-1,1])for(let b of [-1,1])ball(s*w*.46,.34,b*d*.32,.35,.72,.73,'#1d2a3c')
 part(0,.46,0,w,.34,d,ink)
 part(0,.735,0,w+.04,.63,d,c)
 let bus=t===2||t===8,truck=t===3||t===7
 if(truck){
 part(0,1.46,-.93,w,1.55,d-1.91,t===7?red:'#f9eadd')
 for(let i=-1;i<=1;i++)part(.48*i,2.26,-.93,.1,.06,d-2.12,'#bdc5ce')
 }
 let roof=bus||t===6?d-.18:truck?1.65:d*.64,mid=truck?d/2-.91:-.06
 part(0,h*.5+.47,mid,w-.16,h-.76,roof,glass)
 if(city===2&&t===2)part(0,2.02,0,w+.04,.29,d+.04,red)
 if(t===8)part(0,.73,0,w+.08,.19,d+.05,'#3681be')
 part(0,h-.14,mid,w-.14,.08,roof+.02,'#92d1e4')
 if(bus)for(let i=-d*.4;i<d*.48;i+=1.06)part(0,1.4,i,w-.12,.92,.12,c)
 if(!big)for(let s of [-1,1])part(.74*s,1.23,.08,.18,.56,.18,c)
 part(0,h+.16,mid-.04,w-.25,.27,big?roof:roof*.65,c)
 if(t===1){part(0,1.53,0,.87,.23,.38,ink);part(0,1.65,0,.71,.05,.32,white)}
 if(t===1)for(let i=-2;i<=2;i++)part(i*.115,1.69,0,.115,.03,.23,i%2?ink:gold)
 if(t===6){part(0,2.19,-.48,1,.06,.28,red);part(0,2.2,-.48,.28,.06,1,red)}
 if(t===7||t===6)for(let s of [-1,1])part(.4*s,2.27,d*.33,.6,.21,.34,Math.sin(clock*16)*s>0?red:'#249cff')
 if(bus)part(0,2.2,-.5,1.35,.16,1.75,'#d4e7eb')
 for(let s of [-1,1]){
 part(s*w*.34,.82,-d*.5,.42,.24,.09,a.v<1?'#ff2315':'#b32e44')
 part(s*w*.34,.83,d*.5,.47,.24,.1,'#fffac3')
 part(s*w*.52,1,mid+roof*.3,.2,.17,.26,c)}
 part(0,.57,d*.51,.76,.14,.06,ink)
 part(0,.64,-d*.51,.59,.16,.06,white)
}
function person(p){
 let t=p.t,s=p.s,k=t===1?.77:t===2?.92:1,wave=p.moving?Math.sin(p.phase):0
 let side=p.state===3?0:p.state===0?Math.PI:1.34
 let c=['#18acac','#ffb317','#b670cf','#fe633c','#3d8aff','#fb6c94','#fa5154','#68b64d'][t]
 let skin=['#ffc28c','#c78158','#ffcc9c','#985531'][p.id%4],hair=t===2?'#f7ece0':['#573833','#372c3b','#a5552c'][p.id%3]
 group(p.x,p.z,city===0?(p.state===3?0:s*Math.atan2(1,diagonalSlope)):(s===1?side:side-Math.PI),Math.abs(p.x)>half?.22:.03,k)
 if(!gl&&!p.odd&&p.age<13)unit.key='p'+[p.id%12,t,p.state,p.s,Math.round(wave*2)].join('/')
 shadow(0,0,.99,.72)
 for(let b of [-1,1]){
 part(.145*b,.26,wave*b*.2,.215,.42,.21,ink)
 part(.145*b,.11,wave*b*.2+.05,.24,.17,.31,white)}
 let y=.73+Math.abs(wave)*.07+Math.sin(clock*3+p.id)*.027-(p.pause>0&&p.odd===1?.22:0)
 part(0,y,0,.55,.62,.42,c)
 for(let b of [-1,1])ball(b*.34,y,-wave*b*.21,.22,.49,.25,skin)
 if(t===3||t===1)part(0,y+.07,-.31,.53,.57,.36,t===3?gold:red)
 ball(0,y+.57,0,.83,.82,.77,skin);ball(0,y+.79,-.08,.87,.57,.81,hair)
 for(let b of [-1,1])ball(b*.156,y+.6,.35,.081,.116,.07,ink)
 if(p.odd===3)part(.27,y+.2,.36,.19,.32,.08,ink)
 if(t===1||t===3||t===4){post(0,y+.98,0,t===4?1.04:.87,.14,t===4?'#ffdf93':c);part(0,y+.96,.39,.69,.08,.43,t===4?gold:c)}
 if(t===1)for(let i=-2;i<=2;i++)part(i*.115,1.69,0,.115,.03,.23,i%2?ink:gold)
 if(t===6){part(.52,.33,-.32,.32,.58,.56,gold);post(.5,.67,-.25,.05,.36,ink)}
 if(t===2){
 post(.43,.41,.25,.065,.82,ink)
 if(p.slow)ball(0,y+1.03,-.21,.42,.4,.41,hair)
 }
 if(t===5){for(let b of [-1,1])ball(.21*b,.15,.64,.16,.25,.26,ink)
 part(0,.46,.62,.62,.51,.58,'#ef8fb3');ball(0,.71,.52,.62,.45,.54,'#fdc2cf')}
 if(t===7){ball(.41,.25,.53,.29,.33,.57,'#c5783a');ball(.41,.45,.76,.37,.39,.38,'#ffd18b');ball(.54,.52,.7,.14,.29,.16,hair)}
 if(p.pause>0&&p.odd===1)part(0,.2,.49,.39,.35,.26,gold)
 if(p.pause>0){part(0,2.34,0,.14,.38,.16,red);ball(0,2,0,.16,.16,.16,red)}
}
function town(){
 list=fixed
 const roofs=['#437993','#526189','#80555c','#414960','#b65346','#2ba597','#6bb2cb','#398ada']
 const walls=['#ffdfb4','#fce5c4','#ce7966','#e18a63','#db8468','#b8ead9','#ffda98','#e8f1fc']
 let seed=19+city,roll=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let s of [-1,1]){
 group(0,0)
 if(city===6){
 for(let z of [-7,6]){
 group(s*(half+3.94),z);post(0,1.55,0,.28,3,'#ac7241')
 for(let j=0;j<8;j++){let a=j*.785;group(s*(half+3.94)+Math.sin(a)*.9,z+Math.cos(a)*.9,a)
 part(0,3.1,0,.55,.25,2.22,j%2?'#31b379':'#a5dc42','f')}
 }
 group(0,0)}
 if(city===4)for(let i of [-.55,.55])part(s*1.5+i,.026,0,.09,.01,85,'#9fadb9')
 for(let i=-5;i<=5;i++){
 let z=i*7,x=s*(half+((city===1||city===2)&&i!==0?7.12:8.3)),h=3+roll()*3
 if(Math.abs(z)<4)h=2.85
 if(city===3&&i===-1||city===7&&Math.abs(i)<3)continue
 if(city===5&&Math.abs(i)<3)continue
 if(s>0&&(i===-2||i===-1&&(city===6||city===0)))continue // the landmark plaza
 if(city===3||city===0||city===6){
 skyline(s,z,i)
 continue
 }
 group(x,z)
 shadow(0,0,8,8,.2)
 part(0,h*.5,0,6,h,6.7,i%2?walls[city]:'#fff2d7')
 for(let floor=1;floor<h-.5;floor+=1.55){
 for(let j=-2;j<=2;j++){
 part(-3*s,floor,j*1.23,.14,1,1,glass)
 part(-3.08*s,floor+.27,j*1.23,.05,.22,.93,'#95d7e5')
 part(j*1.12,floor,3.37,.82,.92,.1,glass)}
 part(0,floor+.62,0,6.18,.11,6.8,white)}
 part(0,h,0,6.3,.27,6.88,roofs[city])
 part(0,h+.17,0,5.9,.18,6.51,i%2?'#aec4cd':roofs[city])
 if(city===1||city===4)for(let j=0;j<4;j++)part(0,h+.28+j*.37,0,5.8-j*.72,.41,6.3-j*.67,roofs[city])
 else{part(1,h+.45,0,1.6,.46,2,white);post(1,h+.7,0,1.22,.08,glass)}
 if(city===1||city===4)for(let j=0;j<9;j++)part(-s*3.54,1.88,(j-4)*.56,1.22,.29,.56,city===1?(i%2?'#763142':'#214941'):j%2?white:(i%2?red:'#23bfa9'))
 }
 for(let i=-4;i<=4;i++){
 let z=i*7+s*4.85;if(![0,5,7].includes(city)||Math.abs(z)<(city===0?11:city===7?12:4)||s>0&&Math.abs(z-landmarkZ)<4.6)continue
 group(s*(half+1.67),z)
 shadow(0,0,3.2,2.86,.21)
 part(0,.36,0,1.73,.38,1.88,'#fff0d6');part(0,.55,0,1.58,.07,1.73,'#67ba57')
 post(0,1.5,0,.32,2.32,'#965733')
 let palette=city===5?['#1f8158','#439448','#82bf52']:city===7?['#318659','#60aa45','#9bcd4c']:city===0?['#ff99bc','#ffb1ca','#ffced7']:city===7?['#429d90','#a0d9cf','#eefbff']:['#38ae67','#80d44a','#b0df52']
 for(let b=0;b<7;b++){let a=b*1.04,r=b===6?0:.76
 part(Math.sin(a)*r,2.48+roll()*.52+(b===6?.78:0),Math.cos(a)*r,city===5?2.5:1.92,1.86,city===5?2.6:1.91,palette[b===6?2:b%2],'f')}
 for(let j=0;j<5;j++)ball((roll()-.5)*1.45,.75,.71,.28,.32,.27,j%2?gold:red)
 }
 group(s*(half+.52),-s*(city===0?2:3.28))
 post(0,1.55,0,.12,2.86,ink);post(0,.44,0,.31,.59,ink)
 part(0,2.98,0,.78,.86,.17,'#2276d6');part(0,3,.1,.54,.59,.04,white)
 part(0,3,.14,.15,.37,.04,ink)
 if(city===1){
 group(s*(half+2.81),-s*3.7)
 post(0,1,0,.1,2,ink);part(0,2,0,1.03,1,.17,gold)
 for(let j of [-1,1]){ball(j*.19,2.25,.13,.19,.2,.1,ink);part(j*.19,1.92,.13,.21,.38,.06,ink)}
 }
 if(city===2){
 group(s*(half+3.1),s*5.25);part(0,1.3,0,1.13,2.3,1.15,red)
 for(let j=-1;j<=1;j++)for(let i=0;i<4;i++)part(.31*j,.69+i*.39,.59,.24,.32,.04,glass)
 part(0,2.22,.59,.9,.23,.06,white);ball(0,2.49,0,1.4,.51,1.39,red)
 }
 for(let i of [-1,1]){
 if(city===3&&i<0)continue;group(s*(half+.53),i*8.25)
 for(let j=-2;j<=2;j++)post(0,.69,j*.93,.1,1,ink)
 for(let j of [.67,1.07])part(0,j,0,.075,.075,3.75,ink)
 }
 }
 district()
 landmark()
 list=moving
}
// Streets are built from the same city ID as the corresponding postcard.
function skyline(s,z,i){
 const dubai=city===6,shibuya=city===0
 const blue=dubai?'#6797ae':shibuya?'#7197b3':'#34445d'
 const width=5.4,h=(dubai?10:7)+Math.abs(i*3+s)%4
 group(s*(half+5.45),z)
 part(0,h/2,0,width,h,6.75,blue)
 for(let f=1;f<h;f+=1.15){
 part(0,f,0,width+.1,.14,6.8,dubai?'#bed7db':'#93a8bc')
 for(let j=-2;j<=2;j++)part(j,f+.44,3.41,.85,.68,.08,(f+j+i)%3<1?'#9dd2df':glass)
 }
 if(dubai){
 for(let j=-2;j<=2;j++)part(j,h/2,3.47,.12,h,.16,'#e1ddcd')
 for(let k=0;k<4;k++)part(0,h+k*.47,0,5-k,.5,6-k,'#98b7c6')
 post(0,h+2,0,.12,2.6,white)
 }else{
 const hues=shibuya?['#e94b6f','#00b3c5','#f69927','#3273d1']:['#f2325b','#3772fa','#fe5342','#8848e8']
 for(let j=0;j<2;j++){
 const tone=hues[(Math.abs(i*3+s)+j)%4],x=-s*(1.36-j*2.6),y=h*.56
 part(x,y,3.55,2.5,4.6,.2,ink)
 part(x,y,3.67,2.28,4.34,.12,tone)
 ball(x,y+.65,3.78,1.5,1.5,.12,white)
 ball(x+.2,y+.82,3.87,1.08,1.08,.1,tone)
 for(let r=0;r<3;r++)part(x,y-.62-r*.4,3.76,1.83-r*.3,.17,.12,white)
 part(-s*2.79,y,1.45-j*3,.23,4.25,2.78,tone)
 for(let r=0;r<4;r++)part(-s*2.95,y+1.44-r*.89,1.45-j*3,.15,.4,1.76,white)
 }
 part(0,h,0,5.64,.27,6.91,shibuya?'#e6eff1':'#46576d')
 const ad=hues[(Math.abs(i*3+s)+2)%4]
 const ax=-s*1.64
 part(ax,h+.29,0,1.96,.33,5.95,ink)
 part(ax,h+.49,0,1.81,.11,5.74,ad)
 for(let j=0;j<3;j++){
 part(ax,h+.58,j*.48+.85,1.33-j*.18,.11,.22,white)
 }
 post(ax,h+.62,-1.17,1.53,.12,white)
 post(ax,h+.71,-1.17,.97,.1,ad)
 }
}
function district(){
 if(city===1){
 for(let s of [-1,1])for(let z of [-10,7,12]){
 group(s*(half+1.15),z);post(0,1.43,0,.12,2.6,ink);ball(0,2.87,0,.52,.67,.52,'#ffe4a1');post(0,3.2,0,.62,.12,ink)}
 }
 if(city===2){
 // Double yellow kerb lines and a pair of opposite bus stops.
 for(let side of [-1,1]){
 group(0,0)
 for(let z of [-1,1])for(let offset of [.12,.25])
 part(side*(half-offset),.035,z*19.5,.055,.012,32.5,'#ffcf48')
 group(side*(half+2.85),-side*6.4)
 part(0,.28,0,1.34,.12,3.5,'#9ba3ae')
 for(let z of [-1.42,1.42])post(0,1.44,z,.1,2.35,ink)
 part(.46*side,1.45,0,.09,2.15,3.12,'#87afbf')
 part(0,.73,0,.61,.13,2.52,red)
 part(0,2.68,0,1.55,.19,3.55,red)
 part(0,2.8,0,1.29,.08,3.21,'#455167')
 post(-side*1.64,1.52,0,.09,2.72,ink)
 ball(-side*1.64,2.88,0,.71,.71,.13,red)
 part(-side*1.64,2.89,.07,.61,.14,.1,white)
 }
 }
 if(city===7){
 for(let s of [-1,1])for(let z of [-10,-6,6,10]){
 if(s>0&&z===-10)continue
 group(s*(half+3.75),z)
 part(0,.22,0,3.5,.18,3.8,'#529746')
 for(let j=0;j<5;j++)for(let k=0;k<6;k++)ball((j-2)*.63,.42,(k-2.5)*.58,.61,.35,.56,[white,red,'#f15385',gold][(j+Math.abs(3-k))%4])
 }
 for(let side of [-1,1])for(let z of [-12,12]){
 if(side>0&&z<0)continue
 group(side*(half+1.5),z)
 post(0,1.87,0,.13,3.45,'#365e78')
 for(let j of [-1,1]){
 part(j*.4,3.53,0,.88,.09,.1,'#365e78')
 ball(j*.81,3.65,0,.39,.53,.39,white)
 }}
 }
 if(city===5||city===6){
 for(let s of [-1,1]){
 group(0,s*21.7)
 part(0,.1,0,.66,.2,37.45,'#d5d5bc')
 part(0,.22,0,.5,.08,37.36,'#6caa50')
 for(let z of [-11,0,11]){
 post(0,1.95,z,.11,3.48,ink)
 part(0,3.7,z,2.6,.1,.13,ink)
 for(let b of [-1,1])part(1.27*b,3.67,z,.48,.15,.22,white)}
 }
 }
 if(city===4){
 for(let s of [-1,1])for(let z of [-12,-5,5,12]){
 group(s*(half+1.5),z);post(0,2.37,0,.13,4.54,ink)
 part(-s*2.82,4.58,0,5.72,.07,.075,ink)
 part(-s*2.7,4.48,0,.07,.19,.16,gold)}
 for(let s of [-1,1]){group(s*1.5,0);part(0,4.5,0,.035,.032,37,'#566073')}
 }
}

// One recognisable landmark per city, on the far right pavement: pedestrians never walk there.
const landmarkZ=-13.5
function landmark(){
 const big=[2,.92,1.3,1.35,1.12,1.35,2,1.7][city]
 group(half+[3.9,1.95,2.45,2.75,2.05,2.75,3.9,2.75][city],landmarkZ,0,.2,big)
 shadow(0,0,4.2,3.6)
 part(0,.1,0,3.5,.2,3.1,'#efe6d4')
 // square tower made of stacked blocks: [bottom, height, width, colour]
 const stack=(rows,x=0,z=0)=>{for(let [y,h,w,c,d=w] of rows)part(x,y+h/2,z,w,h,d,c)}
 if(city===1||city===0){
 // Eiffel Tower / Tokyo Tower: four legs that lean together, two decks, a spire.
 const tokyo=city===0,iron='#8a5f45',dark='#6d4937',n=26
 for(let j=0;j<n;j++){
 const k=j/n,r=1.22*(1-k)**1.75+.1,y=.2+j*.203,c=tokyo?(j%8<5?'#f4492f':white):j%4?iron:dark
 if(r>.3)for(let a of [-1,1])for(let b of [-1,1])part(a*r,y+.1,b*r,.42-k*.12,.22,.42-k*.12,c)
 else part(0,y+.1,0,r*2+.1,.22,r*2+.1,c)
 }
 const deck=tokyo?white:'#a9785a'
 part(0,1.55,0,2.1,.2,2.1,deck);part(0,3.05,0,1.15,tokyo?.42:.2,1.15,deck)
 for(let z of [-1,1])part(0,1.36,z*.86,1.5,.16,.14,dark)
 post(0,5.9,0,.12,1.5,tokyo?'#f4492f':dark)
 }
 if(city===2){
 const stone='#dcb878',edge='#b98d4e'
 stack([[.2,.5,1.5,edge],[.7,3.2,1.12,stone],[3.9,1.25,1.36,stone],[5.15,.18,1.55,edge],[5.33,.4,1.16,'#3f5263'],[5.73,.4,.8,'#4d6375'],[6.13,.45,.42,'#3f5263']])
 for(let x of [-.36,0,.36])part(x,2.3,.58,.12,2.9,.06,edge)
 for(let x of [-.36,0,.36])part(-.58,2.3,x,.06,2.9,.12,edge)
 part(0,4.53,.69,1.06,1.06,.06,ink);ball(0,4.53,.72,.94,.94,.1,white)
 part(0,4.68,.79,.07,.36,.04,ink);part(.12,4.53,.79,.28,.07,.04,ink)
 part(-.69,4.53,0,.06,1.06,1.06,ink);ball(-.72,4.53,0,.1,.94,.94,white)
 post(0,6.85,0,.08,.6,gold)
 }
 if(city===3){
 // Statue of Liberty
 const jade='#7fc4ae',fold='#62a893'
 stack([[.2,.45,2.3,'#c9b795'],[.65,1.5,1.3,'#dccaa6'],[2.15,.2,1.55,'#c9b795']])
 for(let [y,w] of [[2.35,1.08],[2.8,.98],[3.25,.9],[3.7,.84]])post(0,y+.23,0,w,.47,jade)
 for(let x of [-.28,0,.28])part(x,3.05,.46,.09,1.35,.1,fold)
 ball(0,4.5,0,.62,.68,.62,jade)
 for(let j=-3;j<=3;j++)part(j*.15,4.93+.12*(1-Math.abs(j)/3),0,.07,.38,.09,fold)
 part(.5,4.45,0,.22,1.15,.22,jade);post(.5,5.12,0,.34,.16,fold);ball(.5,5.42,0,.34,.5,.34,gold)
 part(-.5,3.75,.25,.34,.62,.2,fold)
 }
 if(city===4){
 // windmill
 for(let j=0;j<6;j++)post(0,.4+j*.5,0,1.75-j*.15,.52,j<2?'#8c4a3a':j%2?'#5a6b52':'#66785d')
 post(0,1.42,0,2.1,.14,white)
 ball(0,3.35,0,1.12,.95,1.12,'#4a3a35')
 part(0,3.35,.62,.24,.24,.3,ink)
 for(let j=1;j<=7;j++)for(let [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]])part(a*j*.17,3.35+b*j*.17,.8,j<2?.2:.32,j<2?.2:.32,.07,j<2?'#7d5a3c':j%2?white:'#e7dcc3')
 }
 if(city===5){
 // Marina Bay Sands: three towers under one long deck
 for(let x of [-1.12,0,1.12]){
 for(let j=0;j<7;j++)part(x,.45+j*.55,.22-j*.035,.74,.5,1.15-j*.05,j%2?'#a9d5df':'#e9eef0')
 }
 part(0,4.2,.1,3.5,.24,1.15,'#f3efe4');part(1.85,4.2,.1,.5,.2,.8,'#f3efe4')
 part(0,4.35,.1,3.2,.08,.85,'#4bbfe0')
 for(let x of [-1.35,-.7,.7,1.35])ball(x,4.55,-.15,.36,.4,.36,'#4fa648')
 }
 if(city===6){
 // Burj Khalifa: three wings that step back in turn
 const tone=['#c3d8e2','#a6c3d1']
 for(let j=0;j<12;j++){
 const y=.2+j*.5,w=1.2*(1-j/13)+.2
 post(0,y+.25,0,w*.85,.5,tone[j%2])
 if(j<9)for(let a=0;a<3;a++){
 const q=a*2.094+.5,rr=.72*(1-(j+(a+j)%3*.8)/10)
 if(rr>.1)post(Math.sin(q)*rr,y+.25,Math.cos(q)*rr,w*.62,.5,tone[(j+a)%2])
 }}
 post(0,6.75,0,.16,1.2,white);post(0,7.6,0,.07,.8,white)
 }
 if(city===7){
 // Baiterek: white trunk, ribs opening like branches, golden sphere
 post(0,.35,0,2.3,.3,'#d9e4ea');post(0,2,0,.5,3.4,'#dfeaf0')
 const n=10
 for(let j=0;j<n;j++){
 const a=j/n*Math.PI*2
 for(let q=0;q<12;q++){
 const k=q/11,r=q<3?.75-q*.12:.42+.95*Math.max(0,(k-.3)/.7)**1.7
 post(Math.sin(a)*r,.55+q*.42,Math.cos(a)*r,.13,.46,white)
 }}
 ball(0,4.55,0,1.62,1.62,1.62,gold);ball(-.22,4.95,.3,.7,.6,.7,'#ffdf7a')
 post(0,4.55,0,1.68,.1,'#d99a12')
 }
}
