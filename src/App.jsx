import { lazy, Suspense, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import { fetchComplaints } from './store/complaintsSlice';
import { fetchNotifications } from './store/notificationsSlice';
import { fetchUsersThunk } from './store/authSlice';

const About = lazy(() => import('./pages/About'));
const Auth = lazy(() => import('./pages/Auth'));
const ReportIssue = lazy(() => import('./pages/ReportIssue'));
const ExploreIssues = lazy(() => import('./pages/ExploreIssues'));
const ComplaintDetails = lazy(() => import('./pages/ComplaintDetails'));
const TrackComplaint = lazy(() => import('./pages/TrackComplaint'));
const CitizenDashboard = lazy(() => import('./pages/CitizenDashboard'));
const AdminOverview = lazy(() => import('./pages/AdminOverview'));
const ManageComplaints = lazy(() => import('./pages/ManageComplaints'));
const Profile = lazy(() => import('./pages/Profile'));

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
        <Suspense fallback={<div className="py-24 text-center text-asphalt/60">Loading…</div>}>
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
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
