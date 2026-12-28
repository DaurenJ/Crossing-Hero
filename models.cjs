// Verify Three.js instance buffers for all cities without a GPU.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert')
const env=vm.createContext({console,innerWidth:390,innerHeight:844,devicePixelRatio:2,addEventListener(){},document:{querySelector(){return {style:{},getContext(){return {}}}},createElement(){return {}}},assert})
for(let f of ['three.min','sim','world']){
 if(f==='world')vm.runInContext('THREE.WebGLRenderer=class {setPixelRatio(){} setSize(){} render(){}}',env)
 vm.runInContext(fs.readFileSync('docs/'+f+'.js','utf8'),env)
}
vm.runInContext(`
for(city=0;city<8;city++){
 let g=new Round(city)
 half=g.h;street();town()
 for(let i=0;i<2400;i++){
 if(i%370===125)g.toggle()
 g.tick(1/60)
 if(i%60)continue
 moving.length=0
 for(let l of g.streams)for(let a of l.cars)car(l,a)
 for(let w of g.walkers)person(w)
 hero(1);render()
 for(let mesh of Object.values(meshes)){
 assert(mesh.count<4096)
 assert(mesh.instanceMatrix.array.subarray(0,16*mesh.count).every(Number.isFinite))
 assert(mesh.instanceColor.array.subarray(0,3*mesh.count).every(Number.isFinite))
 }
 }
}
console.log('Buffers OK',Object.keys(meshes).length,'draw batches')
`,env)
