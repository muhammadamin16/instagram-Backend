import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import * as seed from '../mocks/data'
export const useAuth = create(set => ({ user:null, token:null, setSession:(user,token=null)=>set({user,token}), logout:()=>set({user:null,token:null}) }))
const initialBusiness = {id:'demo',name:'Moda Studio',category:'Chakana savdo',currency:'UZS', city:'Toshkent',country:'O‘zbekiston',channels:['Instagram','Telegram']}
export const useBusiness = create(persist(set=>({
  businesses:[initialBusiness], active:'demo',
  select:active=>set({active}),
  save:business=>set(s=>({businesses:s.businesses.some(item=>item.id===business.id)?s.businesses.map(item=>item.id===business.id?business:item):[...s.businesses,business],active:business.id}))
}),{name:'bizflow-demo-businesses'}))
export const useWorkspace = create(persist(set=>({
  spaces:{demo:{ orders:seed.orders, products:seed.products, customers:seed.customers, threads:seed.threads, notifications:seed.notifications, team:seed.team }},
  mutate:(space,key,change)=>set(state=>{
    const current=state.spaces[space]??{}
    return {spaces:{...state.spaces,[space]:{...current,[key]:change(current[key]??[])}}}
  }),
  setValue:(space,key,value)=>set(state=>({spaces:{...state.spaces,[space]:{...state.spaces[space],[key]:value}}}))
}),{name:'bizflow-demo-workspaces',storage:createJSONStorage(()=>localStorage)}))
export const useTheme = create(persist(set=>({dark:false,toggle:()=>set(s=>({dark:!s.dark}))}),{name:'bizflow-theme'}))
export const useLanguage = create(persist(set=>({language:'uz',select:language=>set({language})}),{name:'bizflow-language'}))
export const useToast = create(set=>({ item:null, show:(text,type='success')=>set({item:{text,type,id:crypto.randomUUID()}}), clear:()=>set({item:null}) }))
const empty=[]
export function useCollection(key) {
  const active = useBusiness(s=>s.active)
  const entries = useWorkspace(s=>s.spaces[active]?.[key] ?? empty)
  const mutate = useWorkspace(s=>s.mutate)
  return [entries, change=>mutate(active,key,change)]
}
export function useSetting(key, fallback) {
  const active = useBusiness(s=>s.active)
  const value = useWorkspace(s=>s.spaces[active]?.[key] ?? fallback)
  const set = useWorkspace(s=>s.setValue)
  return [value, value=>set(active,key,value)]
}
