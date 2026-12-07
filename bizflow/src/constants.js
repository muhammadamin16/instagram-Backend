import { LayoutDashboard, Inbox, ShoppingBag, UsersRound, Package, Boxes, ChartNoAxesCombined, Zap, Sparkles, WandSparkles, Plug, Users, Bell, CreditCard, Settings, CircleHelp, BookOpen } from 'lucide-react'
export const navigation = [
  ['workspace', [['dashboard',LayoutDashboard],['inbox',Inbox],['orders',ShoppingBag],['customers',UsersRound],['products',Package],['inventory',Boxes],['analytics',ChartNoAxesCombined]]],
  ['automation', [['automations',Zap],['assistant',Sparkles],['content',WandSparkles],['integrations',Plug]]],
  ['management', [['team',Users],['notifications',Bell],['billing',CreditCard],['settings',Settings],['help',CircleHelp]]]
]
export const knowledgeRoute=['knowledge',BookOpen]
