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
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
};
export const avg = (r = []) => (r.length ? r.reduce((a, b) => a + b.stars, 0) / r.length : 0);
export const fileToDataUrl = (file, max = 800) =>
  new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = img.width * k; c.height = img.height * k;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = rej; img.src = fr.result;
    };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
export const mapSrc = (lat, lng) => {
  const d = 0.004, la = +lat, ln = +lng;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${ln - d},${la - d},${ln + d},${la + d}&layer=mapnik&marker=${la},${ln}`;
};
