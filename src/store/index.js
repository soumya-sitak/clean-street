import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice';
import complaints from './complaintsSlice';
import notifications from './notificationsSlice';

export const store = configureStore({ reducer: { auth, complaints, notifications } });
