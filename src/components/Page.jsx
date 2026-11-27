import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
// Wraps every page: soft entrance + scroll-reveal for any element marked data-reveal.
export default function Page({ children, className = '' }) {
  const r = useRef();
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(r.current, { opacity: 0, y: 14, duration: 0.45, ease: 'power2.out' });
      gsap.utils.toArray('[data-reveal]').forEach((el) =>
        gsap.from(el, { opacity: 0, y: 36, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
      );
    }, r);
    return () => ctx.revert();
  }, []);
  return <div ref={r} className={className}>{children}</div>;
}
