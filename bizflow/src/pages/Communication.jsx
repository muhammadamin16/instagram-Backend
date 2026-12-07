import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Bell, Check, ChevronRight, CircleAlert, UsersRound as Facebook, Globe2, ImagePlus, Camera as Instagram, MessageCircle, Plus, Search, Send, Smile, Sparkles, Trash2, Zap } from 'lucide-react'
import { Avatar, Badge, Button, Card, Confirm, Empty, ErrorBox, Field, Heading, IconButton, Metric, Skeleton, useRequest } from '../components/UI'
import { date, money, time, total } from '../components/lib'
import { useCollection, useSetting, useToast } from '../store'
import { analyticsService, automationService, integrationService, live, messageService } from '../services/api'

const platformIcons={Instagram,Telegram:Send,WhatsApp:MessageCircle,Facebook,Website:Globe2,Claude:Sparkles,OpenAI:Sparkles,Gemini:Sparkles,Click:Zap,Payme:Zap}
const filters=['Barchasi','Instagram','Telegram','WhatsApp','O‘qilmagan','Javobsiz','AI javob bergan','Operator javob bergan']
const samples=['Salom! Qanday yordam bera olaman?','Ma’lumotni tekshirib, sizga qaytamiz.','Savolingiz uchun rahmat!']
function useAccounts(){
  const [selected,setSelected]=useState('')
  const result=useRequest(integrationService.list,live)
  const accounts=result.data??[]
  return {...result,accounts,account:accounts.find(a=>a._id===selected&&a.connected)??accounts.find(a=>a.connected),setSelected}
}
function AccountSelect({state}){
  return state.accounts.some(a=>a.connected)&&<select aria-label="Instagram akkaunti" value={state.account?._id??''} onChange={e=>state.setSelected(e.target.value)}>{state.accounts.filter(a=>a.connected).map(a=><option key={a._id} value={a._id}>@{a.username}</option>)}</select>
}
export function InboxPage(){
  const accounts=useAccounts(),account=accounts.account?._id
  const loader=useCallback(()=>messageService.list(account),[account])
  const conversations=useRequest(loader,live&&Boolean(account))
  const [local,mutate]=useCollection('threads'),[customers,updateCustomers]=useCollection('customers'),[orders]=useCollection('orders')
  const [selected,setSelected]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState('Barchasi'),[mobile,setMobile]=useState(false)
  const [text,setText]=useState(''),[attachment,setAttachment]=useState(''),[toolbar,setToolbar]=useState(''),[error,setError]=useState(null),[sending,setSending]=useState(false)
  const pending=useRef(null)
  const toast=useToast(s=>s.show)
  const threads=live?(conversations.data??[]).map(item=>({id:item._id,customer:item.sender,channel:'Instagram',paused:item.paused,unread:0,messages:[],updatedAt:item.updatedAt})):local
  const nameFor=id=>live?id:customers.find(c=>c.id===id)?.name??'Mijoz'
  const filtered=threads.filter(t=>{
    if(![nameFor(t.customer),t.messages.at(-1)?.text??''].some(s=>s.toLowerCase().includes(query.toLowerCase())))return false
    if(filter==='Barchasi')return true
    if(filter==='O‘qilmagan')return t.unread>0
    if(filter==='Javobsiz')return t.messages.at(-1)?.direction==='inbound'
    if(filter==='AI javob bergan')return t.messages.some(m=>m.direction==='outbound'&&!m.operator)
    if(filter==='Operator javob bergan')return t.messages.some(m=>m.operator)
    return t.channel===filter
  })
  const thread=filtered.find(t=>t.id===selected)??filtered[0],id=thread?.id
  const customer=customers.find(c=>c.id===thread?.customer)
  const historyLoader=useCallback(()=>messageService.history(account,id),[account,id])
  const history=useRequest(historyLoader,live&&Boolean(account&&id))
  const messages=live?(history.data??[]).slice().reverse().map(m=>({...m,id:m._id,date:m.createdAt})):thread?.messages??[]
  const customerOrders=live?[]:orders.filter(o=>o.customer===thread?.customer)
  const updateThread=changes=>mutate(list=>list.map(t=>t.id===id?{...t,...changes}:t))
  function selectThread(item){setSelected(item.id);setMobile(true);setText('');setError(null);setAttachment('');pending.current=null;if(!live)mutate(list=>list.map(t=>t.id===item.id?{...t,unread:0}:t))}
  async function pause(){try{if(live){await messageService.pause(account,id,!thread.paused);conversations.retry()}else updateThread({paused:!thread.paused});toast(thread.paused?'AI qayta yoqildi':'AI pauzaga olindi')}catch(reason){setError(reason)}}
  async function send(e){
    e.preventDefault()
    if(!text.trim()&&!attachment||sending||!thread)return
    setSending(true);setError(null)
    try{
      if(live){
        if(pending.current?.text!==text||pending.current?.id!==id) pending.current={text,id,key:crypto.randomUUID()}
        await messageService.send(account,id,text.trim(),pending.current.key);history.retry();conversations.retry()
      }else updateThread({unread:0,paused:true,messages:[...thread.messages,{id:crypto.randomUUID(),text:text.trim(),image:attachment,direction:'outbound',operator:true,status:'Demo',date:new Date().toISOString()}]})
      pending.current=null;setText('');setAttachment('')
    }catch(reason){setError(reason)}finally{setSending(false)}
  }
  function upload(e){const file=e.target.files?.[0];if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>300000){setError('300 KB gacha JPG, PNG, GIF yoki WebP yuklang.');return}const reader=new FileReader();reader.onload=()=>setAttachment(reader.result);reader.readAsDataURL(file)}
  return <><Heading title="Xabarlar" description="Suhbatlar, mijoz ma’lumotlari va operator javoblari." actions={<AccountSelect state={accounts}/>}/>
  {accounts.error&&<ErrorBox error={accounts.error} retry={accounts.retry}/>}
  {conversations.error&&<ErrorBox error={conversations.error} retry={conversations.retry}/>}
  {conversations.loading||accounts.loading?<Skeleton/>:<section className={'inbox-shell card '+(mobile?'chat-open':'')}><div className="thread-list"><div className="thread-controls"><label className="filter-search"><Search size={16}/><input aria-label="Suhbat qidirish" placeholder="Suhbat qidirish…" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Xabar filtri" value={filter} onChange={e=>setFilter(e.target.value)}>{(live?filters.slice(0,2):filters).map(s=><option key={s}>{s}</option>)}</select></div>{!filtered.length&&<Empty text={live&&!account?'Instagram ulanmagan':'Suhbat topilmadi'}/>}
  {filtered.map((t,i)=>{const Icon=platformIcons[t.channel]??MessageCircle;return <button key={t.id} className={'thread '+(t.id===id?'active':'')} onClick={()=>selectThread(t)}><Avatar name={nameFor(t.customer)} variant={i}/><span><strong>{nameFor(t.customer)}</strong><small><Icon size={13}/> {t.messages.at(-1)?.text??t.channel}</small></span><span className="thread-meta"><small>{time(t.messages.at(-1)?.date??t.updatedAt)}</small>{t.unread>0&&<b>{t.unread}</b>}</span></button>})}</div>
  <div className="chat-panel">{thread?<><header className="chat-head"><span className="chat-back"><IconButton icon={ArrowLeft} label="Suhbatlar ro‘yxati" onClick={()=>setMobile(false)}/></span><Avatar name={nameFor(thread.customer)}/><div><strong>{nameFor(thread.customer)}</strong><small>{thread.channel}</small></div><Button icon={Sparkles} onClick={pause}>{thread.paused?'AI pauzada':'AI faol'}</Button></header><div className="chat-log" aria-label="Xabarlar tarixi">{history.loading?<Skeleton/>:history.error?<ErrorBox error={history.error} retry={history.retry}/>:messages.length?messages.map(m=><div key={m.id} className={'bubble '+m.direction}>{m.image&&<img src={m.image} loading="lazy" alt="Biriktirilgan rasm"/>}{m.text}<small>{time(m.date)} {m.direction==='outbound'&&(m.status??'')}</small></div>):<Empty/>}</div>
  <form className="composer" onSubmit={send}>{error&&<ErrorBox error={error}/>}<label className="sr-only" htmlFor="reply">Xabar yozish</label><textarea id="reply" maxLength={900} value={text} onChange={e=>setText(e.target.value)} placeholder="Xabar yozing…" rows={2}/>{attachment&&<Button type="button" onClick={()=>setAttachment('')}>Biriktirilgan rasmni olib tashlash</Button>}<div className="composer-tools">{!live&&<label className="icon-button" title="Rasm biriktirish"><ImagePlus size={18}/><input className="sr-only" aria-label="Rasm biriktirish" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload}/></label>}<IconButton icon={Smile} label="Emoji qo‘shish" onClick={()=>setText(value=>(value+' 😊').slice(0,900))}/><Button type="button" onClick={()=>setToolbar(toolbar?'':'templates')}>Shablon</Button><Button type="button" icon={Sparkles} disabled title="AI javob loyihasi API ulanmagan">AI draft</Button><Button kind="primary" icon={Send} disabled={sending||(!text.trim()&&!attachment)}>{sending?'Yuborilmoqda':'Yuborish'}</Button></div>{toolbar&&<div className="templates">{samples.map(s=><button type="button" key={s} onClick={()=>{setText(s);setToolbar('')}}>{s}</button>)}</div>}</form></>:<Empty text="Suhbat tanlang."/>}</div>
  <aside className="contact-panel"><h2>Mijoz ma’lumotlari</h2>{thread&&<><Avatar name={nameFor(thread.customer)}/><strong>{nameFor(thread.customer)}</strong><p>{customer?.phone??'Telefon kiritilmagan'}</p><p>{customer?.instagram?'@'+customer.instagram:thread.channel}</p>{customer&&<><p>Jami xaridlar: {money(customerOrders.reduce((s,o)=>s+total(o),0))}</p>{customerOrders.slice(0,3).map(o=><Link className="contact-order" key={o.id} to={'/app/orders/'+o.id}>#{o.id} · {money(total(o))}</Link>)}<Field label="Teglar"><input value={customer.tags.join(', ')} onChange={e=>updateCustomers(list=>list.map(c=>c.id===customer.id?{...c,tags:e.target.value.split(',')}:c))}/></Field><Field label="Izohlar"><textarea value={customer.notes} onChange={e=>updateCustomers(list=>list.map(c=>c.id===customer.id?{...c,notes:e.target.value}:c))}/></Field><Field label="Operator" value={thread.assignee} onChange={e=>updateThread({assignee:e.target.value})}/><Link className="button secondary" to={'/app/orders/new?customer='+customer.id}><Plus size={16}/> Buyurtma</Link></>}</>}</aside></section>}</>
}
const integrationNames=['Instagram','Telegram','WhatsApp','Facebook','Website','OpenAI','Claude','Gemini','Click','Payme']
export function Integrations(){
  const state=useAccounts()
  const [remove,setRemove]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(null),[waiting,setWaiting]=useState(false)
  const toast=useToast(s=>s.show)
  async function change(action,id){
    const popup=action==='connect'?window.open('about:blank','_blank'):null
    if(action==='connect'&&!popup){setError('Instagram avtorizatsiyasi uchun yangi oynaga ruxsat bering.');return}
    if(popup)popup.opener=null
    setBusy(true);setError(null)
    try{if(action==='connect'){const result=await integrationService.connect();const url=new URL(result.url);if(url.protocol!=='https:'||!['www.instagram.com','instagram.com'].includes(url.hostname))throw new Error('OAuth manzili yaroqsiz');popup.location.replace(url.href);setWaiting(true)}
    if(action==='disconnect'){await integrationService.disconnect(id);setRemove(null);state.retry();toast('Akkaunt uzildi')}
    if(action==='refresh'){await integrationService.refresh(id);state.retry();toast('Token yangilandi')}
    }catch(reason){popup?.close();setError(reason)}finally{setBusy(false)}
  }
  return <><Heading title="Integratsiyalar" description="BizFlow’ga ulangan kanallar va xizmatlarni boshqaring."/>
  {state.error&&<ErrorBox error={state.error} retry={state.retry}/>}
  {waiting&&<div className="toolbar notice"><span>Instagram oynasida avtorizatsiyani tugatib, akkauntlar ro‘yxatini yangilang.</span><Button onClick={()=>{state.retry();setWaiting(false)}}>Ro‘yxatni yangilash</Button></div>}
  {error&&<ErrorBox error={error}/>}
  {state.loading?<Skeleton/>:<div className="feature-grid integration-grid">{integrationNames.map(name=>{const Icon=platformIcons[name];const ig=name==='Instagram';const rows=ig?state.accounts:[];return <Card key={name} title={name} subtitle={ig?'Rasmiy Meta Instagram Login':name==='Claude'?'Backend orqali Instagram javoblari':'Ulanish hali mavjud emas'} action={<span className="metric-icon purple"><Icon size={21}/></span>}><Badge tone={rows.some(a=>a.connected)?'green':ig?'amber':'neutral'}>{rows.some(a=>a.connected)?'Ulangan':ig?'Ulanmagan':name==='Claude'?'Backend sozlamasi':'Coming Soon'}</Badge>{rows.map(a=><div className="integration-account" key={a._id}><Avatar name={a.username??'I'}/><span><strong>@{a.username??a._id}</strong><small>{a.connected?'Ulangan':'Uzilgan'} · Token: {date(a.expiresAt)}</small></span>{a.connected&&<div><Button disabled={busy} onClick={()=>change('refresh',a._id)}>Yangilash</Button><Button disabled={busy} onClick={()=>setRemove(a)}>Uzish</Button></div>}</div>)}<div className="form-actions">{ig?<><Button kind="primary" disabled={!live||busy} onClick={()=>change('connect')}>{rows.length?'Qayta ulash / Qo‘shish':'Ulash'}</Button><Link className="button secondary" to="/app/automations">Sozlamalar</Link></>:name==='Claude'?<Link className="button secondary" to="/app/knowledge">AI sozlamalari</Link>:<Button disabled>Ulash</Button>}</div></Card>})}</div>}
  {remove&&<Confirm title={'@'+remove.username+' akkauntini uzish'} onCancel={()=>setRemove(null)} onConfirm={()=>{if(!busy)change('disconnect',remove._id)}}/>}</>
}
const ruleDefault={comments:false,direct:false,privateReply:false,keywords:[],blockedWords:[]}
const workflowDefault=['Yangi kommentariya','Kalit so‘zni tekshirish','Mahsulotni aniqlash','AI javob tayyorlash','Direct orqali yuborish'].map((title,i)=>({id:'step-'+i,title}))
const availableSteps=['Yangi kommentariya','Direct xabar','Kalit so‘zni tekshirish','Mahsulotni aniqlash','AI javob tayyorlash','Operator tasdig‘i','Kommentariyaga javob','Direct orqali yuborish']
function RuleForm({initial,onSave,isLive}){
  const [rules,setRules]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState(null)
  async function submit(e){e.preventDefault();setBusy(true);setError(null)
    try{const {comments,direct,privateReply}=rules;const clean=value=>(Array.isArray(value)?value:value.split(',')).map(s=>s.trim()).filter(Boolean);await onSave({comments,direct,privateReply,keywords:clean(rules.keywords),blockedWords:clean(rules.blockedWords),...(!isLive?{target:rules.target??'all',post:rules.post??'',approve:rules.approve??false}:{})})}
    catch(reason){setError(reason)}finally{setBusy(false)}}
  return <form onSubmit={submit}>{error&&<ErrorBox error={error}/>}
  {!isLive&&<><Field label="Postlar"><select value={rules.target??'all'} onChange={e=>setRules({...rules,target:e.target.value})}><option value="all">Barcha postlar</option><option value="post">Bitta post</option><option value="reels">Reels</option></select></Field>{rules.target==='post'&&<Field label="Post identifikatori" required value={rules.post??''} onChange={e=>setRules({...rules,post:e.target.value})}/>}</>}
  {[['comments','Kommentariyaga javob berish'],['direct','Direct avtomatizatsiyasi'],['privateReply','Ruxsat etilgan shaxsiy javob'],...(!isLive?[['approve','Operator tasdig‘i kerak']]:[])].map(([key,label])=><label className="check" key={key}><input type="checkbox" checked={Boolean(rules[key])} onChange={e=>setRules({...rules,[key]:e.target.checked})}/>{label}</label>)}
  {[['keywords','Kalit so‘zlar'],['blockedWords','Bloklangan so‘zlar']].map(([key,label])=><Field key={key} label={label} placeholder="Narxi, Qancha, Цена, Price" value={Array.isArray(rules[key])?rules[key].join(', '):rules[key]} onChange={e=>setRules({...rules,[key]:e.target.value})}/>)}
  <Button kind="primary" disabled={busy}>{busy?'Saqlanmoqda':'Qoidalarni saqlash'}</Button></form>
}
export function Automations(){
  const accounts=useAccounts(),id=accounts.account?._id
  const [period,setPeriod]=useState('day')
  const ruleLoader=useCallback(()=>automationService.rules(id),[id])
  const statsLoader=useCallback(()=>analyticsService.instagram(id,period),[id,period])
  const commentLoader=useCallback(()=>automationService.comments(id),[id])
  const rules=useRequest(ruleLoader,live&&Boolean(id)),stats=useRequest(statsLoader,live&&Boolean(id)),comments=useRequest(commentLoader,live&&Boolean(id))
  const [draft,saveDraft]=useSetting('automationRules',ruleDefault)
  const [workflow,saveWorkflow]=useSetting('workflow',workflowDefault),[step,setStep]=useState(availableSteps[0])
  const toast=useToast(s=>s.show)
  function move(index,direction){const next=[...workflow];const position=index+direction;if(position<0||position>=next.length)return;[next[position],next[index]]=[next[index],next[position]];saveWorkflow(next)}
  async function save(values){if(live)await automationService.save(id,values);else saveDraft(values);toast(live?'Qoidalar saqlandi':'Demo qoidalari saqlandi')}
  return <><Heading title="Instagram avtomatizatsiyasi" description="Kommentariyalar, Direct javoblari va kalit so‘zlar." actions={<><AccountSelect state={accounts}/><Link className="button secondary" to="/app/integrations"><Instagram size={17}/> Instagram akkauntlari</Link></>}/>
  {accounts.error&&<ErrorBox error={accounts.error} retry={accounts.retry}/>}
  <p className="notice">{!id?'Instagram ulanmagan. Demo qoidalari Instagram’da ishga tushmaydi.':`@${accounts.account.username} ulangan. AI javoblari AI bilimlar bazasidagi sozlamalarga amal qiladi.`}</p>
  {id&&<div className="toolbar"><select aria-label="Instagram statistikasi davri" value={period} onChange={e=>setPeriod(e.target.value)}><option value="day">Kunlik</option><option value="week">Haftalik</option><option value="month">Oylik</option></select></div>}
  {stats.loading?<Skeleton/>:stats.error?<ErrorBox error={stats.error} retry={stats.retry}/>:<div className="metric-grid">{[['Javob berilgan izohlar',stats.data?.repliedComments,MessageCircle],['Kiruvchi Direct',stats.data?.inboundMessages,Send],['Claude tokenlari',stats.data?.usage?stats.data.usage.inputTokens+stats.data.usage.outputTokens:undefined,Sparkles],['Xatoliklar',stats.data?.failedJobs,CircleAlert]].map(([label,value,icon])=><Metric key={label} label={label} value={value??'—'} icon={icon}/>)}</div>}
  {stats.data?.usage&&<p className="notice">Claude xarajati: USD {(stats.data.usage.costMicroUsd/1000000).toFixed(6)} · Natijasi noma’lum rezerv: USD {(stats.data.usage.unresolvedMicroUsd/1000000).toFixed(6)}</p>}
  <div className="split-grid"><Card title="Avtomatik javob qoidalari">{rules.loading?<Skeleton/>:rules.error?<ErrorBox error={rules.error} retry={rules.retry}/>:live&&!id?<Empty text="Instagram akkauntini ulang."/>:<RuleForm key={id??'demo'} initial={{...ruleDefault,...(live?rules.data:draft)}} onSave={save} isLive={live}/>}</Card>
  <Card title="Workflow konstruktori" subtitle="Qadamlar yuqoridan pastga ulanadi. Konstruktordagi loyiha Instagram’da bajarilmaydi."><div className="workflow">{workflow.map((item,i)=><div className="workflow-step" key={item.id}><Zap size={17}/><strong>{item.title}</strong><IconButton icon={ArrowUp} label="Yuqoriga ko‘chirish" disabled={!i} onClick={()=>move(i,-1)}/><IconButton icon={ArrowDown} label="Pastga ko‘chirish" disabled={i===workflow.length-1} onClick={()=>move(i,1)}/><IconButton icon={Trash2} label="Blokni o‘chirish" onClick={()=>saveWorkflow(workflow.filter(node=>node.id!==item.id))}/></div>)}</div><div className="toolbar"><select aria-label="Yangi blok" value={step} onChange={e=>setStep(e.target.value)}>{availableSteps.map(s=><option key={s}>{s}</option>)}</select><Button icon={Plus} onClick={()=>saveWorkflow([...workflow,{id:crypto.randomUUID(),title:step}])}>Blok qo‘shish</Button></div></Card></div>
  <Card title="Kommentariya tarixi">{comments.loading?<Skeleton/>:comments.error?<ErrorBox error={comments.error} retry={comments.retry}/>:comments.data?.length?<div className="table-scroll"><table><thead><tr><th>Mijoz</th><th>Kommentariya</th><th>Sana</th><th>Holat</th></tr></thead><tbody>{comments.data.map(c=><tr key={c._id}><td>{c.sender}</td><td>{c.text}</td><td>{date(c.createdAt)}</td><td><Badge tone={c.repliedAt?'green':'amber'}>{c.privateRepliedAt?'Kommentariya va Direct':c.repliedAt?'Javob berilgan':c.handoff?'Operator zarur':'Kutilmoqda'}</Badge></td></tr>)}</tbody></table></div>:<Empty text="Kommentariya tarixi mavjud emas."/>}</Card></>
}
