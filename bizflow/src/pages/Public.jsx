import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { ArrowRight, ChartNoAxesCombined, Eye, EyeOff, Camera as Instagram, Layers, Menu, MessageCircle, Package, Play, Shield, Sparkles, UsersRound, Zap } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Badge, Button, Card, ErrorBox, Field, IconButton, Language, Logo } from '../components/UI'
import { useAuth, useBusiness, useToast } from '../store'
import { authService, live } from '../services/api'
import { channels } from '../mocks/data'
import Dashboard from './Dashboard'
const sections=['home','features','integrations','pricing','about']
export const plans=[['Free','0',['Buyurtmalar va mijozlar','Mahsulot katalogi','Asosiy analitika']],['Pro','199 000',['Instagram avtomatizatsiyasi','AI Assistant','Kengaytirilgan analitika']],['Business','499 000',['Bir nechta biznes','Jamoa boshqaruvi','Kengaytirilgan hisobotlar']]]
export function PlanCards({action}){return <div className="plan-grid">{plans.map(([name,price,features])=><Card key={name} title={name} className={name==='Pro'?'featured-plan':''}><div className="plan-price">{price}<small> so‘m / oy</small></div><ul>{features.map(item=><li key={item}>{item}</li>)}</ul>{action(name)}</Card>)}</div>}
export function Landing(){
  const {t}=useTranslation()
  const navigate=useNavigate()
  const set=useAuth(s=>s.setSession)
  const [menu,setMenu]=useState(false)
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function demo(){
    if(live){navigate('/login');return}
    useBusiness.getState().select('demo')
    set({name:'Dilshod Karimov',role:'Owner',mode:'demo'})
    navigate('/app/dashboard')
  }
  return <div className="landing" id="home"><header className="landing-bar"><Link to="/"><Logo/></Link><nav className={menu?'open':''}>{sections.map(id=><a key={id} onClick={()=>setMenu(false)} href={'#'+id}>{t(id)}</a>)}</nav><div><Language/><Link className="button secondary landing-login" to="/login">{t('login')}</Link><Link className="button primary landing-register" to="/register">{t('register')}</Link><span className="landing-menu"><IconButton label="Menyu" icon={Menu} onClick={()=>setMenu(m=>!m)}/></span></div></header>
  <main><motion.section className="hero" initial={reduce?false:{opacity:0,y:12}} animate={{opacity:1,y:0}}><span className="hero-tag"><Zap size={15} /> {t('heroTag')}</span><h1>{t('heroLead')}<br className="desktop-br"/> <em>{t('heroAccent')}</em></h1><p>{t('heroSubtitle')}</p><div className="hero-actions"><Link className="button primary" to="/register">{t("startFree")} <ArrowRight size={17}/></Link><Button icon={Play} onClick={demo}>{t('watchDemo')}</Button></div><div className="hero-preview" inert><div className="preview-bar"><span><i/><i/><i/></span><Logo/><Badge tone="purple">Demo</Badge></div><div className="preview-body"><aside><span className="preview-workspace">Moda Studio</span>{['Dashboard','Xabarlar','Buyurtmalar','Mahsulotlar','Avtomatizatsiyalar'].map((label,i)=><span className={i===0?'active':''} key={label}>{label}</span>)}</aside><div><h2>Dashboard</h2><Dashboard preview/></div></div></div></motion.section>
  <section className="landing-section" id="features"><h2>{t('landingFeatures')}</h2><div className="feature-grid">{[[Package,'Savdo va ombor','Buyurtma, mahsulot va qoldiqlarni boshqaring.'],[UsersRound,'Mijozlar bazasi','Xaridlar, teglar va izohlarni bir joyda saqlang.'],[Instagram,'Instagram avtomatizatsiyasi','Kommentariya va Direct javoblari uchun qoidalar yarating.'],[Sparkles,'AI Assistant','Biznes ma’lumotlari va AI sozlamalarini boshqaring.'],[MessageCircle,'Yagona inbox','Suhbatni kuzating va operatorga topshiring.'],[ChartNoAxesCombined,'Analitika','Savdo kanallari va daromad dinamikasini solishtiring.']].map(([Icon,title,description])=><Card title={title} key={title}><span className="metric-icon purple"><Icon size={22}/></span><p>{description}</p></Card>)}</div></section>
  <section className="landing-section" id="about"><h2>{t('landingSteps')}</h2><div className="feature-grid">{[[Layers,'Biznes yarating','Jamoa va savdo kanallarini sozlang.'],[Instagram,'Instagram’ni ulang','Rasmiy Meta avtorizatsiyasidan foydalaning.'],[Zap,'Qoidalarni belgilang','Javoblar va operatorga topshirish tartibini tanlang.']].map(([Icon,title,description])=><Card title={title} key={title}><Icon size={22}/><p>{description}</p></Card>)}</div></section>
  <section className="landing-section" id="integrations"><h2>Integratsiyalar</h2><div className="integration-strip">{['Instagram','Telegram','WhatsApp','Claude','Click','Payme'].map(name=><span key={name}>{name}</span>)}</div></section>
  <section className="landing-section" id="pricing"><h2>{t('landingPlans')}</h2><p>Demo narxlar · To‘lov tizimi ulanmagan</p><PlanCards action={()=> <Link className="button secondary" to="/register">Boshlash</Link>}/></section>
  <section className="landing-section faq"><h2>{t('landingFaq')}</h2>{[['Demo rejimida nimalarni sinash mumkin?','Buyurtmalar, mahsulotlar, mijozlar va boshqa interfeyslarni namunaviy ma’lumotlar bilan ko‘ring.'],['Instagram qanday ulanadi?','BizFlow backendga ulanganida, Instagram Business yoki Creator akkaunti Meta OAuth orqali ulanadi.'],['BizFlow to‘lov qabul qiladimi?','Tariflar va limitlar interfeysi mavjud. To‘lov provayderlari hali ulanmagan.']].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section></main>
  <footer><Link to="/"><Logo/></Link><div><Link to="/privacy">{t('privacy')}</Link><Link to="/terms">{t('terms')}</Link></div><span>© {new Date().getFullYear()} BizFlow</span></footer></div>
}
const email=z.email('Email manzilini tekshiring')
const password=z.string().min(12,'Kamida 12 belgi').max(128)
const schemaByMode={
  login:z.object({email,password,remember:z.boolean().optional()}),
  register:z.object({name:z.string().trim().min(2,'Ismingizni kiriting'),surname:z.string().trim().min(2,'Familiyangizni kiriting'),email,phone:z.string().regex(/^\+?[\d ()-]{7,22}$/,'Telefonni tekshiring'),password,confirm:z.string(),agree:z.literal(true,{error:'Shartlarga rozilik bildiring'})}).refine(x=>x.password===x.confirm,{path:['confirm'],message:'Parollar bir xil bo‘lishi kerak'}),
  forgot:z.object({email}),
  reset:z.object({password,confirm:z.string()}).refine(x=>x.password===x.confirm,{path:['confirm'],message:'Parollar bir xil bo‘lishi kerak'})
}
export function AuthPage({mode='login'}){
  const {t}=useTranslation()
  const [show,setShow]=useState(false),[error,setError]=useState(null),[step,setStep]=useState(mode)
  const {register,handleSubmit,reset,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(schemaByMode[step])})
  const set=useAuth(s=>s.setSession)
  const navigate=useNavigate()
  const title=step==='login'?t('login'):step==='register'?t('register'):step==='forgot'?t('resetPassword'):t('newPassword')
  async function submit(data){
    setError(null)
    try{
      if((step==='register'||step==='forgot'||step==='reset')&&live)throw new Error('Bu amal uchun foydalanuvchi API hali ulanmagan.')
      if(step==='forgot'){reset();setStep('reset');return}
      if(step==='reset'){navigate('/login');return}
      if(live){const session=await authService.login({email:data.email,password:data.password});set({name:data.email.split('@')[0],email:data.email,role:'Owner'},session.token)}
      else set({name:step==='register'?data.name+' '+data.surname:data.email.split('@')[0],email:data.email,role:'Owner',mode:'demo'})
      if(step==='register'&& !live)sessionStorage.setItem('bizflow-demo-onboarding','1')
      navigate(step==='register'?'/onboarding':'/app/dashboard')
    }catch(reason){setError(reason)}
  }
  return <div className="auth-shell"><div className="auth-visual"><Link to="/"><Logo/></Link><div><span className="hero-tag"><Zap size={16}/> BizFlow</span><h1>Biznesingizni<br/>bir joydan boshqaring.</h1><p>Savdo, suhbatlar va avtomatizatsiyalar uchun yagona ish maydoni.</p></div><small>BizFlow · Biznes boshqaruvi</small></div><main className="auth-main"><div className="auth-top"><Link to="/"><Logo/></Link><Language/></div><form className="auth-form" onSubmit={handleSubmit(submit)} noValidate><h1>{title}</h1>{!live&&<p className="notice">Demo rejim. Haqiqiy parolingizni kiritmang.</p>}{error&&<ErrorBox error={error}/>}
  {step==='register'&&<div className="form-grid"><Field label="Ism" error={errors.name?.message} {...register('name')}/><Field label="Familiya" error={errors.surname?.message} {...register('surname')}/></div>}
  {step!=='reset'&&<Field label="Email" type="email" autoComplete="email" placeholder="siz@example.com" error={errors.email?.message} {...register('email')}/>}
  {step==='register'&&<Field label="Telefon" type="tel" placeholder="+998 90 123 45 67" error={errors.phone?.message} {...register('phone')}/>}
  {step!=='forgot'&&<Field label="Parol" error={errors.password?.message}><span className="password-field"><input autoComplete={step==='login'?'current-password':'new-password'} type={show?'text':'password'} {...register('password')}/><IconButton label={show?'Parolni yashirish':'Parolni ko‘rsatish'} icon={show?EyeOff:Eye} onClick={()=>setShow(!show)}/></span></Field>}
  {['register','reset'].includes(step)&&<Field label="Parolni tasdiqlang" type={show?'text':'password'} autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')}/>}
  {step==='login'&&<div className="auth-options"><label><input type="checkbox" {...register('remember')} disabled title="Doimiy sessiya backendga bog‘liq"/> {t('remember')}</label><Link to="/forgot-password">{t('forgotPassword')}</Link></div>}
  {step==='register'&&<><label className="check"><input type="checkbox" {...register('agree')}/> <Link to="/terms" target="_blank">Foydalanish shartlariga roziman</Link></label>{errors.agree&&<small className="form-error" role="alert">{errors.agree.message}</small>}</>}
  {step==='reset'&&!live&&<p className="notice">Email yuborilmadi. Bu tiklash formasining demo ko‘rinishi.</p>}
  <Button kind="primary" disabled={isSubmitting} type="submit">{isSubmitting?t('loading'):title}<ArrowRight size={16}/></Button>
  {step==='login'?<p>Hisobingiz yo‘qmi? <Link to="/register">{t('register')}</Link></p>:<p><Link to="/login">{t('login')} sahifasiga qaytish</Link></p>}
  </form></main></div>
}
const onboardingSteps=[
  [['name','Biznes nomi'],['category','Biznes kategoriyasi']],
  [['phone','Telefon raqami'],['country','Davlat'],['city','Shahar'],['address','Manzil'],['currency','Valyuta']],
  [['employees','Xodimlar soni']],
  []
]
const onboardingSchema=z.object({name:z.string().trim().min(2,'Biznes nomini yozing'),category:z.string().trim().min(2,'Kategoriyani yozing'),phone:z.string().regex(/^\+?[\d ()-]{7,22}$/,'Telefonni tekshiring'),country:z.string().min(2,'Davlatni yozing'),city:z.string().min(2,'Shaharni yozing'),address:z.string().min(3,'Manzilni yozing'),currency:z.string().regex(/^[A-Z]{3}$/,'Valyuta kodi uchta harf'),employees:z.coerce.number().int().min(1,'Kamida bitta xodim')})
export function Onboarding(){
  const [step,setStep]=useState(0),[logo,setLogo]=useState(''),[selected,choose]=useState([])
  const navigate=useNavigate(),save=useBusiness(s=>s.save),toast=useToast(s=>s.show)
  const {register,trigger,getValues,handleSubmit,formState:{errors}}=useForm({resolver:zodResolver(onboardingSchema),defaultValues:{country:'O‘zbekiston',currency:'UZS',employees:1}})
  async function next(){if(await trigger(onboardingSteps[step].map(([name])=>name)))setStep(step+1)}
  function finish(data){save({...data,logo,channels:selected,id:crypto.randomUUID(),plan:'Free tarif'});sessionStorage.removeItem('bizflow-demo-onboarding');toast('Biznes yaratildi');navigate('/app/dashboard')}
  function upload(event){const file=event.target.files?.[0];if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>500000){toast('500 KB gacha JPG, PNG, GIF yoki WebP tanlang','error');return}const reader=new FileReader();reader.onload=()=>setLogo(reader.result);reader.readAsDataURL(file)}
  return <div className="center-page"><Link to="/"><Logo/></Link><Card title="Biznes yaratish" subtitle={`Qadam ${step+1} / 4`}><div className="step-track">{onboardingSteps.map((_,i)=><i className={i<=step?'active':''} key={i}/>)}</div><form onSubmit={handleSubmit(finish)} noValidate>{onboardingSteps[step].map(([name,label])=><Field key={name} label={label} error={errors[name]?.message} type={name==='employees'?'number':name==='phone'?'tel':'text'} {...register(name)}/>)}{step===0&&<Field label="Biznes logotipi" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload}/>}
  {step===2&&<fieldset><legend>Savdo kanallari</legend>{channels.filter(x=>x!=='Offline').map(name=><label className="check" key={name}><input type="checkbox" checked={selected.includes(name)} onChange={()=>choose(selected.includes(name)?selected.filter(x=>x!==name):[...selected,name])}/>{name}</label>)}</fieldset>}
  {step===3&&<div className="notice"><strong>{getValues('name')}</strong><p>{getValues('city')} · {getValues('currency')}</p><p>{selected.join(', ')||'Savdo kanali belgilanmagan'}</p></div>}
  <div className="form-actions">{step>0&&<Button type="button" onClick={()=>setStep(step-1)}>Orqaga</Button>}{step<3?<Button kind="primary" type="button" onClick={next}>Davom etish</Button>:<Button kind="primary" type="submit">Biznes yaratish</Button>}</div></form></Card></div>
}
export function Legal({privacy=false}){return <div className="center-page"><Link to="/"><Logo/></Link><Card title={privacy?'Maxfiylik siyosati':'Foydalanish shartlari'}><Shield size={24}/><p>{privacy?'Demo ish maydonida kiritilgan biznes ma’lumotlari shu brauzerda saqlanadi. Maxfiy yoki haqiqiy mijoz ma’lumotlarini demo rejimiga kiritmang. Jonli Instagram ma’lumotlari sozlangan backend orqali qayta ishlanadi.':'BizFlow demo ish maydoni interfeysni baholash uchun mo‘ljallangan. Demo narxlari va operatsiyalari haqiqiy to‘lov yoki buyurtma hisoblanmaydi. Instagram ulanishida Meta platformasi shartlariga amal qiling.'}</p><Link to="/">Bosh sahifaga qaytish</Link></Card></div>}
