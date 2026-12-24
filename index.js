const express=require('express'),http=require('http'),path=require('path'),crypto=require('crypto');
const {Server}=require('socket.io'),P=require('../shared/pool');
const app=express();
app.use('/shared',express.static(path.join(__dirname,'../shared')));
app.use(express.static(path.join(__dirname,'../client')));
const server=http.createServer(app),io=new Server(server);
const rooms=new Map(); let waiting=null;

const who=d=>({name:String(d?.name||'Player').replace(/[<>&]/g,'').slice(0,14),token:String(d?.token||crypto.randomUUID())});
function newRoom(){
  const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let code;
  do code=Array.from({length:6},()=>a[crypto.randomInt(a.length)]).join('');while(rooms.has(code));
  const r={code,players:[],state:null,busy:0,touched:Date.now()};rooms.set(code,r);return r;
}
function send(r,frames){
  r.players.forEach((p,you)=>p.socket.emit('room',{code:r.code,you,frames,state:r.state,
    players:r.players.map(q=>({name:q.name,ready:q.ready,online:q.online}))}));
}
function enter(r,s,{name,token}){
  let p=r.players.find(p=>p.token===token);
  if(!p){
    if(r.players.length>=2)return s.emit('closed','That room is full');
    p={token,name,ready:false};r.players.push(p);
  }else if(p.socket!==s)p.socket.data={};
  Object.assign(p,{socket:s,online:true});s.data={r,p};r.touched=Date.now();send(r);
}
function close(r,msg){
  rooms.delete(r.code);
  r.players.forEach(p=>{p.socket.data={};p.socket.emit('closed',msg);});
}
function leave(s){
  if(waiting?.s===s)waiting=null;
  if(s.data.r)close(s.data.r,'The match ended because a player left');
}
io.on('connection',s=>{
  s.on('create',d=>{leave(s);enter(newRoom(),s,who(d));});
  s.on('join',d=>{
    const r=rooms.get(String(d?.code).toUpperCase());
    if(!r)return s.emit('closed','No room with that code');
    if(s.data.r!==r)leave(s);
    enter(r,s,who(d));
  });
  s.on('quick',d=>{
    leave(s);
    if(!waiting){waiting={s,d:who(d)};return s.emit('waiting');}
    const r=newRoom(),w=waiting;waiting=null;enter(r,w.s,w.d);enter(r,s,who(d));
  });
  s.on('leave',()=>leave(s));
  s.on('ready',()=>{
    const {r,p}=s.data;
    if(!r||(r.state&&r.state.winner===null))return;
    p.ready=true;r.touched=Date.now();
    if(r.players.length===2&&r.players.every(q=>q.ready)){r.state=P.newGame();r.busy=0;r.players.forEach(q=>q.ready=false);}
    send(r);
  });
  s.on('shoot',d=>{
    const {r,p}=s.data,st=r?.state;
    if(!st)return;
    const {angle,power,x,y}=d||{};
    if(st.winner!==null||r.players[st.turn]!==p||Date.now()<r.busy||r.players.some(q=>!q.online)
      ||!Number.isFinite(angle)||!(power>0&&power<=1))return send(r);
    if(st.hand&&Number.isFinite(x)&&Number.isFinite(y)&&P.canPlace(st,x,y))Object.assign(st.balls[0],{x,y});
    const frames=P.shot(st,angle,power);
    r.touched=Date.now();r.busy=Date.now()+frames.length*30;send(r,frames);
  });
  s.on('disconnect',()=>{
    if(waiting?.s===s)waiting=null;
    const {r,p}=s.data;
    if(r&&p.socket===s){p.online=false;p.left=Date.now();send(r);}
  });
});
setInterval(()=>{
  const now=Date.now();
  for(const r of rooms.values())
    if(r.players.some(p=>!p.online&&now-p.left>60000))close(r,'Opponent did not reconnect');
    else if(now-r.touched>(r.state?30:10)*60000)close(r,'Room expired');
},10000);
server.listen(process.env.PORT||3000,()=>console.log('AR POOL on port '+(process.env.PORT||3000)));
