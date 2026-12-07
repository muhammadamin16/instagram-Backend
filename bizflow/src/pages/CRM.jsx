import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowDownToLine, ArrowLeft, Boxes, Copy, Grid2X2, List, Package, Pencil, Plus, Printer, Search, Trash2, Truck } from 'lucide-react'
import { Avatar, Badge, Button, Card, Confirm, Empty, ErrorBox, Field, Heading, Metric, Modal, Skeleton, statusTone, useRequest } from '../components/UI'
import { csv, date, money, number, total } from '../components/lib'
import { useCollection, useToast } from '../store'
import { channels, statuses } from '../mocks/data'
import { integrationService, live, productService } from '../services/api'
import { OrderTable } from './Dashboard'

const customerStatuses=['Yangi','Doimiy','VIP','Potensial','Faol emas']
const payments=['Naqd','Karta','Click','Payme','Bank o‘tkazmasi']
const string=(min=0)=>z.string().trim().min(min,'Maydonni to‘ldiring')
const positive=z.coerce.number().min(0,'Manfiy qiymat kiritmang')
const productSchema=z.object({name:string(1),description:string(),category:string(1),sku:string(1),cost:positive,price:positive,discount:positive,stock:positive.int(),minimum:positive.int(),colors:string(),sizes:string(),variants:string(),status:z.enum(['Faol','Arxiv'])}).refine(p=>p.discount<=p.price,{path:['discount'],message:'Chegirma narxdan oshmasin'})
const customerSchema=z.object({name:string(2),phone:string(7),email:z.union([z.email('Emailni tekshiring'),z.literal('')]),instagram:string(),telegram:string(),status:z.enum(customerStatuses),tags:string(),notes:string()})
const defaults={name:'',description:'',category:'',sku:'',cost:0,price:0,discount:0,stock:0,minimum:0,colors:'',sizes:'',variants:'',status:'Faol',images:[]}
const personDefault={name:'',phone:'',email:'',instagram:'',telegram:'',status:'Yangi',tags:[],notes:''}
const inactive=<Empty text="Bu modul uchun jonli biznes API hali mavjud emas."/>
function SearchField({value,onChange,placeholder='Qidirish…'}){return <label className="filter-search"><Search size={16}/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/></label>}
function ProductForm({product,onClose,onSave,limited=false}){
  const [images,setImages]=useState(product.images??[])
  const [error,setError]=useState(null)
  const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(productSchema),defaultValues:product})
  const fields=limited?[['name','Nomi'],['description','Tavsif'],['price','Sotish narxi']]:[['name','Nomi'],['category','Kategoriya'],['sku','SKU'],['cost','Sotib olish narxi'],['price','Sotish narxi'],['discount','Chegirma'],['stock','Ombordagi soni'],['minimum','Minimal qoldiq'],['colors','Ranglar'],['sizes','O‘lchamlar'],['variants','Variantlar'],['description','Tavsifi']]
  async function upload(event){
    const files=[...event.target.files].filter(file=>['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)&&file.size<=300000)
    if(files.length!==event.target.files.length){setError('Har bir rasm 300 KB gacha bo‘lishi kerak.');return}
    const encoded=await Promise.all(files.slice(0,3).map(file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)}))).catch(()=>null)
    if(encoded)setImages(encoded);else setError('Rasmlarni o‘qib bo‘lmadi.')
  }
  async function save(values){try{setError(null);await onSave({...values,images,id:product.id??crypto.randomUUID()});onClose()}catch(reason){setError(reason)}}
  return <Modal title={product.id?'Mahsulotni tahrirlash':'Mahsulot qo‘shish'} onClose={onClose}><form onSubmit={handleSubmit(save)} noValidate>{error&&<ErrorBox error={error}/>}<div className="form-grid">{fields.map(([name,label])=><Field key={name} label={label} error={errors[name]?.message} type={['cost','price','discount','stock','minimum'].includes(name)?'number':'text'} {...register(name)}/>)}</div><Field label="Status"><select {...register('status')}><option>Faol</option><option>Arxiv</option></select></Field>{!limited&&<Field label="Rasmlar (3 tagacha)" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" onChange={upload}/>}<div className="form-actions"><Button type="button" onClick={onClose}>Bekor qilish</Button><Button kind="primary" disabled={isSubmitting}>Saqlash</Button></div></form></Modal>
}
function parseCsv(source){
  const rows=[];let row=[],value='',quoted=false
  const text=source.replace(/^\uFEFF/,'')
  for(let i=0;i<text.length;i++){
    const character=text[i]
    if(character==='"'){if(quoted&&text[i+1]==='"'){value+='"';i++}else quoted=!quoted}
    else if(character===','&&!quoted){row.push(value);value=''}
    else if(character==='\n'&&!quoted){row.push(value.replace(/\r$/,''));rows.push(row);row=[];value=''}
    else value+=character
  }
  if(quoted)throw new Error('CSV qo‘shtirnoqlari yopilmagan')
  if(value||row.length)rows.push([...row,value.replace(/\r$/,'')])
  return rows
}
export function Products(){
  const [items,mutate]=useCollection('products')
  const [search]=useSearchParams()
  const [mode,setMode]=useState('table'),[query,setQuery]=useState(search.get('q')??''),[filter,setFilter]=useState(''),[sort,setSort]=useState('name'),[edit,setEdit]=useState(null),[remove,setRemove]=useState(null),[failure,setFailure]=useState(null)
  const [account,setAccount]=useState('')
  const accounts=useRequest(integrationService.list,live)
  const connected=accounts.data?.filter(item=>item.connected)??[]
  const id=account||connected[0]?._id
  const loader=useCallback(()=>productService.list(id),[id])
  const catalog=useRequest(loader,live&&Boolean(id))
  const toast=useToast(s=>s.show)
  const source=live?(catalog.data??[]).map(p=>({...defaults,...p,id:p._id,sku:'—',category:'—',status:p.active?'Faol':'Arxiv'})):items
  const entries=source.filter(p=>(!filter||p.status===filter)&&[p.name,p.sku,p.category].some(x=>x.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>sort==='price'?a.price-b.price:sort==='stock'?a.stock-b.stock:a.name.localeCompare(b.name))
  async function save(item){
    if(live){
      const payload={name:item.name,description:item.description,price:item.price,currency:'UZS',active:item.status==='Faol'}
      await (edit.id?productService.update(id,item.id,payload):productService.create(id,payload));catalog.retry()
    }else mutate(current=>current.some(p=>p.id===item.id)?current.map(p=>p.id===item.id?item:p):[...current,item])
    toast('Mahsulot saqlandi')
  }
  async function deleteItem(){try{if(live){await productService.remove(id,remove.id);catalog.retry()}else mutate(current=>current.filter(p=>p.id!==remove.id));setRemove(null);toast('Mahsulot o‘chirildi')}catch(reason){setFailure(reason);setRemove(null)}}
  const productRows=[['Nomi','SKU','Kategoriya','Narxi','Qoldiq'],...entries.map(p=>[p.name,p.sku,p.category,p.price,p.stock])]
  async function importFile(event){
    const file=event.target.files?.[0]
    if(!file)return
    try{
      if(file.size>500000)throw new Error('CSV hajmi 500 KB dan oshmasin')
      const [header,...rows]=parseCsv(await file.text())
      if(header?.join(',')!=='Nomi,SKU,Kategoriya,Narxi,Qoldiq')throw new Error('CSV sarlavhasini Eksport namunasiga moslang')
      const result=rows.filter(row=>row.some(Boolean)).map(([name,sku,category,price,stock])=>({...productSchema.parse({...defaults,name,sku,category,price,stock}),id:crypto.randomUUID(),images:[]}))
      mutate(current=>[...current,...result]);toast(result.length+' mahsulot import qilindi')
    }catch(reason){setFailure(reason)}finally{event.target.value=''}
  }
  return <><Heading title="Mahsulotlar" description="Katalog, narxlar va mahsulot holatini boshqaring." actions={<><Button icon={ArrowDownToLine} onClick={()=>csv('bizflow-mahsulotlar.csv',productRows)}>CSV eksport</Button>{!live&&<label className="button secondary">CSV import<input className="sr-only" type="file" accept=".csv,text/csv" onChange={importFile}/></label>}<Button icon={Plus} kind="primary" disabled={live&&!id} onClick={()=>setEdit({...defaults,sku:live?'—':'' ,category:live?'—':''})}>Mahsulot qo‘shish</Button></>}/>
  {accounts.error&&<ErrorBox error={accounts.error} retry={accounts.retry}/>}
  {failure&&<ErrorBox error={failure}/>}
  {live&&connected.length>0&&<Field label="Instagram akkaunti"><select value={id} onChange={e=>setAccount(e.target.value)}>{connected.map(a=><option key={a._id} value={a._id}>@{a.username}</option>)}</select></Field>}
  <div className="toolbar"><SearchField value={query} onChange={setQuery}/><select aria-label="Mahsulot statusi" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Barcha statuslar</option><option>Faol</option><option>Arxiv</option></select><select aria-label="Saralash" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Nomi</option><option value="price">Narxi</option>{!live&&<option value="stock">Qoldiq</option>}</select><div className="segments"><Button icon={List} className={mode==='table'?'selected':''} onClick={()=>setMode('table')}>Jadval</Button><Button icon={Grid2X2} className={mode==='grid'?'selected':''} onClick={()=>setMode('grid')}>Kartalar</Button></div></div>
  {accounts.loading||catalog.loading?<Skeleton/>:catalog.error?<ErrorBox error={catalog.error} retry={catalog.retry}/>:!entries.length?<Empty text={live&&!id?'Instagram akkauntini ulang.':'Mahsulot topilmadi.'}/>:mode==='grid'?<div className="feature-grid">{entries.map(p=><Card key={p.id} title={p.name} subtitle={p.category}><div className="product-image">{p.images?.[0]?<img src={p.images[0]} alt={p.name} loading="lazy"/>:<Package size={34}/>}</div><p><strong>{money(p.price-p.discount)}</strong></p><p>{!live&&`Qoldiq: ${p.stock} · Sotilgan: ${p.sold??0}`}</p><Badge tone={statusTone(p.status)}>{p.status}</Badge><div className="form-actions"><Button icon={Pencil} onClick={()=>setEdit(p)}>Tahrirlash</Button><Button icon={Trash2} onClick={()=>setRemove(p)}>O‘chirish</Button></div></Card>)}</div>:<Card><div className="table-scroll"><table><thead><tr>{['Nomi','SKU','Kategoriya','Narxi',...(!live?['Qoldiq','Sotilgan']:[]),'Status','Amallar'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{entries.map(p=><tr key={p.id}><td className="strong">{p.name}</td><td>{p.sku}</td><td>{p.category}</td><td>{money(p.price-p.discount)}</td>{!live&&<><td>{p.stock}</td><td>{p.sold??0}</td></>}<td><Badge tone={statusTone(p.status)}>{p.status}</Badge></td><td><div className="row-actions"><Button icon={Pencil} aria-label="Tahrirlash" onClick={()=>setEdit(p)}/>{!live&&<Button icon={Copy} aria-label="Nusxalash" onClick={()=>setEdit({...p,id:undefined,name:p.name+' (nusxa)',sku:p.sku+'-COPY'})}/>}<Button icon={Trash2} aria-label="O‘chirish" onClick={()=>setRemove(p)}/></div></td></tr>)}</tbody></table></div></Card>}
  {edit&&<ProductForm product={edit} limited={live} onSave={save} onClose={()=>setEdit(null)}/>}
  {remove&&<Confirm title={remove.name+' mahsulotini o‘chirish'} onCancel={()=>setRemove(null)} onConfirm={deleteItem}/>}</>
}
export function Orders(){
  const [orders]=useCollection('orders'),[customers]=useCollection('customers'),[products]=useCollection('products')
  const [mode,setMode]=useState('table'),[query,setQuery]=useState(''),[filter,setFilter]=useState('')
  const matches=orders.filter(o=>(!filter||o.status===filter)&&[o.id,customers.find(c=>c.id===o.customer)?.name??''].some(x=>x.toLowerCase().includes(query.toLowerCase())))
  return <><Heading title="Buyurtmalar" description="Buyurtmalarni qabul qilishdan yetkazishgacha kuzating." actions={!live&&<Link className="button primary" to="/app/orders/new"><Plus size={17}/> Yangi buyurtma</Link>}/>{live?inactive:<><div className="toolbar"><SearchField value={query} onChange={setQuery}/><select aria-label="Buyurtma statusi" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Barcha statuslar</option>{statuses.map(x=><option key={x}>{x}</option>)}</select><div className="segments"><Button icon={List} className={mode==='table'?'selected':''} onClick={()=>setMode('table')}>Jadval</Button><Button icon={Grid2X2} className={mode==='kanban'?'selected':''} onClick={()=>setMode('kanban')}>Kanban</Button></div></div>{mode==='table'?<Card><OrderTable orders={matches} customers={customers} products={products} expanded/></Card>:<div className="kanban">{statuses.filter(s=>!filter||s===filter).map(s=><Card key={s} title={s} subtitle={matches.filter(o=>o.status===s).length+' buyurtma'}>{matches.filter(o=>o.status===s).map(o=><Link className="kanban-item" key={o.id} to={'/app/orders/'+o.id}><strong>#{o.id}</strong><span>{customers.find(c=>c.id===o.customer)?.name}</span><b>{money(total(o))}</b></Link>)}</Card>)}</div>}</>}</>
}
const orderSchema=z.object({customer:string(1),channel:z.enum(channels),payment:z.enum(payments),discount:positive,shipping:positive,address:string(3),note:string(),assignee:string()})
export function OrderEdit({editing=false}){
  const params=useParams(),[search]=useSearchParams(),navigate=useNavigate()
  const [orders,change]=useCollection('orders'),[customers,changeCustomers]=useCollection('customers'),[products]=useCollection('products')
  const current=editing?orders.find(o=>o.id===params.id):null
  const [lines,setLines]=useState(current?.lines??[]),[chosen,setChosen]=useState(''),[newName,setNewName]=useState(''),[newPhone,setNewPhone]=useState(''),[error,setError]=useState(null)
  const toast=useToast(s=>s.show)
  const {register,handleSubmit,setValue,watch,formState:{errors}}=useForm({resolver:zodResolver(orderSchema),defaultValues:current??{customer:search.get('customer')??'',channel:'Instagram',payment:'Naqd',discount:0,shipping:0,address:'',note:'',assignee:''}})
  const amount=total({lines,shipping:watch('shipping'),discount:watch('discount')})
  function addLine(){
    const product=products.find(p=>p.id===chosen)
    if(!product)return
    setLines(lines.some(line=>line.product===chosen)?lines.map(line=>line.product===chosen?{...line,qty:line.qty+1}:line):[...lines,{product:chosen,qty:1,price:product.price-product.discount}]);setChosen('')
  }
  function save(values){
    if(!lines.length){setError('Kamida bitta mahsulot tanlang.');return}
    if(values.customer==='new'&&(!newName.trim()||newPhone.trim().length<7)){setError('Yangi mijoz ismi va telefonini kiriting.');return}
    if(values.customer==='new'){const id=crypto.randomUUID();changeCustomers(list=>[...list,{...personDefault,id,name:newName.trim(),phone:newPhone.trim()}]);values.customer=id}
    const now=new Date().toISOString(),id=current?.id??String(Math.max(1000,...orders.map(o=>Number(o.id)||0))+1)
    const order={...(current??{id,date:now,status:'Yangi',paid:false,history:[{status:'Yangi',date:now}]}),...values,lines}
    change(list=>current?list.map(item=>item.id===id?order:item):[order,...list])
    toast('Buyurtma saqlandi');navigate('/app/orders/'+id)
  }
  if(live)return <><Heading title="Buyurtma"/>{inactive}</>
  if(editing&&!current)return <Empty text="Buyurtma topilmadi."/>
  return <><Heading title={editing?'Buyurtmani tahrirlash':'Yangi buyurtma'} actions={<Link className="button secondary" to="/app/orders"><ArrowLeft size={16}/> Buyurtmalar</Link>}/><Card className="form-card"><form onSubmit={handleSubmit(save)} noValidate>{error&&<ErrorBox error={error}/>}<Field label="Mijoz" error={errors.customer?.message}><select {...register('customer')}><option value="">Tanlang</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}<option value="new">+ Yangi mijoz</option></select></Field>{watch('customer')==='new'&&<div className="form-grid"><Field label="Ism" value={newName} onChange={e=>setNewName(e.target.value)}/><Field label="Telefon" value={newPhone} onChange={e=>setNewPhone(e.target.value)}/></div>}<div className="toolbar"><select aria-label="Mahsulot" value={chosen} onChange={e=>setChosen(e.target.value)}><option value="">Mahsulot tanlang</option>{products.filter(p=>p.status==='Faol').map(p=><option key={p.id} value={p.id}>{p.name} · {money(p.price-p.discount)}</option>)}</select><Button type="button" disabled={!chosen} icon={Plus} onClick={addLine}>Qo‘shish</Button></div><ul className="item-list">{lines.map(l=><li key={l.product}><span>{products.find(p=>p.id===l.product)?.name??'—'}<small>{money(l.price)}</small></span><input className="count-input" min="1" type="number" aria-label="Mahsulot soni" value={l.qty} onChange={e=>setLines(lines.map(item=>item.product===l.product?{...item,qty:Math.max(1,Math.trunc(Number(e.target.value)||1))}:item))}/><Button type="button" icon={Trash2} aria-label="Qatorni o‘chirish" onClick={()=>setLines(lines.filter(x=>x.product!==l.product))}/></li>)}</ul><div className="form-grid"><Field label="Savdo kanali"><select {...register('channel')}>{channels.map(x=><option key={x}>{x}</option>)}</select></Field><Field label="To‘lov turi"><select {...register('payment')}>{payments.map(x=><option key={x}>{x}</option>)}</select></Field>{[['discount','Chegirma',true],['shipping','Yetkazib berish narxi',true],['address','Manzil'],['assignee','Mas’ul xodim'],['note','Izoh']].map(([name,label,numeric])=><Field key={name} label={label} error={errors[name]?.message} type={numeric?'number':'text'} {...register(name)}/>)}</div><div className="order-total"><strong>Jami {money(amount)}</strong><Button kind="primary">Buyurtmani saqlash</Button></div></form></Card></>
}
export function OrderDetail(){
  const {id}=useParams(),[orders,mutate]=useCollection('orders'),[customers]=useCollection('customers'),[products]=useCollection('products')
  const order=orders.find(o=>o.id===id)
  const [cancel,setCancel]=useState(false)
  const toast=useToast(s=>s.show)
  function update(status){mutate(items=>items.map(o=>o.id===id?{...o,status,history:[...o.history,{status,date:new Date().toISOString()}]}:o));toast('Status yangilandi')}
  if(live)return inactive
  if(!order)return <Empty text="Buyurtma topilmadi."/>
  const customer=customers.find(c=>c.id===order.customer)
  return <><Heading title={'Buyurtma #'+id} description={date(order.date)+' · '+order.channel} actions={<><Button icon={Printer} onClick={()=>window.print()}>Chek chiqarish</Button><Link className="button primary" to={'/app/orders/'+id+'/edit'}><Pencil size={15}/> Tahrirlash</Link></>}/><div className="split-grid"><Card title="Buyurtma tarkibi"><ul className="item-list">{order.lines.map(l=><li key={l.product}><Package size={18}/><span>{products.find(p=>p.id===l.product)?.name}</span><b>{l.qty} × {money(l.price)}</b></li>)}</ul><p>Chegirma: {money(order.discount)}</p><p>Yetkazib berish: {money(order.shipping)}</p><h3>{money(total(order))}</h3></Card><Card title="Mijoz va yetkazib berish"><p>{customer?.name}</p><p>{customer?.phone}</p><p>{order.address}</p><p>{order.assignee||'Mas’ul belgilanmagan'}</p><p>{order.note}</p><label className="check"><input type="checkbox" checked={order.paid} onChange={e=>mutate(list=>list.map(o=>o.id===id?{...o,paid:e.target.checked}:o))}/> To‘lov olingan · {order.payment}</label></Card><Card title="Status tarixi"><Field label="Buyurtma statusi"><select value={order.status} onChange={e=>e.target.value==='Bekor qilingan'?setCancel(true):update(e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></Field><ul className="item-list">{order.history.map((h,i)=><li key={i}><Badge tone={statusTone(h.status)}>{h.status}</Badge><span>{date(h.date)}</span></li>)}</ul></Card></div>{cancel&&<Confirm title="Buyurtmani bekor qilish" onCancel={()=>setCancel(false)} onConfirm={()=>{update('Bekor qilingan');setCancel(false)}}/>}</>
}
function CustomerForm({item,onClose,onSave}){
  const {register,handleSubmit,formState:{errors}}=useForm({resolver:zodResolver(customerSchema),defaultValues:{...item,tags:item.tags.join(', ')}})
  return <Modal title={item.id?'Mijozni tahrirlash':'Mijoz qo‘shish'} onClose={onClose}><form onSubmit={handleSubmit(data=>{onSave({...data,id:item.id??crypto.randomUUID(),tags:data.tags.split(',').map(s=>s.trim()).filter(Boolean)});onClose()})} noValidate><div className="form-grid">{[['name','Ism va familiya'],['phone','Telefon'],['email','Email'],['instagram','Instagram username'],['telegram','Telegram username'],['tags','Teglar'],['notes','Ichki izoh']].map(([name,label])=><Field key={name} label={label} error={errors[name]?.message} {...register(name)}/>)}</div><Field label="Kategoriya"><select {...register('status')}>{customerStatuses.map(s=><option key={s}>{s}</option>)}</select></Field><div className="form-actions"><Button kind="primary">Saqlash</Button></div></form></Modal>
}
export function Customers(){
  const [items,mutate]=useCollection('customers'),[orders]=useCollection('orders')
  const [query,setQuery]=useState(''),[filter,setFilter]=useState(''),[edit,setEdit]=useState(null)
  const toast=useToast(s=>s.show)
  const matches=items.filter(c=>(!filter||c.status===filter)&&[c.name,c.phone,c.email].some(s=>s.toLowerCase().includes(query.toLowerCase())))
  function save(item){mutate(list=>[...list,item]);toast('Mijoz qo‘shildi')}
  return <><Heading title="Mijozlar" description="Mijozlar bazasi, profil va xaridlar tarixi." actions={!live&&<Button kind="primary" icon={Plus} onClick={()=>setEdit(personDefault)}>Mijoz qo‘shish</Button>}/>{live?inactive:<><div className="toolbar"><SearchField value={query} onChange={setQuery}/><select aria-label="Mijoz kategoriyasi" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Barcha kategoriyalar</option>{customerStatuses.map(s=><option key={s}>{s}</option>)}</select></div><Card>{matches.length?<div className="table-scroll"><table><thead><tr>{['Mijoz','Telefon','Email','Instagram','Telegram','Buyurtmalar','Jami xaridlar','Oxirgi xarid','Status'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{matches.map((c,i)=>{const list=orders.filter(o=>o.customer===c.id);return <tr key={c.id}><td><Link className="table-person" to={'/app/customers/'+c.id}><Avatar variant={i} name={c.name}/>{c.name}</Link></td><td>{c.phone}</td><td>{c.email}</td><td>{c.instagram}</td><td>{c.telegram}</td><td>{list.length}</td><td>{money(list.reduce((s,o)=>s+total(o),0))}</td><td>{date(list[0]?.date)}</td><td><Badge tone={statusTone(c.status)}>{c.status}</Badge></td></tr>})}</tbody></table></div>:<Empty text="Mijoz topilmadi."/>}</Card>{edit&&<CustomerForm item={edit} onSave={save} onClose={()=>setEdit(null)}/>}</>}</>
}
export function CustomerDetail(){
  const {id}=useParams(),[customers,mutate]=useCollection('customers'),[orders]=useCollection('orders'),[products]=useCollection('products'),[threads]=useCollection('threads')
  const [edit,setEdit]=useState(false)
  const toast=useToast(s=>s.show)
  const c=customers.find(x=>x.id===id)
  if(live)return inactive
  if(!c)return <Empty text="Mijoz topilmadi."/>
  const history=orders.filter(o=>o.customer===c.id)
  return <><Heading title={c.name} description={c.phone+' · '+c.email} actions={<><Button icon={Pencil} onClick={()=>setEdit(true)}>Tahrirlash</Button><Link className="button primary" to={'/app/orders/new?customer='+c.id}><Plus size={16}/> Buyurtma yaratish</Link></>}/><div className="split-grid"><Card title="Mijoz ma’lumotlari"><Badge tone={statusTone(c.status)}>{c.status}</Badge><p>Instagram: {c.instagram||'—'}</p><p>Telegram: {c.telegram||'—'}</p><p>Xaridlar: {money(history.reduce((s,o)=>s+total(o),0))}</p><p>Teglar: {c.tags.join(', ')||'—'}</p><p>Izoh: {c.notes||'—'}</p></Card><Card title="Xabarlar tarixi">{threads.filter(t=>t.customer===id).flatMap(t=>t.messages).map(m=><p key={m.id}>{date(m.date)} · {m.text}</p>)}</Card></div><Card title="Xaridlar tarixi"><OrderTable orders={history} customers={customers} products={products}/></Card>{edit&&<CustomerForm item={c} onClose={()=>setEdit(false)} onSave={data=>{mutate(list=>list.map(item=>item.id===id?data:item));toast('Mijoz saqlandi')}}/>}</>
}
export function Inventory(){
  const [products,update]=useCollection('products'),[log,append]=useCollection('inventoryLog')
  const [product,setProduct]=useState(''),[type,setType]=useState('in'),[qty,setQty]=useState(1)
  const toast=useToast(s=>s.show)
  function submit(e){
    e.preventDefault();const item=products.find(p=>p.id===product),quantity=Number(qty)
    if(!item||!Number.isSafeInteger(quantity)||quantity<1||type==='out'&&quantity>item.stock){toast('Mahsulot va miqdorni tekshiring','error');return}
    update(items=>items.map(p=>p.id===product?{...p,stock:p.stock+(type==='in'?quantity:-quantity)}:p))
    append(items=>[{id:crypto.randomUUID(),product:item.name,type,quantity,date:new Date().toISOString()},...items]);toast('Ombor operatsiyasi saqlandi')
  }
  return <><Heading title="Ombor" description="Qoldiq, kirim va chiqimlarni kuzating."/>{live?inactive:<><div className="metric-grid">{[['Mahsulotlar',products.length,Boxes],['Ombor qiymati',money(products.reduce((s,p)=>s+p.cost*p.stock,0)),Package],['Tugayotgan',products.filter(p=>p.stock>0&&p.stock<=p.minimum).length,Truck],['Tugagan',products.filter(p=>p.stock===0).length,Package]].map(([label,value,icon])=><Metric key={label} label={label} icon={icon} value={value}/>)}</div><div className="split-grid"><Card title="Qoldiqlar"><ul className="item-list">{products.map(p=><li key={p.id}><span>{p.name}<small>Minimum: {p.minimum}</small></span><Badge tone={p.stock<=p.minimum?'amber':'green'}>{number(p.stock)} dona</Badge></li>)}</ul></Card><Card title="Kirim va chiqim"><form onSubmit={submit}><Field label="Mahsulot"><select required value={product} onChange={e=>setProduct(e.target.value)}><option value="">Tanlang</option>{products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></Field><Field label="Operatsiya"><select value={type} onChange={e=>setType(e.target.value)}><option value="in">Kirim</option><option value="out">Chiqim</option></select></Field><Field label="Miqdor" type="number" min="1" required value={qty} onChange={e=>setQty(e.target.value)}/><Button kind="primary">Saqlash</Button></form></Card></div><Card title="Ombor operatsiyalari tarixi">{log.length?<ul className="item-list">{log.map(x=><li key={x.id}><span>{x.product}<small>{date(x.date)}</small></span><strong>{x.type==='in'?'+':'−'}{x.quantity}</strong></li>)}</ul>:<Empty/>}</Card></>}</>
}
