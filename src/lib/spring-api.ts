import type { ContentItem, DevPulsePreferences } from './devpulse';

export const apiOrigin = (import.meta.env['VITE_API_BASE_URL'] as string | undefined)?.replace(/\/$/, '') ?? '';
export class ApiFailure extends Error { constructor(public status:number,message:string){super(message);} }
let csrf:string | undefined;
export async function api<T>(path:string,method='GET',body?:unknown):Promise<T> {
  if(!apiOrigin)throw new ApiFailure(503,'No API address is configured.');
  if(method!=='GET'&&!csrf){const response=await fetch(`${apiOrigin}/api/v1/auth/csrf`,{credentials:'include'});if(!response.ok)throw new ApiFailure(response.status,'Unable to establish a secure request.');csrf=(await response.json() as {token:string}).token;}
  let response:Response;
  try {response=await fetch(`${apiOrigin}/api/v1${path}`,{method,credentials:'include',headers:{'Content-Type':'application/json',...(csrf?{'X-XSRF-TOKEN':csrf}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});}
  catch {throw new ApiFailure(503,'Cannot reach the DevPulse service. Please try again.');}
  if(!response.ok){const error=await response.json().catch(()=>({message:'The request could not be completed.'})) as {message?:string};if(response.status===403)csrf=undefined;throw new ApiFailure(response.status,error.message??'The request could not be completed.');}
  if(response.status===204||(response.headers.get('content-length')==='0'))return undefined as T;
  const text=await response.text();return text?JSON.parse(text) as T:undefined as T;
}
export interface Account {id:string;email:string;roles:string[]}
export interface FeedPage {items:ContentItem[];page:number;size:number;total:number}
export interface WeeklyDigest {id:string;isRead:boolean;weekStart:string;items:ContentItem[]}
export const springApi = {
  me:()=>api<Account>('/users/me'),
  preferences:()=>api<DevPulsePreferences>('/preferences'),
  putPreferences:(value:DevPulsePreferences)=>api<DevPulsePreferences>('/preferences','PUT',value),
  login:(email:string,password:string)=>api<Account>('/auth/login','POST',{email,password}),
  register:(email:string,password:string)=>api<Account>('/auth/register','POST',{email,password}),
  logout:()=>api<void>('/auth/logout','POST'),
  detail:(id:string)=>api<ContentItem>(`/content/${id}`),
  save:(id:string,saved:boolean)=>api<void>(`/content/${id}/save`,saved?'DELETE':'POST'),
  viewed:(id:string)=>api<void>(`/content/${id}/view`,'POST'),
};