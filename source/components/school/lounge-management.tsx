'use client';
import Link from 'next/link';
import { useState } from 'react';
import { loungeRooms, statusLabel } from '@/lib/school/community';
import { useSchoolRemote } from './remote';
import { LoungeRemoval } from './lounge-removal';

type Post = { id: string; author: string; body: string; room: string; status: string; created_at: number; review_note: string; isOwner: boolean };
export function LoungeManagement() {
  const [status, setStatus] = useState('all'), [room, setRoom] = useState('all');
  return <section aria-labelledby="lounge-administration-title">
    <div className="section-heading"><div><h2 id="lounge-administration-title">Manage lounge posts</h2><p>Remove a pending or shared post, including your own. Removed posts remain here for review.</p></div><Link className="quiet-link" href="/lounge">Open lounge</Link></div>
    <div className="administration-filters">
      <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="all">All posts</option><option value="queued">Awaiting review</option><option value="approved">Shared</option><option value="rejected">Rejected</option><option value="removed">Removed</option></select></label>
      <label>Room<select value={room} onChange={e => setRoom(e.target.value)}><option value="all">All rooms</option>{loungeRooms.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select></label>
    </div>
    <PostList key={`${status}:${room}`} status={status} room={room} />
  </section>;
}
function PostList({ status, room }: { status: string; room: string }) {
  const [offset, setOffset] = useState(0);
  return <PostPage key={offset} status={status} room={room} offset={offset} setOffset={setOffset} />;
}
function PostPage({ status, room, offset, setOffset }: { status: string; room: string; offset: number; setOffset: (offset: number) => void }) {
  const { data, error, loading, reload } = useSchoolRemote<{ posts: Post[]; hasMore: boolean }>(`/api/review/lounge?status=${status}&room=${room}&offset=${offset}`);
  const [refreshError, setRefreshError] = useState('');
  return <>
    <div className="form-actions"><button className="text-button" disabled={loading} onClick={() => { setRefreshError(''); void reload().catch(e => setRefreshError(e.message)); }}>Refresh posts</button><span className="secondary-text">Page {offset / 30 + 1}</span></div>
    {loading && <p role="status">Opening lounge posts…</p>}
    {error && <p className="school-notice" role="alert">{error}</p>}
    {refreshError && <p className="school-notice" role="alert">{refreshError}</p>}
    {data?.posts.length === 0 && <p className="school-empty">No posts match this view.</p>}
    {data?.posts.map(post => <article key={`${post.id}:${post.status}`} className="review-card">
      <div className="entry-meta"><b>{post.author}{post.isOwner ? ' · You' : ''}</b><span>{new Date(post.created_at).toLocaleString('en-US', { timeZone: 'UTC' })} UTC</span></div>
      <p className="message-status">{loungeRooms.find(r => r.id === post.room)?.title} · {statusLabel(post.status)}</p>
      <p className="plain-content">{post.body}</p>
      {post.review_note && <p className="secondary-text">Review note: {post.review_note}</p>}
      {post.status === 'queued' && <p className="secondary-text">Awaiting a decision in the Lounge queue.</p>}
      <LoungeRemoval id={post.id} removed={post.status === 'removed'} onChanged={reload} />
    </article>)}
    <nav className="form-actions" aria-label="Lounge post pages"><button className="school-button outline" disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - 30))}>Previous</button><button className="school-button outline" disabled={!data?.hasMore || loading} onClick={() => setOffset(offset + 30)}>Next</button></nav>
  </>;
}
