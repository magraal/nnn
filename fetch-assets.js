const fs=require('fs'), crypto=require('crypto'), https=require('https');
const HOST='sayoz-gani-xak4.onrender.com';
const EMAIL=process.env.SAYOZ_EMAIL||'marwa';
const PASS=process.env.SAYOZ_PASS||'h2jumedr';
const OUT='www/game-files';
const agent=new https.Agent({keepAlive:true, maxSockets:32});
function req(method,path,body,token){return new Promise((res,rej)=>{const data=body?Buffer.from(JSON.stringify(body)):null;const r=https.request('https://'+HOST+path,{method,agent,headers:Object.assign(token?{'Authorization':'Bearer '+token}:{},data?{'Content-Type':'application/json','Content-Length':data.length}:{})},resp=>{const c=[];resp.on('data',d=>c.push(d));resp.on('end',()=>res({status:resp.statusCode,buf:Buffer.concat(c)}));});r.on('error',rej);if(data)r.write(data);r.end();});}
function dec(buf,key){const iv=buf.subarray(0,12),ct=buf.subarray(12);const d=crypto.createDecipheriv('aes-256-gcm',key,iv);d.setAuthTag(ct.subarray(ct.length-16));return Buffer.concat([d.update(ct.subarray(0,ct.length-16)),d.final()]);}
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const login=await req('POST','/api/auth/login',{email:EMAIL,password:PASS});
  if(login.status!==200){ console.error('login failed',login.status); process.exit(1); }
  let token=JSON.parse(login.buf).accessToken;
  async function relogin(){ const r=await req('POST','/api/auth/login',{email:EMAIL,password:PASS}); if(r.status===200){ token=JSON.parse(r.buf).accessToken; return true; } return false; }
  const lr=await req('GET','/api/nuvem/lista',null,token);
  if(lr.status!==200){ console.error('lista failed',lr.status); process.exit(1); }
  const lst=JSON.parse(lr.buf);
  const key=Buffer.from(lst.k,'base64'), dia=lst.v;
  const nuvem=JSON.parse(dec(Buffer.from(lst.d,'base64'),key).toString('utf8'));
  const names=Object.keys(nuvem);
  let i=0, ok=0, skip=0, fail=0, relogging=null;
  async function worker(){
    while(i<names.length){
      const name=names[i++];
      const dest=OUT+'/'+name;
      if(fs.existsSync(dest)){ skip++; continue; }
      const [h,v]=nuvem[name];
      const path=`/api/nuvem/arq/${h}?v=${v}&d=${dia}`;
      let done=false;
      for(let a=0;a<4&&!done;a++){
        try{
          let r=await req('GET',path,null,token);
          if(r.status===401 && !relogging){ relogging=relogin().finally(()=>{relogging=null;}); await relogging; r=await req('GET',path,null,token); }
          if(r.status!==200){ if(a===3){fail++;console.error('fail',name,r.status);} await new Promise(z=>setTimeout(z,300)); continue; }
          fs.writeFileSync(dest, dec(r.buf,key));
          ok++; done=true;
        }catch(e){ if(a===3){fail++;console.error('fail',name,e.message);} await new Promise(z=>setTimeout(z,300)); }
      }
      if((ok+skip)%500===0&&(ok+skip)) console.log('assets',(ok+skip),'/',names.length);
    }
  }
  const A=[]; for(let k=0;k<24;k++) A.push(worker());
  await Promise.all(A);
  console.log('assets DONE ok',ok,'skip',skip,'fail',fail);
  if(fail>0) process.exit(1);
})();
