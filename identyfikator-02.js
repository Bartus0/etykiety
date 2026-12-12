
const mountBadge3d = (() => {
const add = (a,b) => a.map((v,i) => v+b[i]);
const sub = (a,b) => a.map((v,i) => v-b[i]);
const mul = (a,k) => a.map(v => v*k);
const dot = (a,b) => a.reduce((sum,v,i) => sum+v*b[i],0);
const cross = (a,b) => [
  a[1]*b[2]-a[2]*b[1],
  a[2]*b[0]-a[0]*b[2],
  a[0]*b[1]-a[1]*b[0],
];
const unit = a => mul(a,1/(Math.hypot(...a)||1));
const rounded = (w,h,r,cy=0,cx=0) => ({w,h,r,cy,cx});

function contour(rect) {
  const points=[];
  for(let corner=0;corner<4;corner++){
    const cx=rect.cx+(corner===0||corner===3?1:-1)*(rect.w/2-rect.r);
    const cy=rect.cy+(corner<2?1:-1)*(rect.h/2-rect.r);
    for(let n=0;n<=12;n++){
      const angle=(corner+n/12)*Math.PI/2;
      points.push([cx+Math.cos(angle)*rect.r,cy+Math.sin(angle)*rect.r]);
    }
  }
  return points;
}

function spans(rect,x) {
  const offset=Math.max(0,Math.abs(x-rect.cx)-rect.w/2+rect.r);
  const half=rect.h/2-rect.r+Math.sqrt(Math.max(0,rect.r**2-offset**2));
  return [rect.cy-half,rect.cy+half];
}

function triangle(mesh,a,b,c,expected,tex=[[0,0],[0,0],[0,0]]) {
  let normal=unit(cross(sub(b,a),sub(c,a)));
  if(dot(normal,expected)<0)normal=mul(normal,-1);
  for(const [i,p] of [a,b,c].entries()) mesh.push(...p,...normal,...tex[i]);
}

function quad(mesh,a,b,c,d,expected) {
  triangle(mesh,a,b,c,expected);
  triangle(mesh,a,c,d,expected);
}

// Sweep a rounded plane around its cut-outs so the top slot is open through the shell.
function plate(mesh,outer,holes,z,side) {
  const sweep=[outer,...holes].flatMap(rect=>contour(rect).map(([x])=>Number(x.toFixed(7))));
  const xs=[...new Set(sweep)].sort((a,b)=>a-b);
  const normal=[0,0,side];
  for(let i=1;i<xs.length;i++){
    const left=xs[i-1],right=xs[i],mid=(left+right)/2;
    const open=holes.filter(rect=>Math.abs(mid-rect.cx)<rect.w/2).sort((a,b)=>a.cy-b.cy);
    const bands=[outer,...open,outer];
    for(let j=0;j<bands.length-1;j++){
      const before=bands[j],after=bands[j+1];
      const lower=x=>spans(before,x)[j===0?0:1];
      const upper=x=>spans(after,x)[j===bands.length-2?1:0];
      quad(mesh,[left,lower(left),z],[right,lower(right),z],[right,upper(right),z],[left,upper(left),z],normal);
    }
  }
}

function wall(mesh,from,za,to,zb,inward=false) {
  const front=contour(from),back=contour(to);
  for(let i=0;i<front.length;i++){
    const j=(i+1)%front.length,a=front[i],b=front[j];
    const n=[b[1]-a[1],a[0]-b[0],0];
    quad(mesh,[...a,za],[...b,za],[...back[j],zb],[...back[i],zb],inward?mul(n,-1):n);
  }
}

function solid(rect,z0,z1) {
  const mesh=[];
  plate(mesh,rect,[],z0,-1);
  plate(mesh,rect,[],z1,1);
  wall(mesh,rect,z0,rect,z1);
  return mesh;
}

function holderMeshes() {
  const outer=rounded(102.4,79.3,9.3);
  const face=rounded(100.2,77.1,8.2);
  const cardMouth=rounded(89.3,57.8,4.1,-5.7);
  const cardInset=rounded(86.7,55.25,2.7,-5.7);
  const mouth=rounded(16.1,5.25,2.5,31);
  const slot=rounded(14.55,3.8,1.9,31);
  const shell=[],bevel=[],slots=[];
  wall(shell,outer,-2.36,outer,2.36);
  wall(slots,slot,-2.1,slot,2.1,true);
  for(const side of [-1,1]){
    plate(shell,face,[cardMouth,mouth],3.7*side,side);
    wall(bevel,outer,2.36*side,face,3.7*side);
    wall(bevel,cardMouth,3.7*side,cardInset,1.65*side,true);
    wall(slots,mouth,3.7*side,slot,2.1*side,true);
  }
  return {shell,bevel,slots};
}

function spline(points,steps) {
  const out=[];
  for(let i=0;i<points.length-1;i++){
    const a=points[Math.max(0,i-1)], b=points[i], c=points[i+1], d=points[Math.min(points.length-1,i+2)];
    for(let j=0;j<steps;j++){
      const t=j/steps;
      out.push(b.map((v,k)=>
        .5*((2*v)+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t*t+(-a[k]+3*v-3*c[k]+d[k])*t*t*t)));
    }
  }
  out.push(points.at(-1));
  return out;
}

// Sweep a woven, slightly twisted ribbon with a front, back and two thin edges.
function lanyardMeshes() {
  const path=spline([
    [-1.4,43,3],[-7,55,3.5],[-20,70,0],[-29,86,-6],[-29,103,-7],
    [-15,114,-4],[5,116,-7],[23,108,-1],[28,93,3],[22,76,6],
    [12,62,7],[3.3,51,6],[1.7,43,4.4],
  ],9);
  const main=[],edges=[],stitch=[];
  const ribbon=path.map((point,i)=>{
    const tangent=unit(sub(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
    const side=unit([-tangent[1],tangent[0],0]);
    const normal=unit(cross(tangent,side));
    const tilt=.38+.61*Math.sin(i/(path.length-1)*Math.PI*2);
    const across=add(mul(side,Math.cos(tilt)),mul(normal,Math.sin(tilt)));
    return {point,across,face:unit(cross(tangent,across))};
  });
  const ribbonPoint=(row,x,z)=>add(add(row.point,mul(row.across,x)),mul(row.face,z));
  for(let i=1;i<ribbon.length;i++){
    const a=ribbon[i-1],b=ribbon[i];
    const strip=(mesh,left,right,z,n)=>quad(mesh,
      ribbonPoint(a,left,z),ribbonPoint(a,right,z),ribbonPoint(b,right,z),ribbonPoint(b,left,z),n);
    strip(main,-3.3,3.3,.36,a.face);
    strip(main,-3.3,3.3,-.36,mul(a.face,-1));
    strip(stitch,-2.53,-2.32,.37,a.face);
    strip(stitch,2.32,2.53,.37,a.face);
    for(const side of [-1,1]){
      const x=side*3.3;
      quad(edges,ribbonPoint(a,x,-.36),ribbonPoint(a,x,.36),ribbonPoint(b,x,.36),ribbonPoint(b,x,-.36),mul(a.across,side));
    }
  }
  return {main,edges,stitch};
}

function cardFace(side) {
  const mesh=[];
  const left=-43.3,right=43.3,bottom=-33.3,top=21.9,z=1.36*side;
  const points=side>0?[[left,bottom,z],[right,bottom,z],[right,top,z],[left,top,z]]:
    [[right,bottom,z],[left,bottom,z],[left,top,z],[right,top,z]];
  triangle(mesh,points[0],points[1],points[2],[0,0,side],[[0,0],[1,0],[1,1]]);
  triangle(mesh,points[0],points[2],points[3],[0,0,side],[[0,0],[1,1],[0,1]]);
  return mesh;
}

function createScene(gl) {
  const vertexSource = `
    attribute vec3 position;
    attribute vec3 normal;
    attribute vec2 uv;
    uniform vec3 angles;
    uniform float lift;
    uniform vec2 projection;
    varying vec3 vNormal;
    varying vec2 vUV;
    vec3 rotate(vec3 p) {
      float c=cos(angles.x),s=sin(angles.x);
      p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
      c=cos(angles.y);s=sin(angles.y);
      p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
      c=cos(angles.z);s=sin(angles.z);
      return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
    }
    void main() {
      vec3 p=rotate(position-vec3(0.,39.,0.));
      p.y+=lift;
      gl_Position=vec4(p.xy*projection,-p.z/240.,1.-p.z/355.);
      vNormal=rotate(normal);
      vUV=uv;
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec3 vNormal;
    varying vec2 vUV;
    uniform vec3 material;
    uniform float gloss;
    uniform bool isCard;
    uniform sampler2D face;
    void main() {
      vec3 n=normalize(vNormal);
      vec3 key=normalize(vec3(-.44,.68,.59));
      vec3 rim=normalize(vec3(.69,.23,-.68));
      vec3 eye=vec3(0.,0.,1.);
      float nDot=max(dot(n,key),0.);
      float side=max(dot(n,rim),0.);
      float spec=pow(max(dot(n,normalize(key+eye)),0.),19.)*gloss;
      float edge=pow(1.-abs(n.z),2.)*.10;
      vec3 paint=material*(.59+.47*nDot+.25*side)+vec3(1.,.80,.86)*(spec+.20*edge);
      if(isCard) {
        vec4 paper=texture2D(face,vUV);
        if(paper.a<.5)discard;
        paint=paper.rgb*(.82+.19*nDot)+vec3(.035)*side;
      }
      gl_FragColor=vec4(paint,1.);
    }`;
  function shader(type,source) {
    const result=gl.createShader(type);
    gl.shaderSource(result,source);
    gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(result));
    return result;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  const attributes=['position','normal','uv'].map(name=>gl.getAttribLocation(program,name));
  const uniforms=Object.fromEntries(['angles','lift','projection','material','gloss','isCard','face']
    .map(name=>[name,gl.getUniformLocation(program,name)]));
  const meshes=[];
  function mesh(vertices,color,gloss,texture) {
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    meshes.push({buffer,count:vertices.length/8,color,gloss,texture});
  }
  function texture() {
    const buffer=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,buffer);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return buffer;
  }

  const {shell,bevel,slots}=holderMeshes();
  mesh(shell,[.60,.053,.16],.14);
  mesh(bevel,[.69,.105,.23],.22);
  mesh(slots,[.39,.034,.099],.08);
  mesh(solid(rounded(86.46,55.0,2.4,-5.7),-1.28,1.28),[.84,.85,.86],.045);
  mesh(solid(rounded(8.35,13.3,1.9,37.7,1),-2.1,3.8),[.72,.74,.77],.18);
  mesh(solid(rounded(11.9,8.35,2.3,42.4,1),-1.8,5.1),[.88,.89,.92],.23);
  mesh(solid(rounded(9.4,3.0,1.15,32.4,1),-3.4,1.7),[.73,.75,.80],.13);
  const ribbon=lanyardMeshes();
  mesh(ribbon.main,[.071,.068,.093],.053);
  mesh(ribbon.edges,[.21,.17,.22],.073);
  mesh(ribbon.stitch,[.29,.17,.216],.055);
  const faceTextures=[texture(),texture()];
  mesh(cardFace(1),[1,1,1],0,faceTextures[0]);
  mesh(cardFace(-1),[1,1,1],0,faceTextures[1]);

  function draw(width,height,yaw,pitch,roll,lift,visible=true) {
    gl.viewport(0,0,width,height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(!visible)return;
    const scale=Math.min(2/192,2/(145*height/width));
    gl.uniform2f(uniforms.projection,scale*height/width,scale);
    gl.uniform3f(uniforms.angles,yaw,pitch,roll);
    gl.uniform1f(uniforms.lift,lift);
    for(const entry of meshes){
      gl.bindBuffer(gl.ARRAY_BUFFER,entry.buffer);
      for(const [i,location] of attributes.entries()){
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location,i===2?2:3,gl.FLOAT,false,32,i*12);
      }
      gl.uniform3fv(uniforms.material,entry.color);
      gl.uniform1f(uniforms.gloss,entry.gloss);
      gl.uniform1i(uniforms.isCard,entry.texture?1:0);
      if(entry.texture)gl.bindTexture(gl.TEXTURE_2D,entry.texture);
      gl.drawArrays(gl.TRIANGLES,0,entry.count);
    }
  }
  function uploadCard(index,canvas) {
    gl.bindTexture(gl.TEXTURE_2D,faceTextures[index]);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  }
  return {draw,uploadCard};
}

function paintInsert(name,role,footer,qr) {
  const image=document.createElement('canvas');
  image.width=1024;
  image.height=652;
  const ctx=image.getContext('2d');
  ctx.beginPath();
  ctx.roundRect(0,0,1024,652,28);
  ctx.clip();
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,1024,652);
  ctx.fillStyle=footer;
  ctx.fillRect(0,503,1024,149);

  function lines(text,font,maxWidth) {
    ctx.font=font;
    const result=[];
    let active='';
    for(const word of text.split(/\s+/)){
      const next=active?active+' '+word:word;
      if(active && ctx.measureText(next).width>maxWidth){
        result.push(active);
        active=word;
      }else active=next;
    }
    if(active)result.push(active);
    return result;
  }
  const maxWidth=qr?495:780;
  const nameFont='900 100px "Segoe UI",sans-serif';
  const roleFont='600 40px "Segoe UI",sans-serif';
  const names=lines(name,nameFont,maxWidth);
  const roles=lines(role,roleFont,maxWidth);
  const naturalHeight=names.length*98+roles.length*49+16;
  const scale=Math.min(1,405/naturalHeight);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.translate(512,251);
  ctx.scale(scale,scale);
  let y=-naturalHeight/2+49;
  ctx.font=nameFont;
  ctx.fillStyle='#242225';
  for(const line of names){ctx.fillText(line,0,y,maxWidth);y+=98;}
  ctx.font=roleFont;
  ctx.fillStyle='#424048';
  y+=16-49+24.5;
  for(const line of roles){ctx.fillText(line,0,y,maxWidth);y+=49;}
  if(qr){
    ctx.setTransform(1,0,0,1,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(qr,756,139,220,220);
  }
  return image;
}

function rotateForProjection(point,yaw,pitch,roll) {
  let [x,y,z]=point;
  [x,z]=[Math.cos(yaw)*x+Math.sin(yaw)*z,-Math.sin(yaw)*x+Math.cos(yaw)*z];
  [y,z]=[Math.cos(pitch)*y-Math.sin(pitch)*z,Math.sin(pitch)*y+Math.cos(pitch)*z];
  return [Math.cos(roll)*x-Math.sin(roll)*y,Math.sin(roll)*x+Math.cos(roll)*y,z];
}

// Keep the sibling PNG as a DOM image, also in local copies opened through file://.
function placeLogo(image,width,height,yaw,pitch,roll) {
  const facing=Math.cos(yaw)*Math.cos(pitch);
  if(!image.naturalWidth || !width || !height || Math.abs(facing)<.14){
    image.hidden=true;
    return;
  }
  const side=Math.sign(facing);
  const aspect=image.naturalWidth/image.naturalHeight;
  const logoHeight=Math.min(9.1,74/aspect), logoWidth=logoHeight*aspect;
  const origin=[-side*logoWidth/2,-27.1+logoHeight/2-39,side*1.41];
  const a=rotateForProjection(origin,yaw,pitch,roll);
  const x=rotateForProjection([side*logoWidth/100,0,0],yaw,pitch,roll);
  const y=rotateForProjection([0,-logoHeight/100,0],yaw,pitch,roll);
  const scale=Math.min(height/192,width/145);
  const screenColumn=(point,homogeneous)=>[
    point[0]*scale+width*homogeneous/2,
    -point[1]*scale+height*homogeneous/2,
    0,
    homogeneous,
  ];
  const matrix=[
    ...screenColumn(x,-x[2]/355),...screenColumn(y,-y[2]/355),
    0,0,1,0,...screenColumn(a,1-a[2]/355),
  ];
  image.style.transform=`matrix3d(${matrix.join(',')})`;
  image.style.filter=`brightness(${.92+.08*Math.abs(facing)})`;
  image.hidden=false;
}

function mountBadge3d(readCard) {
  const host=document.getElementById('badge3d');
  const stage=host.querySelector('.badge-3d-stage');
  const layer=stage.querySelector('.badge-3d-motion');
  const canvas=stage.querySelector('canvas');
  const logo=stage.querySelector('img');
  let scene;
  try{
    const gl=canvas.getContext('webgl',{antialias:true,alpha:true});
    if(!gl)return null;
    scene=createScene(gl);
  }catch(error){
    console.warn('Podgląd 3D jest niedostępny.',error);
    return null;
  }
  let yaw=.24;
  let lastTime;
  let request=0;
  let running=false;
  let drag;
  let entry;
  let entryArmed=false;
  const raised={transform:'translateY(-105%) rotate(-7deg)',opacity:0};
  const resting={transform:'translateY(0) rotate(0)',opacity:1};

  function sync(){
    const {name,role,footer,qr,logoUrl}=readCard();
    scene.uploadCard(0,paintInsert(name,role,footer,null));
    scene.uploadCard(1,paintInsert(name,role,footer,qr));
    if(logoUrl && logo.getAttribute('src')!==logoUrl)logo.src=logoUrl;
  }
  function draw(now){
    if(!running)return;
    if(lastTime!==undefined)yaw=(yaw+Math.min(now-lastTime,50)*Math.PI*2/9200)%(Math.PI*2);
    lastTime=now;
    const width=canvas.clientWidth,height=canvas.clientHeight,ratio=Math.min(2,window.devicePixelRatio || 1);
    const pixelsWide=Math.round(width*ratio),pixelsHigh=Math.round(height*ratio);
    if(pixelsWide && pixelsHigh){
      if(canvas.width!==pixelsWide || canvas.height!==pixelsHigh){
        canvas.width=pixelsWide;
        canvas.height=pixelsHigh;
      }
      const pitch=-.07+.10*Math.sin(yaw),roll=.025*Math.cos(yaw);
      scene.draw(canvas.width,canvas.height,yaw,pitch,roll,0);
      placeLogo(logo,width,height,yaw,pitch,roll);
    }
    request=requestAnimationFrame(draw);
  }
  function start(){
    if(running)return;
    running=true;
    lastTime=undefined;
    request=requestAnimationFrame(draw);
  }
  function cancelEntry(){
    entryArmed=false;
    entry?.cancel();
  }
  function stop(){
    running=false;
    cancelAnimationFrame(request);
    cancelEntry();
    drag=undefined;
  }
  function prepareEntry(){entryArmed=true;}
  function playEntry(){
    if(!entryArmed)return;
    entryArmed=false;
    entry?.cancel();
    entry=layer.animate([raised,
      {transform:'translateY(12px) rotate(3deg)',opacity:1,offset:.64},
      resting,
    ],{duration:570,easing:'cubic-bezier(.15,.74,.27,1)'});
  }

  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    yaw+=(event.clientX-drag.x)*.014;
    drag.x=event.clientX;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=undefined;});
  canvas.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    yaw+=event.key==='ArrowRight'?.2:-.2;
  });
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    stop();
    host.hidden=true;
    host.closest('.previewArea').classList.remove('has-model');
    window.dispatchEvent(new Event('badge-3d-fallback'));
  });
  sync();
  host.hidden=false;
  host.closest('.previewArea').classList.add('has-model');
  return {stage,layer,raised,sync,start,stop,prepareEntry,playEntry,cancelEntry};
}

return mountBadge3d;
})();
