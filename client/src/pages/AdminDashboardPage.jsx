import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Map,
  Briefcase,
  CalendarCheck,
  Users,
  Star,
  Plus,
  Trash2,
  Pencil,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatINR } from '../utils/currency';

const INITIAL_DEST_FORM = {
  name: '',
  country: '',
  region: '',
  category: 'Beach',
  bestSeason: '',
  averageBudget: 1200,
  description: '',
  highlights: '',
  images: '',
  isFeatured: false,
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();

  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showDestForm, setShowDestForm] = useState(false);
  const [editingDestId, setEditingDestId] = useState(null);
  const [destForm, setDestForm] = useState(INITIAL_DEST_FORM);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, destRes, pkgRes, bookRes, userRes, revRes] = await Promise.all([
        api.getAdminReports(),
        api.getDestinations(),
        api.getPackages({ includeInactive: 'true' }),
        api.getBookings({ scope: 'admin' }),
        api.getAdminUsers(),
        api.getReviews(),
      ]);
      setReports(repRes.reports);
      setDestinations(destRes.destinations || []);
      setPackages(pkgRes.packages || []);
      setBookings(bookRes.bookings || []);
      setUsers(userRes.users || []);
      setReviews(revRes.reviews || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveDestination = async (e) => {
    e.preventDefault();
    try {
      if (editingDestId) {
        await api.updateDestination(editingDestId, destForm);
        showToast('Destination updated.');
      } else {
        await api.createDestination(destForm);
        showToast('Destination added.');
      }
      setShowDestForm(false);
      setEditingDestId(null);
      setDestForm(INITIAL_DEST_FORM);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleUpdateBookingStatus = async (id, status) => {
    try {
      const res = await api.updateBookingStatus(id, { status });
      setBookings((prev) => prev.map((b) => (b.id === id ? res.booking : b)));
      showToast(`Booking ${res.booking.bookingRef} → ${status}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      const res = await api.updateAdminUser(u.id, { isActive: !u.isActive });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? res.user : item)));
      showToast(`${u.name} is now ${res.user.isActive ? 'active' : 'suspended'}.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleChangeUserRole = async (u, role) => {
    try {
      const res = await api.updateAdminUser(u.id, { role });
      setUsers((prev) => prev.map((item) => (item.id === u.id ? res.user : item)));
      showToast(`${u.name}'s role updated to ${role}.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleTogglePkgStatus = async (pkg) => {
    const nextStatus = pkg.status === 'active' ? 'inactive' : 'active';
    try {
      const res = await api.updatePackage(pkg.id, { status: nextStatus });
      setPackages((prev) => prev.map((p) => (p.id === pkg.id ? res.package : p)));
      showToast(`Package set to ${nextStatus}.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'destination') {
        await api.deleteDestination(deleteTarget.item.id);
        setDestinations((prev) => prev.filter((d) => d.id !== deleteTarget.item.id));
      } else if (deleteTarget.kind === 'package') {
        await api.deletePackage(deleteTarget.item.id);
        setPackages((prev) => prev.filter((p) => p.id !== deleteTarget.item.id));
      } else if (deleteTarget.kind === 'review') {
        await api.deleteReview(deleteTarget.item.id);
        setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.item.id));
      }
      showToast('Item deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Admin Console..." />;

  const navTabs = [
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'destinations', label: `Destinations (${destinations.length})`, icon: Map },
    { id: 'packages', label: `Packages (${packages.length})`, icon: Briefcase },
    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: CalendarCheck },
    { id: 'users', label: `Users (${users.length})`, icon: Users },
    { id: 'reviews', label: `Reviews (${reviews.length})`, icon: Star },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Platform Administration
        </span>
        <h1 className="font-display text-3xl font-bold text-slate-900">Admin Control Console</h1>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              tab === t.id
                ? 'bg-teal-700 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Reports Tab */}
      {tab === 'reports' && reports && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Sandbox Revenue</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">
                ${reports.simulatedPaidRevenue.toFixed(2)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Destinations</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{reports.destinationCount}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Trips Planned</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{reports.tripCount}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-semibold text-slate-500 uppercase">Avg Review Score</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                {reports.avgRating} / 5 ({reports.reviewCount})
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-4">Bookings by Status</h2>
              <div className="space-y-3">
                {reports.bookingsByStatus.map((row) => (
                  <div key={row.status} className="flex items-center justify-between text-sm">
                    <StatusBadge status={row.status} />
                    <span className="font-semibold text-slate-800">
                      {row.count} bookings (${Number(row.volume).toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="font-bold text-slate-900 mb-4">Top Destinations by Bookings</h2>
              <div className="space-y-3">
                {reports.topDestinations.map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">
                      {d.name}, {d.country}
                    </span>
                    <span className="text-xs font-semibold text-teal-700">
                      {d.booking_count} booking(s) • {formatINR(d.total_value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Destinations Tab */}
      {tab === 'destinations' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditingDestId(null);
                setDestForm(INITIAL_DEST_FORM);
                setShowDestForm(!showDestForm);
              }}
              className="px-4 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Destination
            </button>
          </div>

          {showDestForm && (
            <form
              onSubmit={handleSaveDestination}
              className="bg-white rounded-2xl border border-teal-200 p-6 shadow-sm space-y-4"
            >
              <h3 className="font-bold text-lg text-slate-900">
                {editingDestId ? 'Edit Destination' : 'New Destination'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Destination Name"
                  value={destForm.name}
                  onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Country"
                  value={destForm.country}
                  onChange={(e) => setDestForm({ ...destForm, country: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={destForm.category}
                  onChange={(e) => setDestForm({ ...destForm, category: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {['Beach', 'Mountain', 'Heritage', 'Adventure', 'Wellness', 'City'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Best Season (e.g. Apr - Oct)"
                  value={destForm.bestSeason}
                  onChange={(e) => setDestForm({ ...destForm, bestSeason: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  placeholder="Avg Budget (₹)"
                  value={destForm.averageBudget}
                  onChange={(e) => setDestForm({ ...destForm, averageBudget: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={destForm.isFeatured}
                    onChange={(e) => setDestForm({ ...destForm, isFeatured: e.target.checked })}
                  />
                  Featured on Home
                </label>
              </div>
              <textarea
                rows={2}
                required
                placeholder="Description"
                value={destForm.description}
                onChange={(e) => setDestForm({ ...destForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Highlights (comma-separated)"
                  value={destForm.highlights}
                  onChange={(e) => setDestForm({ ...destForm, highlights: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="Image URLs (comma-separated)"
                  value={destForm.images}
                  onChange={(e) => setDestForm({ ...destForm, images: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold">
                  Save Destination
                </button>
                <button
                  type="button"
                  onClick={() => setShowDestForm(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Best Season</th>
                  <th className="px-4 py-3">Packages</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {destinations.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {d.name}, {d.country}
                    </td>
                    <td className="px-4 py-3">{d.category}</td>
                    <td className="px-4 py-3 text-slate-600">{d.bestSeason}</td>
                    <td className="px-4 py-3">{d.packageCount || 0}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDestId(d.id);
                          setDestForm({
                            name: d.name,
                            country: d.country,
                            region: d.region,
                            category: d.category,
                            bestSeason: d.bestSeason,
                            averageBudget: d.averageBudget,
                            description: d.description,
                            highlights: (d.highlights || []).join(', '),
                            images: (d.images || []).join(', '),
                            isFeatured: d.isFeatured,
                          });
                          setShowDestForm(true);
                        }}
                        className="p-1.5 text-slate-500 hover:text-teal-700"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'destination', item: d })}
                        className="p-1.5 text-slate-500 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Packages Tab */}
      {tab === 'packages' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {packages.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-xs text-slate-500">{p.destinationName} • {p.type}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.providerCompany}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(p.price)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePkgStatus(p)}
                      className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
                    >
                      {p.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'package', item: p })}
                      className="p-1.5 text-slate-500 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Bookings Tab */}
      {tab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Traveller</th>
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Total / Pay</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Set Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-teal-700">{b.bookingRef}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{b.travellerName}</p>
                    <p className="text-xs text-slate-500">{b.travellerEmail}</p>
                  </td>
                  <td className="px-4 py-3">{b.packageTitle}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{formatINR(b.total)}</p>
                    <StatusBadge status={b.paymentStatus} />
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                  <td className="px-4 py-3">
                    <select
                      value={b.status}
                      onChange={(e) => handleUpdateBookingStatus(b.id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {u.name}
                    {u.companyName && <span className="block text-xs text-slate-500">{u.companyName}</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleChangeUserRole(u, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      <option value="traveller">traveller</option>
                      <option value="provider">provider</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isActive ? 'active' : 'inactive'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleToggleUserActive(u)}
                      className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reviews Tab */}
      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-4"
            >
              <div>
                <p className="font-semibold text-sm text-slate-900">
                  {r.packageTitle} • <span className="text-amber-600">{r.rating} ★</span>
                </p>
                <p className="text-xs text-slate-500">By {r.userName}</p>
                <p className="text-sm text-slate-700 mt-1">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget({ kind: 'review', item: r })}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirm Deletion"
        message="This action cannot be undone. Are you sure you want to delete this record?"
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
