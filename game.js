(async()=>{const B=BABYLON,V=B.Vector3,engine=new B.Engine(field,true,{preserveDrawingBuffer:true}),scene=new B.Scene(engine)
scene.useRightHandedSystem=true
const camera=new B.FreeCamera('camera',new V(0,20,20),scene);camera.mode=B.Camera.ORTHOGRAPHIC_CAMERA
const light=new B.HemisphericLight('light',new V(-.38,1,.42),scene);light.intensity=1.05;light.groundColor=new B.Color3(.52,.49,.59)
const matte=new B.StandardMaterial('paint',scene);matte.specularColor=B.Color3.Black();matte.backFaceCulling=false
let seed=34812,rand=()=>((seed=seed*16807%2147483647)/2147483647)
let P=[],C=[],I=[],N=[]
function mesh(name,p,c,i,n){
let obj=new B.Mesh(name,scene),v=new B.VertexData();v.positions=p;v.indices=i;v.colors=c
if(!n){n=[];B.VertexData.ComputeNormals(p,i,n,{useRightHandedSystem:true})}
v.normals=n;v.applyToMesh(obj);obj.material=matte;obj.isPickable=false;return obj}
function face(col,...vs){
let off=P.length/3,normal=V.Cross(vs[1].subtract(vs[0]),vs[2].subtract(vs[0])).normalize();if(normal.y<0)normal.scaleInPlace(-1)
for(let v of vs){P.push(v.x,v.y,v.z);C.push((col>>16)/255,(col>>8&255)/255,(col&255)/255,1);N.push(normal.x,normal.y,normal.z)}
for(let j=2;j<vs.length;j++)I.push(off,off+j-1,off+j)}
function solid(x,y,z,r,h,d,col,k=4,t=1,a=0){
let u=[],l=[]
for(let j=0;j<k;j++){let ang=(j+.5)*Math.PI*2/k,dx=Math.sin(ang)*r*(k===4?.7071:.5),dz=Math.cos(ang)*d*(k===4?.7071:.5),X=dx*Math.cos(a)-dz*Math.sin(a),Z=dz*Math.cos(a)+dx*Math.sin(a);l.push(new V(x+X,y,z+Z));u.push(new V(x+t*X,y+h,z+t*Z))}
for(let j=0;j<k;j++){let m=(j+1)%k;face(col,l[j],l[m],u[m],u[j])}face(col,...u)}
function disk(x,y,z,w,d,c){solid(x,y,z,w,.002,d,c,14)}
function pine(x,z,s){if(z>3&&z<6&&x>-6&&x<5)s*=.63;
disk(x+.05,-.055,z-.06,s*.89,s*.67,0x446440)
solid(x,-.06,z,.18*s,.7*s,.18*s,0x825339,6)
let co=rand()<.5?[0x215949,0x30765a,0x579451]:[0x285843,0x43894f,0x77a34c]
for(let j=0;j<3;j++){let w=s*(.97-.185*j);solid(x,(.24+j*.32)*s,z,w,.8*s,w,co[j],8,.025,j*.45)}}
function home(x,z,s,c){
let w=1.26*s
disk(x,-.054,z,2*s,1.76*s,0x76643c)
solid(x,-.05,z,w,s,.97*s,0xffdb94)
for(let d of [-1,1])for(let f of [-1,1])solid(x+d*.59*s,0,z+f*.466*s,.094*s,s,.094*s,0x733e29)
solid(x,0,z+.49*s,.34*s,.62*s,.06,0x653f30)
for(let d of [-1,1]){solid(x+d*.4*s,.38*s,z+.493*s,.21*s,.31*s,.05,0x543b2a);solid(x+d*.4*s,.412*s,z+.53*s,.14*s,.24*s,.02,0xffbe4a)}
solid(x,.84*s,z,w*1.24,.115*s,1.33*s,0x673f30)
for(let j=0;j<3;j++)solid(x,(.93+j*.206)*s,z,(1.59-.31*j)*s,.244*s,(1.4-.396*j)*s,c,4,.69)
for(let j=0;j<3;j++){
let q=(.93+j*.206)*s;solid(x,q,z,(1.59-.31*j)*s,.045*s,(1.4-.396*j)*s,c===0x377590||c===0x377683||c===0x387187?0x215274:0x9a3a2a,4,.98)}
solid(x,.731*s,z+.506*s,1.24*s,.063*s,.077*s,0x854431)
solid(x-.072*s,.317*s,z+.536*s,.046,.048,.03,0xffcd6f)
for(let j=0;j<3;j++)solid(x,-.039,z+(.62+j*.153)*s,.37*s,.02,.133*s,0xd3be91)
solid(x,1.54*s,z,.77*s,.083*s,.24*s,0xffb459)
solid(x+.4*s,1.13*s,z-.19*s,.21*s,.58*s,.22*s,0xb99878);solid(x+.4*s,1.69*s,z-.19*s,.28*s,.09*s,.27*s,0x694237)}
solid(0,-.31,0,65,.24,55,0x82aa4f)
for(let i=0;i<600;i++){
let x=rand()*32-16,z=rand()*24-12
if(x>-9&&x<6&&Math.abs(z)<5)continue
if(Math.abs(z)>6||x<-9||x>8)pine(x,z,.55+rand()*1.34)
else disk(x,-.064,z,1.6,1.4,0x91b955)}
for(let i=-16;i<=16;i++){let x=i*.67;for(let d of [-1,1])if(rand()<.7)pine(x,d*(4.52+rand()*1.1),.57+rand()*.83)}
for(let j=-8;j<9;j++){let z=j*.85;solid(6.96,-.065,z,1.44,.016,.86,0x54b8bf);solid(6.55+rand()*.74,-.044,z,.035,.01,.3,0xaff3d6);if(j%3===0)for(let k=-3;k<=3;k++)solid(6.96+k*.229,.01,z,.208,.08,.78,0xc89055)}
for(let j=-2;j<=2;j++)home(-7.52+(j%2)*.34,j*1.65,.91+rand()*.22,[0xbb4733,0x387187,0xd55932,0xad3931,0x377683][j+2])
home(-6.07,-3.78,1.23,0x377590)
for(let i=0;i<1600;i++){
let x=rand()*21-10,z=rand()*13-6.5;if(Math.abs(x)<5.4&&Math.abs(z)<3.15||x>6.2&&x<7.7)continue
let size=rand()*.14+.035;solid(x,-.067,z,size,size*.8,size,[0xffdd66,0xe58741,0xe4f6c1,0x557c31,0x608c41][i%5],5,.65)}
for(let i=0;i<19;i++){let z=i*.36-3.24;solid(-5.96,-.07,z,.17,.48,.167,0x895336,5,.85);solid(-5.96,.41,z,.15,.13,.15,0xd39955,5,.01)}
solid(-5.93,.105,0,.12,.17,6.6,0x764430)
for(let j=0;j<6;j++){
let z=j-2.5
solid(-5.52,-.065,z,.78,.26,.88,0x847766,8)
solid(-5.52,.18,z,.67,.4,.68,0x344c51,8,.78)
solid(-5.52,.56,z,.69,.077,.69,0xf2bc59,8)
solid(-5.48,.63,z,.46,.315,.49,0x34615c,6,.86)
solid(-5.231,.653,z,.33,.15,.325,0x427573,6)
for(let d of [-1,1]){solid(-5.567,.863,z+d*.147,.115,.294,.117,0xffdb81,6,.04);solid(-5.305,.838,z+d*.126,.095,.073,.079,0xff981c)}
}
for(let z of [-3.23,3.23]){
for(let i=0;i<24;i++)solid(i*.452-5.3,-.068,z,.426,.068,.223,0xbba16c)
for(let x of [-5.47,5.22]){solid(x,0,z,.059,1.56,.059,0x714931);solid(x,1.54,z,.14,.18,.14,0xffce63,6,.1);solid(x-.234,1,z,.46,.484,.038,x<0?0x287a9f:0xce4131);solid(x-.235,1.17,z,.105,.17,.051,0xffdd75)}}
solid(0,-.061,0,10.12,.061,6.1,0x536e3c)
let tiles=[]
for(let j=0;j<6;j++)for(let i=0;i<10;i++){
let x=i-4.5,z=j-2.5
solid(x,0,z,.978,.044,.951,(i+j)%2?0xa8c961:0x97be58)
for(let k=0;k<6;k++)solid(x+rand()*.88-.44,.045,z+rand()*.88-.44,.057,.003,.035,k%2?0x8db453:0xbfda74)
tiles.push(new V(x,.05,z))}
mesh('Briar Glen',P,C,I,N)
const roles=['Swordsman','Spearman','Clubman','Archer','Sorcerer','Ice Mage','Shieldman','Healer','Goblin','Orc Warrior','Armored Orc','Goblin Archer','Troll Shaman','Troll','Orc Warlord']
let models=data.map((b,id)=>{
if(!b)return;let a=Uint8Array.from(atob(b),c=>c.charCodeAt(0)),dv=new DataView(a.buffer),ptr=0,get=()=>dv.getInt16((ptr+=2)-2,true),count=get(),p=[],to=[],colors=[],ix=[]
for(let j=0;j<count;j++){for(let t of [p,to])for(let f=0;f<3;f++)t.push(get()/5000)
for(let f=0;f<3;f++)colors.push(a[ptr++]/255);colors.push(1)}
while(ptr<a.length)ix.push(get()&65535)
return {p,to,colors,ix}})
let stress=[],mode=0,focus=new V(-1.08,0,0),angle=-.646,elev=.524,zoom=1,selected=-1
function fit(){
let a=field.clientWidth/field.clientHeight,w=7.95*Math.cos(angle)+4.08*Math.abs(Math.sin(angle)),h=(7.1*Math.abs(Math.sin(angle))+3.65*Math.cos(angle))*Math.sin(elev)+.65
let r=Math.max(w/a,h,innerHeight<600?h*1.14:0)/zoom
camera.position=focus.add(new V(Math.sin(angle)*Math.cos(elev),Math.sin(elev),Math.cos(angle)*Math.cos(elev)).scale(33));camera.setTarget(focus)
camera.orthoLeft=-r*a;camera.orthoRight=r*a;camera.orthoTop=r;camera.orthoBottom=-r;camera.getProjectionMatrix(true);scene.updateTransformMatrix(true)}
function place(o,k,x=0,z=0){o.position.copyFrom(tiles[k]);o.position.x+=x;o.position.z+=z}
let marker=B.MeshBuilder.CreateGround('cell',{width:.98,height:.97},scene);marker.isPickable=false
let tint=new B.StandardMaterial('gold',scene);tint.emissiveColor=new B.Color3(1,.66,.05);tint.alpha=.61;marker.material=tint
function pick(x,y){
let ray=scene.createPickingRay(x,y,B.Matrix.Identity(),camera),p=ray.origin.add(ray.direction.scale((.05-ray.origin.y)/ray.direction.y)),i=Math.floor(p.x+5),j=Math.floor(p.z+3)
return i>=0&&i<10&&j>=0&&j<6?10*j+i:-1}
function title(k){return 'Lane '+(1+Math.floor(k/10))+' · Cell '+(k%10+1)}
const sideRange={4:2,5:3,7:2}
function covers(id,dx,dz){
const lane=Math.abs(dz)
if(lane>1||lane===1&&!sideRange[id])return false
const reach=lane?sideRange[id]:stats[id][4]
return id===7?Math.abs(dx)<=reach:dx>0&&dx<=reach
}
const schedule=[[0,1,8],[3,3,8],[6,5,8],[11,1,8],[16,3,8],[21,5,8],[29,3,8],[36,1,8]]
const starts=[0,45,90,150,210,240],bossLane=3
function wavePlan(n,ids,lanes){
let t=starts[n],span=starts[n+1]-t
ids.forEach((id,i)=>schedule.push([t+Math.floor(i*span/ids.length),Number(lanes[i])-1,id]))}
wavePlan(1,[8,8,8,9,9,10,8,9,8,10,9,8],'135246315426')
wavePlan(2,[9,8,11,8,10,8,11,9,8,11,9,8,10,11,8,9],'2631456213456214')
wavePlan(3,[9,12,8,8,10,12,9,8,9,8,12,8,10,9,8,12,9,8,8,9],'22135561444631135264')
wavePlan(4,[13,13,9,8,8,9,8,8,9,8,8,9,8,8],'25136243516423')
schedule.push([240,bossLane,14],[240,2,9],[240,4,9])
// HP, cost, damage, cooldown ticks, range, cells per second, bounty
const stats={1:[180,80,25,36,2],2:[300,100,55,60,1],4:[100,140,36,60,4],5:[110,120,12,36,4],6:[550,80,15,45,1],7:[120,100,20,45,3],0:[250,60,20,30,1],3:[110,100,15,24,10],
8:[60,0,10,30,.63,.55,5],9:[160,0,18,30,.63,.32,10],10:[220,0,20,30,.63,.28,15],
11:[85,0,12,30,3,.35,10],12:[130,0,8,30,.63,.25,15],13:[450,0,32,30,.63,.20,15],14:[3000,0,45,30,.63,.25,0]}
function battle(level='Normal'){
const mult={Easy:.8,Normal:1,Hard:1.2}[level],sold=Array.from({length:8},()=>[])
let g={level,speed:1.10,stage:0,score:0,gold:300,prep:600,time:0,paused:false,end:'',units:[],spent:new Set(),spawn:0,kills:0,cleared:0,events:[],clock:0}
function add(id,x,lane,k){
let max=stats[id][0]*(id>=8?mult:1)
let u={id,x,lane,k,hp:max,max,guard:0,stop:0,slow:0,nextCast:0,cast:0,cd:Math.max(g.time+300,id<8?sold[id].shift()||0:0),ready:0,attack:-100,hit:-100,dead:null}
g.units.push(u);return u}
g.call=()=>{if(!g.paused&&!g.end)g.prep=0}
g.deploy=(id,k)=>{
if(g.paused||g.end||!Number.isInteger(id)||id<0||id>7||!Number.isInteger(k)||k<0||k>=60)return false
if(g.gold<stats[id][1])return false
let x=k%10-4.5,lane=Math.floor(k/10)
if(g.units.some(u=>u.hp>0&&u.lane===lane&&Math.abs(u.x-x)<.59))return false
add(id,x,lane,k);g.gold-=stats[id][1];return true}
g.sell=u=>{if(g.paused||g.end||!g.units.includes(u)||u.id>=8||u.hp<=0)return false
if(u.cd>g.time){sold[u.id].push(u.cd);sold[u.id].sort((a,b)=>b-a)}g.gold+=stats[u.id][1]/2;g.units.splice(g.units.indexOf(u),1);return true}
function hit(u,d,gate=false){
u.hp=Math.max(0,u.hp-d);u.hit=g.time
if(!u.hp){u.dead=g.time;if(u.id>=8){g.cleared++;if(!gate&&u.id!==14){g.kills++;g.gold+=stats[u.id][6]}}}}
const cooldown=[20,18,24,18,30,25,25,24]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.lane-b.lane)
function targets(d){
const list=g.units.filter(e=>e.hp&&e.id>=8&&covers(d.id,e.x-d.x,e.lane-d.lane))
const cluster=e=>list.filter(a=>distance(a,e)<=1).length
const speed=e=>stats[e.id][5]
return list.sort((a,b)=>{
if(d.id===4)return cluster(b)-cluster(a)||a.x-b.x
if(d.id===5)return Number(a.slow>g.time)-Number(b.slow>g.time)||speed(b)-speed(a)||a.x-b.x
return a.x-b.x})
}
function wounded(d){return g.units.filter(a=>a!==d&&a.hp&&a.id<8&&a.hp<a.max&&covers(7,a.x-d.x,a.lane-d.lane)).sort((a,b)=>a.hp/a.max-b.hp/b.max)}

function heal(a,n){a.hp=Math.min(a.max,a.hp+n);a.healed=g.time}
function strike(d,e,n){
hit(e,n*(d.lane!==e.lane?.75:1)*(e.id===14&&d.id===3?.55:e.id===10?(d.id===3?.5:d.id===2?1.5:1):1))}
g.activate=d=>{
if(!d||!d.hp||!g.units.includes(d)||d.id>=8||g.paused||g.end||g.prep||g.time<d.cd)return false
let id=d.id,list=targets(d)
if(id===5)list=g.units.filter(e=>e.hp&&e.id>=8&&e.lane===d.lane)
if(id===7)list=wounded(d)
if(!list.length&&id!==0&&id!==6)return false
d.cd=g.time+cooldown[id]*30;d.flash=g.time;d.arcs=list.slice(0,4).map(e=>[e.x,e.lane])
if(id===0||id===6)d.guard=g.time+(id===0?180:150)
if(id===1||id===4)for(let e of list.slice(0,id===1?3:4))strike(d,e,id===1?60:70)
if(id===2||id===5)for(let e of list){e.stop=Math.max(e.stop,g.time+(e.id===14?45:90));if(id===2)e.stun=e.stop;e.cast=0;e.attack=-100;e.walk=false}
if(id===3)d.volley=5
if(id===7)for(let a of list)heal(a,100)
return true}

function finish(reason){
g.end=reason;g.score=g.kills*10+100*(6-g.spent.size)+(reason==='Village defended'?1000+5*Math.floor((9000-g.time)/30):0)}
g.tick=()=>{
if(g.paused||g.end)return
g.clock++
if(g.prep){g.prep--;return}
let t=g.time++
if(g.time%30===0)g.gold+=3
g.stage=starts.filter(s=>t>=s*30).length-1
g.speed=(110+5*g.stage)/100
while(g.spawn<schedule.length&&t===schedule[g.spawn][0]*30){
let [,lane,id]=schedule[g.spawn++];add(id,5,lane,-1)}
g.units=g.units.filter(u=>u.hp>0||g.time-u.dead<20)
let living=g.units.filter(u=>u.hp>0),enemies=living.filter(u=>u.id>=8),allies=living.filter(u=>u.id<8)
for(let d of allies){
if(d.volley&&t%4===0){
let e=targets(d)[0];if(e){strike(d,e,15);d.target=e.x;d.burst=g.time}d.volley--}
if(d.ready<=t){
let target=d.id===7?wounded(d)[0]:targets(d)[0]
if(target){d.attack=g.time;d.ready=t+Math.round(stats[d.id][3]/g.speed);d.target=target.x;d.targetLane=target.lane;d.aim=target}}
if(g.time-d.attack!==8)continue
if(d.id===7){let a=wounded(d)[0];if(a)heal(a,20);continue}
let valid=targets(d),e=valid.includes(d.aim)?d.aim:valid[0];if(!e)continue
if(d.id===4){for(let a of valid)if(a.hp&&distance(a,e)<=1)strike(d,a,36)}
else strike(d,e,stats[d.id][2])
if(d.id===5)e.slow=g.time+(e.id===14?30:60)
}
for(let e of enemies.sort((a,b)=>b.id-a.id)){
if(!e.hp||e.stop>t)continue
let spec=stats[e.id]
if(e.id===12){
if(e.cast&&t>=e.cast){
let ally=enemies.filter(a=>a!==e&&a.hp&&a.hp<a.max&&distance(a,e)<=2).sort((a,b)=>a.hp-b.hp)[0]
if(ally)heal(ally,15);e.cast=0}
if(!e.cast&&t>=e.nextCast){e.nextCast=t+60;e.cast=t+30}}

let target=allies.filter(d=>d.hp&&d.lane===e.lane&&d.x<=e.x&&e.x-d.x<=spec[4]).sort((a,b)=>b.x-a.x)[0]
e.walk=!target
if(target){
if(e.ready<=t){e.attack=g.time;e.target=target.x;e.ready=t+Math.round(30/g.speed)}
if(g.time-e.attack===8)hit(target,spec[2]*mult*(e.id===14&&e.hp<e.max/2?1.25:1)*(target.guard>t?(target.id===6?0:.5):1))}
else e.x-=spec[5]*g.speed*(e.slow>t?.7:1)/30
if(e.x<=-5){
if(g.spent.has(e.lane))return finish('Village breached')
g.spent.add(e.lane);g.events.push({lane:e.lane,t:g.time})
for(let other of enemies)if(other.lane===e.lane&&other.hp&&other.id!==14)hit(other,other.hp,true)
if(e.id===14){hit(e,e.max/4,true);e.x=-2}
}}
if(g.cleared===schedule.length)return finish('Village defended')
if(g.time>=9000)finish('Time expired')
}
return g}





let hover=-1
function rangePaint(){
let d=unitAt(selected)
if(choice>=0&&hover>=0)d={id:choice,x:hover%10-4.5,lane:Math.floor(hover/10)}
if(!d||preview)return
for(let v of tiles){
let dx=v.x-d.x,dz=v.z-d.lane+2.5,origin=!dx&&!dz
if(!origin&&!covers(d.id,dx,dz))continue
let color=origin?'#fff5b0':d.id===7?'#3ef6ac':dz?'#58dfff':'#ffce4d'
ctx.beginPath()
for(let [x,z] of [[-.46,-.46],[.46,-.46],[.46,.46],[-.46,.46]]){let a=project(v.x+x,.07,v.z+z);ctx.lineTo(a.x,a.y)}
ctx.closePath();ctx.fillStyle=color+'62';ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=origin?3:1.6;ctx.stroke()
}}
let trial=null,historyRows=[]
function record(outcome){
if(!trial)return
trial.outcome=outcome;trial.seconds=Math.floor(game.time/30);trial.gatesUsed=game.spent.size;trial.bossReached=game.spawn===73;trial.score=game.score
if(consent.checked)report({kind:'stats',level:trial.difficulty,result:outcome,minute:Math.floor(trial.seconds/60),classes:roles.slice(0,8).reduce((mask,n,i)=>mask|(trial[n]?1<<i:0),0)}).catch(()=>{})
trial=null
}

addEventListener('pagehide',()=>record('Left early'))
let game=battle(),choice=-1,confirming=false,visuals=new Map(),templates={},ctx=bar.getContext('2d')
let preview=false,elapsed=0,sceneTime=0,celebrate=0
for(let id=0;id<15;id++){
let bytes=new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(motion[id]),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
let {p,colors,ix}=models[id],n=p.length/3,sz=bytes[0]*12
templates[id]={p,colors,ix,sz,indices:Float32Array.from(bytes.subarray(2,2+n*4)),weights:Float32Array.from(bytes.subarray(2+n*4,2+n*8),x=>x/255),frames:Float32Array.from(new Int16Array(bytes.buffer,2+n*8),x=>x/4096)}
}
B.Effect.ShadersStore.heroVertexShader=`
precision highp float;
attribute vec3 position, normal;
attribute vec4 color, joints, weights;
uniform mat4 world,worldViewProjection;
uniform vec4 bones[66];
varying vec3 norm, tint;
void main(){
vec4 x=vec4(0.),y=x,z=x;
for(int i=0;i<4;i++){int b=int(joints[i])*3;x+=weights[i]*bones[b];y+=weights[i]*bones[b+1];z+=weights[i]*bones[b+2];}
vec4 v=vec4(position,1.);
vec3 p=vec3(dot(x,v),dot(y,v),dot(z,v));
norm=mat3(world)*vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));
tint=color.rgb;
gl_Position=worldViewProjection*vec4(p,1.);
}`
B.Effect.ShadersStore.heroFragmentShader=`
precision highp float;
varying vec3 norm,tint;
uniform vec3 eyeDir,flash;
void main(){
vec3 n=normalize(norm);
vec3 l=normalize(vec3(-.62,1.,.28));
float key=max(0.,dot(n,l));
float rim=pow(1.-abs(dot(n,eyeDir)),3.);
float glint=pow(max(0.,dot(n,normalize(l+eyeDir))),26.);
vec3 base=mix(vec3(dot(tint,vec3(.3,.58,.12))),tint,1.21);
vec3 c=base*(vec3(.65,.68,.78)+vec3(.57,.51,.39)*key)+glint*.21+rim*vec3(.115,.12,.105)+flash;
gl_FragColor=vec4(c,1.);
}`
function createBody(u){
let {p,colors,ix,weights,indices}=templates[u.id],body=mesh('unit',p,colors,ix)
body.setVerticesData('joints',indices,false,4);body.setVerticesData('weights',weights,false,4)
let mat=new B.ShaderMaterial('enamel',scene,'hero',{attributes:['position','normal','color','joints','weights'],uniforms:['world','worldViewProjection','bones','eyeDir','flash']})
mat.backFaceCulling=false;body.material=mat
let shadow=B.MeshBuilder.CreateGround('shade',{width:1.05,height:.82},scene);shadow.material=dark;shadow.isPickable=false
return {body,shadow,pose:new Float32Array(264),start:game.clock,first:true}}
let dark=new B.StandardMaterial('shadow',scene),shadeTex=new B.DynamicTexture('soft',128,scene,false)
let sc=shadeTex.getContext(),grad=sc.createRadialGradient(64,64,5,64,64,64)
grad.addColorStop(0,'#10142ad9');grad.addColorStop(.52,'#17202988');grad.addColorStop(1,'#17202900');sc.fillStyle=grad;sc.fillRect(0,0,128,128);shadeTex.update();shadeTex.hasAlpha=true;dark.diffuseTexture=shadeTex;dark.useAlphaFromDiffuseTexture=true;dark.specularColor=B.Color3.Black()
function animateUnit(u){
if(!visuals.has(u))visuals.set(u,createBody(u))
let v=visuals.get(u),{body,shadow,pose}=v,{frames,sz}=templates[u.id],t=sceneTime-u.attack,age=game.clock-v.start,hit=sceneTime-u.hit
let first=0,phase=((game.clock+accum+u.x*14+150)%84)/84*31
if(u.dead!==null){first=56;phase=Math.min(23,(sceneTime-u.dead)*1.24)}
else if(celebrate&&u.id<8){first=116;phase=celebrate*26%27}
else if(u.stop>game.time){first=104;phase=4}
else if(u.cast||sceneTime-u.flash<15&&[4,5,7].includes(u.id)){first=144;phase=u.cast?Math.max(0,20-(u.cast-sceneTime)*.67):(sceneTime-u.flash)*1.32}
else if(t<18){first=32;phase=t*23/18}
else if(hit<9){first=104;phase=hit*11/9}
else if(u.walk){first=80;phase=((sceneTime*game.speed+u.lane*4)%30)/30*23}
let f=Math.floor(phase),a=(first+f)*sz,b=Math.min(a+sz,frames.length-sz),q=phase-f,blend=v.first?1:1-Math.exp(-engine.getDeltaTime()*.042)
v.first=false
for(let i=0;i<sz;i++)pose[i]+=((frames[a+i]*(1-q)+frames[b+i]*q)-pose[i])*blend
body.material.setArray4('bones',pose).setVector3('eyeDir',camera.position.subtract(focus).normalize()).setVector3('flash',hit<5?new V(.39,.17,.08).scale(1-hit/5):u.stop>game.time?new V(.04,.25,.42):V.Zero())
let dir=u.id>=8?-1:1,thrust=t<15?Math.sin(t*Math.PI/15)*.086:0
body.position.set(u.x+dir*thrust,.057,u.lane-2.5)
body.rotation.y+=((u.id>=8?-1.31:(t<18?1.32:.81))-body.rotation.y)*blend
body.scaling.setAll(.448*(age<10?.8+.2*Math.min(1,age/6)+.07*Math.sin(age*.314):1))
shadow.position.set(u.x+.045,.059,u.lane-2.52)
}
const ember='#ff682a',frost='#44ccff',mint='#48ec9e',golden='#ffcf60'
function glow(p,r,c,power=1){
let g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,'#fffce7');g.addColorStop(.24,c);g.addColorStop(1,c+'00')
ctx.save();ctx.globalAlpha*=power;ctx.fillStyle=g;ctx.fillRect(p.x-r,p.y-r,2*r,2*r);ctx.restore()}
function diamond(p,r,c){
ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(p.x,p.y-r*1.6);ctx.lineTo(p.x+r*.57,p.y);ctx.lineTo(p.x,p.y+r*1.6);ctx.lineTo(p.x-r*.57,p.y);ctx.fill()}
function aura(p,r,c,t){
ctx.save();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.shadowBlur=7;ctx.shadowColor=c
ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.49,0,0,Math.PI*2);ctx.stroke()
for(let i=0;i<8;i++){let a=t*.04+i*Math.PI/4;diamond({x:p.x+r*Math.cos(a),y:p.y+r*.49*Math.sin(a)},3,c)}
ctx.restore()}
function sparks(p,c,t,n=15){if(less.checked)return;
if(t<0||t>=1)return
ctx.save();ctx.globalAlpha=1-t;glow(p,35*(1-t)+7,c,.87)
for(let i=0;i<n;i++){let a=i*2.4,r=(23+i%6*7)*t*zoom,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r*.79+21*t*t-18*t
line({x,y},{x:x+Math.cos(a)*6,y:y+Math.sin(a)*6},i%3?c:'#fff8cc',2.4)}
ctx.restore()}
function bolt(a,b,c){
let q=a
for(let j=1;j<=13;j++){let p={x:a.x+(b.x-a.x)*j/13+(j===13?0:Math.sin(j*72+game.time)*8),y:a.y+(b.y-a.y)*j/13+(j===13?0:Math.cos(j*16+game.time)*12)}
line(q,p,c+'66',9);line(q,p,'#efffff',2);q=p}}
function fx(){if(less.checked){ctx.save();ctx.globalAlpha=.48}
for(let u of game.units){
let z=u.lane-2.5,p=project(u.x,.51,z),feet=project(u.x,.09,z),t=sceneTime-u.attack,id=u.id,dir=id<8?1:-1
let co=id===4?ember:id===5?frost:id===7?mint:golden
if(u.dead!==null){sparks(p,co,(sceneTime-u.dead)/18);continue}
if(u.k>=0&&u.k===selected)aura(feet,28*zoom,golden,game.clock)
if(u.guard>game.time){aura(feet,30*zoom,golden,sceneTime);ctx.save();ctx.fillStyle='#ffcb582c';ctx.strokeStyle='#ffefafa8';ctx.beginPath();ctx.arc(p.x,p.y,34*zoom,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()}
if(u.stun>game.time){for(let i=0;i<3;i++){let q=i*2.094+sceneTime*.17;diamond(project(u.x+.31*Math.cos(q),1.2,z+.28*Math.sin(q)),5,golden)}}else if(u.stop>game.time||u.slow>game.time){
aura(feet,25*zoom,frost,sceneTime)
for(let i=-2;i<=2;i++){
let x=feet.x+i*8*zoom,y=feet.y+Math.cos(i)*6*zoom,h=(u.stop>game.time?12+12*Math.abs(Math.sin(i*2+.6)):5)*zoom
ctx.save();ctx.translate(x,y);ctx.rotate(i*.26);ctx.globalAlpha*=.82
for(let d of [-1,1]){ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(d*5*zoom,-h*.3);ctx.lineTo(0,0);ctx.fillStyle=d<0?'#d8ffff':'#38befe';ctx.fill()}ctx.restore()}}
if(sceneTime-u.healed<26){let age=sceneTime-u.healed;aura(feet,21+age*.4,mint,sceneTime)
for(let i=-1;i<2;i++){let x=p.x+i*14,y=p.y-age*1.35+Math.sin(i*2)*9;glow({x,y},12,mint);line({x:x-5,y},{x:x+5,y},'#ddffdc',3);line({x,y:y-5},{x,y:y+5},'#ddffdc',3)}}
if(u.cast)glow(project(u.x,1.53,z),16+6*Math.cos(sceneTime*.4),mint)
if(sceneTime-u.flash<19)aura(feet,(15+sceneTime-u.flash)*zoom,co,sceneTime)
if(sceneTime-u.hit<10)sparks(p,co,(sceneTime-u.hit)/10,8)
if(id===3||id===11||id===4||id===5||id===7){
if(id===3&&sceneTime-u.burst<4)t=(sceneTime-u.burst)*2
if(t>=0&&t<9&&Number.isFinite(u.target)){
let at=q=>project(u.x+(u.target-u.x)*q,.57+Math.sin(q*Math.PI)*Math.min(.7,Math.abs(u.target-u.x)*.14),z+(u.targetLane===undefined?0:u.targetLane-u.lane)*q)
let q=Math.min(1,t/8),b=at(q)
if(id===3||id===11){let a=at(Math.max(0,q-.14));line(a,b,'#492516',3);line(a,b,'#ffec98',1.3);glow(b,6,golden)}
else{for(let j=7;j>=0;j--)glow(at(Math.max(0,q-j*.032)),(19-j*1.8)*zoom,co,.87-j*.085)
if(id===5)diamond(b,10,'#e1ffff')}}
if(id===4&&t>=8&&t<23&&Number.isFinite(u.target))sparks(project(u.target,.35,u.targetLane-2.5),ember,(t-8)/15,24)
}else if(t>=4&&t<13){
ctx.save();ctx.strokeStyle=id<8?'#fffbd9':'#ffb068';ctx.lineWidth=3.5;ctx.shadowBlur=9;ctx.shadowColor=co;ctx.globalAlpha=Math.sin((t-4)/9*Math.PI)
ctx.beginPath();ctx.arc(p.x,p.y,33*zoom,dir>0?-1.35:1.75,dir>0?.75:3.85);ctx.stroke();ctx.restore()}
if(id===4&&sceneTime-u.flash<17)for(let [x,lane] of u.arcs||[]){let b=project(x,.55,lane-2.5);bolt(project(x,2.9,lane-2.5),b,'#7b66ff');glow(b,26,'#9485ff')}
}
for(let e of game.events){let t=(sceneTime-e.t)/35;if(t<0||t>1)continue
ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*2)
for(let j=0;j<68;j++){let x=-5.4+j*.153;if(x>t*29-5)break
let a=Math.sin(j*31+t*14);glow(project(x,.28+.26*a,e.lane-2.5),28*zoom,ember,.8)
diamond(project(x,.61+.41*a,e.lane-2.5),6,golden)}
ctx.restore()}
}
function project(x,y,z){return V.Project(new V(x,y,z),B.Matrix.Identity(),scene.getTransformMatrix(),camera.viewport.toGlobal(innerWidth,innerHeight))}
function line(a,b,c,w){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.stroke()}
function badge(p,text,col){ctx.beginPath();ctx.arc(p.x,p.y,12,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#ffebae';ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 14px system-ui';ctx.fillText(text,p.x,p.y+5)}
function paint(){
ctx.clearRect(0,0,innerWidth,innerHeight)
rangePaint()
for(let j=0;j<6;j++){
let z=j-2.5,soon=schedule.slice(game.spawn).some(([t,l])=>l===j&&(game.prep?t<45:t*30-game.time<210))
if(soon){let a=project(-5,.07,z),b=project(5,.07,z);ctx.setLineDash([5,9]);line(a,b,'#fff5b890',2);ctx.setLineDash([]);badge(project(5.28,.17,z),String(j+1),'#ae4122')}
if(game.spent.has(j))badge(project(-5.55,1.08,z),'×','#472f31')}
for(let u of game.units){
if(!u.hp)continue
let a=project(u.x,u.id===14?1.8:u.id>=12?1.45:u.id>=9&&u.id!==11?1.25:u.id>=8?.98:1.16,u.lane-2.5)
if(!preview&&(u.hp<u.max||u.id>=8||u.k===selected)){ctx.fillStyle='#182a2c';ctx.fillRect(a.x-16,a.y-4,32,6);ctx.fillStyle=u.id>=8?'#fb7950':'#85f0b0';ctx.fillRect(a.x-15,a.y-3,30*u.hp/u.max,4)}
let status=preview?"":u.stop>game.time?'Stunned':u.slow>game.time?'Slow':u.guard>game.time?'Guard':u.cast?'Healing':game.time-u.healed<14?'+ HP':game.time-u.flash<22?powers[u.id]:u.id<8&&game.time>=u.cd?'✦':''
if(status){ctx.fillStyle='#112933';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.fillText(status,a.x,a.y-10)}
}
fx();if(less.checked)ctx.restore()
}
const unitAt=k=>game.units.find(u=>u.k===k&&u.id<8&&u.hp)
function select(k){if(preview)return;
if(game.paused||game.end)return
confirming=false;selected=k;let d=unitAt(k)
if(d){choice=-1}
else if(k>=0&&choice>=0){
if(!game.deploy(choice,k)){msg.textContent=game.gold<stats[choice][1]?'Not enough gold.':'That cell is blocked.';return}
if(trial){trial.placements++;trial[roles[choice]]++;trial.firstDeploy??=+(game.clock/30).toFixed(2)}choice=-1;hover=-1}
sync()}
const powers=['Guard','Pierce','Stun','Volley','Lightning','Freeze','Fortify','Restore']
const how=['Half damage for 6s','60 damage to 3 targets','Stun nearby foes for 3s','Fire 5 rapid shots','Lightning on up to 4 foes','Freeze lane for 3s','Immune for 5s','Heal nearby allies for 100']
const traits=['Blocks the front line','Reaches over an ally','Crushes armor','Covers a full lane','Targets clusters · Blue cells deal 75%','Fastest unslowed first · Blue cells deal 75%','Absorbs damage','Lowest HP % first · Full healing in green']
let startMenu=true,guide=true,used=false,errorUntil=0
game.paused=true
const buttons=[...cards.children]
buttons.forEach((b,id)=>{b.title=traits[id]+' · '+how[id];b.onclick=()=>{if(game.paused||game.end)return;hover=-1;selected=-1;choice=choice===id?-1:id;confirming=false;sync()}})
function startBattle(){
celebrate=0;hover=-1;game=battle(difficulty.value);exportLog.textContent='Export playtests';trial={difficulty:game.level,firstDeploy:null,placements:0,abilities:0,...Object.fromEntries(roles.slice(0,8).map(n=>[n,0]))};startMenu=false;used=false;guide=tutorial.checked;errorUntil=0;welcome.hidden=true;choice=-1;select(-1);modal();reset.click()}
begin.onclick=()=>{audioStart();startBattle()}
ability.onclick=()=>{if(game.activate(unitAt(selected))){used=true;if(trial)trial.abilities++;errorUntil=0}else errorUntil=game.time+45;sync()}
function sync(){
let d=unitAt(selected)
marker.setEnabled(selected>=0);if(selected>=0){place(marker,selected);marker.position.y=.065}
buttons.forEach((b,i)=>b.classList.toggle('active',i===choice))
ability.hidden=sell.hidden=!d
if(d){
label.textContent=roles[d.id]+' · '+Math.ceil(d.hp)+' HP · Range '+stats[d.id][4]+(sideRange[d.id]?'/'+sideRange[d.id]:'')
let wait=Math.max(0,Math.ceil((d.cd-game.time)/30))
ability.disabled=wait>0
ability.textContent=powers[d.id]+(wait?' · '+wait+'s':'')
msg.textContent=game.time<errorUntil?'No valid target in range':how[d.id]+([4,5].includes(d.id)?' · Blue 75% damage':d.id===7?' · Full healing':'')
sell.textContent=(confirming?'Confirm +':'Remove +')+stats[d.id][1]/2
}else{
label.textContent=choice>=0?roles[choice]+' · Range '+stats[choice][4]:game.prep?'Protect lanes 2, 4 and 6':'Hold the village'
msg.textContent=choice>=0?traits[choice]+'. Tap a cell.':game.prep?'Choose a portrait, then tap a cell.':'Each gate stops one breach.'}
}
skipGuide.onclick=()=>guide=false

sell.onclick=()=>{if(game.paused||game.end)return;if(confirming){game.sell(unitAt(selected));select(-1)}else{confirming=true;sync()}}
call.onclick=()=>{game.call();sync()}
function modal(){
shade.hidden=!(game.paused||game.end);resume.hidden=!!game.end
result.textContent=game.end||'Paused';summary.textContent=game.kills+' defender kills · '+(6-game.spent.size)+' gates remaining'
if(game.end){
record(game.end);let best=game.score,gates=6-game.spent.size
try{let old=JSON.parse(localStorage.getItem('briar-v6-'+game.level)||'null')
if(!old||old.score<best||old.score===best&&old.gates<gates)localStorage.setItem('briar-v6-'+game.level,JSON.stringify({score:best,gates}))
else best=old.score}catch{}
summary.textContent+=' · Score '+game.score+' · Best '+best}
retry.textContent=game.end?'Play again':'Restart'}
pause.onclick=()=>{if(!game.end){game.paused=true;modal()}}
resume.onclick=()=>{game.paused=false;modal()}
retry.onclick=()=>{record("Restarted");startMenu=true;shade.hidden=true;welcome.hidden=false}
document.onvisibilitychange=()=>{if(!startMenu&&document.hidden)pause.click()}
onkeydown=e=>{if(preview&&e.key==='Escape')exitPreview.click();else if(!startMenu&&e.key==='Escape')(game.paused?resume:pause).click()}
function touchPick(x,y){
let k=pick(x,y)
if(choice<0&&k>=0)for(let u of game.units)if(u.hp&&u.id<8){let p=project(u.x,.54,u.lane-2.5);if(Math.hypot(p.x-x,p.y-y)<17*zoom)return u.k}
return k}
function hud(){if(preview)return;
let secs=game.prep?Math.ceil(game.prep/30):Math.ceil((9000-game.time)/30)
timer.textContent=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')
phase.textContent=game.prep?'Prepare':'Wave '+(game.stage+1)+' / 6'
wave.textContent=game.prep?'1.10×':game.speed.toFixed(2)+'×';gold.textContent=game.gold;call.hidden=!game.prep
buttons.forEach((b,i)=>b.disabled=game.gold<stats[i][1])
let allies=game.units.filter(u=>u.id<8&&u.hp)
lesson.hidden=!guide||used||game.time>1800||startMenu||game.paused||!!game.end
lessonText.textContent=game.prep?(choice>=0?'Tap a highlighted lane to deploy.':allies.length<3?'Try Archers in lanes 2 and 4, then a Swordsman in lane 6.':'Call the first wave or wait for the countdown.'):allies.some(u=>u.cd<=game.time)?'Select a ✦ defender and tap its ability when a target is in range.':'Abilities charge for 10 seconds during combat.'
if(selected>=0&&!sell.hidden)sync();if(selected<0&&game.time===1)sync()

let boss=game.units.find(u=>u.id===14&&u.hp)
threat.textContent=game.prep?'8 goblins · Lanes 2, 4, 6':boss?'Orc Warlord · '+Math.ceil(boss.hp)+' HP · Lane 4 · Resists arrows':game.stage===4?'Lane 4 boss resists arrows · Use magic':game.stage===5?'Clear remaining enemies':game.cleared+' / 73 cleared · '+['Goblins','Orc reinforcements','Enemy archers','Troll shamans','Trolls'][game.stage]
if(game.end&&shade.hidden&&(game.end!=='Village defended'||celebrate>1.1))modal()
}


let ac,bus,beat=0,nextNote=0
function tone(f,d,g,type='sine',end=f){
if(!ac||!audioOn.checked||document.hidden)return
let a=ac.createOscillator(),v=ac.createGain(),now=ac.currentTime
a.type=type;a.frequency.setValueAtTime(f,now);a.frequency.exponentialRampToValueAtTime(end,now+d);v.gain.setValueAtTime(.0001,now);v.gain.exponentialRampToValueAtTime(g,now+.012);v.gain.exponentialRampToValueAtTime(.0001,now+d);a.connect(v);v.connect(bus);a.start();a.stop(now+d)}
function audioStart(){if(!audioOn.checked)return
if(!ac){ac=new AudioContext();bus=ac.createGain();bus.gain.value=.45;bus.connect(ac.destination)}ac.resume()}
audioOn.onchange=audioStart
function audioTick(){
if(!ac||!audioOn.checked||game.paused||startMenu&&!preview)return
if(ac.currentTime>nextNote){
let notes=[146.83,220,293.66,349.23,130.81,196,261.63,329.63,116.54,174.61,233.08,293.66,130.81,196,329.63,261.63]
let i=beat++%16;nextNote=ac.currentTime+.36
tone(notes[i],.77,.077,'triangle');if(i%4===0)tone(notes[i]/2,1.6,.096);if(i%2===0)tone(notes[i]*2,.51,.029)}
for(let u of game.units){if(u.attack>0&&u.lastSound!==u.attack){u.lastSound=u.attack;if(u.id===4||u.id===5||u.id===7)tone(310,.26,.061,'sine',840);else tone(u.id===3?540:157,.12,.044,'triangle',72)}
if(u.flash&&u.sounded!==u.flash){u.sounded=u.flash;tone(380,.4,.092,'triangle',1170)}}}
function previewScene(){
game=battle();game.gold=4000;game.call();game.spawn=73;game.time=300;game.clock=300
for(let [id,k] of [[4,22],[5,32],[7,12],[0,15],[6,25],[1,24],[3,43],[2,45]])game.deploy(id,k)
for(let d of game.units){d.cd=0;d.ready=300+d.id*4}
for(let [id,l,x] of [[14,2,2.95],[10,1,2.48],[11,1,4.6],[13,3,2],[9,4,1.6],[8,3,3.55],[12,2,4.3]]){
let max=stats[id][0]
game.units.push({id,lane:l,x,k:-1,max,hp:max,ready:0,attack:-100,hit:-100,dead:null,stop:0,slow:0,guard:0,nextCast:0,cast:0})}
game.units[3].hp=120;game.units[4].hp=310
}
function stagePreview(){
if(game.time>=660)previewScene()
let id=({332:5,352:4,380:7,401:3,420:6,459:2,493:0,529:1})[game.time]
if(id!==undefined)game.activate(game.units.find(u=>u.id===id&&u.hp))
if(game.time===595)game.events.push({lane:3,t:game.time})}
watch.onclick=()=>{audioStart();preview=true;welcome.hidden=true;document.body.classList.add('watching');previewScene();selected=-1;marker.setEnabled(false);zoom=1.68;focus.set(.3,.4,.18);fit()}
exitPreview.onclick=()=>{preview=false;game=battle();game.paused=true;document.body.classList.remove('watching');welcome.hidden=false;reset.click()}

soundSwitch.onclick=()=>{audioOn.checked=!audioOn.checked;audioStart();soundSwitch.textContent=audioOn.checked?"Sound on":"Sound off"};audioOn.addEventListener("change",()=>soundSwitch.textContent=audioOn.checked?"Sound on":"Sound off")
let last,moved
field.onpointerdown=e=>{hover=pick(e.clientX,e.clientY);last=[e.clientX,e.clientY];moved=false;field.setPointerCapture(e.pointerId)}
field.onpointermove=e=>{let x=e.clientX,y=e.clientY,k=touchPick(x,y)
hover=k;hint.hidden=k<0||!!last||e.pointerType!=='mouse';hint.style.left=Math.min(x+12,innerWidth-205)+'px';hint.style.top=y+16+'px';hint.textContent=title(k)
if(last){let dx=x-last[0],dy=y-last[1];if(Math.abs(dx)+Math.abs(dy)<4&&!moved)return;moved=true;let s=2*camera.orthoTop/innerHeight;focus.x-=s*(dx*Math.cos(angle)+dy*Math.sin(angle)/Math.sin(elev));focus.z-=s*(-dx*Math.sin(angle)+dy*Math.cos(angle)/Math.sin(elev));last=[x,y];fit()}}
field.onpointerup=e=>{if(!moved)select(touchPick(e.clientX,e.clientY));last=null}
field.onpointercancel=()=>last=null;field.onpointerleave=()=>{hover=-1;hint.hidden=true}
function magnify(t){zoom=Math.max(.85,Math.min(3,zoom*t));if(selected>=0&&t>1)focus.copyFrom(tiles[selected]);fit()}
plus.onclick=()=>magnify(1.25);minus.onclick=()=>magnify(.8);field.onwheel=e=>magnify(e.deltaY<0?1.1:1/1.1)
reset.onclick=()=>{focus.set(-1.08,0,0);zoom=1;angle=-.646;elev=.524;fit()}

window.onresize=()=>{engine.resize();bar.width=innerWidth;bar.height=innerHeight;fit()}
window.onresize();sync()
let accum=0
engine.runRenderLoop(()=>{
accum+=Math.min(.5,engine.getDeltaTime()/1000)*30
while(accum>=1){if(preview)stagePreview();game.tick();accum--}
for(let [u,v] of visuals)if(!game.units.includes(u)){v.body.material.dispose();v.body.dispose();v.shadow.dispose();visuals.delete(u)}
sceneTime=game.time+(game.paused||game.end?0:accum);if(game.end==="Village defended")celebrate+=engine.getDeltaTime()/1000;audioTick();game.units.forEach(animateUnit);scene.render();paint();hud();load.hidden=true
})})().catch(()=>fallback("Game initialization failed. Try opening the link in a desktop browser."))