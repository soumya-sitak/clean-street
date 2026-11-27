import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
export default function Logo({ light }) {
  return (
    <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-lane text-asphalt"><Sparkles size={20} /></span>
      <span className={light ? 'text-white' : 'text-asphalt'}>Cleen Street</span>
    </Link>
  );
}
