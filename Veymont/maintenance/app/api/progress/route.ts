import {schoolDB} from '@/lib/school/database';
import {fail, InputError, json, limit, response, user} from '@/lib/school/http';
import {maxSyncBytes, readProgress, saveProgress} from '@/lib/school/progress-sync';

export const dynamic = 'force-dynamic';

// This opt-in flag never authenticates the caller. The cookie supplies the
// owner, and the header must match that owner before returning any positions.
function visible(snapshot:Awaited<ReturnType<typeof readProgress>>,include:boolean, diplomas:boolean) {
  if (!snapshot.data) return snapshot;
  const data={...snapshot.data};
  if(!include) delete data.resume;
  if(!diplomas) delete data.diplomas;
  return {...snapshot,data};
}

export async function GET(req:Request) {
  try {
    const origin = req.headers.get('origin');
    if (origin && origin !== new URL(req.url).origin) throw new InputError('Open Veymont to view your progress.',403);
    const {userId,username} = await user();
    const snapshot = await readProgress(await schoolDB(),userId);
    return response({userId,username,...visible(snapshot,req.headers.get('X-Veymont-Positions')===userId,req.headers.get('X-Veymont-Diplomas')===userId)});
  } catch (error) { return fail(error); }
}
export async function POST(req:Request) {
  try {
    const body = await json(req,maxSyncBytes);
    const {userId,username} = await user();
    const include=req.headers.get('X-Veymont-Positions')===userId;
    const diplomas=req.headers.get('X-Veymont-Diplomas')===userId;
    if(!diplomas && body.data && typeof body.data==='object' && 'diplomas' in body.data) {
      throw new InputError('Enable diploma sync for this account first.',403);
    }
    if(!include && body.data && typeof body.data==='object' && 'resume' in body.data) {
      throw new InputError('Enable position sync for this account first.',403);
    }
    const db = await schoolDB();
    await limit(db,'study-sync:'+userId,180,60000);
    const {snapshot,status} = await saveProgress(db,userId,body);
    return response({userId,username,...visible(snapshot,include,diplomas)},status);
  } catch (error) { return fail(error); }
}
