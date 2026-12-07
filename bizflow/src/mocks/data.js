export const customers = [
  { id:'c1', name:'Madina Karimova', phone:'+998 90 123 45 67', email:'madina@example.com', instagram:'madina.k', telegram:'madinak', status:'VIP', tags:['VIP'], notes:'' },
  { id:'c2', name:'Aziz Rahimov', phone:'+998 91 234 56 78', email:'aziz@example.com', instagram:'aziz.r', telegram:'azizr', status:'Doimiy', tags:[], notes:'' },
  { id:'c3', name:'Sevara Tursunova', phone:'+998 93 123 45 67', email:'sevara@example.com', instagram:'sevara.t', telegram:'sevarat', status:'Yangi', tags:[], notes:'' },
  { id:'c4', name:'Javohir Aliyev', phone:'+998 94 224 11 77', email:'javohir@example.com', instagram:'javohir.a', telegram:'javohira', status:'Doimiy', tags:[], notes:'' },
  { id:'c5', name:'Nilufar Saidova', phone:'+998 99 445 10 10', email:'nilufar@example.com', instagram:'nilufar.s', telegram:'nilufars', status:'Potensial', tags:[], notes:'' }
]
export const products = [
  { id:'p1', name:'Classic Hoodie', sku:'BF-001', category:'Kiyim', price:249000, cost:140000, discount:0, stock:48, minimum:8, sold:124, status:'Faol', description:'Paxtali klassik hudi', images:[], colors:'Qora, oq', sizes:'S, M, L', variants:'S / qora' },
  { id:'p2', name:'Urban Sneakers', sku:'BF-002', category:'Poyabzal', price:389000, cost:220000, discount:15000, stock:4, minimum:8, sold:98, status:'Faol', description:'Kundalik krossovka', images:[], colors:'Oq', sizes:'39, 40, 41', variants:'40 / oq' },
  { id:'p3', name:'Daily Tote Bag', sku:'BF-003', category:'Aksessuar', price:129000, cost:65000, discount:0, stock:24, minimum:10, sold:81, status:'Faol', description:'Kundalik mato sumka', images:[], colors:'Bej', sizes:'Universal', variants:'Bej' },
  { id:'p4', name:'Studio Cap', sku:'BF-004', category:'Aksessuar', price:99000, cost:44000, discount:0, stock:0, minimum:5, sold:53, status:'Faol', description:'Sozlanadigan kepka', images:[], colors:'Qora', sizes:'Universal', variants:'Qora' }
]
export const statuses = ['Yangi','Tasdiqlangan','Tayyorlanmoqda','Yetkazilmoqda','Yakunlangan','Bekor qilingan']
export const channels = ['Instagram','Telegram','WhatsApp','Website','Offline']
export const roles = ['Owner','Admin','Manager','Sales Operator','Employee','Viewer']
const iso = (day = 0, hour = 0) => new Date(Date.now() - (day * 24 + hour) * 3600000).toISOString()
export const orders = [
  ['1048','c1','p1',2,'Instagram','Yakunlangan'],
  ['1047','c2','p2',1,'Telegram','Yetkazilmoqda'],
  ['1046','c3','p3',2,'WhatsApp','Yangi'],
  ['1045','c4','p1',1,'Instagram','Tasdiqlangan'],
  ['1044','c5','p4',3,'Website','Bekor qilingan'],
  ...Array.from({length:44}, (_,i)=>[String(1043-i),customers[i%5].id,products[i%4].id,1+(i%3),channels[i%5],statuses[i%7===0?3:4]])
].map(([id,customer,product,qty,channel,status],i)=>({id,customer,lines:[{product,qty,price:products.find(p=>p.id===product).price}],channel,status,date:iso(Math.floor(i/3),i%3),payment:i%2?'Click':'Karta',paid:status==='Yakunlangan',assignee:'Dilshod',address:'Toshkent',shipping:0,discount:0,note:'',history:[{status,date:iso(Math.floor(i/3),i%3)}]}))
export const threads = customers.slice(0,4).map((c,i)=>({ id:'t'+i,customer:c.id, channel:channels[i%3], paused:i===2, unread:i===0?2:i===2?1:0, assignee:'', messages:[
  {id:'m'+i,text:['Salom! Classic Hoodie hali bormi?','Buyurtmamni qayerdan kuzatsam bo‘ladi?','Sizlarda yetkazib berish bormi?','Rahmat, buyurtma yetib keldi!'][i],date:iso(0,i),direction:'inbound'},
  ...(i===1?[{id:'reply',text:'Salom, buyurtmangiz yetkazilmoqda.',date:iso(),direction:'outbound',operator:true,status:'sent'}]:[])
] }))
export const notifications = [
  {id:'n1', title:'Yangi buyurtma', text:'#1048 · Madina Karimova', kind:'Orders', read:false, date:iso()},
  {id:'n2', title:'Mahsulot qoldig‘i kamaydi', text:'Urban Sneakers · 4 dona', kind:'Inventory', read:false, date:iso(0,2)},
  {id:'n3', title:'Yangi Direct xabar', text:'Sevara Tursunova · Instagram', kind:'Inbox', read:true, date:iso(1)}
]
export const team = [{id:'team1',name:'Dilshod Karimov',email:'dilshod@example.com',role:'Owner',phone:'+998 90 111 22 33',status:'Faol',date:iso()}, {id:'team2',name:'Madina Aliyeva',email:'team@example.com',role:'Sales Operator',phone:'',status:'Faol',date:iso(1)}]
export const activity = [
  { title:'Buyurtma #1048 yakunlandi', detail:'Madina Karimova · Instagram', time:'12 daqiqa avval', kind:'order' },
  { title:'Yangi mijoz qo‘shildi', detail:'Sevara Tursunova', time:'48 daqiqa avval', kind:'customer' },
  { title:'Omborda kam qoldi', detail:'Urban Sneakers · 4 dona', time:'2 soat avval', kind:'stock' }
]
export const chartDemo = [8.2,8.8,7.4,10.4,9.4,10.6,9.8,12.3,10.7,13.4,12.0,14.5,13.0,15.7,14.6,17.7,15.8,18.1,17,20.1,18.5,21.7,20.4,23.7,22.8,25.8,24.2,28.6,26.3,29.4]
