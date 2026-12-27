export function localPreviewAllowed(env:Record<string,string|undefined>,host:string|null){
  if(env.NODE_ENV!=="development"||env.AUTH_ENABLED==="true"||env.VEYMONT_ENV!=="development")return false;
  try{const url=new URL(env.NEXT_PUBLIC_SITE_URL||"");return ["localhost","127.0.0.1","[::1]"].includes(url.hostname)&&url.protocol==="http:"&&host===url.host;}catch{return false;}
}
