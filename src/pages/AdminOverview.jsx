import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Inbox, Hourglass, Wrench, CheckCircle2, Star } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import { gsap } from '../lib/gsap';
import { CATEGORIES, STATUSES, avg, timeAgo } from '../lib/utils';

const COLORS = { Pending: '#f59e0b', Assigned: '#0ea5e9', 'In Progress': '#8b5cf6', Resolved: '#10b981' };

export default function AdminOverview() {
  const items = useSelector((s) => s.complaints.items);
  const users = useSelector((s) => s.auth.users);
  const r = useRef();
  const count = (st) => items.filter((c) => c.status === st).length;
  const allRatings = items.flatMap((c) => c.ratings);
  const byCat = CATEGORIES.map((c) => [c, items.filter((i) => i.category === c).length]).filter(([, n]) => n);
  const max = Math.max(1, ...byCat.map(([, n]) => n));
  let acc = 0;
  const donut = items.length ? STATUSES.map((s) => { const a = acc, b = acc + (count(s) / items.length) * 100; acc = b; return `${COLORS[s]} ${a}% ${b}%`; }).join(',') : '#e5e7eb 0 100%';
  const cleaners = users.filter((u) => u.role === 'cleaner').map((u) => {
    const done = items.filter((c) => c.cleanerId === u.id && c.status === 'Resolved');
    return { ...u, done: done.length, rating: avg(done.flatMap((c) => c.ratings)) };
  }).sort((a, b) => b.done - a.done);
  const cards = [[Inbox, 'Total', items.length], [Hourglass, 'Pending', count('Pending')], [Wrench, 'Active', count('Assigned') + count('In Progress')], [CheckCircle2, 'Resolved', count('Resolved')], [Star, 'Avg rating', allRatings.length ? avg(allRatings).toFixed(1) : '–']];

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.bar', { scaleX: 0, transformOrigin: 'left', duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.3 });
      gsap.from('.donut', { rotate: -120, scale: 0.7, opacity: 0, duration: 1, ease: 'back.out(1.4)' });
    }, r);
    return () => ctx.revert();
  }, []);

  return (
    <Page>
      <PageHeader title="Admin overview" subtitle="How the city is doing right now."><Link to="/admin/complaints" className="btn-lane">Manage complaints</Link></PageHeader>
      <div ref={r} className="mx-auto max-w-6xl space-y-8 px-5 py-10">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {cards.map(([Icon, l, n]) => <div key={l} className="card p-5"><Icon className="text-sign" size={22} /><p className="mt-2 font-display text-3xl font-extrabold">{n}</p><p className="text-sm text-asphalt/60">{l}</p></div>)}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="mb-4 text-xl font-bold">Issues by category</h2>
            <div className="space-y-3">{byCat.map(([c, n]) => (
              <div key={c}><div className="flex justify-between text-sm"><span>{c}</span><span className="font-semibold">{n}</span></div>
                <div className="mt-1 h-3 rounded-full bg-asphalt/5"><div className="bar h-full rounded-full bg-sign" style={{ width: `${(n / max) * 100}%` }} /></div></div>
            ))}</div>
          </div>
          <div className="card p-6">
            <h2 className="mb-4 text-xl font-bold">Status split</h2>
            <div className="flex items-center gap-8">
              <div className="donut h-40 w-40 shrink-0 rounded-full" style={{ background: `conic-gradient(${donut})`, mask: 'radial-gradient(circle 46px, transparent 98%, #000 100%)', WebkitMask: 'radial-gradient(circle 46px, transparent 98%, #000 100%)' }} />
              <ul className="space-y-2 text-sm">{STATUSES.map((s) => <li key={s} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: COLORS[s] }} />{s}: <b>{count(s)}</b></li>)}</ul>
            </div>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card p-6"><h2 className="mb-4 text-xl font-bold">Cleaners</h2>
            {cleaners.length ? cleaners.map((c) => <div key={c.id} className="flex items-center justify-between border-b border-asphalt/5 py-2 last:border-0"><span className="font-semibold">{c.name}</span><span className="text-sm text-asphalt/60">{c.done} done · {c.rating ? c.rating.toFixed(1) + ' ★' : 'no ratings'}</span></div>) : <p className="text-asphalt/60">No cleaners registered yet.</p>}
          </div>
          <div className="card p-6"><h2 className="mb-4 text-xl font-bold">Latest complaints</h2>
            {items.slice(0, 5).map((c) => <Link to={`/complaint/${c.id}`} key={c.id} className="flex items-center justify-between gap-3 border-b border-asphalt/5 py-2 last:border-0 hover:text-sign"><span className="line-clamp-1 font-semibold">{c.title}</span><span className="flex shrink-0 items-center gap-2"><span className="text-xs text-asphalt/50">{timeAgo(c.createdAt)}</span><StatusBadge s={c.status} /></span></Link>)}
          </div>
        </div>
      </div>
    </Page>
  );
}
