import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-white mb-3">
              <span className="bg-white rounded-lg p-1.5 flex items-center">
                <img src="/logo-mark.png" alt="VoyageFlow logo" className="h-7 w-auto" />
              </span>
              <span className="font-display font-bold text-xl">VoyageFlow</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Full-stack Travel Planning & Booking Platform built for exploring curated destinations,
              building day-wise itineraries, booking packages with sandbox payment simulation, and managing trips.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-teal-300 border border-slate-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Student Demo Sandbox: No real payment card data is ever collected or stored.</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Explore</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/destinations" className="hover:text-teal-400 transition-colors">Destinations</Link></li>
              <li><Link to="/packages" className="hover:text-teal-400 transition-colors">Tour Packages & Stays</Link></li>
              <li><Link to="/trips" className="hover:text-teal-400 transition-colors">Trip Planner</Link></li>
              <li><Link to="/reviews" className="hover:text-teal-400 transition-colors">Traveller Reviews</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-teal-400 transition-colors">Create Account</Link></li>
              <li><Link to="/dashboard" className="hover:text-teal-400 transition-colors">Traveller Dashboard</Link></li>
              <li><Link to="/provider" className="hover:text-teal-400 transition-colors">Partner Hub</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} VoyageFlow — Full-Stack Web Development Capstone Project.</p>
          <p>REST API + SQLite Persistence + Role-Based JWT Auth</p>
        </div>
      </div>
    </footer>
  );
}
