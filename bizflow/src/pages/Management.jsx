import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Bell, Check, CircleHelp, CreditCard, Plus, Settings as SettingsIcon, ShieldCheck, Users, Wallet } from 'lucide-react'
import { Avatar, Badge, Button, Card, Confirm, Empty, Field, Heading, Metric, Modal } from '../components/UI'
import { date, money } from '../components/lib'
import { useAuth, useBusiness, useCollection, useLanguage, useSetting, useTheme, useToast } from '../store'
import { live } from '../services/api'
import { roles } from '../mocks/data'
import { PlanCards } from './Public'
const permissions=['Buyurtmalarni ko‘rish','Buyurtma yaratish','Mahsulotlarni boshqarish','Mijozlarni boshqarish','Xabarlarga javob berish','Moliyaviy ma’lumotlarni ko‘rish','AI sozlamalarini boshqarish','Xodimlarni boshqarish']
export function Team(){
  const [members,update]=useCollection('team'),[rules,saveRules]=useSetting('teamPermissions',{})
  const [editor,setEditor]=useState(null),[remove,setRemove]=useState(null)
  const toast=useToast(s=>s.show)
  function save(e){e.preventDefault();const item={...editor,id:editor.id??crypto.randomUUID(),status:'Faol'};update(list=>editor.id?list.map(x=>x.id===item.id?item:x):[...list,item]);setEditor(null);toast('Jamoa qoralamasi saqlandi')}
  return <><Heading title="Jamoa" description="Xodimlar va rollar bo‘yicha ruxsatlar." actions={<Button icon={Plus} kind="primary" disabled={live} onClick={()=>setEditor({name:'',email:'',phone:'',role:'Employee'})}>Xodim qo‘shish</Button>}/><p className="notice">Jamoa va huquqlar sozlamasi demo. Backend ruxsatni ushbu tanlovlar asosida bermaydi.</p>
  {live?<Empty text="Jamoa API ulanmagan."/>:<><Card>{members.length?<div className="table-scroll"><table><thead><tr>{['Ism','Email','Telefon','Rol','Status','Oxirgi faollik','Buyurtmalar','Javoblar','Amallar'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{members.map((member,i)=><tr key={member.id}><td><span className="table-person"><Avatar name={member.name} variant={i}/>{member.name}</span></td><td>{member.email}</td><td>{member.phone}</td><td><Badge tone="purple">{member.role}</Badge></td><td>{member.status}</td><td>{date(member.date)}</td><td>—</td><td>—</td><td><Button onClick={()=>setEditor(member)}>Tahrirlash</Button>{member.role!=='Owner'&&<Button onClick={()=>setRemove(member)}>Olib tashlash</Button>}</td></tr>)}</tbody></table></div>:<Empty/>}</Card><Card title="Rol huquqlari"><div className="table-scroll"><table><thead><tr><th>Huquq</th>{roles.map(r=><th key={r}>{r}</th>)}</tr></thead><tbody>{permissions.map(p=><tr key={p}><td>{p}</td>{roles.map(r=><td key={r}><input type="checkbox" aria-label={r+' · '+p} disabled={r==='Owner'} checked={r==='Owner'||Boolean(rules[r]?.[p])} onChange={e=>saveRules({...rules,[r]:{...rules[r],[p]:e.target.checked}})}/></td>)}</tr>)}</tbody></table></div></Card></>}
  {editor&&<Modal title="Xodim ma’lumotlari" onClose={()=>setEditor(null)}><form onSubmit={save}>{[['name','Ism','text'],['email','Email','email'],['phone','Telefon','tel']].map(([key,label,type])=><Field key={key} label={label} type={type} required={key!=='phone'} value={editor[key]} onChange={e=>setEditor({...editor,[key]:e.target.value})}/>)}<Field label="Rol"><select value={editor.role} onChange={e=>setEditor({...editor,role:e.target.value})}>{roles.map(role=><option key={role}>{role}</option>)}</select></Field><Button kind="primary">Saqlash</Button></form></Modal>}
  {remove&&<Confirm title="Xodimni olib tashlash" onCancel={()=>setRemove(null)} onConfirm={()=>{update(list=>list.filter(x=>x.id!==remove.id));setRemove(null);toast('Xodim olib tashlandi')}}/>}</>
}
export function Notifications(){
  const [items,mutate]=useCollection('notifications'),[preferences,setPreferences]=useSetting('notificationPreferences',{})
  const [filter,setFilter]=useState('all')
  const entries=items.filter(item=>filter==='all'||(filter==='read'&&item.read)||(filter==='new'&&!item.read))
  const types=['Yangi buyurtma','Yangi mijoz','Yangi kommentariya','Yangi Direct xabar','Ombor qoldig‘i','AI xatoligi','Integratsiya uzilishi','Obuna muddati']
  return <><Heading title="Bildirishnomalar" description="Buyurtmalar, ombor va integratsiya hodisalari." actions={<Button disabled={live||!items.some(i=>!i.read)} icon={Check} onClick={()=>mutate(list=>list.map(i=>({...i,read:true})))}>Barchasini o‘qilgan qilish</Button>}/><div className="split-grid"><Card title="Bildirishnomalar markazi" action={<select aria-label="Bildirishnoma filtri" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Barchasi</option><option value="new">O‘qilmagan</option><option value="read">O‘qilgan</option></select>}>{live?<Empty text="Bildirishnoma API ulanmagan."/>:entries.length?<ul className="item-list">{entries.map(i=><li key={i.id}><span className="metric-icon purple"><Bell size={18}/></span><span><strong>{i.title}</strong><small>{i.text} · {date(i.date)}</small></span><Button onClick={()=>mutate(list=>list.map(x=>x.id===i.id?{...x,read:!x.read}:x))}>{i.read?'O‘qilmagan qilish':'O‘qildi'}</Button></li>)}</ul>:<Empty/>}</Card><Card title="Bildirishnoma sozlamalari">{types.map(type=><label className="check" key={type}><input type="checkbox" checked={preferences[type]??true} onChange={e=>setPreferences({...preferences,[type]:e.target.checked})}/>{type}</label>)}</Card></div></>
}
export function Billing(){
  const [interval,setInterval]=useState('monthly'),[plan,changePlan]=useSetting('plan','Free'),[pending,setPending]=useState(null)
  const toast=useToast(s=>s.show)
  return <><Heading title="Tariflar va to‘lovlar" description="Demo tarif va limitlar. To‘lov provayderi ulanmagan." actions={<select aria-label="To‘lov davri" value={interval} onChange={e=>setInterval(e.target.value)}><option value="monthly">Oylik</option><option value="annual">Yillik</option></select>}/><div className="metric-grid"><Metric label="Joriy demo tarif" value={plan} icon={CreditCard}/><Metric label="AI limiti" value={plan==='Free'?'1 000':plan==='Pro'?'10 000':'50 000'} icon={ShieldCheck}/><Metric label="Xabar limiti" value={plan==='Free'?'100':plan==='Pro'?'2 000':'10 000'} icon={Bell}/><Metric label="Obuna muddati" value="—" icon={Wallet}/></div><PlanCards action={name=><Button kind={name===plan?'secondary':'primary'} disabled={live||name===plan} onClick={()=>setPending(name)}>{name===plan?'Joriy tarif':interval==='annual'?'Yillik demo tarif':'Tarifni tanlash'}</Button>}/><Card title="To‘lovlar tarixi"><Empty text="To‘lov tarixi mavjud emas."/></Card>{pending&&<Confirm title={pending+' demo tarifini tanlash'} onCancel={()=>setPending(null)} onConfirm={()=>{changePlan(pending);setPending(null);toast('Demo tarif yangilandi')}}/>}</>
}
const settingsTabs=['Shaxsiy profil','Biznes profili','Xavfsizlik','Parol','Til','Valyuta','Ko‘rinish','Bildirishnomalar','AI sozlamalari','Integratsiyalar','Jamoa huquqlari','Tariflar','Faol sessiyalar']
const settingLinks={'Bildirishnomalar':'notifications','AI sozlamalari':'knowledge','Integratsiyalar':'integrations','Jamoa huquqlari':'team','Tariflar':'billing'}
export function Settings(){
  const [tab,setTab]=useState(settingsTabs[0])
  const {businesses,active,save}=useBusiness(),business=businesses.find(b=>b.id===active)
  const {user,setSession,token}=useAuth()
  const {dark,toggle}=useTheme()
  const {language,select}=useLanguage()
  const toast=useToast(s=>s.show)
  function saveProfile(e){e.preventDefault();const form=new FormData(e.currentTarget);if(tab===settingsTabs[0])setSession({...user,name:form.get('name'),email:form.get('email')},token);else save({...business,...Object.fromEntries(form)});toast('Sozlamalar saqlandi')}
  return <><Heading title="Sozlamalar" description="Ish maydoni va hisob parametrlarini boshqaring."/><div className="settings-layout"><Card><nav aria-label="Sozlamalar sahifalari" className="settings-nav">{settingsTabs.map(item=><button className={item===tab?'active':''} onClick={()=>setTab(item)} key={item}>{item}</button>)}</nav></Card><Card title={tab} key={tab+active}>
  {[settingsTabs[0],settingsTabs[1],'Valyuta'].includes(tab)&&<form onSubmit={saveProfile}>{tab===settingsTabs[0]?<><Field label="Ism" name="name" defaultValue={user?.name} required/><Field label="Email" name="email" defaultValue={user?.email} type="email" required/></>:tab==='Valyuta'?<Field label="Asosiy valyuta"><select name="currency" defaultValue={business?.currency??'UZS'}><option>UZS</option><option>USD</option><option>EUR</option></select></Field>:<><Field label="Biznes nomi" name="name" defaultValue={business?.name} required/><Field label="Kategoriya" name="category" defaultValue={business?.category}/><Field label="Telefon" name="phone" defaultValue={business?.phone}/><Field label="Manzil" name="address" defaultValue={business?.address}/></>}<Button kind="primary" disabled={live}>Saqlash</Button>{live&&<p className="notice">Profil API hali ulanmagan.</p>}</form>}
  {tab==='Til'&&<Field label="Interfeys tili"><select value={language} onChange={e=>select(e.target.value)}><option value="uz">O‘zbekcha</option><option value="ru">Русский</option><option value="en">English</option></select></Field>}
  {tab==='Ko‘rinish'&&<label className="check"><input type="checkbox" checked={dark} onChange={toggle}/> Dark mode</label>}
  {['Xavfsizlik','Parol','Faol sessiyalar'].includes(tab)&&<Empty text={tab==='Faol sessiyalar'?'Faol sessiyalar ro‘yxati uchun backend API kutilmoqda.':'Parol va xavfsizlik sozlamalarini boshqarish API hali ulanmagan.'}/>}
  {settingLinks[tab]&&<Link className="button primary" to={'/app/'+settingLinks[tab]}>{tab} sahifasini ochish</Link>}</Card></div></>
}
export function Help(){return <><Heading title="Yordam markazi" description="BizFlow’dan foydalanish bo‘yicha qo‘llanmalar."/><div className="feature-grid">{[['Integratsiyalar','Instagram akkauntini ulash yoki yangilash.','integrations'],['Xabarlar','Suhbatlar bilan ishlash va AI pauzasi.','inbox'],['AI bilimlar bazasi','Qoidalar, biznes ma’lumotlari va limitlar.','knowledge']].map(([title,text,path])=><Card key={title} title={title}><CircleHelp size={24}/><p>{text}</p><Link className="button secondary" to={'/app/'+path}>Bo‘limni ochish</Link></Card>)}</div></>}
const adminPages=['dashboard','users','businesses','plans','subscriptions','payments','support','logs','limits','integrations','announcements']
const adminTitles=['Platforma statistikasi','Foydalanuvchilar','Bizneslar','Tariflar','Obunalar','To‘lovlar','Support tickets','Platforma loglari','AI limitlari','Integratsiya xatolari','Tizim bildirishnomalari']
export function AdminLayout(){return <div className="admin-shell"><aside><Link to="/app/dashboard">← BizFlow</Link><h2>Super Admin</h2><nav>{adminPages.map((key,i)=><NavLink key={key} to={'/admin/'+key}>{adminTitles[i]}</NavLink>)}</nav></aside><main><Outlet/></main></div>}
export function AdminPage({page='dashboard'}){
  const [announcement,setAnnouncement]=useSetting('adminAnnouncement','')
  const [limit,setLimit]=useSetting('adminLimit',100000)
  const toast=useToast(s=>s.show)
  return <><Heading title={adminTitles[adminPages.indexOf(page)]??adminTitles[0]} description="Super Admin demo ish maydoni."/>
  {page==='dashboard'?<div className="metric-grid">{['Jami foydalanuvchilar','Jami bizneslar','Faol bizneslar','Yangi registratsiyalar','Pullik obunalar','Bepul tarif','Daromad','AI xarajatlari','API ishlatilishi','Faol integratsiyalar','Server holati'].map((label,i)=><Metric key={label} label={label} value={i===10?'Ulanmagan':'—'} icon={i%2?Users:SettingsIcon}/>)}</div>
  :page==='plans'?<PlanCards action={()=> <Button disabled>Admin API ulanmagan</Button>}/>
  :page==='announcements'?<Card title="E’lon qoralamasi"><Field label="Matn"><textarea value={announcement} onChange={e=>setAnnouncement(e.target.value)}/></Field><Button onClick={()=>toast('Qoralama saqlandi')}>Saqlash</Button> <Button disabled>Yuborish</Button></Card>
  :page==='limits'?<Card title="AI limiti qoralamasi"><Field label="Limit (mikroUSD)" type="number" min="0" value={limit} onChange={e=>setLimit(Math.max(0,Number(e.target.value)))}/><Button onClick={()=>toast('Limit qoralamasi saqlandi')}>Saqlash</Button></Card>
  :<Card title={adminTitles[adminPages.indexOf(page)]}><Empty text="Bu ma’lumotlar uchun Super Admin API ulanmagan."/></Card>}</>
}
