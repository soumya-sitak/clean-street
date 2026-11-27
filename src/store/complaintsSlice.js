import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../lib/api';

export const fetchComplaints = createAsyncThunk('complaints/fetch', () => api.getComplaints());
export const fetchComplaint  = createAsyncThunk('complaints/fetchOne', (id) => api.getComplaint(id));
export const addComplaintThunk = createAsyncThunk('complaints/add', async (formData, { rejectWithValue }) => {
  try { return await api.addComplaint(formData); }
  catch (e) { return rejectWithValue(e.message); }
});
export const changeStatusThunk = createAsyncThunk('complaints/changeStatus', async ({ id, formData }, { rejectWithValue }) => {
  try { return await api.changeStatus(id, formData); }
  catch (e) { return rejectWithValue(e.message); }
});
export const rateThunk   = createAsyncThunk('complaints/rate',   async ({ id, stars }) => { await api.rate(id, { stars }); return { id, stars }; });
export const verifyThunk = createAsyncThunk('complaints/verify', async ({ id, userId, vote }) => { await api.verify(id, { vote }); return { id, userId, vote }; });
export const deleteComplaintThunk = createAsyncThunk('complaints/delete', async (id) => { await api.deleteComplaint(id); return id; });

function upsert(list, item) {
  const idx = list.findIndex((x) => x.id === item.id);
  if (idx === -1) list.unshift(item); else list[idx] = item;
}

const slice = createSlice({
  name: 'complaints',
  initialState: { items: [], loading: false, error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchComplaints.pending,  (s) => { s.loading = true; });
    b.addCase(fetchComplaints.fulfilled,(s, { payload }) => { s.items = payload; s.loading = false; });
    b.addCase(fetchComplaints.rejected, (s, { error }) => { s.loading = false; s.error = error.message; });

    b.addCase(fetchComplaint.fulfilled, (s, { payload }) => { upsert(s.items, payload); });

    b.addCase(addComplaintThunk.fulfilled, (s, { payload }) => { s.items.unshift(payload); });
    b.addCase(addComplaintThunk.rejected,  (s, { payload }) => { s.error = payload; });

    b.addCase(changeStatusThunk.fulfilled, (s, { payload }) => { upsert(s.items, payload); });
    b.addCase(changeStatusThunk.rejected,  (s, { payload }) => { s.error = payload; });

    b.addCase(deleteComplaintThunk.fulfilled, (s, { payload }) => { s.items = s.items.filter((x) => x.id !== payload); });
  },
});
export default slice.reducer;
