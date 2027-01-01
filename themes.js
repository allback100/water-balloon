(() => {
  'use strict';
  const {PI,sin,cos}=Math;
  function dot(c,x,y,r,color) {
    c.fillStyle=color;
    c.beginPath();
    c.arc(x,y,r,0,2*PI);
    c.fill();
  }
  function line(c,points,color,width) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke();
  }
  function field(c,colors) {
    const g=c.createLinearGradient(0,0,0,560);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    c.fillStyle=g;
    c.fillRect(0,0,360,560);
    c.lineCap='round';
  }
  function parasol(c,x,y,color) {
    dot(c,x+6,y+9,29,'#93552235');
    for(let i=0;i<10;i++){
      c.beginPath();
      c.moveTo(x,y);
      c.arc(x,y,29,i*PI/5,(i+1)*PI/5);
      c.closePath();
      c.fillStyle=i%2?color:'#fff9db';
      c.fill();
      c.strokeStyle='#af5e3638';
      c.lineWidth=1;
      c.stroke();
    }
    dot(c,x,y,4,'#ffbf35');
    dot(c,x-1,y-1,2,'white');
  }
  function beach(c,{t=0}) {
    c.save();
    field(c,['#ffce73','#fff0bf','#ffda87']);
    for(let i=1;i<135;i++)
      dot(c,i*137%360,i*i*13%557,i%3*.4+.5,i%2?'#b974272e':'#fff9');
    for(let end=0;end<2;end++){
      c.save();
      if(end){ c.translate(360,560); c.rotate(PI); }
      for(const [depth,color] of [[62,'#e6aa5144'],[53,'#fffef1'],[47,'#6de6dc'],[30,'#19bcd2']]){
        c.beginPath();
        c.moveTo(0,0);
        for(let x=0;x<=360;x+=4)
          c.lineTo(x,depth+7*sin(x*.04+t)+3*cos(x*.12-t));
        c.lineTo(360,0);
        c.fillStyle=color;
        c.fill();
      }
      for(let i=0;i<21;i++){
        const x=i*83%360+4*sin(t+i), y=4+i*13%34;
        line(c,[x,y,x+3+i%9,y],'#ffffffab',1.6);
      }
      parasol(c,35,36,end?'#009c91':'#ff6045');
      c.restore();
    }
    c.setLineDash([9,9]);
    line(c,[0,280,360,280],'#b47639',2);
    for(const x of [8,352]){
      dot(c,x,280,8,'#ff704a');
      dot(c,x,280,4,'#fff5d4');
    }
    c.restore();
  }
  function castle(c,{x,y,hp=3,team}) {
    c.save();
    c.translate(x,y);
    c.lineJoin='round';
    const edge='#854625', flag=team==='me'?'#00899e':'#dc374d';
    line(c,[-27,14,27,14],'#9c552c55',7);
    function tower(dx,top,r) {
      c.save();
      c.translate(dx,0);
      c.beginPath();
      c.moveTo(-r,14);
      c.lineTo(-r+2,top);
      const w=(2*r-4)/5;
      for(let i=0;i<5;i++){
        const a=-r+2+i*w,b=top+(i%2)*4;
        c.lineTo(a,b);
        c.lineTo(a+w,b);
      }
      c.lineTo(r,14);
      c.closePath();
      c.fillStyle='#ffbf54';
      c.fill();
      c.strokeStyle=edge;
      c.lineWidth=1.7;
      c.stroke();
      line(c,[-r+4,top+6,r-4,top+6],'#ffeb96',2);
      line(c,[r-4,top+9,r-3,12],'#d88739',3);
      if(hp<3) line(c,[-5,top+5,-1,top+8,-4,top+11,0,14],edge,1.3);
      c.restore();
    }
    tower(-20,hp===3?-8:1,11);
    tower(20,hp>1?-8:3,11);
    if(hp>1){
      line(c,[0,-17,0,0],edge,2);
      c.fillStyle=flag;
      c.beginPath();
      c.moveTo(0,-18);
      c.lineTo(12,-15);
      c.lineTo(0,-12);
      c.fill();
    }
    tower(0,[-1,-2,-7,-11][hp],14);
    line(c,[0,13,0,9],edge,9);
    line(c,[0,14,0,10],flag,6);
    c.restore();
  }
  function night(c,{t=0}) {
    c.save();
    field(c,['#20154c','#174779','#252055']);
    for(let i=0;i<68;i++){
      const x=i*137%360,y=i*71%560;
      line(c,[x,y,x+7,y+sin(t+i)*2,x+16,y],'#88ecff18',2);
    }
    for(let end=0;end<2;end++){
      c.save();
      if(end){ c.translate(360,560); c.rotate(PI); }
      // 투명 워터슬라이드와 전구 줄
      c.beginPath();
      c.moveTo(-12,133);
      c.bezierCurveTo(74,66,-46,34,112,-9);
      for(const [width,color] of [[27,'#140f3b'],[22,'#9b8eff'],[18,'#5233ad'],[8,'#36cbe9']]){
        c.lineWidth=width;
        c.strokeStyle=color;
        c.stroke();
      }
      const wire=[];
      for(let i=0;i<=18;i++) wire.push(i*20,6+25*sin(i*PI/18));
      line(c,wire,'#aea7ea',1);
      for(let i=0;i<=18;i++){
        const color=['#ff84ca','#67ffff','#ffe680'][i%3];
        const glow=9+2*sin(i+t*3);
        dot(c,wire[i*2],wire[i*2+1]+3,glow,color+'22');
        dot(c,wire[i*2],wire[i*2+1]+3,5.5,color+'55');
        dot(c,wire[i*2],wire[i*2+1]+3,3.6,color);
      }
      c.restore();
    }
    c.shadowColor='#68eaff';
    c.shadowBlur=6;
    line(c,[0,280,360,280],'#78eaff',1.5);
    for(let x=0;x<=360;x+=30)
      line(c,[x-6,280,x+6,280],x%60?'#ff97dc':'#fff1ac',4);
    c.restore();
  }
  window.Themes={
    beach:{name:'한낮의 모래사장',background:beach,cover:castle,vars:{
      '--page':'#ffe4ad','--card':'#fffdf5','--ink':'#412418','--ink2':'#69432b',
      '--line':'#86502d','--soft':'#fff0ce','--main':'#98401a','--on-main':'#ffffff','--pick':'#ffda83'
    }},
    night:{name:'별빛 워터파크',background:night,cover:(c,o)=>window.Art.cover(c,{...o,neon:true}),vars:{
      '--page':'#100e30','--card':'#211c47','--ink':'#fffaff','--ink2':'#d7d2ff',
      '--line':'#b49eff','--soft':'#2c2957','--main':'#66f6ed','--on-main':'#111635','--pick':'#463577'
    }}
  };
})();
