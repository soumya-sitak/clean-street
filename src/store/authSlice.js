import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../lib/api';

export const fetchMe = createAsyncThunk('auth/fetchMe', async () => api.me());
export const loginThunk = createAsyncThunk('auth/login', async (body, { rejectWithValue }) => {
  try { return await api.login(body); }
  catch (e) { return rejectWithValue(e.message); }
});
export const registerThunk = createAsyncThunk('auth/register', async (body, { rejectWithValue }) => {
  try { return await api.register(body); }
  catch (e) { return rejectWithValue(e.message); }
});
export const fetchUsersThunk = createAsyncThunk('auth/fetchUsers', async () => api.getUsers());

const stored = (() => { try { return JSON.parse(localStorage.getItem('cs_auth')); } catch { return null; } })();

const slice = createSlice({
  name: 'auth',
  initialState: { user: stored?.user || null, users: [], error: null, loading: false },
  reducers: {
    logout(s) {
      s.user = null;
      localStorage.removeItem('cs_auth');
      localStorage.removeItem('cs_token');
    },
    clearError(s) { s.error = null; },
  },
  extraReducers: (b) => {
    const setUser = (s, { payload }) => {
      s.user = payload.user; s.error = null; s.loading = false;
      localStorage.setItem('cs_auth', JSON.stringify({ user: payload.user }));
      localStorage.setItem('cs_token', payload.token);
    };
    b.addCase(loginThunk.fulfilled, setUser);
    b.addCase(registerThunk.fulfilled, setUser);
    b.addCase(loginThunk.rejected, (s, { payload }) => { s.error = payload; s.loading = false; });
    b.addCase(registerThunk.rejected, (s, { payload }) => { s.error = payload; s.loading = false; });
    b.addCase(loginThunk.pending, (s) => { s.loading = true; s.error = null; });
    b.addCase(registerThunk.pending, (s) => { s.loading = true; s.error = null; });
    b.addCase(fetchMe.fulfilled, (s, { payload }) => { s.user = payload; });
    b.addCase(fetchUsersThunk.fulfilled, (s, { payload }) => { s.users = payload; });
  },
});
export const { logout, clearError } = slice.actions;
export default slice.reducer;
