import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useState } from 'react';
import { Mail, Lock, User, AlertCircle, Loader2 } from 'lucide-react';
import Page from '../components/Page';
import { loginThunk, registerThunk, clearError } from '../store/authSlice';

const demos = [['Citizen', 'user@cleenstreet.com', 'user123'], ['Cleaner', 'cleaner@cleenstreet.com', 'cleaner123'], ['Admin', 'admin@cleenstreet.com', 'admin123']];

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'citizen' });
  const { user, error, loading } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const from = useLocation().state?.from;
  useEffect(() => { if (user) nav(from || (user.role === 'admin' ? '/admin' : '/dashboard'), { replace: true }); }, [user]);
  useEffect(() => { dispatch(clearError()); }, [mode]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    mode === 'login' ? dispatch(loginThunk(f)) : dispatch(registerThunk(f));
  };
  return (
    <Page className="grid min-h-[80vh] place-items-center px-5 py-12">
      <div className="card w-full max-w-md p-8">
        <div className="mb-6 grid grid-cols-2 rounded-xl bg-asphalt/5 p-1">
          {['login', 'register'].map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-lg py-2 font-semibold transition ${mode === m ? 'bg-white shadow' : 'text-asphalt/60'}`}>{m === 'login' ? 'Log in' : 'Register'}</button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <>
              <label className="relative block"><User className="absolute left-3 top-3 text-asphalt/40" size={18} /><input required className="input !pl-10" placeholder="Full name" value={f.name} onChange={set('name')} /></label>
              <div className="grid grid-cols-2 gap-2">
                {[['citizen', 'I report issues'], ['cleaner', 'I clean streets']].map(([v, l]) => (
                  <button type="button" key={v} onClick={() => setF({ ...f, role: v })} className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${f.role === v ? 'border-sign bg-sign/10 text-sign' : 'border-asphalt/15'}`}>{l}</button>
                ))}
              </div>
            </>
          )}
          <label className="relative block"><Mail className="absolute left-3 top-3 text-asphalt/40" size={18} /><input required type="email" className="input !pl-10" placeholder="Email" value={f.email} onChange={set('email')} /></label>
          <label className="relative block"><Lock className="absolute left-3 top-3 text-asphalt/40" size={18} /><input required minLength={6} type="password" className="input !pl-10" placeholder="Password (6+ characters)" value={f.password} onChange={set('password')} /></label>
          {error && <p className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={16} /> {error}</p>}
          <button className="btn-primary w-full" disabled={loading}>{loading ? <Loader2 className="animate-spin" size={18} /> : null}{mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
        {mode === 'login' && (
          <div className="mt-6 border-t border-asphalt/10 pt-4">
            <p className="mb-2 text-sm text-asphalt/60">Try a demo account:</p>
            <div className="flex gap-2">{demos.map(([l, email, password]) => <button key={l} type="button" onClick={() => setF({ ...f, email, password })} className="btn-ghost !px-3 !py-1.5 text-sm">{l}</button>)}</div>
          </div>
        )}
      </div>
    </Page>
  );
}
