// Photo IDs follow the saved city IDs. Derived photographs retain their individual licenses.
const photos=[
 ['🇯🇵','Shibuya Crossing','2018_Shibuya_Crossing.jpg','Kakidai','by-sa/4.0','42% 59%'],
 ['🇫🇷','Rue Saint-Dominique','Paris_75007_Rue_Saint-Dominique_no_54_towards_Eiffel_Tower_20160419.jpg','L-BBE','by/3.0','50% 41%'],
 ['🇬🇧','Westminster','London_Big_Ben_and_red_bus.jpg','Udit Kapoor','by-sa/4.0','72% 52%'],
 ['🇺🇸','Times Square','Times_Square_looking_south_from_46th_Street.jpeg','Dough4872','by-sa/4.0','48% 58%'],
 ['🇳🇱','Amsterdam Centraal','Amsterdam,_tramvaj_u_nádraží.jpg','Aktron','by/3.0','55% 61%'],
 ['🇸🇬','Scotts Road','Scotts-Road-Singapore-2006.jpg','Kham Tran · www.khamtran.com','by-sa/3.0','50% 54%'],
 ['🇦🇪','Sheikh Zayed Road','Sheikh_Zayed_Road,_Dubai,_UAE.jpg','GinaD','by-sa/3.0','49% 59%'],
 ['🇰🇿','Baiterek','Монумент_Байтерек.jpg','Koval Anastassiya','by-sa/4.0','50% 38%']
]
const photoPath=id=>'photos/'+id+'.webp'
// Keep only the last completed street per city on this device.
const streetViews=new Map()
function saveStreetView(i){
 try{
 const frame=document.createElement('canvas')
 const ratio=Math.min(1,980/Math.max(canvas.width,canvas.height))
 frame.width=Math.round(canvas.width*ratio);frame.height=Math.round(canvas.height*ratio)
 frame.getContext('2d').drawImage(canvas,0,0,frame.width,frame.height)
 const src=frame.toDataURL('image/webp',.85)
 streetViews.set(i,src)
 if(src.length<260000)localStorage.setItem('crossingView2.'+i,src)
 }catch{}
}
function savedStreet(i){
 try{return streetViews.get(i)||localStorage.getItem('crossingView2.'+i)}catch{return streetViews.get(i)}
}
let preload
function preparePhoto(id){
 preload=new Image()
 preload.src=photoPath(id)
}
function album(){
 mode='album'
 $('postcard').hidden=true
 $('menu').hidden=$('hud').hidden=true
 dialog(L('Album','Альбом')+' · '+tour.filter(i=>save.stars[i]).length+'/8','',[home],true)
 for(const i of tour){
 const b=document.createElement('button')
 b.disabled=!save.stars[i]
 b.className='snapshot'
 if(!b.disabled)b.style.backgroundImage='linear-gradient(#14284422,#0b1b38c9),url('+photoPath(i)+')'
 b.textContent=(b.disabled?'🔒':photos[i][0])+' '+cities[i]
 b.onclick=()=>showPhoto(i,false)
 $('details').append(b)
 }
}
function showPhoto(i,win){
 if(!win)mode='photo'
 const [flag,street,file,author,license,pos]=photos[i],card=$('postcard'),pic=$('view')
 $('modal').hidden=$('menu').hidden=$('hud').hidden=true
 card.hidden=false
 card.className=win?'victory':'collection'
 $('credit').hidden=false
 pic.src=photoPath(i);pic.alt=street;pic.style.objectPosition=pos
 $('destination').innerHTML=flag+' '+cities[i]+'<div>'+street+'</div>'
 const stars=win?game.stars:save.stars[i]
 $('award').textContent='★'.repeat(stars)+'☆'.repeat(3-stars)
 $('points').textContent=win?game.score+L(' pts',' очков')+'  ·  '+game.people+' '+String.fromCodePoint(0x1f6b6)+'  ·  '+game.cars+' '+String.fromCodePoint(0x1f697):''
 if(win&&stars<3){
 const note=document.createElement('div')
 note.className='rating';note.textContent=starGoal(game,true);$('points').append(note)
 }
 const link=(url,label)=>'<a rel="noopener noreferrer" target="_blank" href="'+url+'">'+label+'</a>'
 $('credit').innerHTML=link('https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file),author+' / Wikimedia Commons')+' · '+(license?link('https://creativecommons.org/licenses/'+license+'/','CC '+license.replace('/',' ').toUpperCase()):'Public domain')+' · WebP / crop'
 const travel=$('travel');travel.replaceChildren()
 function button(label,action,name){
 const b=document.createElement('button');b.innerHTML=label;b.ariaLabel=name;b.onclick=action;travel.append(b)
 }
 const next=tour[tour.indexOf(i)+1]
 const proceed=win&&next!=null&&accessible(next)?()=>advance(Infinity):album
 if(win){
 button(icon('home'),()=>menu(unlocked()),'Home')
 if(next!=null&&accessible(next))button(icon('play')+cities[next],proceed,'Next')
 else button(L('Album','Альбом'),album,'Album')
 }else{
 const open=tour.filter(id=>save.stars[id]),k=open.indexOf(i)
 if(open.length>1)button('‹',()=>showPhoto(open[(k+open.length-1)%open.length],false),'Previous')
 button(L('Album','Альбом'),album,'Album')
 const streetView=savedStreet(i)
 if(streetView){
 let inGame=false
 button(icon('car'),()=>{
 inGame=!inGame
 pic.src=inGame?streetView:photoPath(i)
 pic.alt=inGame?cities[i]+' · Crossing Hero':street
 $('credit').hidden=inGame
 swap.innerHTML=inGame?$('album').innerHTML:icon('car')
 swap.ariaLabel=inGame?'Show real photo':'Show game street'
 },'Show game street')
 const swap=travel.lastElementChild
 }
 if(open.length>1)button('›',()=>showPhoto(open[(k+1)%open.length],false),'Next')
 }
 if(win&&next!=null&&accessible(next))travel.lastElementChild.classList.add('countdown')
 card.onclick=e=>{if(!e.target.closest('button,a'))proceed()}
}
document.getElementById('album').onclick=album
