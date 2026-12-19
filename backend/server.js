import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db, now, iso } from './firebase.js'

const { JWT_SECRET, CLIENT_URL, ADMIN_EMAIL, ADMIN_PASSWORD, PORT = 4000 } = process.env
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET ən azı 32 simvol olmalıdır')
const users = db.collection('users'), products = db.collection('products'), orders = db.collection('orders')
const app = express()
app.set('trust proxy', 1)
const allowedOrigins = (CLIENT_URL || 'http://localhost:5173').split(',').map(x => x.trim()).filter(Boolean)
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); callback(new Error('Bu domen üçün CORS icazəsi yoxdur')) }, methods: ['GET','POST','PUT','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization'] }))
app.use(express.json({ limit: '1mb' }))
const fail = (res, code, message) => res.status(code).json({ message })
const userDto = (id, u) => ({ id, name: u.name, email: u.email, role: u.role, phone: u.phone || '', address: u.address || '', favorites: u.favorites || [] })
const session = (id, u) => ({ token: jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' }), user: { id, name: u.name, role: u.role } })
const docDto = (doc) => ({ _id: doc.id, ...doc.data(), createdAt: iso(doc.data().createdAt), updatedAt: iso(doc.data().updatedAt) })
// Köhnə sifarişlərdəki xarab şəkil linklərini düzəldir
const fixImage = (url = '') => url
  .replace(/pinimg\.com(?=\d)/, 'pinimg.com/')
  .replace(/unsplash\.com(?=\d)/, 'unsplash.com/photo-')
const orderDto = (doc) => ({ ...docDto(doc), items: (doc.data().items || []).map(i => ({ ...i, image: fixImage(i.image) })) })
const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    const payload = jwt.verify(token, JWT_SECRET)
    const snap = await users.doc(payload.id).get()
    if (snap.exists) req.user = { id: snap.id, ...snap.data() }
  } catch {}
  req.user ? next() : fail(res, 401, 'Daxil olun')
}
const admin = [auth, (req, res, next) => req.user.role === 'admin' ? next() : fail(res, 403, 'İcazə yoxdur')]
app.get('/api/health', (_, res) => res.json({ ok: true, database: 'Firestore' }))
const hits = new Map()
const limiter = (max, ms) => (req, res, next) => { const k=req.ip+req.path, t=Date.now(), h=(hits.get(k)||[]).filter(x=>t-x<ms); if(h.length>=max)return fail(res,429,'Çox cəhd edildi, bir az sonra yenidən yoxlayın'); hits.set(k,[...h,t]); next() }

app.post('/api/register', limiter(10,60000), async (req,res) => {
  const name=String(req.body.name||'').trim(), email=String(req.body.email||'').toLowerCase().trim(), password=String(req.body.password||'')
  if(!name||!email.includes('@')||password.length<6)return fail(res,400,'Məlumatları düzgün doldurun (şifrə ən az 6 simvol)')
  const existing=await users.where('email','==',email).limit(1).get(); if(!existing.empty)return fail(res,409,'Bu email artıq qeydiyyatdadır')
  const ref=users.doc(), u={name,email,password:await bcrypt.hash(password,10),role:'user',phone:'',address:'',favorites:[],createdAt:now(),updatedAt:now()}
  await ref.set(u); res.json(session(ref.id,u))
})
app.post('/api/login', limiter(10,60000), async (req,res) => {
  const email=String(req.body.email||'').toLowerCase().trim(), snap=await users.where('email','==',email).limit(1).get(), doc=snap.docs[0]
  if(!doc||!(await bcrypt.compare(String(req.body.password||''),doc.data().password)))return fail(res,401,'Email və ya şifrə səhvdir')
  res.json(session(doc.id,doc.data()))
})
app.get('/api/me',auth,(req,res)=>res.json(userDto(req.user.id,req.user)))
app.put('/api/me',auth,async(req,res)=>{
  const {name,phone,address,currentPassword,newPassword}=req.body, patch={updatedAt:now()}
  if(name!==undefined){if(!String(name).trim())return fail(res,400,'Ad boş ola bilməz');patch.name=String(name).trim()}
  if(phone!==undefined)patch.phone=String(phone).slice(0,30)
  if(address!==undefined)patch.address=String(address).slice(0,200)
  if(newPassword){if(String(newPassword).length<6)return fail(res,400,'Yeni şifrə ən az 6 simvol olmalıdır');if(!(await bcrypt.compare(String(currentPassword||''),req.user.password)))return fail(res,400,'Cari şifrə səhvdir');patch.password=await bcrypt.hash(String(newPassword),10)}
  await users.doc(req.user.id).update(patch); res.json(userDto(req.user.id,{...req.user,...patch}))
})
app.post('/api/favorites/:id',auth,async(req,res)=>{
  const snap=await products.doc(req.params.id).get(); if(!snap.exists)return fail(res,404,'Məhsul tapılmadı')
  const fav=req.user.favorites||[], next=fav.includes(req.params.id)?fav.filter(x=>x!==req.params.id):[...fav,req.params.id]
  await users.doc(req.user.id).update({favorites:next,updatedAt:now()}); res.json(userDto(req.user.id,{...req.user,favorites:next}))
})
app.get('/api/products',async(_,res)=>{const snap=await products.orderBy('createdAt','desc').get();res.json(snap.docs.map(docDto))})
app.get('/api/products/:id',async(req,res)=>{const d=await products.doc(req.params.id).get();d.exists?res.json(docDto(d)):fail(res,404,'Məhsul tapılmadı')})
const productInput=b=>({title:String(b.title||'').trim(),price:Number(b.price),category:String(b.category||'').trim(),image:String(b.image||''),description:String(b.description||'')})
const validProduct=p=>p.title&&p.category&&Number.isFinite(p.price)&&p.price>=0
app.post('/api/products',admin,async(req,res)=>{const p=productInput(req.body);if(!validProduct(p))return fail(res,400,'Məhsul məlumatları yanlışdır');const ref=products.doc();await ref.set({...p,createdAt:now(),updatedAt:now()});res.json({_id:ref.id,...p})})
app.put('/api/products/:id',admin,async(req,res)=>{const ref=products.doc(req.params.id),d=await ref.get(),p=productInput(req.body);if(!d.exists)return fail(res,404,'Məhsul tapılmadı');if(!validProduct(p))return fail(res,400,'Məhsul məlumatları yanlışdır');await ref.update({...p,updatedAt:now()});res.json({_id:ref.id,...p})})
app.delete('/api/products/:id',admin,async(req,res)=>{const ref=products.doc(req.params.id),d=await ref.get();if(!d.exists)return fail(res,404,'Məhsul tapılmadı');await ref.delete();res.json({ok:true})})
app.post('/api/orders',auth,async(req,res)=>{
  const {address,phone,payment={}}=req.body
  if(String(address||'').trim().length<5||String(phone||'').trim().length<7)return fail(res,400,'Ünvan və telefonu yazın')
  if(!['cash','card','transfer'].includes(payment.method))return fail(res,400,'Ödəniş üsulunu seçin')
  if(payment.method==='card'&&(!/^\d{4}$/.test(String(payment.last4))||!['Visa','Mastercard','Kart'].includes(payment.brand)))return fail(res,400,'Kart məlumatı yanlışdır')
  const items=[]
  for(const {id,qty} of req.body.items||[]){if(!Number.isInteger(qty)||qty<1||qty>=100)continue;const d=await products.doc(String(id)).get();if(d.exists){const p=d.data();items.push({title:p.title,price:p.price,qty,image:p.image||''})}}
  if(!items.length)return fail(res,400,'Səbət boşdur')
  const card=payment.method==='card', data={user:req.user.id,userName:req.user.name,items,total:items.reduce((s,i)=>s+i.price*i.qty,0),address:String(address).trim(),phone:String(phone).trim(),payment:{method:payment.method,status:'Gözləyir',...(card&&{brand:String(payment.brand).slice(0,20),last4:String(payment.last4)})},status:'Yeni',createdAt:now(),updatedAt:now()}
  const ref=orders.doc();await ref.set(data);res.json({_id:ref.id,...data,createdAt:iso(data.createdAt),updatedAt:iso(data.updatedAt)})
})
app.get('/api/orders',auth,async(req,res)=>{const snap=await orders.orderBy('createdAt','desc').get();const docs=req.user.role==='admin'?snap.docs:snap.docs.filter(d=>d.data().user===req.user.id);res.json(docs.map(d=>({...orderDto(d),user:{name:d.data().userName||''}})))})
app.put('/api/orders/:id',admin,async(req,res)=>{const ref=orders.doc(req.params.id),d=await ref.get();if(!d.exists)return fail(res,404,'Sifariş tapılmadı');const allowed=['Yeni','Göndərildi','Çatdırıldı','Ləğv edildi'];if(!allowed.includes(req.body.status))return fail(res,400,'Yanlış status');const patch={status:req.body.status,updatedAt:now()};if(req.body.status==='Çatdırıldı'&&d.data().payment?.method==='cash')patch['payment.status']='Ödənilib';await ref.update(patch);const fresh=await ref.get();res.json(orderDto(fresh))})
app.get('/api/users',admin,async(_,res)=>{const snap=await users.orderBy('createdAt','desc').get();res.json(snap.docs.map(d=>{const u=d.data();return{_id:d.id,name:u.name,email:u.email,role:u.role,phone:u.phone||'',createdAt:iso(u.createdAt)}}))})
app.put('/api/users/:id',admin,async(req,res)=>{if(req.params.id===req.user.id)return fail(res,400,'Öz rolunuzu dəyişə bilməzsiniz');if(!['user','admin'].includes(req.body.role))return fail(res,400,'Yanlış istifadəçi rolu');const ref=users.doc(req.params.id),d=await ref.get();if(!d.exists)return fail(res,404,'İstifadəçi tapılmadı');await ref.update({role:req.body.role,updatedAt:now()});const u=(await ref.get()).data();res.json({_id:ref.id,name:u.name,email:u.email,role:u.role,phone:u.phone||''})})
app.delete('/api/users/:id',admin,async(req,res)=>{if(req.params.id===req.user.id)return fail(res,400,'Özünüzü silə bilməzsiniz');const ref=users.doc(req.params.id),d=await ref.get();if(!d.exists)return fail(res,404,'İstifadəçi tapılmadı');await ref.delete();res.json({ok:true})})
app.get('/api/stats',admin,async(_,res)=>{const [us,ps,os]=await Promise.all([users.get(),products.get(),orders.get()]);let revenue=0,pending=0;const months=new Map();for(const d of os.docs){const o=d.data();if(o.status==='Yeni')pending++;if(o.status!=='Ləğv edildi'&&o.payment?.status==='Ödənilib'){revenue+=Number(o.total||0);const date=o.createdAt?.toDate?.()||new Date(),key=`${date.getFullYear()}-${date.getMonth()+1}`;months.set(key,(months.get(key)||0)+Number(o.total||0))}}const monthly=[...months].map(([k,total])=>{const [year,month]=k.split('-').map(Number);return{_id:{year,month},total}}).sort((a,b)=>a._id.year-b._id.year||a._id.month-b._id.month);res.json({users:us.size,products:ps.size,orders:os.size,pending,revenue,monthly})})
app.use((_req,res)=>fail(res,404,'API endpoint tapılmadı'))
app.use((err,_req,res,_next)=>{console.error(err.message);if(err.message?.includes('CORS'))return fail(res,403,err.message);fail(res,400,'Sorğu yerinə yetirilmədi')})

const start=async()=>{
  if(ADMIN_EMAIL&&ADMIN_PASSWORD){const found=await users.where('email','==',ADMIN_EMAIL.toLowerCase()).limit(1).get();if(found.empty){const ref=users.doc();await ref.set({name:"Ayn's Butik",email:ADMIN_EMAIL.toLowerCase(),password:await bcrypt.hash(ADMIN_PASSWORD,10),role:'admin',phone:'',address:'',favorites:[],createdAt:now(),updatedAt:now()});console.log('Admin hesabı yaradıldı')}}
  app.listen(PORT,()=>console.log('Firestore API işləyir: '+PORT))
}
start().catch(e=>{console.error('Server başladılmadı:',e);process.exit(1)})