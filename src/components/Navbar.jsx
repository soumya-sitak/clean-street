import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Menu, X, Camera, LogOut, LayoutDashboard, ShieldCheck, Bell } from 'lucide-react';
import Logo from './Logo';
import { logout } from '../store/authSlice';
import { readAllThunk } from '../store/notificationsSlice';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const user = useSelector((s) => s.auth.user);
  const { items: notifs, unread } = useSelector((s) => s.notifications);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const links = [['/', 'Home'], ['/explore', 'Explore issues'], ['/track', 'Track complaint'], ['/about', 'About us']];
  const cls = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-sign/10 text-sign' : 'hover:bg-asphalt/5'}`;
  const out = () => { dispatch(logout()); setOpen(false); nav('/'); };

  return (
    <header className="sticky top-0 z-50 border-b border-asphalt/10 bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{t}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Link to="/report" className="btn-lane !py-2"><Camera size={18} /> Report an issue</Link>
          {user ? (
            <>
              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => { setNotifOpen(!notifOpen); if (unread > 0) dispatch(readAllThunk()); }}
                  className="btn-ghost !px-3 !py-2 relative"
                  aria-label="Notifications"
                >
                  <Bell size={18} />
                  {unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{unread}</span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 card overflow-hidden shadow-xl z-50">
                    <div className="flex items-center justify-between p-3 border-b border-asphalt/10">
                      <p className="font-semibold">Notifications</p>
                      <button onClick={() => setNotifOpen(false)} className="text-asphalt/40 hover:text-asphalt"><X size={16} /></button>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifs.length ? notifs.slice(0, 10).map((n) => (
                        <Link
                          key={n.id}
                          to={n.complaint_id ? `/complaint/${n.complaint_id}` : '#'}
                          onClick={() => setNotifOpen(false)}
                          className={`block px-4 py-3 text-sm border-b border-asphalt/5 hover:bg-sign/5 ${!n.read ? 'bg-sign/5 font-semibold' : ''}`}
                        >
                          {n.message}
                          <span className="block text-xs text-asphalt/50 mt-0.5">{new Date(n.created_at).toLocaleString()}</span>
                        </Link>
                      )) : <p className="p-4 text-sm text-asphalt/50">No notifications yet.</p>}
                    </div>
                  </div>
                )}
              </div>
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn-ghost !py-2">
                {user.role === 'admin' ? <ShieldCheck size={18} /> : <LayoutDashboard size={18} />} {user.name.split(' ')[0]}
              </Link>
              <Link to="/profile" className="btn-ghost !py-2">Profile</Link>
              <button onClick={out} className="btn-ghost !px-3 !py-2" aria-label="Log out"><LogOut size={18} /></button>
            </>
          ) : <Link to="/auth" className="btn-primary !py-2">Log in</Link>}
        </div>
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="space-y-1 border-t border-asphalt/10 bg-white px-5 py-4 md:hidden" onClick={() => setOpen(false)}>
          {links.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className={cls}>{t}</NavLink>)}
          <Link to="/report" className="btn-lane mt-2 w-full"><Camera size={18} /> Report an issue</Link>
          {user ? (
            <>
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn-ghost w-full">Dashboard</Link>
              {user.role === 'admin' && <Link to="/admin/complaints" className="btn-ghost w-full">Manage complaints</Link>}
              <Link to="/profile" className="btn-ghost w-full">Profile</Link>
              <button onClick={out} className="btn-ghost w-full"><LogOut size={18} /> Log out</button>
            </>
          ) : <Link to="/auth" className="btn-primary w-full">Log in</Link>}
        </div>
      )}
    </header>
  );
}
