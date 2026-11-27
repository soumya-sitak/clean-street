import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../lib/api';

export const fetchNotifications = createAsyncThunk('notifications/fetch', () => api.getNotifications());
export const readAllThunk = createAsyncThunk('notifications/readAll', async () => { await api.readAll(); });
export const readOneThunk = createAsyncThunk('notifications/readOne', async (id) => { await api.readOne(id); return id; });

const slice = createSlice({
  name: 'notifications',
  initialState: { items: [], unread: 0 },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchNotifications.fulfilled, (s, { payload }) => {
      s.items = payload;
      s.unread = payload.filter((n) => !n.read).length;
    });
    b.addCase(readAllThunk.fulfilled, (s) => {
      s.items = s.items.map((n) => ({ ...n, read: 1 }));
      s.unread = 0;
    });
    b.addCase(readOneThunk.fulfilled, (s, { payload }) => {
      const n = s.items.find((x) => x.id === payload);
      if (n) n.read = 1;
      s.unread = s.items.filter((x) => !x.read).length;
    });
  },
});
export default slice.reducer;
