// Profile page – update name and change password
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { User, Lock, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import { api } from '../lib/api';
import { fetchMe } from '../store/authSlice';

export default function Profile() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();

  const [name, setName] = useState(user?.name || '');
  const [nameBusy, setNameBusy] = useState(false);
  const [nameMsg, setNameMsg] = useState(null);

  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState(null);

  const saveName = async (e) => {
    e.preventDefault(); setNameBusy(true); setNameMsg(null);
    try {
      await api.updateProfile({ name });
      await dispatch(fetchMe());
      setNameMsg({ ok: true, text: 'Name updated.' });
    } catch (err) {
      setNameMsg({ ok: false, text: err.message });
    } finally { setNameBusy(false); }
  };

  const savePw = async (e) => {
    e.preventDefault(); setPwMsg(null);
    if (pw.next !== pw.confirm) return setPwMsg({ ok: false, text: 'New passwords do not match.' });
    if (pw.next.length < 6) return setPwMsg({ ok: false, text: 'Password must be at least 6 characters.' });
    setPwBusy(true);
    try {
      await api.changePassword({ current: pw.current, next: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      setPwMsg({ ok: true, text: 'Password changed.' });
    } catch (err) {
      setPwMsg({ ok: false, text: err.message });
    } finally { setPwBusy(false); }
  };

  const Msg = ({ m }) => m ? (
    <p className={`flex items-center gap-2 rounded-lg p-3 text-sm ${m.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
      {m.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />} {m.text}
    </p>
  ) : null;

  return (
    <Page>
      <PageHeader title="My profile" subtitle="Update your name and password." />
      <div className="mx-auto max-w-xl space-y-8 px-5 py-10">

        {/* Basic info */}
        <div className="card p-6 space-y-4">
          <h2 className="text-xl font-bold">Account info</h2>
          <div className="text-sm text-asphalt/60 space-y-1">
            <p><strong>Email:</strong> {user?.email}</p>
            <p><strong>Role:</strong> {user?.role}</p>
          </div>
          <form onSubmit={saveName} className="space-y-3">
            <label className="relative block">
              <User className="absolute left-3 top-3 text-asphalt/40" size={18} />
              <input required className="input !pl-10" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <Msg m={nameMsg} />
            <button className="btn-primary" disabled={nameBusy}>
              {nameBusy ? <Loader2 className="animate-spin" size={18} /> : null} Save name
            </button>
          </form>
        </div>

        {/* Change password */}
        <div className="card p-6 space-y-4">
          <h2 className="text-xl font-bold">Change password</h2>
          <form onSubmit={savePw} className="space-y-3">
            {[['current', 'Current password'], ['next', 'New password (6+ chars)'], ['confirm', 'Confirm new password']].map(([k, placeholder]) => (
              <label key={k} className="relative block">
                <Lock className="absolute left-3 top-3 text-asphalt/40" size={18} />
                <input required minLength={6} type="password" className="input !pl-10" placeholder={placeholder} value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} />
              </label>
            ))}
            <Msg m={pwMsg} />
            <button className="btn-primary" disabled={pwBusy}>
              {pwBusy ? <Loader2 className="animate-spin" size={18} /> : null} Change password
            </button>
          </form>
        </div>
      </div>
    </Page>
  );
}
