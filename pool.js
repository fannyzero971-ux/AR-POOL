(function(root){
const W=1000,H=500,R=11,DT=1/240;
const POCKETS=[[0,0],[500,-4],[1000,0],[0,500],[500,504],[1000,500]];
const group=n=>n&&n<8?'solid':n>8?'stripe':null;
function newGame(){
  const order=[1,9,2,10,8,3,11,4,12,5,13,6,14,15,7],balls=[{n:0,x:250,y:250}];
  let i=0;
  for(let c=0;c<5;c++)for(let r=0;r<=c;r++)balls.push({n:order[i++],x:700+c*19.2,y:250+(r-c/2)*22.2});
  return {balls,turn:0,groups:[null,null],hand:false,brk:true,winner:null,msg:'Break'};
}
const canPlace=(s,x,y)=>x>=R&&x<=W-R&&y>=R&&y<=H-R&&s.balls.every(b=>!b.n||b.in||Math.hypot(b.x-x,b.y-y)>=2*R);
function shot(s,angle,power){
  const B=s.balls,cue=B[0],t=s.turn,g=s.groups[t];
  const cleared=!!g&&!B.some(b=>!b.in&&group(b.n)===g);
  B.forEach(b=>b.vx=b.vy=0);
  cue.vx=Math.cos(angle)*power*1800; cue.vy=Math.sin(angle)*power*1800;
  let first=null,rail=false; const potted=[],frames=[];
  const snap=()=>frames.push(B.map(b=>b.in?0:[Math.round(b.x),Math.round(b.y)]));
  for(let k=0;k<5000&&B.some(b=>!b.in&&(b.vx||b.vy));k++){
    for(const b of B){
      if(b.in||(!b.vx&&!b.vy))continue;
      b.x+=b.vx*DT; b.y+=b.vy*DT;
      const v=Math.hypot(b.vx,b.vy),f=Math.max(0,v*.997-.35)/v;
      b.vx*=f; b.vy*=f;
      if(POCKETS.some(p=>Math.hypot(b.x-p[0],b.y-p[1])<24)){b.in=true;b.vx=b.vy=0;potted.push(b.n);continue;}
      if(b.x<R||b.x>W-R){b.x=b.x<R?R:W-R;b.vx*=-.8;if(first!==null)rail=true;}
      if(b.y<R||b.y>H-R){b.y=b.y<R?R:H-R;b.vy*=-.8;if(first!==null)rail=true;}
    }
    for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){
      const a=B[i],b=B[j]; if(a.in||b.in)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy); if(!d||d>=2*R)continue;
      if(!i&&first===null)first=b.n;
      const nx=dx/d,ny=dy/d,o=(2*R-d)/2;
      a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
      const q=((a.vx-b.vx)*nx+(a.vy-b.vy)*ny)*.98;
      if(q>0){a.vx-=q*nx;a.vy-=q*ny;b.vx+=q*nx;b.vy+=q*ny;}
    }
    if(k%8===0)snap();
  }
  snap();
  const scratch=!!cue.in;
  const legal=first!==null&&(g?(cleared?first===8:group(first)===g):first!==8);
  const foul=scratch||!legal||(!potted.length&&!rail);
  const eight=B.find(b=>b.n===8);
  if(eight.in&&s.brk){
    eight.in=false;eight.x=700;eight.y=250;
    while(eight.x<980&&B.some(b=>b!==eight&&!b.in&&Math.hypot(b.x-eight.x,b.y-250)<2*R))eight.x++;
  }else if(eight.in)s.winner=cleared&&!foul?t:1-t;
  if(!g&&!foul&&!s.brk){
    const n=potted.find(n=>group(n));
    if(n){s.groups[t]=group(n);s.groups[1-t]=group(n)==='solid'?'stripe':'solid';}
  }
  const mine=potted.some(n=>group(n)&&(!s.groups[t]||group(n)===s.groups[t]));
  if(scratch){cue.in=false;cue.y=250;for(cue.x=250;cue.x<980&&!canPlace(s,cue.x,250);cue.x+=3);}
  if(s.winner===null&&(foul||!mine))s.turn=1-t;
  s.hand=foul;s.brk=false;s.msg=scratch?'Scratch: ball in hand':foul?'Foul: ball in hand':'';
  B.forEach(b=>b.vx=b.vy=0);
  return frames;
}
root.Pool={W,H,R,POCKETS,group,newGame,canPlace,shot};
if(typeof module!=='undefined')module.exports=root.Pool;
})(this);
