(() => {
  'use strict';
  const names = ['steve', 'alex', 'creeper', 'enderman', 'pig'];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const base = '/brand/minecraft-actors/';
  const scenes = new Map();
  const PI = Math.PI, C = Math.cos, S = Math.sin;
  const faces = [
    ['front',[3,2,6,7],[0,0,1]], ['back',[1,0,4,5],[0,0,-1]],
    ['left',[0,3,7,4],[-1,0,0]], ['right',[2,1,5,6],[1,0,0]],
    ['top',[0,1,2,3],[0,-1,0]], ['bottom',[7,6,5,4],[0,1,0]]
  ];
  function uv(u,v,w,h,d) {return {
    front:[u+d,v+d,w,h],back:[u+2*d+w,v+d,w,h],left:[u,v+d,d,h],right:[u+d+w,v+d,d,h],
    top:[u+d,v,w,d],bottom:[u+d+w,v,w,d]
  };}
  function spin(p,rx,ry,rz) {
    let [x,y,z]=p, a=C(rx), b=S(rx); [y,z]=[y*a-z*b,y*b+z*a];
    a=C(ry); b=S(ry); [x,z]=[x*a+z*b,-x*b+z*a];
    a=C(rz); b=S(rz); return [x*a-y*b,x*b+y*a,z];
  }
  function project(p,yaw){
    const [x,y,z]=spin(p,0,yaw,0), a=.971, b=.238;
    return [x,y*a+z*b,z*a-y*b];
  }
  function piece(list, m, pivot, x,y,z,w,h,d,u,v, rx=0,ry=0,rz=0, overlay=0, flipBottom=false) {
    const map=uv(u,v,w,h,d), l=x-overlay/2,r=x+w+overlay/2,t=y-overlay/2,b=y+h+overlay/2,k=z-overlay/2,f=z+d+overlay/2;
    const model=[[l,t,k],[r,t,k],[r,t,f],[l,t,f],[l,b,k],[r,b,k],[r,b,f],[l,b,f]];
    const points=model.map(p=>project(spin(p,rx,ry,rz).map((v,j)=>v+pivot[j]),m.yaw));
    for(const [name,idx,normal] of faces) {
      const q=project(spin(normal,rx,ry,rz),m.yaw);
      if(q[2]<.014) continue;
      const poly=(flipBottom&&name==='bottom' ? [...idx].reverse() : idx).map(i=>points[i]), depth=poly.reduce((a,p)=>a+p[2],0)/4;
      list.push({poly,depth,map:map[name],shade: name==='top' ? 0 : Math.min(.26,.065+(.98-q[2])*.18),overlay});
    }
  }
  function mapped(ctx,img,shape,ox,oy,scale,lift=0) {
    const [p0,p1,p2,p3]=shape.poly.map(([x,y])=>[ox+x*scale,oy+y*scale]);
    const [u,v,w,h]=shape.map;
    if(u+w>img.naturalWidth||v+h>img.naturalHeight)return;
    ctx.save();ctx.beginPath();ctx.moveTo(...p0);ctx.lineTo(...p1);ctx.lineTo(...p2);ctx.lineTo(...p3);ctx.closePath();ctx.clip();
    ctx.transform((p1[0]-p0[0])/w,(p1[1]-p0[1])/w,(p3[0]-p0[0])/h,(p3[1]-p0[1])/h,p0[0],p0[1]);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(img,u,v,w,h,0,0,w,h);
    if(!shape.overlay&&shape.shade){ctx.fillStyle='rgba(0,0,0,'+shape.shade+')';ctx.fillRect(0,0,w,h);}
    if(lift){ctx.fillStyle='rgba(220,222,225,'+lift+')';ctx.fillRect(0,0,w,h);}ctx.restore();
  }
  function drawActor(ctx,img,n,t,ox,floor,unit,index,placement=null){
    const pose=placement?.gait?.swing??(t===null ? [0,.24,-.08,.14,0][index] : S(t*(n==='creeper'?3.7:3)+index*1.47));
    const grip=placement?.grip===true; const swing=grip?0:pose*(n==='enderman'?.24:n==='pig'?.55:.39), step=t===null?0:Math.abs(pose), jump=t===null||placement?.walk?0:Math.pow(Math.max(0,S(t*1.52+index*1.71)),6)*(n==='creeper'?4.2:n==='pig'?2.9:4.6);
    const yaw=placement?.yaw??([-.37,.36,-.29,.28,-.54][index]+(t===null?0:S(t*.92+index)*.13));
    const m={yaw}, list=[], p=(...args)=>piece(list,m,...args);
    let modelHeight;
    if(n==='pig'){
      modelHeight=16;
      // Pig atlas uses the unrotated body unwrap: the lower cap becomes
      // the rump. The head and snout share a pivot, and all four legs are
      // centered beneath the body rather than hinged at their outer edges.
      p([0,-13,-2],-5,-10,-1,10,16,8,28,8,-PI/2,0,0,0,true);
      const head=[0,-11,5];
      p(head,-4,-4,0,8,8,8,0,0);
      // The original 4x3 front crop begins at (17,17); its middle
      // row has the two dark nostril pixels at x=17 and x=20.
      p(head,-2,0,8,4,3,1,16,16);
      for(const x of [-3,3])for(const z of [-7,5])p([x,-6,z],-2,0,-2,4,6,4,0,16,(x>0?1:-1)*(z>0?1:-1)*swing);
    } else if(n==='creeper'){
      modelHeight=27;
      p([0,-18,0],-4,0,-2,8,12,4,16,16,0,0,swing*.11);
      p([0,-19,0],-4,-8,-4,8,8,8,0,0,swing*.22,-.09*pose,swing*.12);
      for(const x of [-4,0])for(const z of [-4,1])p([x,-6,z],0,0,0,4,6,4,0,16,(x<0?1:-1)*(z<0?1:-1)*swing*.82);
    } else if(n==='enderman'){
      modelHeight=49;
      p([0,-41,0],-4,0,-2,8,12,4,32,16,0,0,swing*.09);
      p([0,-41,0],-4,-8,-4,8,8,8,0,0,swing*.12,-.12*pose);
      p([-5,-40,0],-1,0,-1,2,30,2,56,0,-swing,0,.06);
      p([5,-40,0],-1,0,-1,2,30,2,56,0,swing,0,-.06);
      p([-2,-30,0],-1,0,-1,2,30,2,56,0,swing);
      p([2,-30,0],-1,0,-1,2,30,2,56,0,-swing);
    } else {
      modelHeight=32; const aw=n==='alex'?3:4;
      p([0,-24,0],-4,0,-2,8,12,4,16,16,0,0,swing*.035);
      p([0,-24,0],-4,0,-2,8,12,4,16,32,0,0,swing*.035,.35);
      p([0,-24,0],-4,-8,-4,8,8,8,0,0,grip?.045*pose:swing*.13,grip?.08+.10*pose:-.08*pose,grip?.04*pose:swing*.09);
      p([0,-24,0],-4,-8,-4,8,8,8,32,0,grip?.045*pose:swing*.13,grip?.08+.10*pose:-.08*pose,grip?.04*pose:swing*.09,.47);
      const wave=placement?.wave??(n==='alex' && t!==null && !placement?.walk ? Math.pow(Math.max(0,S(t*1.05)),4)*1.68 : 0);
      p([-4,grip?-22:-23,grip?1:0],-aw,0,-2,aw,12,4,40,16,grip?.055:-swing,0,grip?.08:.08);
      p([-4,grip?-22:-23,grip?1:0],-aw,0,-2,aw,12,4,40,32,grip?.055:-swing,0,grip?.08:.08,.35);
      p([4,-23,0],0,0,-2,aw,12,4,32,48,swing-wave,0,-.08-wave*.33);
      p([4,grip?-22:-23,grip?1:0],0,0,-2,aw,12,4,48,48,grip?.24:swing-wave,0,grip?-.62:-.08-wave*.33,.35);
      const leftLeg=placement?.gait?.left??swing,rightLeg=placement?.gait?.right??-swing;
      p([0,-12,0],-4,0,-2,4,12,4,0,16,leftLeg);
      p([0,-12,0],-4,0,-2,4,12,4,0,32,leftLeg,0,0,.3);
      p([0,-12,0],0,0,-2,4,12,4,16,48,rightLeg);
      p([0,-12,0],0,0,-2,4,12,4,0,48,rightLeg,0,0,.3);
    }
    const s=unit*(n==='enderman'?.90:n==='pig'?.91:1);
    const y=floor+(placement?.gait?.groundCompensation??0)*s-(grip||placement?.walk?0:jump+step*.24)*s;
    ctx.beginPath();ctx.ellipse(ox,floor+1,s*(modelHeight<25?11:9),s*2.15,0,0,PI*2);
    ctx.fillStyle='rgba(0,0,0,'+(.28-jump*.025)+')';ctx.fill();
    list.sort((a,b)=>a.depth-b.depth||a.overlay-b.overlay);
    for(const face of list) mapped(ctx,img,face,ox,y,s,n==='enderman'?.105:0);
  }
  // Orthographic island. Cache the terrain separately from the moving rig and water.
  function island(ctx,cast,scene,t) {
    const {w,h,images}=scene, k=Math.min(w/600,h/500);
    const now=t??0;
    ctx.save();
    ctx.translate((w-600*k)/2,(h-500*k)/2);
    ctx.scale(k,k);
    ctx.translate(-14,4*S(now*1.18));
    const pos=(i,j,a=0)=>[306+i*51-j*37,266+i*15+j*21-a*53];
    if(!scene.terrain) {
      const layer=document.createElement('canvas');
      layer.width=1200;layer.height=1000;
      const c=layer.getContext('2d');
      c.scale(2,2);
      let seed=99;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      const gray=hex=>{
        const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
        const v=Math.round(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722).toString(16).padStart(2,'0');
        return '#'+v.repeat(3)+hex.slice(7);
      };
      const grass=['#78ae4b','#82ba51','#74a646','#94bf55','#82b147'].map(gray);
      const leaf=['#427c43','#468a40','#367043','#579143','#629e4b'].map(gray);
      const dirt=['#845437','#8a583e','#6c4939','#a26e49','#6e4632'].map(gray);
      const stone=['#49444a','#524e51','#676062','#47424c','#575257'].map(gray);
      const bark=['#765131','#6d442c','#603c28','#845234'].map(gray);
      const water=['#51b6e3','#3a9cd7','#439ddc','#3584cb'].map(gray);
      const sprouts=['#5e973e','#adc959','#477d3b','#92bc4c','#619034'].map(gray);
      function face(x,y,dx,dy,ex,ey,palette,shade,edge=false){
        c.save();c.transform(dx/12,dy/12,ex/12,ey/12,x,y);
        c.fillStyle=palette[0];c.fillRect(-.055,-.055,12.11,12.11);
        for(let u=0;u<12;u++){
          const cap=edge?2+Math.floor(rand()*3):0;
          for(let v=0;v<12;v++){
            const colors=v<cap?grass:palette;
            c.fillStyle=colors[Math.floor(rand()*colors.length)];
            c.fillRect(u,v,1.04,1.04);
          }
        }
        if(shade){c.fillStyle='rgba(12,12,12,'+shade+')';c.fillRect(0,0,12,12)}
        c.restore();
      }
      function cube(i,j,a,palette,scale=1){
        const [x,y]=pos(i,j,a), ax=51*scale,ay=15*scale,bx=-37*scale,by=21*scale,height=53*scale;
        const side=palette===grass?dirt:palette;
        face(x+bx,y+by,ax,ay,0,height,side,.14,palette===grass);
        face(x+ax,y+ay,bx,by,0,height,side,.39,palette===grass);
        face(x,y,ax,ay,bx,by,palette,0);
      }
      for(let a=-2;a<=0;a++)for(let i=-3;i<=2;i++)for(let j=-2;j<=1;j++){
        const r=((i+.5)/3.31)**2+((j+.5)/2.43)**2;
        if(r>1.12+a*.36||i===-3&&j===1||i===2&&j===-2)continue;
        cube(i,j,a,a===0?(j===1&&i===-1?water:grass):a===-2||rand()<.58?stone:dirt);
      }
      // Tree set into the back corner, with an irregular stepped crown.
      for(let n=1;n<=2;n++)cube(1,-2,n,bark);
      for(let a=3;a<=5;a++)for(let i=0;i<3;i++)for(let j=-3;j<=-1;j++){
        if(a===5&&(i!==1||j!==-2)||a===4&&i!==1&&j!==-2||a===3&&i===1&&j===-2)continue;
        cube(i,j,a-.85,leaf);
      }
      function plant(i,j,bloom){
        const [x,y]=pos(i,j);
        c.fillStyle=gray('#16291755');c.beginPath();c.ellipse(x,y,10,3,0,0,PI*2);c.fill();
        for(let n=-2;n<=2;n++){
          c.fillStyle=sprouts[n+2];
          c.fillRect(x+n*3,y,3,-(5+Math.floor(rand()*15)));
        }
        if(bloom){
          c.fillStyle=gray('#679143');c.fillRect(x,y,3,-23);
          c.fillStyle=gray(bloom);c.fillRect(x-6,y-27,15,6);c.fillRect(x-2,y-31,7,15);
          c.fillStyle=gray('#ffc34c');c.fillRect(x-1,y-26,6,5);
        }
      }
      for(const pair of [[-2.6,-.42],[-2.3,-.6],[-2.45,.4],[-1.57,1.68],[-.18,1.29],[1.58,1.7],[2.32,.67],[2.61,-.55],[-1.61,-1.4],[1.23,-.84],[.42,-1.41]])plant(...pair);
      plant(-2.29,.71,'#fffce5');plant(-1.83,1.35,'#ff6049');plant(2.32,1.43,'#ff5643');plant(2.65,.18,'#fff8d9');plant(.61,1.58,'#fff7db');
      scene.terrain=layer;
    }
    ctx.drawImage(scene.terrain,0,0,600,500);
    const [wx,wy]=pos(-1,2);
    ctx.save();ctx.transform(1,15/51,0,1,wx,wy);
    const fall=ctx.createLinearGradient(0,0,0,175);
    fall.addColorStop(0,'#b3b3b3');fall.addColorStop(.27,'#717171');fall.addColorStop(1,'#5a5a5a00');
    ctx.fillStyle=fall;ctx.fillRect(0,-1,51,175);
    for(let i=0;i<10;i++){
      const y=(now*(57+i*3)+i*37)%170;
      ctx.fillStyle='rgba(232,232,232,'+(.48*(1-y/170))+')';
      ctx.fillRect(1+i*5,y,3,7+i%4*5);
      ctx.fillStyle=i%3?'#ffffff22':'#3f3f3f44';ctx.fillRect(i*5,0,5,65+i%3*26);
    }
    ctx.restore();
    const [sx,sy]=pos(-1.05,-.04), [px,py]=pos(1.25,.5);
    const breathe=S(now*1.8);
    // Paint the cast separately so the ASCII pass can identify only their colored pixels.
    cast.save();
    cast.setTransform(ctx.getTransform());
    drawActor(cast,images.steve,'steve',t,sx,sy,6.4,0,{walk:true,yaw:-.40+.12*S(now*.7)+.38*(scene.look||0),wave:Math.pow(Math.max(0,S(now*1.13-.8)),5)*1.87,gait:{swing:.31*breathe,left:.08,right:-.08}});
    drawActor(cast,images.pig,'pig',t,px,py,5.4,4,{walk:true,yaw:-.82+.17*S(now*1.4),gait:{swing:.14*breathe}});
    cast.restore();
    ctx.save();ctx.resetTransform();ctx.drawImage(cast.canvas,0,0);ctx.restore();
    for(let n=0;n<39;n++){
      const x=299+S(n*42.135)*(214+48*C(n))+7*C(now*.5+n),y=218+C(n*7.21)*175+11*S(now*.56+n*33);
      const size=1.6+(n%4)*.76;
      ctx.fillStyle='rgba(234,234,234,'+(.44+.37*S(now*1.45+n))+')';
      ctx.fillRect(x,y,size,size);
    }
    ctx.restore();
  }
  // Sample the very same pose as the solid half, at one sample per printed cell.
  function printIsland(scene,time) {
    const {ctx,w,h,dpr}=scene;
    if (!scene.ink) {
      const surface=document.createElement('canvas'), sample=document.createElement('canvas');
      const cast=document.createElement('canvas'), castSample=document.createElement('canvas');
      scene.ink={surface,sample,paint:surface.getContext('2d'),read:sample.getContext('2d',{willReadFrequently:true}),
        cast,castSample,castPaint:cast.getContext('2d'),castRead:castSample.getContext('2d',{willReadFrequently:true})};
      const follow=e=>{
        if(motion.matches||e.pointerType==='touch')return;
        const bounds=scene.canvas.getBoundingClientRect();
        scene.aim=Math.max(-1,Math.min(1,2*(e.clientX-bounds.left)/bounds.width-1));
      };
      scene.canvas.addEventListener('pointermove',follow);
      scene.canvas.addEventListener('pointerleave',()=>{scene.aim=0});
    }
    const {surface,sample,paint,read,cast,castSample,castPaint,castRead}=scene.ink;
    if(surface.width!==scene.canvas.width || surface.height!==scene.canvas.height) {
      cast.width=surface.width=scene.canvas.width;cast.height=surface.height=scene.canvas.height;
      sample.width=Math.round(Math.max(62,Math.min(91,w/6.3)));
      sample.height=Math.round(h/(w/sample.width*1.39));
      castSample.width=sample.width;castSample.height=sample.height;
      ctx.font='600 '+(w/sample.width*1.38)+'px Consolas,monospace';
      ctx.textBaseline='middle';ctx.textAlign='center';
    }
    const now=time??0;
    const dt=Math.max(0,Math.min(.09,now-(scene.last??now)));
    scene.last=now;
    scene.look=time===null?0:(scene.look||0)+((scene.aim||0)-(scene.look||0))*(1-Math.exp(-dt*5));
    paint.setTransform(dpr,0,0,dpr,0,0);
    paint.clearRect(0,0,w,h);
    castPaint.clearRect(0,0,cast.width,cast.height);
    island(paint,castPaint,scene,time);
    read.clearRect(0,0,sample.width,sample.height);
    read.drawImage(surface,0,0,sample.width,sample.height);
    const pixels=read.getImageData(0,0,sample.width,sample.height).data;
    castRead.clearRect(0,0,castSample.width,castSample.height);
    castRead.drawImage(cast,0,0,castSample.width,castSample.height);
    const castPixels=castRead.getImageData(0,0,castSample.width,castSample.height).data;
    const cell=w/sample.width,line=h/sample.height;
    const split=w*(.505+.092*S(now*.77)+.033*S(now*1.26)+.32*scene.look);
    const edge=row=>split+cell*(1.85*S(row*.21+now*1.65)+1.25*C(row*.39-now)+.58*S(row*42));
    // A stepped, feathered edge keeps partial blocks and glyphs in register.
    ctx.drawImage(surface,0,0,w,h);
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    for(let row=0;row<sample.height;row++){
      const mid=edge(row),y=row*line;
      const ramp=ctx.createLinearGradient(mid-4*cell,0,mid+3*cell,0);
      ramp.addColorStop(0,'#0000');ramp.addColorStop(1,'#000');
      ctx.fillStyle=ramp;
      ctx.fillRect(0,Math.floor(y*dpr)/dpr,w,Math.ceil(line*dpr)/dpr+1/dpr);
    }
    ctx.restore();
    const chars='.:;-+*=ox%#@';
    for(let row=0;row<sample.height;row++){
      const mid=edge(row);
      for(let col=Math.max(0,Math.floor(mid/cell)-5);col<sample.width;col++){
        const i=(row*sample.width+col)*4,alpha=pixels[i+3]/255;
        if(alpha<.06)continue;
        const x=(col+.5)*cell,y=(row+.5)*line;
        const mix=Math.max(0,Math.min(1,(x-mid)/(7*cell)+.57));
        const light=(pixels[i]*.27+pixels[i+1]*.65+pixels[i+2]*.08)/255;
        const grain=((row*17+col*113+row*col*23)%47)/47;
        const signal=S(now*2.5+row*.23-col*.28);
        const density=Math.min(.999,Math.max(0,light*1.17+.045*signal+.23*grain-.06));
        const r=castPixels[i],g=castPixels[i+1],b=castPixels[i+2];
        const colored=castPixels[i+3]>44&&Math.max(r,g,b)-Math.min(r,g,b)>9;
        const ink=v=>Math.round(v*.72+71);
        ctx.fillStyle=colored?'rgb('+ink(r)+','+ink(g)+','+ink(b)+')':'#f9f9f9';
        ctx.globalAlpha=alpha*mix*Math.min(1,.19+light*1.3+.11*grain+.05*signal);
        ctx.fillText(chars[Math.floor(density*chars.length)],x,y);
      }
    }
    ctx.globalAlpha=1;
  }
  let raf=0;
  function active() { return !motion.matches&&!document.hidden&&[...scenes.values()].some(x=>x.visible&&x.ready); }
  function render(s,time) {
    const {canvas,ctx,images,w,h,dpr}=s;if(!w||!h||!s.ready)return;canvas.dataset.minecraftMotion=motion.matches?'reduced':time===null?'idle':'animated';if(time===null&&s.staticPainted)return;s.staticPainted=time===null;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const name=canvas.dataset.minecraftActor||canvas.dataset.minecraftActors;
    if(name==='island')return printIsland(s,time);
    if(names.includes(name)){
      const index=names.indexOf(name);
      if(name==='pig'){
        const unit=Math.min(2.15,h/32,w/25);
        const margin=Math.min(w*.45,unit*16+4), range=w-margin*2;
        const legTime=time===null?0:time/Math.max(4.6,range/58);
        const pass=Math.floor(legTime), along=(1-C((legTime-pass)*PI))/2;
        const progress=time===null?.38:pass%2===0?along:1-along;
        const speed=S(legTime*PI), directionEase=Math.tanh(Math.abs(speed)*10);
        const yaw=time===null?.94:.96*Math.tanh(speed*10);
        const x=margin+range*progress, distance=range*(pass+along);
        const stride=distance/(10*unit);
        const gait={swing:S(stride*2*PI)*directionEase};
        drawActor(ctx,images[name],name,time,x,h*.75,unit,index,{yaw,walk:true,gait});
        return;
      }
      if(name==='alex'&&canvas.hasAttribute('data-minecraft-walk')){
        const unit=Math.min(2.17,h/36,w/37);
        const margin=Math.min(w*.42,unit*13+6);
        const legTime=time===null?0:time/13.4;
        const pass=Math.floor(legTime), within=legTime-pass, goingRight=pass%2===0;
        const segmentProgress=(1-Math.cos(within*PI))/2;
        const progress=time===null?.24:goingRight?segmentProgress:1-segmentProgress;
        const travel=time===null?0:S(legTime*PI);
        const yaw=time===null?.70:1.17*Math.tanh(travel*14)+.08;
        const range=w-2*margin, x=margin+range*progress;
        // One planted step is 8 model pixels along the ground; both feet make one cycle.
        // Segment progress is actual screen distance (not elapsed seconds), so cadence
        // falls to zero whenever the character brakes at the ends.
        const distance=time===null?0:range*(pass+segmentProgress);
        const stepLength=8*unit;
        const cycle=distance/(stepLength*2), phase=cycle%1;
        const turnEase=Math.tanh(Math.abs(travel)*14);
        const halfStride=turnEase*4/Math.max(.78,Math.abs(S(yaw)));
        const planted=q=>halfStride*(1-4*q);
        const offset=q=>q<.5?planted(q):-halfStride*C((q-.5)*2*PI);
        const angle=q=>Math.asin(offset(q)/12);
        const left=angle(phase),right=angle((phase+.5)%1);
        const stance=phase<.5?left:right;
        const gait={left,right,swing:S(phase*PI*2)*turnEase,groundCompensation:12*(1-C(stance))};
        canvas.dataset.minecraftWalkX=x.toFixed(2);
        canvas.dataset.minecraftWalkPhase=cycle.toFixed(4);
        canvas.dataset.minecraftStepLength=stepLength.toFixed(2);
        drawActor(ctx,images[name],name,time,x,h*.91,unit,index,{yaw,walk:true,gait});
        return;
      }
      const grip=name==='steve';
      const unit=Math.min(w/(grip?39:32),h/(name==='enderman'?55:grip?46:41));
      if(name==='creeper'&&time!==null){
        const approach=(1-C(time*1.32))*.5;
        const squash=1-Math.pow(1-approach,6)*.15;
        const ground=h*.92;
        ctx.save();ctx.translate((approach-.5)*w*.18,ground);ctx.scale(1+(1-squash)*.32,squash);ctx.translate(0,-ground);
        drawActor(ctx,images[name],name,time*1.25,w/2,ground,unit,index,{yaw:-.24+.12*approach});ctx.restore();return;
      }
      if(name==='enderman'&&time!==null){
        const phase=(time%5.4)/5.4, step=phase<.5?-1:1, cutoff=Math.min(Math.abs(phase-.5),Math.min(phase,1-phase));
        const x=w/2+step*w*.07;
        ctx.save();ctx.globalAlpha=.28+.72*Math.min(1,cutoff*38);
        drawActor(ctx,images[name],name,time*.64,x,h*.92,unit,index,{yaw:.29+step*.16});ctx.restore();
        if(cutoff<.115){
          ctx.fillStyle='rgba(220,219,225,'+(.54*(1-cutoff/.115))+')';
          for(let i=0;i<8;i++){const a=i*2.399+phase*4; const r=(.18+i%3*.07)*w;
            ctx.fillRect(x+C(a)*r,h*(.48+S(a)*.36),Math.max(1,unit*.63),Math.max(1,unit*.63));}
        }
        return;
      }
      drawActor(ctx,images[name],name,time,w/2,h*(grip?.946:.92),unit,index,grip?{grip:true,yaw:.58}:null);
      return;
    }
    const mobile=w<455;
    const unit=Math.min(w/(mobile?138:162),h/53);
    const row=[
      ['steve',.17,.88,0],['alex',.336,.93,1],['creeper',.52,.85,2],
      ['enderman',.697,.88,3],['pig',.862,.96,4]
    ];
    for(const [n,x,y,i] of row)drawActor(ctx,images[n],n,time,w*x,h*y,unit,i);
  }
  function tick(ms){raf=0;if(!active())return;for(const s of scenes.values())if(s.visible)render(s,ms*.001);raf=requestAnimationFrame(tick);}
  function reconcile(){if(active()){if(!raf)raf=requestAnimationFrame(tick);}else{if(raf)cancelAnimationFrame(raf);raf=0;for(const s of scenes.values())if(s.visible)render(s,null);}}
  const intersection=new IntersectionObserver(entries=>{for(const e of entries){const s=scenes.get(e.target);if(s)s.visible=e.isIntersecting;}reconcile();});
  const resize=new ResizeObserver(entries=>{for(const e of entries){const s=scenes.get(e.target);if(!s)continue;
    s.w=e.contentRect.width;s.h=e.contentRect.height;s.dpr=Math.min(devicePixelRatio||1,2);
    s.staticPainted=false;s.canvas.width=Math.round(s.w*s.dpr);s.canvas.height=Math.round(s.h*s.dpr);render(s,null);
  }reconcile();});
  function loadOne(n){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve([n,img]);img.onerror=reject;img.src=base+n+'.png'+(n==='steve'||n==='enderman'?'?v=cast-color-1':'');});}
  const images=Promise.all(names.map(loadOne)).then(Object.fromEntries);
  function scan(){for(const c of document.querySelectorAll('canvas[data-minecraft-actors]'))if(!scenes.has(c)){
    const ctx=c.getContext('2d',{alpha:true}); if(!ctx) continue;
    const s={canvas:c,ctx,ready:false,visible:true,w:0,h:0};scenes.set(c,s);resize.observe(c);intersection.observe(c);
    images.then(v=>{s.images=v;s.ready=true;c.dataset.minecraftReady='true';render(s,null);reconcile();}).catch(()=>{c.dataset.minecraftReady='false';});
  }
  for(const [c] of scenes)if(!c.isConnected){resize.unobserve(c);intersection.unobserve(c);scenes.delete(c);}
  }
  motion.addEventListener('change',reconcile);document.addEventListener('visibilitychange',reconcile);
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
  scan();
})();
