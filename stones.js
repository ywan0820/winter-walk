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
// All stones share one slate-blue stone colour; only the carved glyph differs.
const stoneColor=0x55697e;
const emblems=[
 ['ChatGPT',stoneColor,ctx=>{ctx.translate(8,8);ctx.scale(80/24,80/24);ctx.fill(new Path2D('M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z'))}],
 ['Figma',stoneColor,ctx=>{for(const [x,y,w,h] of [[20,7,50,25],[20,34,25,25],[47,34,25,25],[20,61,25,26]]){ctx.beginPath();ctx.roundRect(x,y,w,h,12);ctx.fill()}}],
 ['Photoshop',stoneColor,letters('Ps')],['Premiere Pro',stoneColor,letters('Pr')],['After Effects',stoneColor,letters('Ae')],
 // Silhouette sampled from the installed CapCut app icon.
 ['剪映',stoneColor,ctx=>{ctx.translate(48,48);ctx.scale(4,4);ctx.translate(-16.5,-15.5);ctx.fill(new Path2D('M7 9h15v1h-15zM24 9h2v1h-2zM7 10h19v1h-19zM7 11h19v1h-19zM7 12h4v1h-4zM19 12h5v1h-5zM7 13h6v1h-6zM17 13h5v1h-5zM9 14h12v1h-12zM11 15h8v1h-8zM11 16h8v1h-8zM9 17h12v1h-12zM7 18h6v1h-6zM17 18h6v1h-6zM7 19h4v1h-4zM19 19h5v1h-5zM7 20h19v1h-19zM7 21h19v1h-19zM7 22h15v1h-15zM24 22h2v1h-2z'))}],
 ['SPSS',stoneColor,ctx=>{stroke(ctx,[[60,12],[36,12],[48,29],[35,46],[61,46]],5);ctx.font='bold 26px Arial';ctx.textAlign='center';ctx.fillText('SPSS',48,75)}],
 ['Muse',stoneColor,letters('Muse')]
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
  arcLayer(0,.12,0x869ca9);arcLayer(.12,.035,0x93a9c4);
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
    const bodyMesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:1,flatShading:true,emissive:color,emissiveIntensity:.22}));bodyMesh.castShadow=bodyMesh.receiveShadow=true;group.add(bodyMesh);
    const glyph=relief(draw),chalk=new T.MeshStandardMaterial({color:0xf2f5ef,roughness:.98});
    for(const side of [-1,1]){const mark=new T.Mesh(glyph,chalk);mark.scale.setScalar(.98);mark.position.set(0,.12,side*.2);mark.rotation.y=side>0?0:Math.PI;mark.castShadow=true;group.add(mark)}
    scene.add(group);
    const rigid=new C.Body({mass:1.35,shape:new C.Box(new C.Vec3(.55,.91,.2)),position:new C.Vec3(x,1.06,z),angularDamping:.13});
    rigid.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),-angle*.52);
    world.addBody(rigid);group.position.copy(rigid.position);group.quaternion.copy(rigid.quaternion);
    return [group,rigid];
  });
}



