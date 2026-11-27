import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MapPin, User, UserCheck, ThumbsUp, ThumbsDown, Camera, Play, CheckCircle2, AlertTriangle, ListTodo, Loader2 } from 'lucide-react';
import Page from '../components/Page';
import StatusBadge from '../components/StatusBadge';
import StarRating from '../components/StarRating';
import Timeline from '../components/Timeline';
import { changeStatusThunk, fetchComplaint, rateThunk, verifyThunk } from '../store/complaintsSlice';
import { avg, mapSrc, timeAgo } from '../lib/utils';
import { API } from '../lib/api';

export default function ComplaintDetails() {
  const { id } = useParams();
  const c = useSelector((s) => s.complaints.items.find((i) => i.id === id));
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const fileRef = useRef();
  const [afterFile, setAfterFile] = useState(null);
  const [afterPreview, setAfterPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { dispatch(fetchComplaint(id)); }, [id, dispatch]);

  if (!c) return <div className="py-32 text-center"><h1 className="text-3xl font-extrabold">Loading…</h1></div>;

  const isCleaner = user?.role === 'cleaner';
  const mine = isCleaner && c.cleanerId === user.id;
  const yes = c.verifications.filter((v) => v.vote).length;
  const no = c.verifications.length - yes;
  const myVote = c.verifications.find((v) => v.userId === user?.id);
  const myRate = c.ratings.find((r) => r.userId === user?.id);
  const disputed = no >= 2 && no > yes;

  const pickAfter = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setAfterFile(f);
    setAfterPreview(URL.createObjectURL(f));
  };

  const go = async (status, note, extra = {}) => {
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('status', status);
      if (note) fd.append('note', note);
      if (extra.cleanerId) fd.append('cleanerId', extra.cleanerId);
      if (afterFile && status === 'Resolved') fd.append('afterImage', afterFile);
      await dispatch(changeStatusThunk({ id: c.id, formData: fd })).unwrap();
      setAfterFile(null); setAfterPreview(null);
    } catch (e) {
      setErr(e || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page className="mx-auto max-w-6xl px-5 py-10">
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3"><StatusBadge s={c.status} /><span className="text-sm text-asphalt/60">{c.id} · {c.category} · {timeAgo(c.createdAt)}</span></div>
          <h1 className="text-4xl font-extrabold">{c.title}</h1>
          <div className={`grid gap-4 ${c.afterImage ? 'sm:grid-cols-2' : ''}`}>
            <figure>{c.image ? <img src={`${API}${c.image}`} alt="Before" className="h-64 w-full rounded-2xl object-cover" /> : <div className="grid h-64 place-items-center rounded-2xl bg-sign/10 text-sign/50">No photo</div>}<figcaption className="mt-1 text-sm text-asphalt/60">Before</figcaption></figure>
            {c.afterImage && <figure><img src={`${API}${c.afterImage}`} alt="After" className="h-64 w-full rounded-2xl object-cover" /><figcaption className="mt-1 text-sm text-asphalt/60">After, uploaded by {c.cleanerName}</figcaption></figure>}
          </div>
          <p className="text-lg text-asphalt/80">{c.description}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-asphalt/70">
            <span className="flex items-center gap-1.5"><MapPin size={16} /> {c.address}</span>
            <span className="flex items-center gap-1.5"><User size={16} /> Reported by {c.reporterName}</span>
            {c.cleanerName && <span className="flex items-center gap-1.5"><UserCheck size={16} /> Cleaner: {c.cleanerName}</span>}
          </div>
          <iframe title="Map" src={mapSrc(c.lat, c.lng)} className="h-64 w-full rounded-2xl border border-asphalt/10" />
        </div>

        <aside className="space-y-6">
          {/* Cleaner actions */}
          {isCleaner && (
            <div className="card space-y-3 p-5">
              <h2 className="text-xl font-bold">Cleaner actions</h2>
              {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
              {c.status === 'Pending' && <button className="btn-primary w-full" disabled={busy} onClick={() => go('Assigned', `Accepted by ${user.name}`)}>{busy ? <Loader2 className="animate-spin" size={18} /> : <ListTodo size={18} />} Accept this task</button>}
              {mine && c.status === 'Assigned' && <button className="btn-primary w-full" disabled={busy} onClick={() => go('In Progress', 'Cleaner started work')}>{busy ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} />} Start work</button>}
              {mine && c.status === 'In Progress' && (
                <>
                  <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={pickAfter} />
                  {afterPreview ? <img src={afterPreview} alt="After" className="h-40 w-full rounded-xl object-cover" /> : null}
                  <button className="btn-ghost w-full" onClick={() => fileRef.current.click()}><Camera size={18} /> {afterPreview ? 'Change after-photo' : 'Add after-photo'}</button>
                  <button disabled={!afterFile || busy} className="btn-lane w-full" onClick={() => go('Resolved', 'Work marked done')}>{busy ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle2 size={18} />} Work done</button>
                </>
              )}
              {!['Pending'].includes(c.status) && !mine && <p className="text-sm text-asphalt/60">This task belongs to another cleaner.</p>}
              {mine && c.status === 'Resolved' && <p className="text-sm text-emerald-700">Done. Citizens can now rate and verify your work.</p>}
            </div>
          )}

          {/* Community verification */}
          {c.status === 'Resolved' && (
            <div className="card space-y-4 p-5">
              <h2 className="text-xl font-bold">Is it really clean?</h2>
              <div className="flex items-center gap-3"><StarRating value={avg(c.ratings)} /><span className="text-sm text-asphalt/60">{c.ratings.length ? `${avg(c.ratings).toFixed(1)} from ${c.ratings.length}` : 'No ratings yet'}</span></div>
              <div className="flex gap-4 text-sm font-semibold"><span className="text-emerald-700">{yes} say clean</span><span className="text-red-600">{no} say not clean</span></div>
              {disputed && <p className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> Most people say this is not clean. An admin can reopen it.</p>}
              {!user ? <Link to="/auth" state={{ from: `/complaint/${c.id}` }} className="btn-primary w-full">Log in to rate and verify</Link>
                : user.role === 'citizen' || user.role === 'admin' ? (
                  <>
                    <div><p className="mb-1 text-sm font-semibold">Your rating</p><StarRating value={myRate?.stars} onChange={(stars) => dispatch(rateThunk({ id: c.id, userId: user.id, stars }))} /></div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => dispatch(verifyThunk({ id: c.id, userId: user.id, vote: true }))} className={`btn border ${myVote?.vote === true ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-asphalt/15'}`}><ThumbsUp size={18} /> Clean</button>
                      <button onClick={() => dispatch(verifyThunk({ id: c.id, userId: user.id, vote: false }))} className={`btn border ${myVote?.vote === false ? 'border-red-600 bg-red-50 text-red-700' : 'border-asphalt/15'}`}><ThumbsDown size={18} /> Not clean</button>
                    </div>
                  </>
                ) : <p className="text-sm text-asphalt/60">Citizens rate and verify cleaner work.</p>}
            </div>
          )}
          {user?.role === 'admin' && <Link to="/admin/complaints" className="btn-ghost w-full">Manage in admin panel</Link>}
          <div className="card p-5"><h2 className="mb-4 text-xl font-bold">Progress</h2><Timeline history={c.history} /></div>
        </aside>
      </div>
    </Page>
  );
}
