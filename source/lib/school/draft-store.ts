export type DeskEntry = {id:string;kind:string;title:string;body:string;target:string;references:string;version:number;created_at:number;updated_at:number};
export type Recovery = {entry:DeskEntry;revision:number};
type StorageLike = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export const draftPrefix = 'veymont.private-draft.v1:';

/** One account's temporary tab copy; the database remains the saved source of truth. */
export function createDraftStore(accountId:string|null, storage:()=>StorageLike|null) {
  const key = draftPrefix + encodeURIComponent(accountId || 'anonymous');
  let loaded=false, value:Recovery|null=null, revision=0, pending=false, storageError=false;
  const listeners = new Set<()=>void>();
  function emit(){for(const listener of listeners)listener();}
  function persist(){try{const s=storage();if(!s){storageError=true;return;}if(value)s.setItem(key,JSON.stringify(value));else s.removeItem(key);storageError=false;}catch{storageError=true;}}
  const getSnapshot=()=>{
    if(!loaded&&accountId){loaded=true;try{const raw=storage()?.getItem(key);if(raw){const parsed=JSON.parse(raw);const e=parsed.entry;if(e&&typeof e.id==='string'&&typeof e.body==='string'&&e.body.length<=60000&&['title','kind','target','references'].every(k=>typeof e[k]==='string')&&Number.isSafeInteger(e.version)&&e.version>=0){value={entry:e,revision:++revision};}}}catch{storageError=true;}}
    return value;
  };
  return {
    accountId,
    getSnapshot, getServerSnapshot:()=>null,
    subscribe(listener:()=>void){listeners.add(listener);return()=>listeners.delete(listener);},
    edit(entry:DeskEntry){if(!accountId)return;getSnapshot();value={entry:{...entry},revision:++revision};persist();emit();},
    clear(){value=null;loaded=true;persist();emit();},
    beginSave(){if(pending)return false;pending=true;emit();return true;},
    endSave(){pending=false;emit();},
    isPending:()=>pending,
    storageFailed:()=>storageError,
    acknowledge(sent:Recovery,version:number){
      if(value?.entry.id!==sent.entry.id)return;
      value=value.revision===sent.revision?null:{entry:{...value.entry,version},revision:++revision};
      persist();emit();
    },
  };
}
export type DraftStore=ReturnType<typeof createDraftStore>;
