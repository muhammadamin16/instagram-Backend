import { cloneElement, isValidElement, useEffect, useId, useRef, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Activity, ArrowDownRight, ArrowUpRight, Check, ChevronDown, CircleAlert, Command, Inbox, X } from 'lucide-react'
import { useLanguage, useToast } from '../store'
import { initials } from './lib'
import { copy } from '../i18n'
export function Logo({small=false}){return <span className="brand"><span className="logo-mark"><Activity size={21} strokeWidth={2.7}/></span>{!small&&<span>Biz<span>Flow</span></span>}</span>}
export function Avatar({name,variant=0}){return <span className={'avatar avatar-'+(variant%5)} aria-hidden="true">{initials(name)}</span>}
export function Button({children,kind='secondary',icon:Icon,className='',...props}){const {t}=useTranslation();return <button className={'button '+kind+' '+className} {...props}>{Icon&&<Icon size={16}/>} {copy(t,children)}</button>}
export function IconButton({label,icon:Icon,...props}){return <button type="button" className="icon-button" aria-label={label} title={label} {...props}><Icon size={19}/></button>}
export function Badge({children,tone='neutral'}){return <span className={'badge '+tone}><i/>{children}</span>}
export function statusTone(status){return ({'Yangi':'blue','Tasdiqlangan':'purple','Tayyorlanmoqda':'amber','Yetkazilmoqda':'amber','Yakunlangan':'green','Bekor qilingan':'red','Faol':'green','Arxiv':'neutral','VIP':'purple'})[status]??'neutral'}
export function Card({title,subtitle,action,children,className=''}){const {t}=useTranslation();return <section className={'card '+className}>{(title||action)&&<div className="card-header"><div>{title&&<h2>{copy(t,title)}</h2>}{subtitle&&<p>{copy(t,subtitle)}</p>}</div>{action}</div>}{children}</section>}
export function Heading({title,description,actions,kicker}){const {t}=useTranslation();return <div className="page-heading"><div>{kicker&&<span className="eyebrow">{kicker}</span>}<h1>{copy(t,title)}</h1>{description&&<p>{copy(t,description)}</p>}</div>{actions&&<div className="heading-actions">{actions}</div>}</div>}
export function Metric({label,value,delta,icon:Icon,tone='purple',detail}){const Trend=delta?.startsWith('−')?ArrowDownRight:ArrowUpRight;return <div className="metric card"><div className="metric-head"><span className={'metric-icon '+tone}><Icon size={19}/></span>{delta&&<span className={'delta '+(delta.startsWith('−')?'down':'')}><Trend size={13}/>{delta}</span>}</div><p>{label}</p><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>}
export function Empty({text,action}){const {t}=useTranslation();return <div className="empty"><Inbox size={24}/><p>{text??t('empty')}</p>{action}</div>}
export function Skeleton(){return <div className="skeleton" aria-busy="true"><div/><div/><div/></div>}
export function ErrorBox({error,retry}){return <div role="alert" className="error-box"><CircleAlert size={18}/>{error?.message??error}{retry&&<Button onClick={retry}>Qayta urinish</Button>}</div>}
export function Modal({title,onClose,children}){const ref=useRef();const id=useRef(crypto.randomUUID()).current;const {t}=useTranslation();useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[]);return <dialog ref={ref} className="modal" aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===ref.current)onClose()}}><div className="modal-inner"><div className="modal-head"><h2 id={id}>{title}</h2><IconButton label={t('close')} icon={X} onClick={onClose}/></div>{children}</div></dialog>}
export function Confirm({title,onCancel,onConfirm}){const {t}=useTranslation();return <Modal title={title} onClose={onCancel}><p>Bu amalni tasdiqlaysizmi?</p><div className="form-actions"><Button onClick={onCancel}>{t('cancel')}</Button><Button kind="danger" onClick={onConfirm}>Tasdiqlash</Button></div></Modal>}
export function Field({label,error,children,...props}){
  const {t}=useTranslation()
  const fieldId=useId()
  const errorId=fieldId+'-error'
  const accessibility={'aria-labelledby':fieldId,'aria-invalid':Boolean(error),'aria-describedby':error?errorId:undefined}
  const control=isValidElement(children)&&['input','select','textarea'].includes(children.type)?cloneElement(children,accessibility):children
  return <div className="field"><label><span id={fieldId}>{copy(t,label)}</span>{control??<input {...props} {...accessibility}/>}</label>{error&&<small id={errorId} role="alert">{error}</small>}</div>
}
export function Language(){const language=useLanguage(s=>s.language);const select=useLanguage(s=>s.select);return <label className="language"><span className="sr-only">Language</span><select value={language} onChange={e=>select(e.target.value)}><option value="uz">UZ</option><option value="ru">RU</option><option value="en">EN</option></select><ChevronDown size={13}/></label>}
export function Toast(){const item=useToast(s=>s.item);const clear=useToast(s=>s.clear);useEffect(()=>{if(!item)return;const timer=setTimeout(clear,4200);return()=>clearTimeout(timer)},[item,clear]);return item&&<div className={'toast '+item.type} role="status">{item.type==='error'?<CircleAlert size={17}/>:<Check size={17}/>} {item.text}<IconButton label="Yopish" icon={X} onClick={clear}/></div>}
export function SearchKey(){return <kbd><Command size={12}/> K</kbd>}
export function useRequest(loader,enabled=true){
  const [state,set]=useState({data:null,error:null,loading:enabled})
  const [revision,reload]=useState(0)
  useEffect(()=>{
    if(!enabled)return
    let active=true
    set({data:null,error:null,loading:true})
    Promise.resolve().then(loader).then(data=>{if(active)set({data,error:null,loading:false})},error=>{if(active)set({data:null,error,loading:false})})
    return()=>{active=false}
  },[loader,enabled,revision])
  return {...state,retry:useCallback(()=>reload(n=>n+1),[])}
}
