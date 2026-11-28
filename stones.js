import * as T from './vendor/three.js';
import * as C from './vendor/physics.js';

// Trace the ink boundaries so the symbols have sidewalls and cast shadows.
function relief(draw) {
  const c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.strokeStyle='white';
  ctx.lineCap='round';ctx.lineJoin='round';draw(ctx);
  const data=ctx.getImageData(0,0,96,96).data;
  const filled=(x,y)=>x>=0&&y>=0&&x<96&&y<96&&data[(y*96+x)*4+3]>127;
  const edges=new Map(),key=(x,y)=>y*100+x;
  function edge(x,y,u,v){const k=key(x,y);if(!edges.has(k))edges.set(k,[]);edges.get(k).push(key(u,v))}
  for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(filled(x,y)){
    if(!filled(x,y-1))edge(x,y,x+1,y);
    if(!filled(x+1,y))edge(x+1,y,x+1,y+1);
    if(!filled(x,y+1))edge(x+1,y+1,x,y+1);
    if(!filled(x-1,y))edge(x,y+1,x,y);
  }
  const path=new T.ShapePath();
  while(edges.size){
    const first=edges.keys().next().value;let p=first;
    path.moveTo((p%100-48)/96,(48-Math.floor(p/100))/96);
    do{const next=edges.get(p);if(!next)break;const q=next.pop();if(!next.length)edges.delete(p);
      path.lineTo((q%100-48)/96,(48-Math.floor(q/100))/96);p=q;
    }while(p!==first);
  }
  return new T.ExtrudeGeometry(path.toShapes(),{depth:.055,bevelEnabled:false});
}
function stroke(ctx,points,width){
  ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}
function letters(label){return ctx=>{ctx.font='bold '+(label.length>2?30:61)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,48,50,89)}}
const emblems=[
 ['Codex',0x426376,ctx=>{ctx.beginPath();ctx.roundRect(10,18,76,60,13);ctx.lineWidth=6;ctx.stroke();stroke(ctx,[[25,35],[38,47],[25,60]],6);stroke(ctx,[[48,60],[65,60]],6)}],
 ['Figma',0x865e66,ctx=>{for(const [x,y,w,h] of [[20,7,50,25],[20,34,25,25],[47,34,25,25],[20,61,25,26]]){ctx.beginPath();ctx.roundRect(x,y,w,h,12);ctx.fill()}}],
 ['Photoshop',0x355d72,letters('Ps')],['Premiere Pro',0x655075,letters('Pr')],['After Effects',0x5d527e,letters('Ae')],
 ['剪映',0x45545b,ctx=>{stroke(ctx,[[77,19],[23,37],[73,37],[23,64],[73,64],[19,83]],7);stroke(ctx,[[23,37],[23,47]],7);stroke(ctx,[[73,54],[73,64]],7)}],
 ['SPSS',0x4e687d,ctx=>{stroke(ctx,[[60,12],[36,12],[48,29],[35,46],[61,46]],5);ctx.font='bold 26px Arial';ctx.textAlign='center';ctx.fillText('SPSS',48,75)}]
];
export function stoneCircle(scene,world,cx,cz){
  // One 180-degree horseshoe shelf. Its empty half opens toward the traveller.
  const radius=3.72, start=-Math.PI*.5, segments=32;
  const shelf=new T.Shape();
  shelf.absarc(0,0,4.34,0,Math.PI,false);
  shelf.absarc(0,0,3.08,Math.PI,0,true);
  shelf.closePath();
  function arcLayer(y,h,color){
    const geometry=new T.ExtrudeGeometry(shelf,{depth:h,bevelEnabled:false,curveSegments:32});
    geometry.rotateX(-Math.PI/2);
    const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:1}));
    m.position.set(cx,y,cz);m.receiveShadow=true;scene.add(m);
  }
  arcLayer(0,.12,0x869ca9);arcLayer(.12,.035,0xe1eaf2);
  for(let j=0;j<segments;j++){
    const a=start+(j+.5)*Math.PI/segments;
    const body=new C.Body({mass:0,shape:new C.Box(new C.Vec3(.22,.0775,.64)),
      position:new C.Vec3(cx+radius*Math.sin(a),.0775,cz-radius*Math.cos(a))});
    body.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),-a);world.addBody(body);
  }
  return emblems.map(([name,color,draw],i)=>{
    const angle=start+.075+i*(Math.PI-.15)/(emblems.length-1);
    const x=cx+radius*Math.sin(angle),z=cz-radius*Math.cos(angle);    const outline=new T.Shape();
    const corners=[[-.51,-.85],[.48,-.85],[.58,-.62],[.52,.58],[.33,.82],[-.19,.87],[-.5,.68],[-.59,.26]];
    corners.forEach(([u,v],j)=>j?outline.lineTo(u,v):outline.moveTo(u,v));outline.closePath();
    const geometry=new T.ExtrudeGeometry(outline,{depth:.27,bevelEnabled:true,bevelSegments:1,bevelThickness:.065,bevelSize:.065});
    geometry.translate(0,0,-.135);
    const group=new T.Group();group.name=name;
    const bodyMesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:1,flatShading:true}));bodyMesh.castShadow=bodyMesh.receiveShadow=true;group.add(bodyMesh);
    const glyph=relief(draw),chalk=new T.MeshStandardMaterial({color:0xdce3de,roughness:.98});
    for(const side of [-1,1]){const mark=new T.Mesh(glyph,chalk);mark.scale.setScalar(.98);mark.position.set(0,.12,side*.2);mark.rotation.y=side>0?0:Math.PI;mark.castShadow=true;group.add(mark)}
    scene.add(group);
    const rigid=new C.Body({mass:1.35,shape:new C.Box(new C.Vec3(.55,.91,.2)),position:new C.Vec3(x,1.06,z),angularDamping:.13});
    rigid.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),-angle*.52);
    world.addBody(rigid);group.position.copy(rigid.position);group.quaternion.copy(rigid.quaternion);
    return [group,rigid];
  });
}


