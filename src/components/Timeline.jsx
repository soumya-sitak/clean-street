import { useLayoutEffect, useRef } from 'react';
import StatusBadge from './StatusBadge';
import { gsap } from '../lib/gsap';
import { timeAgo } from '../lib/utils';
export default function Timeline({ history }) {
  const r = useRef();
  useLayoutEffect(() => {
    const ctx = gsap.context(() => gsap.from('.tl', { x: -20, opacity: 0, stagger: 0.12, duration: 0.5 }), r);
    return () => ctx.revert();
  }, []);
  return (
    <ol ref={r} className="relative space-y-5 border-l-2 border-dashed border-lane pl-6">
      {[...history].reverse().map((h, i) => (
        <li key={i} className="tl relative">
          <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full bg-sign ring-4 ring-white" />
          <StatusBadge s={h.status} />
          <p className="mt-1 text-sm">{h.note}</p>
          <p className="text-xs text-asphalt/50">{timeAgo(h.at)}{h.by ? ` · ${h.by}` : ''}</p>
        </li>
      ))}
    </ol>
  );
}
