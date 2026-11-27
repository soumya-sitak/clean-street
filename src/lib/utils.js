export const CATEGORIES = ['Garbage', 'Drain / Sewage', 'Plastic waste', 'Public toilet', 'Dead animal', 'Illegal dumping', 'Other'];
export const STATUSES = ['Pending', 'Assigned', 'In Progress', 'Resolved'];

export const STATUS_STYLE = {
  Pending: 'bg-amber-100 text-amber-800',
  Assigned: 'bg-sky-100 text-sky-800',
  'In Progress': 'bg-violet-100 text-violet-800',
  Resolved: 'bg-emerald-100 text-emerald-800',
};

export const timeAgo = (d) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export const avg = (r = []) => (r.length ? r.reduce((a, b) => a + b.stars, 0) / r.length : 0);

export const mapSrc = (lat, lng) => {
  const d = 0.004, la = +lat, ln = +lng;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${ln - d},${la - d},${ln + d},${la + d}&layer=mapnik&marker=${la},${ln}`;
};
