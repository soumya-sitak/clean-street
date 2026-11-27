import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Search, Trash2, Eye, RotateCcw, Loader2 } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { changeStatusThunk, deleteComplaintThunk } from '../store/complaintsSlice';
import { STATUSES, timeAgo } from '../lib/utils';

export default function ManageComplaints() {
  const items = useSelector((s) => s.complaints.items);
  const users = useSelector((s) => s.auth.users);
  const admin = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const [q, setQ] = useState(''); const [st, setSt] = useState('');
  const [busy, setBusy] = useState(null);
  const cleaners = users.filter((u) => u.role === 'cleaner');
  const list = useMemo(() => items.filter((c) => (!st || c.status === st) && (!q || `${c.id} ${c.title} ${c.address}`.toLowerCase().includes(q.toLowerCase()))), [items, q, st]);

  const doStatus = async (c, status, extra = {}) => {
    setBusy(c.id + status);
    const fd = new FormData();
    fd.append('status', status);
    fd.append('note', `Status set to ${status} by admin`);
    if (extra.cleanerId) fd.append('cleanerId', extra.cleanerId);
    await dispatch(changeStatusThunk({ id: c.id, formData: fd }));
    setBusy(null);
  };

  const assign = (c, cleanerId) => { if (cleanerId) doStatus(c, 'Assigned', { cleanerId }); };
  const remove = async (c) => {
    if (window.confirm(`Delete ${c.id}? This cannot be undone.`)) {
      setBusy(c.id + 'del');
      await dispatch(deleteComplaintThunk(c.id));
      setBusy(null);
    }
  };

  return (
    <Page>
      <PageHeader title="Manage complaints" subtitle="Assign cleaners, change status, reopen disputed work." />
      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-4 grid gap-3 sm:grid-cols-[2fr_1fr]">
          <label className="relative"><Search className="absolute left-3 top-3 text-asphalt/40" size={18} /><input className="input !pl-10" placeholder="Search ID, title or area" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select className="input" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </div>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-asphalt/5 font-semibold"><tr>{['Complaint', 'Status', 'Cleaner', 'Votes', 'Actions'].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody>
              {list.map((c) => {
                const yes = c.verifications.filter((v) => v.vote).length; const no = c.verifications.length - yes;
                return (
                  <tr key={c.id} className="border-t border-asphalt/5 align-middle">
                    <td className="p-3"><p className="font-semibold">{c.title}</p><p className="text-xs text-asphalt/55">{c.id} · {c.address} · {timeAgo(c.createdAt)}</p></td>
                    <td className="p-3">
                      <select className="rounded-lg border border-asphalt/15 bg-white px-2 py-1" value={c.status} onChange={(e) => doStatus(c, e.target.value)}>
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="p-3">
                      <select className="rounded-lg border border-asphalt/15 bg-white px-2 py-1" value={c.cleanerId || ''} onChange={(e) => assign(c, e.target.value)}>
                        <option value="" disabled>Unassigned</option>
                        {cleaners.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                      </select>
                    </td>
                    <td className="p-3">{c.status === 'Resolved' ? <span><span className="text-emerald-700">{yes} clean</span> / <span className="text-red-600">{no} not</span></span> : '–'}</td>
                    <td className="p-3"><div className="flex gap-1.5">
                      <Link to={`/complaint/${c.id}`} className="btn-ghost !p-2" aria-label="View"><Eye size={16} /></Link>
                      {c.status === 'Resolved' && <button className="btn-ghost !p-2" aria-label="Reopen" title="Reopen" onClick={() => doStatus(c, 'Pending')} disabled={busy === c.id + 'Pending'}>{busy === c.id + 'Pending' ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}</button>}
                      <button className="btn-ghost !p-2 text-red-600" aria-label="Delete" onClick={() => remove(c)} disabled={busy === c.id + 'del'}>{busy === c.id + 'del' ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}</button>
                    </div></td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan={5} className="p-10 text-center text-asphalt/60">No complaints match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </Page>
  );
}
