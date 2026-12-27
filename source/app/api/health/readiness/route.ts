import {schoolDB} from '@/lib/school/database';
import {applyConfiguredOwnerGrant} from '@/lib/school/staff-security';
export const dynamic='force-dynamic';
export async function GET(){try{const db=await schoolDB();await applyConfiguredOwnerGrant(db);await db.prepare('SELECT active FROM school_staff_factors LIMIT 1').first();return Response.json({application:'veymont',database:'available',accountSecuritySchema:'available'},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({application:'veymont',database:'unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}}
