import { Link } from 'react-router-dom';
import { MapPin, Clock, Trash2, UserCheck } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { timeAgo } from '../lib/utils';
import { API } from '../lib/api';

export default function ComplaintCard({ c }) {
  return (
    <Link to={`/complaint/${c.id}`} className="group card block overflow-hidden transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-sign/10 to-sign/30">
        {c.image
          ? <img src={c.image.startsWith('http') ? c.image : `${API}${c.image}`} alt={c.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          : <Trash2 className="absolute inset-0 m-auto h-12 w-12 text-sign/40" />}
        <div className="absolute left-3 top-3"><StatusBadge s={c.status} /></div>
        <span className="absolute right-3 top-3 rounded-full bg-asphalt/70 px-2.5 py-1 text-xs text-white">{c.category}</span>
      </div>
      <div className="space-y-2 p-4">
        <h3 className="line-clamp-1 text-lg font-bold">{c.title}</h3>
        <p className="flex items-center gap-1.5 text-sm text-asphalt/60"><MapPin size={14} /> <span className="line-clamp-1">{c.address}</span></p>
        <div className="flex items-center justify-between text-xs text-asphalt/55">
          <span className="flex items-center gap-1"><Clock size={13} /> {timeAgo(c.createdAt)} · {c.id}</span>
          {c.cleanerName && <span className="flex items-center gap-1"><UserCheck size={13} /> {c.cleanerName}</span>}
        </div>
      </div>
    </Link>
  );
}
