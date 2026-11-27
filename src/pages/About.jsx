import { useState } from 'react';
import { Target, Eye, Heart, ChevronDown } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';

const faqs = [
  ['Who can report an issue?', 'Anyone with a free citizen account. You need a photo and your location.'],
  ['Who cleans the problem?', 'Registered cleaners see open requests, accept one and upload an after-photo when finished.'],
  ['How is the work verified?', 'Other citizens look at the before and after photos, rate the work and vote whether the place is really clean.'],
  ['What if the work is not done properly?', 'If people vote that it is not clean, an admin can reopen the complaint and assign it again.'],
];

export default function About() {
  const [open, setOpen] = useState(0);
  return (
    <Page>
      <PageHeader title="Clean streets are a shared job" subtitle="Cleen Street gives citizens, cleaners and city admins one place to report, fix and confirm." />
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-16 md:grid-cols-3">
        {[[Target, 'Our mission', 'Cut the time between spotting dirt and cleaning it from weeks to hours.'], [Eye, 'Our promise', 'Every job ends with proof. No photo, no closed complaint.'], [Heart, 'Our belief', 'Neighbours who care are the best quality check a city has.']].map(([Icon, t, d]) => (
          <div key={t} data-reveal className="card p-6"><Icon className="text-sign" size={28} /><h3 className="mt-4 text-xl font-bold">{t}</h3><p className="mt-1 text-asphalt/65">{d}</p></div>
        ))}
      </section>
      <section className="mx-auto max-w-3xl px-5 pb-20">
        <h2 data-reveal className="mb-6 text-3xl font-extrabold">Questions people ask</h2>
        <div className="space-y-3">
          {faqs.map(([q, a], i) => (
            <div key={q} className="card overflow-hidden">
              <button className="flex w-full items-center justify-between p-4 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)}>
                {q}<ChevronDown className={`transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              <div className={`grid transition-all duration-300 ${open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><p className="overflow-hidden px-4 text-asphalt/70"><span className="block pb-4">{a}</span></p></div>
            </div>
          ))}
        </div>
      </section>
    </Page>
  );
}
