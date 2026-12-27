'use client';
import { useState, type FormEvent } from 'react';
import { request } from './remote';

export function LoungeRemoval({ id, removed = false, onChanged }: { id: string; removed?: boolean; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      await request('/api/review/lounge', { action: removed ? 'return-to-review' : 'remove', id, reason });
      setOpen(false); setReason('');
      setMessage(removed ? 'Returned to the review queue.' : 'Post removed from the lounge.');
      try { await onChanged(); } catch { setMessage('The change was saved. Refresh the list to see it.'); }
    } catch (e) { setMessage((e as Error).message); }
    finally { setBusy(false); }
  }
  return <div className="lounge-admin-action">
    {!open && <button className="text-button" onClick={() => { setMessage(''); setOpen(true); }}>{removed ? 'Return to review' : 'Remove post'}</button>}
    {open && <form className="paper-form lounge-removal-form" onSubmit={submit}>
      <h3>{removed ? 'Return this post to review?' : 'Remove this post?'}</h3>
      <p>{removed ? 'The post will stay private until it is approved through the lounge review queue.' : 'It will disappear from the lounge. The post stays in the administration record.'}</p>
      <label>Reason<textarea value={reason} onChange={e => setReason(e.target.value)} minLength={15} maxLength={1500} required rows={3} autoFocus /></label>
      <div className="form-actions"><button className="school-button outline" disabled={busy}>{busy ? 'Saving…' : removed ? 'Return to review' : 'Remove post'}</button><button className="text-button" type="button" disabled={busy} onClick={() => setOpen(false)}>Cancel</button></div>
    </form>}
    {message && <p className="school-notice" role="status">{message}</p>}
  </div>;
}
