import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import About from './pages/About';
import Auth from './pages/Auth';
import ReportIssue from './pages/ReportIssue';
import ExploreIssues from './pages/ExploreIssues';
import ComplaintDetails from './pages/ComplaintDetails';
import TrackComplaint from './pages/TrackComplaint';
import CitizenDashboard from './pages/CitizenDashboard';
import AdminOverview from './pages/AdminOverview';
import ManageComplaints from './pages/ManageComplaints';
import Profile from './pages/Profile';
import { fetchComplaints } from './store/complaintsSlice';
import { fetchNotifications } from './store/notificationsSlice';
import { fetchUsersThunk } from './store/authSlice';

export default function App() {
  const { pathname } = useLocation();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => { dispatch(fetchComplaints()); }, [dispatch]);
  useEffect(() => {
    if (user) {
      dispatch(fetchNotifications());
      if (user.role === 'admin') dispatch(fetchUsersThunk());
    }
  }, [user, dispatch]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/explore" element={<ExploreIssues />} />
          <Route path="/complaint/:id" element={<ComplaintDetails />} />
          <Route path="/track" element={<TrackComplaint />} />
          <Route path="/report" element={<ProtectedRoute><ReportIssue /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><CitizenDashboard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminOverview /></ProtectedRoute>} />
          <Route path="/admin/complaints" element={<ProtectedRoute roles={['admin']}><ManageComplaints /></ProtectedRoute>} />
          <Route path="*" element={<div className="py-32 text-center"><h1 className="text-4xl font-extrabold">Page not found</h1></div>} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
