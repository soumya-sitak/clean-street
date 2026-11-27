import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search, Check } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import Timeline from '../components/Timeline';
import { STATUSES } from '../lib/utils';

export default function TrackComplaint() {
  const [params, setParams] = useSearchParams();
  const [val, setVal] = useState(params.get('id') || '');
  const [w, setW] = useState(0);
  const { items } = useSelector((s) => s.complaints);
  const user = useSelector((s) => s.auth.user);
  const id = params.get('id');
  const c = id && items.find((i) => i.id.toLowerCase() === id.trim().toLowerCase());
  const idx = c ? STATUSES.indexOf(c.status) : 0;
  useEffect(() => { setW(0); const t = setTimeout(() => setW((idx / (STATUSES.length - 1)) * 100), 150); return () => clearTimeout(t); }, [id, idx]);
  const mine = user ? items.filter((i) => i.reporterId === user.id).slice(0, 5) : [];

  return (
    <Page>
      <PageHeader title="Track a complaint" subtitle="Enter the complaint ID you received after reporting.">
        <form onSubmit={(e) => { e.preventDefault(); setParams(val ? { id: val.trim() } : {}); }} className="flex max-w-md gap-2">
          <input className="input !border-0 text-asphalt" placeholder="e.g. CS-1001" value={val} onChange={(e) => setVal(e.target.value)} />
          <button className="btn-lane"><Search size={18} /> Track</button>
        </form>
      </PageHeader>
      <div className="mx-auto max-w-3xl px-5 py-10">
        {id && !c && <p className="card p-6 text-center">No complaint found with ID “{id}”. Check the ID and try again.</p>}
        {c && (
          <div className="space-y-8">
            <div className="card p-6">
              <Link to={`/complaint/${c.id}`} className="font-display text-2xl font-bold hover:text-sign">{c.title}</Link>
              <p className="text-sm text-asphalt/60">{c.id} · {c.address}</p>
              <div className="relative mt-8 mb-2">
                <div className="absolute left-4 right-4 top-4 h-1 rounded bg-asphalt/10"><div className="h-full rounded bg-sign transition-all duration-1000 ease-out" style={{ width: `${w}%` }} /></div>
                <div className="relative flex justify-between">
                  {STATUSES.map((s, i) => (
                    <div key={s} className="flex w-20 flex-col items-center text-center">
                      <span className={`grid h-9 w-9 place-items-center rounded-full border-2 transition-colors duration-700 ${i <= idx ? 'border-sign bg-sign text-white' : 'border-asphalt/20 bg-white'}`}>{i <= idx && <Check size={18} />}</span>
                      <span className={`mt-2 text-xs font-semibold ${i <= idx ? 'text-sign' : 'text-asphalt/50'}`}>{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="card p-6"><h2 className="mb-4 text-xl font-bold">History</h2><Timeline history={c.history} /></div>
          </div>
        )}
        {!id && mine.length > 0 && (
          <div><p className="mb-3 font-semibold">Your recent complaints</p><div className="flex flex-wrap gap-2">{mine.map((m) => <button key={m.id} onClick={() => { setVal(m.id); setParams({ id: m.id }); }} className="btn-ghost !py-1.5 text-sm">{m.id}</button>)}</div></div>
        )}
      </div>
    </Page>
  );
}
