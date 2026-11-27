// In development or when tunneled, relative paths use Vite proxy.
// Can be overridden with VITE_API_URL for separate production deployments.
export const API = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('cs_token') || '';
}

async function request(method, path, body, isMultipart = false) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let bodyPayload;
  if (isMultipart) {
    bodyPayload = body; // FormData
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
