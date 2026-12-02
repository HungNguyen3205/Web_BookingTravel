import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';
import {mkdirSync,readFileSync} from 'node:fs';
import {join,resolve,extname} from 'node:path';
import {services,itinerary} from './catalog.mjs';
const dataDir=process.env.DATA_DIR||'data';
mkdirSync(dataDir,{recursive:true});
const db=new DatabaseSync(join(dataDir,'travel.db'));
db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY,kind TEXT NOT NULL,value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires INTEGER NOT NULL);`);
function all(kind){return db.prepare('SELECT value FROM records WHERE kind=?').all(kind).map(r=>JSON.parse(r.value));}
function get(kind,id){const r=db.prepare('SELECT value FROM records WHERE kind=? AND id=?').get(kind,id);return r&&JSON.parse(r.value);}
function save(kind,value){db.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE kind=excluded.kind').run(value.id,kind,JSON.stringify(value));return value;}
const hash=(password,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(password,salt,64).toString('hex');
function validPassword(password,digest){const [salt]=digest.split(':');return timingSafeEqual(Buffer.from(hash(password,salt)),Buffer.from(digest));}
if(!all('services').length) services.forEach(s=>save('services',s));
if(!get('settings','site')) save('settings',{id:'site',brand:'DNDRIVERGUIDE',phone:'+84 788 989 234',whatsapp:'84788989234',contact:'Mr. Lam',hero:'Discover Central Vietnam your way',heroVi:'Khám phá miền Trung theo cách của bạn',description:'Private tours & premium car services in Da Nang, Hoi An & Hue',descriptionVi:'Tour riêng và xe du lịch cao cấp tại Đà Nẵng, Hội An và Huế'});
if(!all('users').length&&process.env.ADMIN_PASSWORD&&process.env.ADMIN_PASSWORD.length>=12)save('users',{id:randomUUID(),username:process.env.ADMIN_USER||'admin',password:hash(process.env.ADMIN_PASSWORD),role:'admin'});
const permissions={admin:['*'],manager:['bookings','services','drivers','vehicles','customers','expenses','settings','pricing','content'],sales:['bookings','customers'],dispatcher:['bookings','drivers','vehicles'],accountant:['bookings','expenses'],marketing:['services','content','settings','pricing']};
const kinds=['bookings','services','drivers','vehicles','customers','expenses','settings','pricing','content','users'];
const statuses=['New','Consulting','Confirmed','Assigned','In progress','Completed','Cancelled'];
function respond(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function body(req){let buffer='';for await(const chunk of req){buffer+=chunk;if(buffer.length>100000)throw Object.assign(new Error('Request too large'),{status:413});}try{return JSON.parse(buffer||'{}');}catch{throw Object.assign(new Error('Invalid JSON'),{status:400});}}
function requireValue(condition,message){if(!condition)throw Object.assign(new Error(message),{status:400});}
function userFor(req){const token=req.headers.cookie?.match(/(?:^|; )session=([^;]+)/)?.[1];if(!token)return;const session=db.prepare('SELECT * FROM sessions WHERE token=? AND expires>?').get(token,Date.now());return session&&get('users',session.user_id);}
function permitted(user,kind){return permissions[user?.role]?.some(p=>p==='*'||p===kind);}
function cleanUser(u){const {password,...safe}=u;return safe;}
function booking(input){const service=get('services',String(input.serviceId));requireValue(service&&service.active!==false,'Choose a service');requireValue(typeof input.name==='string'&&input.name.trim()&&typeof input.contact==='string'&&input.contact.trim(),'Name and contact are required');requireValue(/^\d{4}-\d{2}-\d{2}$/.test(input.date)&&!isNaN(Date.parse(input.date))&&input.date>=new Date().toISOString().slice(0,10),'Choose a valid future date');requireValue(Number.isInteger(+input.guests)&&+input.guests>=1&&+input.guests<=15,'Choose 1–15 guests');requireValue([4,7,16].includes(+input.vehicle)&&+input.guests<=+input.vehicle-1,'Vehicle does not have enough seats');requireValue(typeof input.pickup==='string'&&input.pickup.trim(),'Pickup is required');return {id:'DN-'+randomBytes(5).toString('hex').toUpperCase(),serviceId:service.id,service:service.name,name:input.name.trim().slice(0,120),contact:input.contact.trim().slice(0,160),nationality:String(input.nationality||'').slice(0,100),date:input.date,time:String(input.time||''),guests:+input.guests,vehicle:+input.vehicle,pickup:input.pickup.slice(0,250),destination:String(input.destination||'').slice(0,250),notes:String(input.notes||'').slice(0,2000),status:'New',payment:'Unpaid',amount:service.price??0,driverId:'',vehicleId:'',source:'Website',createdAt:new Date().toISOString()};}
const attempts=new Map();
const root=resolve('public');
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');
 try{
 const url=new URL(req.url,'http://localhost'),path=url.pathname;
 if(path==='/api/catalog'&&req.method==='GET')return respond(res,200,{services:all('services').filter(s=>s.active!==false),itinerary,settings:get('settings','site'),content:all('content').filter(c=>c.published===true)});
 if(path==='/api/bookings'&&req.method==='POST'){const b=booking(await body(req));save('bookings',b);return respond(res,201,{id:b.id,status:b.status});}
 if(path==='/api/login'&&req.method==='POST'){
 const ip=req.socket.remoteAddress,previous=attempts.get(ip)||{count:0,until:0};if(previous.until>Date.now()&&previous.count>=8)return respond(res,429,{error:'Try again later'});
 const input=await body(req),u=all('users').find(x=>x.username===input.username);
 if(!u||typeof input.password!=='string'||!validPassword(input.password,u.password)){attempts.set(ip,{count:previous.until>Date.now()?previous.count+1:1,until:Date.now()+600000});return respond(res,401,{error:'Invalid credentials'});}
 attempts.delete(ip);const token=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(token,u.id,Date.now()+86400000);res.setHeader('Set-Cookie','session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400'+(process.env.SECURE_COOKIE==='true'?'; Secure':''));return respond(res,200,cleanUser(u));
 }
 if(path==='/api/logout'&&req.method==='POST'){const token=req.headers.cookie?.match(/(?:^|; )session=([^;]+)/)?.[1];if(token)db.prepare('DELETE FROM sessions WHERE token=?').run(token);res.setHeader('Set-Cookie','session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');return respond(res,200,{});}
 if(path.startsWith('/api/admin/')){
 const u=userFor(req);if(!u)return respond(res,401,{error:'Sign in required'});
 const [, , ,kind,id]=path.split('/');
 if(kind==='me')return respond(res,200,cleanUser(u));
 if(!kinds.includes(kind)||!permitted(u,kind))return respond(res,403,{error:'Access denied'});
 if(req.method==='GET')return respond(res,200,all(kind).map(r=>kind==='users'?cleanUser(r):r));
 if(req.method==='POST'||req.method==='PUT'){
 const input=await body(req);const existing=id&&get(kind,id);if(id&&!existing)return respond(res,404,{error:'Not found'});
 let value={...existing,...input,id:existing?.id||randomUUID()};
 if(kind==='bookings'){
 if(!existing)value={...booking(input),source:input.source||'Staff'};
 else{requireValue(statuses.includes(value.status),'Invalid status');requireValue(['Unpaid','Paid','Partial'].includes(value.payment),'Invalid payment');requireValue(Number.isFinite(+value.amount)&&+value.amount>=0,'Invalid amount');if(value.driverId)requireValue(get('drivers',value.driverId),'Invalid driver');if(value.vehicleId)requireValue(get('vehicles',value.vehicleId),'Invalid vehicle');if(value.driverId||value.vehicleId){requireValue(!all('bookings').some(b=>b.id!==id&&b.date===value.date&&!['Cancelled','Completed'].includes(b.status)&&((value.driverId&&b.driverId===value.driverId)||(value.vehicleId&&b.vehicleId===value.vehicleId))),'Driver or vehicle already assigned that day');}}
 }
 if(kind==='settings'){requireValue(existing?.id==='site','Edit the existing site settings');}if(kind==='users'){requireValue(typeof value.username==='string'&&value.username.trim()&&permissions[value.role],'Invalid user');requireValue(!all('users').some(x=>x.username===value.username&&x.id!==value.id),'Username already exists');if(input.password){requireValue(input.password.length>=12,'Use at least 12 characters');value.password=hash(input.password);}else {requireValue(existing?.password,'Password required');value.password=existing.password;}}
 if(kind==='services'){requireValue(value.name&&value.nameVi&&['tour','transfer'].includes(value.type),'Service name and type are required');requireValue(value.price===null||value.price===''||Number.isFinite(+value.price)&&+value.price>=0,'Invalid price');value.price=value.price===null||value.price===''?null:+value.price;}
 if(kind==='expenses')requireValue(Number.isFinite(+value.amount)&&+value.amount>=0,'Invalid expense');
 save(kind,value);return respond(res,200,kind==='users'?cleanUser(value):value);
 }
 if(req.method==='DELETE'&&id){if(kind==='users'&&id===u.id)return respond(res,400,{error:'Cannot delete your own account'});db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(kind,id);return respond(res,200,{});}
 }
 if(path.startsWith('/api/'))return respond(res,404,{error:'Not found'});
 if(req.method!=='GET')return respond(res,405,{error:'Method not allowed'});
 const file=resolve(root,'.'+(path==='/'?'/index.html':path==='/admin'?'/admin.html':path));
 if(!file.startsWith(root+'/'))return respond(res,404,{error:'Not found'});
 try{const content=readFileSync(file);const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.json':'application/json'};res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(content);}catch{return respond(res,404,{error:'Not found'});}
 }catch(e){respond(res,e.status||500,{error:e.status?e.message:'Server error'});if(!e.status)console.error(e);}
});
server.listen(Number(process.env.PORT||3000),()=>console.log('DNDRIVERGUIDE server ready'));
