import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
export default function ProtectedRoute({ roles, children }) {
  const user = useSelector((s) => s.auth.user);
  const loc = useLocation();
  if (!user) return <Navigate to="/auth" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}
