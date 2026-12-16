// In development or when tunneled, relative paths use Vite proxy.
// Can be overridden with VITE_API_URL for separate production deployments.
export const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('cs_token') || '';
}

async function compressImageFile(file) {
  if (!(file instanceof File) || !file.type.startsWith('image/') || file.size <= 550_000) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

async function prepareFormData(fd) {
  const next = new FormData();
  for (const [k, v] of fd.entries()) {
    if ((k === 'image' || k === 'afterImage') && v instanceof File) {
      next.append(k, await compressImageFile(v));
    } else {
      next.append(k, v);
    }
  }
  return next;
}

async function request(method, path, body, isMultipart = false) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let bodyPayload;
  if (isMultipart) {
    bodyPayload = await prepareFormData(body);
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    bodyPayload = JSON.stringify(body);
  }

  const res = await fetch(`${API}${path}`, { method, headers, body: bodyPayload });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

export const api = {
  // Auth
  login:          (body) => request('POST', '/api/auth/login', body),
  register:       (body) => request('POST', '/api/auth/register', body),
  me:             ()     => request('GET',  '/api/auth/me'),
  updateProfile:  (body) => request('PUT',  '/api/auth/profile', body),
  changePassword: (body) => request('PUT',  '/api/auth/password', body),

  // Complaints
  getComplaints:  ()        => request('GET',    '/api/complaints'),
  getComplaint:   (id)      => request('GET',    `/api/complaints/${id}`),
  addComplaint:   (fd)      => request('POST',   '/api/complaints', fd, true),
  changeStatus:   (id, fd)  => request('PATCH',  `/api/complaints/${id}/status`, fd, true),
  deleteComplaint:(id)      => request('DELETE', `/api/complaints/${id}`),

  // Rate / verify
  rate:   (id, body) => request('POST', `/api/complaints/${id}/rate`, body),
  verify: (id, body) => request('POST', `/api/complaints/${id}/verify`, body),

  // Notifications
  getNotifications: ()   => request('GET',   '/api/notifications'),
  readAll:          ()   => request('PATCH', '/api/notifications/read-all'),
  readOne:          (id) => request('PATCH', `/api/notifications/${id}/read`),

  // Admin
  getUsers: () => request('GET', '/api/users'),
};
