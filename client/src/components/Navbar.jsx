import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Menu,
  X,
  LogOut,
  User,
  LayoutDashboard,
  Map,
  Briefcase,
  Star,
  CalendarCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin' ? '/admin' : user?.role === 'provider' ? '/provider' : '/dashboard';

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-600 hover:text-teal-700 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-xl tracking-tight text-slate-900">
                Voyage<span className="text-teal-700">Flow</span>
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/destinations" className={navLinkClass}>
              Destinations
            </NavLink>
            <NavLink to="/packages" className={navLinkClass}>
              Packages & Services
            </NavLink>
            <NavLink to="/reviews" className={navLinkClass}>
              Reviews
            </NavLink>
            {user && (
              <>
                <NavLink to="/trips" className={navLinkClass}>
                  Trip Planner
                </NavLink>
                <NavLink to="/my-bookings" className={navLinkClass}>
                  My Bookings
                </NavLink>
                <NavLink to={dashboardPath} className={navLinkClass}>
                  {user.role === 'admin'
                    ? 'Admin Panel'
                    : user.role === 'provider'
                    ? 'Partner Hub'
                    : 'Dashboard'}
                </NavLink>
              </>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors text-sm"
                >
                  <span className="w-6 h-6 rounded-full bg-teal-700 text-white text-xs font-bold flex items-center justify-center">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="font-medium text-slate-800 max-w-[120px] truncate">{user.name}</span>
                  <span className="text-[11px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-teal-100 text-teal-800 font-semibold">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-teal-700 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-teal-700 text-white hover:bg-teal-800 shadow-sm transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <NavLink to="/destinations" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <span className="flex items-center gap-2">
              <Map className="w-4 h-4" /> Destinations
            </span>
          </NavLink>
          <NavLink to="/packages" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <span className="flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Packages & Services
            </span>
          </NavLink>
          <NavLink to="/reviews" onClick={() => setMobileOpen(false)} className={navLinkClass}>
            <span className="flex items-center gap-2">
              <Star className="w-4 h-4" /> Reviews
            </span>
          </NavLink>
          {user ? (
            <>
              <NavLink to="/trips" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <span className="flex items-center gap-2">
                  <Compass className="w-4 h-4" /> Trip Planner
                </span>
              </NavLink>
              <NavLink to="/my-bookings" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <span className="flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4" /> My Bookings
                </span>
              </NavLink>
              <NavLink to={dashboardPath} onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <span className="flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4" /> Dashboard ({user.role})
                </span>
              </NavLink>
              <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                <span className="flex items-center gap-2">
                  <User className="w-4 h-4" /> Profile & Settings
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" /> Log out
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2 border-t border-slate-100">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 text-center rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 text-center rounded-lg bg-teal-700 text-white text-sm font-semibold"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
