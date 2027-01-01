(() => {
  'use strict';
  const ink = '#253957', white = '#fffefa', water = '#65dced';
  const {sin, cos, PI} = Math;
  function paint(c, fill, edge, width) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); }
  }
  function oval(c,x,y,a,b,color,edge,w=1.6,angle=0) {
    c.beginPath();
    c.ellipse(x,y,a,b,angle,0,2*PI);
    paint(c,color,edge,w);
  }
  function path(c,points,color,edge,w=1.6) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if (color) c.closePath();
    paint(c,color,edge,w);
  }
  function star(c,x,y,r,color) {
    path(c,[x,y-r,x+r*.3,y-r*.25,x+r,y,x+r*.3,y+r*.25,x,y+r,x-r*.3,y+r*.25,x-r,y,x-r*.3,y-r*.25],color);
  }
  // 모서리 소품과 부표는 테마가 바뀔 때만 다시 그린다.
  let deck, night;
  function scenery(c,dark) {
    c.save();
    const g=c.createLinearGradient(0,0,110,560);
    g.addColorStop(0,dark?'#245868':'#c2f5e7');
    g.addColorStop(.54,dark?'#174b68':'#78cee1');
    g.addColorStop(1,dark?'#142e51':'#99c9ed');
    c.fillStyle=g; c.fillRect(0,0,360,560);
    // 물 아래 비치는 타일
    c.beginPath();
    for(let x=0;x<=360;x+=20){ c.moveTo(x,0); c.lineTo(x,560); }
    for(let y=0;y<=560;y+=20){ c.moveTo(0,y); c.lineTo(360,y); }
    paint(c,null,'#efffff24',1);
    for(const [x,y,r] of [[52,75,210],[312,359,184],[60,550,150]]) {
      const light=c.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,dark?'#73f2e526':'#ebfffa72');
      light.addColorStop(1,'#dcfff800');
      c.fillStyle=light; c.fillRect(0,0,360,560);
    }
    const shade=c.createLinearGradient(0,0,360,0);
    for(const p of [0,.1,.9,1]) shade.addColorStop(p,p===0||p===1?'#10547938':'#10547900');
    c.fillStyle=shade; c.fillRect(0,0,360,560);
    c.fillStyle='#23587377'; c.fillRect(0,279,360,2);
    for(let x=12;x<360;x+=24) {
      oval(c,x,281,8,4,'#16476b30');
      oval(c,x,279,8,4,x%48===12?'#ffa48e':white);
      oval(c,x-2,277.5,4,1,'#ffffffaa');
    }
    for(const y of [0,552]){
      c.fillStyle=dark?'#122843':'#358baa';
      c.fillRect(0,y,360,8);
      for(let x=0;x<360;x+=20){
        c.fillStyle=x%60?'#a3e3e6':'#efffff';
        c.fillRect(x+1,y+1,18,6);
      }
    }
    c.restore();
  }
  function background(c,{dark,t=0}) {
    c.save();
    if(!deck || night!==dark) {
      deck=deck || document.createElement('canvas');
      deck.width=720; deck.height=1120;
      const layer=deck.getContext('2d');
      layer.scale(2,2); scenery(layer,dark);
      night=dark;
    }
    c.drawImage(deck,0,0,360,560);
    c.beginPath();
    for(let i=0;i<14;i++) {
      const x=22+i*137%316+6*sin(t+i), y=25+i*89%510+3*cos(t*1.4+i);
      c.moveTo(x-10,y);
      c.bezierCurveTo(x-4,y+4,x+4,y-4,x+10,y);
      c.moveTo(x-3,y+4); c.lineTo(x+4,y+3);
    }
    paint(c,null,dark?'#99faff33':'#ffffff65',1.3);
    c.restore();
  }
  function orb(c,x,y,r,me,dark) {
    c.save(); c.translate(x,y); c.scale(r/8,r/8);
    const hue=me?'#157aff':'#ff335e';
    oval(c,0,0,8.8,8.8,null,white,1.3);
    path(c,[0,6,3,10,-3,10],hue,ink,1);
    oval(c,0,0,8,8,me?'#1038ae':'#ac124c','#101a43',1.5);
    oval(c,0,-1,7.3,6.6,hue);
    oval(c,0,3,5.8,3.2,me?'#54eaff':'#ff9959');
    oval(c,-3,-3,2.6,1.5,white,null,0,-.65);
    star(c,4,1,2.2,white);
    oval(c,0,7.7,2,.8,hue);
    c.restore();
  }
  function fighter(c,{x=0,y=0,team,wet=0,out,stun=false,charge=0,moving,shield,selected,t=0,dark,big,
    vx=0,vy=0,throwT=0,stunT=0,phase=0}) {
    c.save(); c.translate(x,y); c.lineJoin=c.lineCap='round';
    const me=team==='me', cap=me?'#64c5f5':'#ff998a', suit=me?'#396cba':'#d75873';
    const side=me?1:-1, skin='#ffce96';
    if(out||stun) charge=0;
    const hit=out||stun?Math.min(1,stunT/.6):0;
    const recoil=hit*(1+.28*sin(12*(1-hit)));
    const cast=out||stun||charge?0:Math.min(1,throwT/.3);
    const reach=Math.min(1,cast*1.4)**2;
    const speed=Math.sqrt(vx*vx+vy*vy);
    const run=out||stun?0:speed?Math.min(1,speed/220):moving ? .7 : 0;
    const dx=run*vx/(speed||1), dy=run*vy/(speed||1);
    const cycle=t*18+phase, step=sin(cycle)*run;
    const bounce=Math.abs(step), breath=out||stun?0:sin(t*3.4+phase)*(1-run);
    const blink=(t+phase*.53)%3.2>3.07 && !charge && !cast;
    oval(c,0,20,out?23:17,out?7:5,out?'#30c9efbb':'#06355540');
    if(selected&&!out) {
      oval(c,0,18,21,8,null,ink,4);
      oval(c,0,18,21,8,null,'#ffed55',2.5);
    }
    if(shield&&!out) {
      oval(c,0,0,25,27,'#57ffde33',dark?'#84ffe6':'#008878',2);
      star(c,20,-17,6,white);
    }
    // Keep foot contact and spray independent of the torso transform.
    const sit=out?1-hit:0;
    for(const d of [-1,1]) {
      const lift=Math.max(0,d*step);
      const stride=d*cos(cycle);
      const fx=d*(7+5*sit)+stride*dx*6;
      const footY=19+stride*dy*3-lift*6;
      if(run>.18) {
        const u=((cycle+(d===1?PI:0))%(2*PI))/(2*PI);
        if(u<.46) {
          const p=u/.46;
          oval(c,d*(11+9*p)-dx*9*p,19-9*run*4*p*(1-p)-dy*6*p,
            1.5-p,2.4-2*p,water,white,.7,d*.55);
        }
      }
      oval(c,fx,footY,5+sit,5-lift,cap,ink);
    }
    const squash=.13*charge+.36*sit+.09*recoil+.06*run-.11*bounce-.026*breath;
    c.translate(dx*1.5+hit*sin(t*55)*2,12*squash-2*bounce+side*(4*recoil-3*reach)+4*sit);
    c.rotate(.14*dx+side*(.09*charge-.12*reach+.13*recoil));
    c.scale(1+.42*squash,1-squash);
    oval(c,0,9,12,11,suit,ink);
    oval(c,-2,11,8,6,cap);
    path(c,[-9,12,0,15,9,12],null,white,2.5);
    if(me) path(c,[-10,-18,-9,-28,3,-21,6,-17],cap,ink);
    oval(c,0,-6,22,16,suit,ink,2);
    oval(c,0,-7.5,21,13.6,cap);
    oval(c,-8,-17,5,1.6,'#ffffff88',null,0,-.32);
    const fy=me?-5:-2, gaze=me?-1:1;
    oval(c,0,fy,18,12,me?white:suit);
    oval(c,0,fy,16,10.5,skin,ink,1.4);
    oval(c,0,fy-1,15,9,'#ffe5c8');
    for(const d of [-1,1]) {
      if(me) {
        oval(c,16*d,-13,1.7,2.1,ink);
        path(c,[5*d,-15,10*d,-14,7*d,-11],white,ink,1);
      } else {
        oval(c,10*d,-20,5.5,5.5,cap,ink);
        oval(c,10*d,-20,3.6,3.6,white);
        oval(c,10*d,-19,2,2.3,ink);
      }
      oval(c,11*d,fy+2,3.2,1.9,'#ff9e98');
      if(stun||out) path(c,[9*d,fy-4,5*d,fy-2,9*d,fy],null,ink,2);
      else if(blink) path(c,[4*d,fy-1,10*d,fy-1],null,ink,2);
      else {
        oval(c,7*d,fy-1,3,4,white);
        oval(c,7*d,fy-1+gaze,2.7,3.3,ink);
        oval(c,7*d-.7,fy-2+gaze,1,1,white);
        if(charge) path(c,[10*d,fy-7,5*d,fy-5],null,ink);
      }
    }
    if(out) path(c,[-3,fy+5,0,fy+3,3,fy+5],null,ink);
    else if(stun||charge) oval(c,0,fy+3,1.8,2.4,ink);
    else {
      oval(c,0,fy+3,3.4,2.8,ink);
      oval(c,0,fy+4,2.2,1.2,'#ff8997');
    }
    if(wet||out) {
      const n=out?3:wet;
      oval(c,0,-6,22,16,'rgba(0,114,186,'+n*.13+')');
      for(let i=0;i<n*2;i++) {
        const a=(i%2?1:-1)*(14-4*Math.floor(i/2)), b=-6+(t*16+i*7)%22;
        oval(c,a,b,1.8,3.6,water,white,.8);
      }
    }
    if(stun&&!out) for(let i=0;i<3;i++) star(c,16*cos(t*6+i*2.1),-27+3*sin(t*6+i*2.1),4,'#ffdb25');
    for(const d of [-1,1]) {
      const active=d===side, swing=step*d*(1-Math.max(charge,reach));
      const hx=d*(14+4*charge+4*recoil+2*reach-3*sit)+dx*swing*4;
      const hy=8-5*swing-7*recoil+6*sit+
        (active?side*charge*13-(8+side*16)*reach:side*(6*reach-5*charge));
      if(active&&(charge||reach)) {
        const arm=[11*d,7,hx,hy];
        path(c,arm,null,ink,7);
        path(c,arm,null,skin,4);
      }
      oval(c,hx,hy,4.5,5,skin,ink);
      if(active&&charge) orb(c,hx+2*d,hy-4,big?10:7,me,dark);
    }
    c.restore();
  }
  function balloon(c,{x,y,z,team,big,dark,t=0}) {
    c.save();
    const r=big?13:8;
    oval(c,x,y,r,r*.42,'#03274450');
    orb(c,x,y-z,r,team==='me',dark);
    star(c,x+r*.85,y-z-r*.75,3+sin(t*12),white);
    if(big) star(c,x-r,y-z+4,4,'#fff68c');
    c.restore();
  }
  function splash(c,{x,y,p,r,dark}) {
    c.save(); c.translate(x,y);
    const reach=r*Math.sqrt(p), blue=dark?'#48deff':'#009ce5';
    c.globalAlpha*=1-p*p;
    const crest=reach*(1-p)*.7;
    c.beginPath();
    for(let i=0;i<24;i++) {
      const a=i*PI/12, dist=i%2?reach*.68:reach+crest*(i%4?.7:1);
      c.lineTo(cos(a)*dist,sin(a)*dist);
    }
    c.closePath(); c.lineJoin='round';
    paint(c,'#00aeff99','#0759ad',4);
    paint(c,null,white,2);
    oval(c,0,0,reach*.86,reach*.86,'#57faff66',blue,3);
    oval(c,0,0,reach*.72,reach*.72,null,white,2);
    star(c,0,0,reach*(1-p),white);
    for(let i=0;i<12;i++) {
      c.rotate(PI/6);
      oval(c,0,-reach*(i%2?1.04:1.24),2.6,3+5*(1-p),i%2?water:blue,white,1.4);
      if(i%3===0) star(c,4,-reach*1.25,6*(1-p),white);
    }
    c.restore();
  }
  function item(c,{x,y,kind,t=0,dark}) {
    c.save(); c.translate(x,y); c.lineJoin=c.lineCap='round';
    oval(c,0,12,11,3,'#07355344');
    c.translate(0,1.5*sin(t*4));
    oval(c,0,0,15,15,null,white,1.5);
    oval(c,0,0,14,14,'#ffb523','#17244a',2);
    oval(c,0,-1,11,11,'#fff7d1','#ffe76b',1.5);
    star(c,11,-10,3.5+sin(t*5),white);
    itemSymbol(c,kind);
    c.restore();
  }
  function itemSymbol(c,kind) {
    if(kind==='power') {
      path(c,[-2,-11,7,-11,2,-3,9,-3,-5,10,-2,1,-9,1],'#ff571e',ink,1.8);
      path(c,[0,-9,4,-9,-1,-1,4,-1,-2,5,0,-1,-6,-1],'#ffed51');
    } else if(kind==='speed') {
      path(c,[-6,-4,1,-5,4,0,9,2,10,6,9,7,-7,7,-7,2],'#9354ef',ink,1.8);
      path(c,[-7,4,9,4,9,6,-7,6],'#ffacfa');
      path(c,[1,0,-4,2,-9,-1,-6,-2,-11,-8,-2,-6,1,-3],'#e1fbff',ink);
      path(c,[-6,-5,-2,-3,-1,-1],null,'#639eff',1.5);
    } else if(kind==='triple') {
      path(c,[-6,2,0,9,6,2,0,9,0,-3],null,ink,1.3);
      for(let i=-1;i<=1;i++) {
        const x=i*5.7,y=i?0:-6;
        oval(c,x,y,4.2,5,i<0?'#ff509b':i?'#35e1d3':'#ffbc27',ink,1.4);
        oval(c,x-1,y-2,1.2,1.4,white);
      }
    } else if(kind==='big') {
      orb(c,-1,-1,7,true,false);
      star(c,6,-6,4,ink);
    } else if(kind==='shield') {
      path(c,[0,-4,0,7,2,9,4,8,4,6],null,ink,2);
      c.beginPath(); c.moveTo(-10,1); c.bezierCurveTo(-9,-12,9,-12,10,1);
      c.closePath(); paint(c,'#00b78c',ink,1.8);
      path(c,[-3,0,0,-8,3,0],white);
    } else {
      c.rotate(.32);
      path(c,[-7,-8,6,-8,6,9,-7,9],white,ink);
      path(c,[-5,-5,4,-5,4,1,-5,1],'#ef3354');
      path(c,[-5,5,4,5],null,'#ef3354',2);
    }
  }
  function status(c,{x,y,team,hp=1,charge=0,charging,ammo=0,effects,onDark,t=0}) {
    c.save();
    c.translate(x,y);
    c.lineJoin=c.lineCap='round';
    const me=team==='me', rim=onDark?white:'#fff6d9';
    c.fillStyle=rim;
    c.fillRect(-19,28,38,6);
    c.fillStyle=ink;
    c.fillRect(-18,28.5,36,5);
    c.fillStyle=hp>.55?'#43e779':hp>.25?'#ffda39':'#ff474e';
    c.fillRect(-17,29.5,34*hp,3);
    if(me) {
      for(let i=0;i<3;i++) {
        const dx=(i-1)*8;
        oval(c,dx,36.5,2.5,2.5,ink);
        oval(c,dx,36.5,1.7,1.85,i<ammo?'#29dafa':null,rim,.75);
        if(i<ammo) oval(c,dx-.6,35.8,.55,.55,white);
      }
      if(charging) {
        c.fillStyle=rim;
        c.fillRect(-23,-48,46,8);
        c.fillStyle=ink;
        c.fillRect(-22,-47,44,6);
        c.fillStyle=charge>=1?'#fff277':'#ff902d';
        c.fillRect(-21,-46,42*charge,4);
        if(charge>=1) {
          star(c,19,-46,4+sin(t*12),white);
          star(c,-17,-43,3-sin(t*12),white);
        }
      }
    }
    if(effects) for(let i=0;i<effects.length;i++) {
      c.save();
      c.translate(21+12*i,-29);
      oval(c,0,0,5.4,5.4,rim,ink,1);
      c.scale(.45,.45);
      itemSymbol(c,effects[i]);
      c.restore();
    }
    c.restore();
  }
  function hero(c,{t=0,dark=false}={}) {
    c.save();
    c.lineJoin=c.lineCap='round';
    const phase=t*2, u=sin(phase), x=160+54*u, y=21+39*u*u;
    oval(c,160,99,139,16,dark?'#12648d':'#91e2eb');
    oval(c,160,101,105,9,'#009cd580');
    c.save();
    c.setLineDash([3,8]);
    c.beginPath(); c.moveTo(106,60); c.quadraticCurveTo(160,-18,214,60);
    paint(c,null,dark?'#9ffaff':'#0786ac',2.5);
    c.restore();
    for(const d of [-1,1]) {
      c.save(); c.translate(160-91*d,69+3*d*u); c.scale(d,1);
      for(let i=0;i<4;i++) {
        oval(c,-38-i*5,23-i*11,3+i%2,8,water,white,1.5,-.8);
        star(c,50+i*9,15+9*sin(i*4+phase),4,white);
      }
      oval(c,0,31,42,7,null,white,2);
      c.rotate(.14);
      const shark=d===1, cap=shark?'#64c5f5':'#ff998a', suit=shark?'#396cba':'#d75873';
      oval(c,-26,18,10,8,'#ffcc94',ink,3);
      oval(c,0,19,23,20,suit,ink,3);
      path(c,[-15,19,0,24,15,19],null,white,4);
      if(shark) path(c,[-16,-33,-19,-55,-4,-49,6,-35],cap,ink,3);
      oval(c,0,-9,33,30,cap,ink,3);
      oval(c,5,-2,27,20,shark?white:suit);
      oval(c,6,0,24,17,'#ffdaaa',ink,2);
      oval(c,-14,-30,9,3,'#ffffff80',null,0,-.4);
      for(const s of [-1,1]) {
        if(shark) {
          oval(c,5+s*16,-22,3,4,ink);
          path(c,[6+s*8,-17,12+s*8,-16,9+s*8,-10],white,ink,1.4);
        } else {
          oval(c,s*17,-38,10,10,cap,ink,3);
          oval(c,s*17,-38,7,7,white);
          oval(c,s*17+2,-39,4,5,ink);
        }
        oval(c,9+s*10,-3,4,6,ink);
        oval(c,10+s*10,-5,1.6,2,white);
        oval(c,7+s*16,5,5,3,'#ff907f');
      }
      oval(c,10,7,6,5,ink);
      oval(c,10,9,4,2,'#ff7087');
      oval(c,32,4+6*d*u,10,13,'#ffce96',ink,3,.65);
      c.restore();
      for(let i=0;i<4;i++) oval(c,160-d*(63+i*14),104-4*(i%2),11,5,i%2?white:water);
      star(c,160+d*49,19,6+2*d*u,'#ffc135');
    }
    orb(c,x,y,15,cos(phase)>=0,dark);
    star(c,x+14,y-10,6,'#ffda47');
    c.restore();
  }
  function cover(c,{x,y,hp=3,team,t=0,dark,neon=false}) {
    c.save();
    c.translate(x,y);
    const me=team==='me', rim=me?'#66fff6':'#ff91ed';
    const base=neon?(me?'#1661bc':'#9134ae'):(me?'#20b9cd':'#ff735d');
    const edge=neon?rim:ink, damage=3-hp;
    oval(c,0,13,32,5,'#14214340');
    c.translate(0,damage*4);
    c.scale(1,1-damage*.22);
    c.lineJoin='round';
    if(neon) { c.shadowColor=rim; c.shadowBlur=5+sin(t*3); }
    for(let i=0;i<3;i++){
      c.save();
      c.translate(i===1?-2:1,8-i*9);
      c.rotate((i===1?-1:1)*(.025+damage*.075));
      const r=30-i;
      oval(c,0,0,r,8,base,edge);
      oval(c,0,-2,r-2,5,neon?rim:'#ffffff42');
      oval(c,0,-3,14,2.7,neon?'#21194c':ink);
      for(const s of [-1,1]){
        path(c,[s*16,-6,s*22,-5,s*25,3,s*19,5],white);
        if(damage) path(c,[s*3,3,s*10,2,s*7,5],null,ink,1);
      }
      oval(c,-10,1,4,1,white);
      c.restore();
    }
    c.restore();
  }
  window.Art={background,cover,fighter,balloon,splash,item,status,hero};
})();
