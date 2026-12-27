import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
export type Result<T=Record<string,unknown>>={results:T[];meta:{changes:number}};
export type Statement={bind:(...values:unknown[])=>Statement;all:<T=Record<string,unknown>>()=>Promise<Result<T>>;first:<T=Record<string,unknown>>()=>Promise<T|null>;run:()=>Promise<Result>};
export type SchoolDB={prepare:(sql:string)=>Statement;batch:(statements:Statement[])=>Promise<Result[]>};
export async function schoolDB():Promise<SchoolDB>{
  const {env}=await getCloudflareContext({async:true});
  const db=(env as unknown as {SCHOOL_DB?:SchoolDB}).SCHOOL_DB;
  if(!db)throw new Error("School records are temporarily unavailable.");
  return db;
}
