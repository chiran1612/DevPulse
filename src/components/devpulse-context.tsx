import { createContext, useContext, useState, type ReactNode } from 'react';
import { toggleSaved } from '@/lib/devpulse';

interface PreviewState {
  topics:string[]; setTopics:(topics:string[])=>void;
  saved:string[]; save:(id:string)=>void;
  history:string[]; viewed:(id:string)=>void;
  search:string; setSearch:(value:string)=>void;
  strict:boolean; setStrict:(value:boolean)=>void;
}
const PreviewContext = createContext<PreviewState | null>(null);
export function DevPulseProvider({children}:{children:ReactNode}) {
  const [topics,setTopics]=useState(['Java','Spring Boot','PostgreSQL','Docker','Generative AI']);
  const [saved,setSaved]=useState<string[]>([]);
  const [history,setHistory]=useState<string[]>([]);
  const [search,setSearch]=useState('');
  const [strict,setStrict]=useState(true);
  return <PreviewContext.Provider value={{topics,setTopics,saved,save:(id)=>setSaved(values=>toggleSaved(values,id)),history,viewed:(id)=>setHistory(values=>[id,...values.filter(value=>value!==id)]),search,setSearch,strict,setStrict}}>{children}</PreviewContext.Provider>;
}
export function useDevPulse() { const state=useContext(PreviewContext); if(!state) throw new Error('DevPulse preview context is missing'); return state; }