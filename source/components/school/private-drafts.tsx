'use client';
import {createContext,useContext,useEffect,useState,useSyncExternalStore,type ReactNode} from 'react';
import {createDraftStore,draftPrefix,type DraftStore} from '@/lib/school/draft-store';
const Context=createContext<DraftStore|null>(null);
export function PrivateDrafts({accountId,username,children}:{accountId:string|null;username:string|null;children:ReactNode}){
 const [store]=useState(()=>createDraftStore(accountId,()=>typeof window==='undefined'?null:window.sessionStorage));
 useEffect(()=>{const changed=(event:StorageEvent)=>{if(event.key!=='veymont.account-change'||!event.newValue)return;try{const next=JSON.parse(event.newValue);if(next.username!==username){store.clear();clearPrivateRecovery(false);window.location.reload();}}catch{}};window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed);},[store,username]);
 return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrivateDraft(){
 const store=useContext(Context);if(!store)throw new Error('Private draft provider is required');
 const recovery=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getServerSnapshot);
 const pending=useSyncExternalStore(store.subscribe,store.isPending,()=>false);
 return {store,recovery,pending};
}
export function broadcastAccountChange(username:string|null){try{localStorage.setItem('veymont.account-change',JSON.stringify({username,nonce:crypto.randomUUID()}));}catch{/* Account-isolated server checks remain in force. */}}
export function clearPrivateRecovery(broadcast=true){
 try{for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith(draftPrefix))sessionStorage.removeItem(key);}}catch{/* Sign-out must still complete when browser storage is unavailable. */}
 if(broadcast)broadcastAccountChange(null);
}
