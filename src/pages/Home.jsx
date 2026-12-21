import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination } from 'swiper/modules';
import { Camera, MapPin, Wrench, BadgeCheck, ArrowRight, Quote, ShieldCheck, Zap, Users } from 'lucide-react';
import Page from '../components/Page';
import ComplaintCard from '../components/ComplaintCard';
import { gsap } from '../lib/gsap';

function Counter({ to, suffix = '' }) {
  const r = useRef();
  useEffect(() => {
    const o = { v: 0 };
    const t = gsap.to(o, { v: to, duration: 2, ease: 'power2.out', scrollTrigger: { trigger: r.current, start: 'top 95%', once: true }, onUpdate: () => { if (r.current) r.current.textContent = Math.round(o.v).toLocaleString() + suffix; } });
    return () => { t.scrollTrigger?.kill(); t.kill(); };
  }, [to, suffix]);
  return <span ref={r}>0{suffix}</span>;
}

const steps = [
  [Camera, 'Snap the problem', 'Take a photo of the garbage or blocked drain right where you stand.'],
  [MapPin, 'Share the location', 'One tap adds your GPS pin so the cleaner finds the exact spot.'],
  [Wrench, 'A cleaner takes it', 'Nearby cleaners see the request, accept it and fix the problem.'],
  [BadgeCheck, 'Neighbours verify', 'Everyone can check the after-photo, rate the work and confirm it is clean.'],
];
const voices = [
  ['Sunita Behera', 'The drain near our school was cleared in one day. I saw the after-photo and confirmed it myself.'],
  ['Ravi Kumar', 'As a cleaner I get requests with the exact pin. No more searching for the spot.'],
  ['Dr. A. Mishra', 'The community ratings keep everyone honest. This is how civic work should run.'],
  ['Pooja Nayak', 'I reported plastic waste from my phone in under a minute.'],
];

export default function Home() {
  const root = useRef();
  const items = useSelector((s) => s.complaints.items);
  const resolved = items.filter((c) => c.status === 'Resolved');
  const stats = [
    [items.length, '', 'Issues reported'],
    [resolved.length, '', 'Streets cleaned'],
    [new Set(items.map((c) => c.reporterId)).size, '', 'Active citizens'],
    [items.length ? Math.round((resolved.length / items.length) * 100) : 0, '%', 'Resolved rate'],
  ];

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.h-word', { yPercent: 110, opacity: 0, stagger: 0.09, duration: 0.9 })
        .from('.h-in', { y: 24, opacity: 0, stagger: 0.12, duration: 0.7 }, '-=0.4')
        .from('.h-card', { x: 60, opacity: 0, rotate: 4, duration: 1 }, '-=1');
      gsap.fromTo('.draw', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut', stagger: 0.25 });
      gsap.to('.lane', { strokeDashoffset: -104, duration: 4, repeat: -1, ease: 'none' });
      gsap.to('.float', { y: -14, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.5 });
      gsap.from('.step-line', { scaleX: 0, transformOrigin: 'left', ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 70%', scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <Page>
      <div ref={root}>
        {/* Hero */}
        <section className="relative overflow-hidden bg-sign text-white">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" fill="none">
            <path className="draw" pathLength="1" strokeDasharray="1" d="M-20 520 C 250 380, 420 640, 700 470 S 1050 300, 1240 400" stroke="#ffffff" strokeOpacity=".25" strokeWidth="2" />
            <path className="draw" pathLength="1" strokeDasharray="1" d="M-20 560 C 260 430, 430 680, 710 510 S 1060 340, 1240 440" stroke="#ffffff" strokeOpacity=".12" strokeWidth="2" />
          </svg>
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-28 pt-16 md:grid-cols-2 md:pt-24">
            <div>
              <h1 className="text-5xl font-extrabold leading-[1.02] md:text-7xl">
                {['See', 'dirt.', 'Report', 'it.', 'Watch', 'it', 'vanish.'].map((w, i) => (
                  <span key={i} className="mr-3 inline-block overflow-hidden align-bottom"><span className={`h-word inline-block ${w === 'vanish.' ? 'text-lane' : ''}`}>{w}</span></span>
                ))}
              </h1>
              <p className="h-in mt-6 max-w-md text-lg text-white/80">Cleen Street connects people who spot garbage with cleaners who remove it, and lets the neighbourhood confirm the job is truly done.</p>
              <div className="h-in mt-8 flex flex-wrap gap-3">
                <Link to="/report" className="btn-lane"><Camera size={18} /> Report an issue</Link>
                <Link to="/explore" className="btn border border-white/30 hover:bg-white/10">Explore issues <ArrowRight size={18} /></Link>
              </div>
            </div>
            <div className="relative hidden md:block">
              <div className="h-card float card mx-auto max-w-sm overflow-hidden text-asphalt">
                <img
                  src="/images/hero-issue.jpg"
                  alt="Overflowing bin near the market"
                  className="h-44 w-full object-cover"
                />
                <div className="space-y-2 p-4">
                  <p className="font-display text-lg font-bold">Overflowing bin near the market</p>
                  <p className="flex items-center gap-1 text-sm text-asphalt/60"><MapPin size={14} /> Gandhi Market Road</p>
                  <div className="flex items-center justify-between"><span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">Assigned</span><span className="text-xs text-asphalt/60">Cleaner on the way</span></div>
                </div>
              </div>
              <div className="float absolute -bottom-6 left-2 flex items-center gap-2 rounded-xl bg-lane px-4 py-2 font-semibold text-asphalt shadow-xl"><BadgeCheck size={18} /> Verified clean</div>
            </div>
          </div>
          <svg className="absolute inset-x-0 bottom-6 h-3 w-full" preserveAspectRatio="none" viewBox="0 0 1000 4"><line className="lane" x1="0" y1="2" x2="1000" y2="2" stroke="#f5c518" strokeWidth="3" strokeDasharray="52 52" /></svg>
        </section>

        {/* Stats */}
        <section className="mx-auto -mt-0 max-w-6xl px-5 py-14">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map(([n, s, l]) => (
              <div key={l}><p className="font-display text-5xl font-extrabold text-sign"><Counter to={n} suffix={s} /></p><p className="mt-1 text-asphalt/60">{l}</p></div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <h2 data-reveal className="max-w-lg text-4xl font-extrabold">From a messy corner to a clean street in four steps</h2>
          <div className="steps relative mt-12">
            <div className="absolute left-0 right-0 top-7 hidden h-0.5 bg-asphalt/10 md:block"><div className="step-line h-full bg-lane" /></div>
            <div className="grid gap-8 md:grid-cols-4">
              {steps.map(([Icon, t, d], i) => (
                <div key={t} data-reveal className="relative">
                  <div className="relative z-10 grid h-14 w-14 place-items-center rounded-2xl bg-sign text-white shadow-lg"><Icon size={24} /></div>
                  <h3 className="mt-4 text-xl font-bold">{i + 1}. {t}</h3>
                  <p className="mt-1 text-asphalt/65">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="bg-white py-16">
          <div className="mx-auto grid max-w-6xl gap-6 px-5 md:grid-cols-3">
            {[[Zap, 'Fast response', 'Requests reach cleaners with a live GPS pin and photo.'], [ShieldCheck, 'Proof of work', 'Cleaners must upload an after-photo before closing a job.'], [Users, 'Community checked', 'Citizens rate the work and vote whether it is really clean.']].map(([Icon, t, d]) => (
              <div key={t} data-reveal className="rounded-2xl border border-asphalt/10 p-6"><Icon className="text-sign" size={28} /><h3 className="mt-4 text-xl font-bold">{t}</h3><p className="mt-1 text-asphalt/65">{d}</p></div>
            ))}
          </div>
        </section>

        {/* Recently resolved */}
        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="mb-8 flex items-end justify-between"><h2 data-reveal className="text-4xl font-extrabold">Recently cleaned</h2><Link to="/explore" className="font-semibold text-sign">See all issues</Link></div>
          {resolved.length ? (
            <Swiper modules={[Autoplay, Pagination]} autoplay={{ delay: 3500, disableOnInteraction: false }} pagination={{ clickable: true }} spaceBetween={20} slidesPerView={1} breakpoints={{ 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }} className="!pb-12">
              {resolved.map((c) => <SwiperSlide key={c.id}><ComplaintCard c={c} /></SwiperSlide>)}
            </Swiper>
          ) : <p className="text-asphalt/60">No resolved issues yet.</p>}
        </section>

        {/* Voices */}
        <section className="bg-asphalt py-16 text-white">
          <div className="mx-auto max-w-4xl px-5">
            <h2 data-reveal className="mb-8 text-4xl font-extrabold">What people say</h2>
            <Swiper modules={[Autoplay, Pagination]} autoplay={{ delay: 4500 }} pagination={{ clickable: true }} loop className="!pb-12">
              {voices.map(([n, q]) => (
                <SwiperSlide key={n}><Quote className="text-lane" /><p className="mt-3 max-w-2xl text-2xl leading-snug">{q}</p><p className="mt-4 font-semibold text-white/70">{n}</p></SwiperSlide>
              ))}
            </Swiper>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 text-center">
          <h2 data-reveal className="text-4xl font-extrabold md:text-5xl">Your street is waiting.</h2>
          <Link to="/report" data-reveal className="btn-primary mt-6 !px-8 !py-3.5 text-lg">Report your first issue</Link>
        </section>
      </div>
    </Page>
  );
}
