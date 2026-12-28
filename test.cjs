const Round=require('./docs/sim'),assert=require('node:assert')
for(let i=0;i<8;i++){
 let wins=0
 for(let n=0;n<24;n++){
 let g=new Round(i,n>=16),next=2
 for(let j=0;j<10800&&!g.over;j++){
 if(g.time>=next){g.toggle();next=g.time+(n>=16?Math.random()*3:g.stop?4.5+i*.45:5.5+i*.85)}
 g.tick(1/60)
 for(let l of g.streams){
 let back=Infinity
 for(let a of l.cars){
 assert(a.p<=back);back=a.p-a.len
 if(g.side.length)assert(l.dir===1?a.p<=-7.59||back>=2.29:a.p<=-2.74||back>=7.59)
 if(a.p>-2.29&&back<2.29)assert(!g.walkers.some(w=>w.state===2))
 }}
 }
 if(n===0) console.log(g.over,g.people,g.cars,g.errors,g.wait,g.jam,g.time)
 if(g.over==='win')wins++
 }
 console.log(i,wins,'/16')
}
for(let i=0;i<8;i++)for(let held of [false,true]){
 const g=new Round(i,true)
 if(held)g.toggle()
 for(let tick=0;tick<60*160&&!g.over;tick++)g.tick(1/60)
 assert.equal(g.over,'loss')
}
