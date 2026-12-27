import { schoolDB } from '@/lib/school/database';
import { requireReviewer } from '@/lib/school/review-access';
import { loungeRooms } from '@/lib/school/community';
import { safeText } from '@/lib/school/audit';
import { InputError, response, string, identifier, fail, user, json } from '@/lib/school/http';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const u = await user(), db = await schoolDB();
    await requireReviewer(db, u.userId);
    const params = new URL(req.url).searchParams;
    const status = params.get('status') || 'all', room = params.get('room') || 'all';
    const offset = Number(params.get('offset') || '0');
    if (!['all', 'queued', 'approved', 'rejected', 'removed'].includes(status)) throw new InputError('Choose a post status.');
    if (room !== 'all' && !loungeRooms.some(r => r.id === room)) throw new InputError('Choose a lounge room.');
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 1000000) throw new InputError('Choose a valid page.');
    const clauses: string[] = [], bindings: unknown[] = [];
    if (status !== 'all') { clauses.push('m.status=?'); bindings.push(status); }
    if (room !== 'all') { clauses.push('m.room=?'); bindings.push(room); }
    const rows = await db.prepare(`SELECT m.id,m.author,m.body,m.room,m.status,m.created_at,m.review_note,m.user_id FROM school_lounge_messages m ${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''} ORDER BY m.created_at DESC,m.id DESC LIMIT 31 OFFSET ?`)
      .bind(...bindings, offset).all<{ user_id: string; [key: string]: unknown }>();
    return response({ posts: rows.results.slice(0, 30).map(({ user_id, ...post }) => ({ ...post, isOwner: user_id === u.userId })), hasMore: rows.results.length > 30 });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    const data = await json(req), u = await user(), db = await schoolDB();
    await requireReviewer(db, u.userId);
    const id = identifier(data.id);
    if (!['remove', 'return-to-review'].includes(String(data.action))) throw new InputError('Choose a lounge administration action.');
    const note = safeText(string(data.reason, 15, 1500, 'Reason'));
    const post = await db.prepare('SELECT status FROM school_lounge_messages WHERE id=?').bind(id).first<{ status: string }>();
    if (!post) throw new InputError('This post was not found.', 404);
    const removing = data.action === 'remove';
    if (removing ? !['queued', 'approved', 'rejected'].includes(post.status) : post.status !== 'removed') {
      throw new InputError('This post has changed. Refresh the list before acting.', 409);
    }
    const status = removing ? 'removed' : 'queued';
    const result = await db.prepare('UPDATE school_lounge_messages SET status=?,reviewer_id=?,review_note=? WHERE id=? AND status=?')
      .bind(status, u.userId, note, id, post.status).run();
    if (!result.meta.changes) throw new InputError('Another reviewer changed this post. Refresh the list.', 409);
    return response({ saved: true, status });
  } catch (e) { return fail(e); }
}
