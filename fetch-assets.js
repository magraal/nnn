const fs=require('fs'),https=require('https'),{execSync}=require('child_process');
const BASE='https://sandbox-host-e5yfea.freebuff.site/gf/';
const OUT='www';
function get(url){return new Promise((res,rej)=>{https.get(url,r=>{if(r.statusCode>=300&&r.statusCode<400&&r.headers.location){r.resume();return get(new URL(r.headers.location,url).toString()).then(res,rej);}if(r.statusCode!==200){r.resume();return rej(new Error('GET '+url+' '+r.statusCode));}const c=[];r.on('data',d=>c.push(d));r.on('end',()=>res(Buffer.concat(c)));}).on('error',rej);});}
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const parts=[];
  for(let i=0;i<20;i++){
    const name='part'+String(i).padStart(2,'0');
    let tries=0;
    for(;;){
      try{const b=await get(BASE+name);if(!b.length||b[0]===0x3c){console.log('stop at',name);break;}parts.push(b);console.log('got',name,b.length);break;}
      catch(e){ if(/ 404$/.test(e.message)){console.log('stop 404',name);break;} if(++tries>=4) throw e; console.log('retry',name,e.message); }
    }
  }
  if(!parts.length) throw new Error('no parts');
  const tgz='/tmp/game-files.tgz';
  fs.writeFileSync(tgz,Buffer.concat(parts));
  execSync('gzip -t '+tgz,{stdio:'inherit'});
  fs.rmSync(OUT+'/game-files',{recursive:true,force:true});
  execSync('tar -xzf '+tgz+' -C '+OUT,{stdio:'inherit'});
  const n=execSync('find '+OUT+'/game-files -type f | wc -l').toString().trim();
  console.log('assets DONE files',n);
  if(+n<5000) process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
