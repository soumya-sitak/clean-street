// Road-sign style banner with animated lane line, used on inner pages.
import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
export default function PageHeader({ title, subtitle, children }) {
  const r = useRef();
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.lane', { strokeDashoffset: -104, duration: 4, repeat: -1, ease: 'none' });
      gsap.from('.ph-in', { y: 24, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out' });
    }, r);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={r} className="relative overflow-hidden bg-sign text-white">
      <svg className="absolute inset-x-0 bottom-3 h-3 w-full" preserveAspectRatio="none" viewBox="0 0 1000 4">
        <line className="lane" x1="0" y1="2" x2="1000" y2="2" stroke="#f5c518" strokeWidth="3" strokeDasharray="52 52" />
      </svg>
      <div className="mx-auto max-w-6xl px-5 pb-14 pt-12">
        <h1 className="ph-in text-4xl font-extrabold md:text-5xl">{title}</h1>
        {subtitle && <p className="ph-in mt-3 max-w-xl text-white/80">{subtitle}</p>}
        {children && <div className="ph-in mt-6">{children}</div>}
      </div>
    </section>
  );
}
