import { Link, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Camera, ClipboardList, Hourglass, CheckCircle2, Inbox } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import ComplaintCard from '../components/ComplaintCard';

export default function CitizenDashboard() {
  const user = useSelector((s) => s.auth.user);
  const items = useSelector((s) => s.complaints.items);
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  const cleaner = user.role === 'cleaner';
  const mine = cleaner ? items.filter((c) => c.cleanerId === user.id) : items.filter((c) => c.reporterId === user.id);
  const open = cleaner ? items.filter((c) => c.status === 'Pending') : [];
  const stats = [
    [ClipboardList, cleaner ? 'My tasks' : 'My reports', mine.length],
    [Hourglass, 'In progress', mine.filter((c) => c.status !== 'Resolved').length],
    [CheckCircle2, 'Resolved', mine.filter((c) => c.status === 'Resolved').length],
  ];
  const Grid = ({ list, empty }) => list.length
    ? <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>
    : <div className="card p-10 text-center text-asphalt/60"><Inbox className="mx-auto mb-2" size={36} />{empty}</div>;
  return (
    <Page>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle={cleaner ? 'Pick up open requests and mark them done with a photo.' : 'Everything you reported, in one place.'}>
        {!cleaner && <Link to="/report" className="btn-lane"><Camera size={18} /> Report an issue</Link>}
      </PageHeader>
      <div className="mx-auto max-w-6xl space-y-10 px-5 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map(([Icon, l, n]) => (
            <div key={l} data-reveal className="card flex items-center gap-4 p-5"><span className="grid h-12 w-12 place-items-center rounded-xl bg-sign/10 text-sign"><Icon /></span><div><p className="font-display text-3xl font-extrabold">{n}</p><p className="text-sm text-asphalt/60">{l}</p></div></div>
          ))}
        </div>
        {cleaner && <section><h2 className="mb-4 text-2xl font-extrabold">Open requests near you</h2><Grid list={open} empty="No open requests right now." /></section>}
        <section><h2 className="mb-4 text-2xl font-extrabold">{cleaner ? 'My assigned tasks' : 'My complaints'}</h2><Grid list={mine} empty={cleaner ? 'Accept an open request to see it here.' : 'You have not reported anything yet. Spot a dirty place and report it.'} /></section>
      </div>
    </Page>
  );
}
