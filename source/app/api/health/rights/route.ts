import {researchCountry} from '@/lib/institution/territory';
export const dynamic='force-dynamic';
export async function GET(){const country=await researchCountry();return Response.json({applicationCountryKnown:country!=='XX',embeddedPlaybackEligible:country==='US',metadataSource:'platform-request',rightsUrl:'/standards#rights'},{headers:{'Cache-Control':'no-store'}});}
