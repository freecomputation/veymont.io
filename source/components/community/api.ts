export type CommunityApi = (path: string, method?: string, body?: unknown, signal?: AbortSignal) => Promise<unknown>;
export const communityApi: CommunityApi = async (path, method = "GET", body, signal) => {
  const response = await fetch(path,{method,body:body===undefined?undefined:JSON.stringify(body),headers:body===undefined?undefined:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",signal});
  const data = await response.json(); if(!response.ok) throw new Error(data.message || "This action is unavailable. Try again."); return data;
};
export async function request<T>(api: CommunityApi, path: string, method?: string, body?: unknown, signal?: AbortSignal): Promise<T> { return await api(path,method,body,signal) as T; }
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Please try again.";
