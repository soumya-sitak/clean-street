import { Link } from 'react-router-dom';
import Logo from './Logo';
export default function Footer() {
  return (
    <footer className="bg-asphalt text-white/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-3">
        <div><Logo light /><p className="mt-3 max-w-xs text-sm">Spot dirt, snap a photo, share the location. A cleaner fixes it and your neighbours confirm it.</p></div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Citizens</p>
          <Link className="block hover:text-white" to="/report">Report an issue</Link>
          <Link className="block hover:text-white" to="/explore">Explore issues</Link>
          <Link className="block hover:text-white" to="/track">Track complaint</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Cleen Street</p>
          <Link className="block hover:text-white" to="/about">About us</Link>
          <Link className="block hover:text-white" to="/auth">Log in or register</Link>
        </div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} Cleen Street. Keep your street clean.</p>
    </footer>
  );
}
