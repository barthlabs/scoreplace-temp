'use strict';
const {rodarNoEmulador}=require('./emulador');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'), port=8146, project='demo-scoreplace';
const driver=`
const P='${project}', H='http://127.0.0.1:${port}', b=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const tok=u=>b({alg:'none',typ:'JWT'})+'.'+b({iss:'https://securetoken.google.com/'+P,aud:P,sub:u,user_id:u,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{identities:{},sign_in_provider:'google.com'}})+'.';
const base=H+'/v1/projects/'+P+'/databases/(default)/documents/', S=v=>({stringValue:v});
async function req(method,p,uid,body){const r=await fetch(base+p,{method,headers:{Authorization:uid==='owner'?'Bearer owner':'Bearer '+tok(uid),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return r.status;}
(async()=>{const org='uid_org',out={};await req('PATCH','tournaments/t1','owner',{fields:{creatorUid:S(org),name:S('Torneio')}});
for(const field of ['officialGroupsByCategory','camisOfficialGroups','officialGroupNamesByCategory'])
  out[field]=await req('PATCH','tournaments/t1?updateMask.fieldPaths='+field,org,{fields:{[field]:{mapValue:{fields:{}}}}});
out.name=await req('PATCH','tournaments/t1?updateMask.fieldPaths=name',org,{fields:{name:S('Nome permitido')}});
console.log('__JSON__'+JSON.stringify(out));})();`;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sp-official-rules-'));
const config=path.join(dir,'firebase.json'), file=path.join(dir,'driver.js');
fs.writeFileSync(config,JSON.stringify({firestore:{rules:path.join(root,'firestore.rules')},
  emulators:{firestore:{port},ui:{enabled:false}},singleProjectMode:true}));
fs.writeFileSync(file,driver);
const output=rodarNoEmulador(['emulators:exec','--only','firestore','--config',config,'--project',project,'node '+JSON.stringify(file)],
  {cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,PATH:'/opt/homebrew/opt/openjdk/bin:'+process.env.PATH}});
const match=/__JSON__(\{.*\})/.exec(output);
assert(match,'emulador sem resultado');
const result=JSON.parse(match[1]);
for(const field of ['officialGroupsByCategory','camisOfficialGroups','officialGroupNamesByCategory'])
  assert.equal(result[field],403,field+' deve exigir callable');
assert.equal(result.name,200,'outra edição administrativa continua permitida');
console.log('✓ Rules bloqueiam os três mapas oficiais');
