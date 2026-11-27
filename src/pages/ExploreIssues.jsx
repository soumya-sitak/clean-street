import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Search, SearchX } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import ComplaintCard from '../components/ComplaintCard';
import { CATEGORIES, STATUSES } from '../lib/utils';

export default function ExploreIssues() {
  const items = useSelector((s) => s.complaints.items);
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [st, setSt] = useState(''); const [sort, setSort] = useState('new');
  const list = useMemo(() => {
    const t = q.toLowerCase();
    const r = items.filter((c) => (!cat || c.category === cat) && (!st || c.status === st) && (!t || `${c.title} ${c.address} ${c.id}`.toLowerCase().includes(t)));
    return [...r].sort((a, b) => sort === 'new' ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.createdAt) - new Date(b.createdAt));
  }, [items, q, cat, st, sort]);
  return (
    <Page>
      <PageHeader title="Explore issues" subtitle="See what is reported around you and how fast it gets fixed." />
      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <label className="relative"><Search className="absolute left-3 top-3 text-asphalt/40" size={18} /><input className="input !pl-10" placeholder="Search title, area or ID" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{STATUSES.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option></select>
        </div>
        <p className="mt-4 text-sm text-asphalt/60">{list.length} issue{list.length !== 1 && 's'}</p>
        {list.length ? (
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <ComplaintCard key={c.id} c={c} />)}</div>
        ) : (
          <div className="py-20 text-center text-asphalt/60"><SearchX className="mx-auto mb-2" size={40} />No issues match. Clear a filter to see more.</div>
        )}
      </div>
    </Page>
  );
}
