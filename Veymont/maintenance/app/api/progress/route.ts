import {schoolDB} from '@/lib/school/database';
import {fail, InputError, json, limit, response, user} from '@/lib/school/http';
import {maxSyncBytes, readProgress, saveProgress} from '@/lib/school/progress-sync';

export const dynamic = 'force-dynamic';

export async function GET(req:Request) {
  try {
    const origin = req.headers.get('origin');
    if (origin && origin !== new URL(req.url).origin) throw new InputError('Open Veymont to view your progress.',403);
    const {userId,username} = await user();
    const snapshot = await readProgress(await schoolDB(),userId);
    return response({userId,username,...snapshot});
  } catch (error) { return fail(error); }
}
export async function POST(req:Request) {
  try {
    const body = await json(req,maxSyncBytes);
    const {userId,username} = await user();
    const db = await schoolDB();
    await limit(db,'study-sync:'+userId,180,60000);
    const {snapshot,status} = await saveProgress(db,userId,body);
    return response({userId,username,...snapshot},status);
  } catch (error) { return fail(error); }
}
