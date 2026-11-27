import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Camera, LocateFixed, Loader2, ImagePlus, X } from 'lucide-react';
import Page from '../components/Page';
import PageHeader from '../components/PageHeader';
import { addComplaintThunk } from '../store/complaintsSlice';
import { CATEGORIES, mapSrc } from '../lib/utils';
import { API } from '../lib/api';

export default function ReportIssue() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const nav = useNavigate();
  const fileRef = useRef();
  const [f, setF] = useState({ title: '', category: CATEGORIES[0], description: '', address: '' });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const locate = () => {
    setErr(''); setLocating(true);
    if (!navigator.geolocation) { setLocating(false); return setErr('Your browser cannot share location.'); }
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lng } }) => {
        setCoords({ lat, lng }); setLocating(false);
        if (!f.address) {
          try {
            const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const j = await r.json();
            if (j.display_name) setF((p) => ({ ...p, address: j.display_name }));
          } catch { /* user can type */ }
        }
      },
      () => { setLocating(false); setErr('Location blocked. Allow location access, or use city centre and type the address.'); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!imageFile) return setErr('Add a photo of the problem.');
    if (!coords) return setErr('Add the location of the problem.');
    setSubmitting(true); setErr('');
    try {
      const fd = new FormData();
      fd.append('image', imageFile);
      fd.append('title', f.title);
      fd.append('category', f.category);
      fd.append('description', f.description);
      fd.append('address', f.address);
      fd.append('lat', coords.lat);
      fd.append('lng', coords.lng);
      const result = await dispatch(addComplaintThunk(fd)).unwrap();
      nav(`/complaint/${result.id}`);
    } catch (e) {
      setErr(e || 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Page>
      <PageHeader title="Report an issue" subtitle="A photo and a location are all a cleaner needs to get started." />
      <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-2">
        <div className="space-y-4">
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={pickPhoto} />
          {imagePreview ? (
            <div className="relative overflow-hidden rounded-2xl">
              <img src={imagePreview} alt="Problem" className="h-72 w-full object-cover" />
              <button type="button" onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute right-3 top-3 rounded-full bg-asphalt/70 p-2 text-white" aria-label="Remove photo"><X size={16} /></button>
            </div>
          ) : (
            <button type="button" onClick={() => fileRef.current.click()} className="grid h-72 w-full place-items-center rounded-2xl border-2 border-dashed border-sign/40 bg-sign/5 text-sign transition hover:bg-sign/10">
              <span className="text-center"><Camera className="mx-auto" size={40} /><span className="mt-2 block font-semibold">Take or upload a photo</span></span>
            </button>
          )}
          <div className="card overflow-hidden">
            {coords ? <iframe title="Location" src={mapSrc(coords.lat, coords.lng)} className="h-56 w-full" /> : <div className="grid h-56 place-items-center bg-asphalt/5 text-asphalt/50">Your pin will appear here</div>}
            <div className="flex flex-wrap items-center gap-2 p-3">
              <button type="button" onClick={locate} className="btn-primary !py-2" disabled={locating}>{locating ? <Loader2 className="animate-spin" size={18} /> : <LocateFixed size={18} />} Use my current location</button>
              <button type="button" onClick={() => setCoords({ lat: 19.3149, lng: 84.7941 })} className="btn-ghost !py-2">Use city centre</button>
              {coords && <span className="text-xs text-asphalt/60">{coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</span>}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <input required className="input" placeholder="Short title, e.g. Garbage pile near temple" value={f.title} onChange={set('title')} />
          <select className="input" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input required className="input" placeholder="Street, landmark or area" value={f.address} onChange={set('address')} />
          <textarea required rows={5} className="input" placeholder="What is wrong and how long has it been there?" value={f.description} onChange={set('description')} />
          {err && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          <button className="btn-lane w-full !py-3.5 text-lg" disabled={submitting}>{submitting ? <Loader2 className="animate-spin" size={20} /> : <ImagePlus size={20} />} Submit complaint</button>
        </div>
      </form>
    </Page>
  );
}
