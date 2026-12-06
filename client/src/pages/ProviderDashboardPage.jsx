import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  CalendarCheck,
  DollarSign,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Flag,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatINR } from '../utils/currency';

const INITIAL_PKG_FORM = {
  destinationId: '',
  title: '',
  type: 'Tour Package',
  description: '',
  inclusions: '',
  price: '',
  durationDays: 3,
  capacity: 10,
  images: '',
  status: 'active',
};

export default function ProviderDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('bookings');
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showPkgForm, setShowPkgForm] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState(null);
  const [pkgForm, setPkgForm] = useState(INITIAL_PKG_FORM);
  const [savingPkg, setSavingPkg] = useState(false);

  const [deletePkgTarget, setDeletePkgTarget] = useState(null);
  const [deletingPkg, setDeletingPkg] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [pkgRes, bookRes, destRes] = await Promise.all([
        api.getPackages({ providerId: user.id, includeInactive: 'true' }),
        api.getBookings({ scope: 'provider' }),
        api.getDestinations(),
      ]);
      setPackages(pkgRes.packages || []);
      setBookings(bookRes.bookings || []);
      setDestinations(destRes.destinations || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOpenCreate = () => {
    setEditingPkgId(null);
    setPkgForm({
      ...INITIAL_PKG_FORM,
      destinationId: destinations[0]?.id ? String(destinations[0].id) : '',
    });
    setShowPkgForm(true);
    setTab('packages');
  };

  const handleOpenEdit = (pkg) => {
    setEditingPkgId(pkg.id);
    setPkgForm({
      destinationId: String(pkg.destinationId),
      title: pkg.title,
      type: pkg.type,
      description: pkg.description,
      inclusions: (pkg.inclusions || []).join(', '),
      price: String(pkg.price),
      durationDays: pkg.durationDays,
      capacity: pkg.capacity,
      images: (pkg.images || []).join(', '),
      status: pkg.status,
    });
    setShowPkgForm(true);
    setTab('packages');
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    setSavingPkg(true);
    try {
      const payload = {
        ...pkgForm,
        destinationId: Number(pkgForm.destinationId),
        price: Number(pkgForm.price),
        durationDays: Number(pkgForm.durationDays),
        capacity: Number(pkgForm.capacity),
      };
      if (editingPkgId) {
        await api.updatePackage(editingPkgId, payload);
        showToast('Package updated!');
      } else {
        await api.createPackage(payload);
        showToast('New package published!');
      }
      setShowPkgForm(false);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async () => {
    if (!deletePkgTarget) return;
    setDeletingPkg(true);
    try {
      await api.deletePackage(deletePkgTarget.id);
      setPackages((prev) => prev.filter((p) => p.id !== deletePkgTarget.id));
      showToast('Package deleted.');
      setDeletePkgTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeletingPkg(false);
    }
  };

  const handleBookingAction = async (bookingId, status) => {
    try {
      const note =
        status === 'Confirmed'
          ? 'Confirmed by travel partner. We look forward to hosting you!'
          : status === 'Rejected'
          ? 'Unavailable for selected dates.'
          : 'Trip completed. Thank you for travelling with us!';
      const res = await api.updateBookingStatus(bookingId, { status, providerNote: note });
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
      showToast(`Booking marked ${status}.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading Partner Hub..." />;

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const totalRevenue = bookings
    .filter((b) => ['Confirmed', 'Completed'].includes(b.status) && b.paymentStatus === 'Paid (Test)')
    .reduce((sum, b) => sum + b.total, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Travel Partner Hub
          </span>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {user?.companyName || user?.name}
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Publish tour packages, hotels, or activities and confirm incoming bookings.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-sm self-start"
        >
          <Plus className="w-4 h-4" /> Add Package / Service
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-2">
            <Briefcase className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{packages.length}</p>
          <p className="text-xs text-slate-500">Listed Packages & Services</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-2">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{pendingCount}</p>
          <p className="text-xs text-slate-500">Pending Booking Requests</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-2">
            <DollarSign className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatINR(totalRevenue)}</p>
          <p className="text-xs text-slate-500">Confirmed Sandbox Revenue</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('bookings')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === 'bookings' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          Incoming Bookings ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('packages')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${
            tab === 'packages' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          My Packages ({packages.length})
        </button>
      </div>

      {/* Package Form */}
      {showPkgForm && tab === 'packages' && (
        <form
          onSubmit={handleSavePackage}
          className="bg-white rounded-2xl border border-teal-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="font-bold text-lg text-slate-900">
            {editingPkgId ? 'Edit Package / Service' : 'Add New Package / Service'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Destination</label>
              <select
                required
                value={pkgForm.destinationId}
                onChange={(e) => setPkgForm({ ...pkgForm, destinationId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}, {d.country}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Title</label>
              <input
                type="text"
                required
                value={pkgForm.title}
                onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value })}
                placeholder="e.g. Aegean Island Hopping Tour"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Service Type</label>
              <select
                value={pkgForm.type}
                onChange={(e) => setPkgForm({ ...pkgForm, type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Tour Package">Tour Package</option>
                <option value="Hotel">Hotel</option>
                <option value="Activity">Activity</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Price (₹ / person)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={pkgForm.price}
                onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Duration (Days)</label>
              <input
                type="number"
                min="1"
                required
                value={pkgForm.durationDays}
                onChange={(e) => setPkgForm({ ...pkgForm, durationDays: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Capacity (Spots)</label>
              <input
                type="number"
                min="1"
                required
                value={pkgForm.capacity}
                onChange={(e) => setPkgForm({ ...pkgForm, capacity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={pkgForm.description}
              onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Inclusions (comma-separated)
              </label>
              <input
                type="text"
                value={pkgForm.inclusions}
                onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                placeholder="Hotel Stay, Daily Breakfast, Guided Tour"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select
                value={pkgForm.status}
                onChange={(e) => setPkgForm({ ...pkgForm, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
                <option value="draft">draft</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Image URL(s) (comma-separated, optional)
            </label>
            <input
              type="text"
              value={pkgForm.images}
              onChange={(e) => setPkgForm({ ...pkgForm, images: e.target.value })}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex gap-2.5">
            <button
              type="submit"
              disabled={savingPkg}
              className="px-5 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold"
            >
              {savingPkg ? 'Saving...' : editingPkgId ? 'Update Package' : 'Publish Package'}
            </button>
            <button
              type="button"
              onClick={() => setShowPkgForm(false)}
              className="px-5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {tab === 'bookings' ? (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No booking requests received yet.
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded">
                      {b.bookingRef}
                    </span>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                  <h3 className="font-bold text-slate-900">{b.packageTitle}</h3>
                  <p className="text-xs text-slate-600">
                    Traveller: <strong>{b.travellerName}</strong> ({b.travellerEmail}) • {b.travellers}{' '}
                    guest(s) • {b.startDate} → {b.endDate} • <strong>{formatINR(b.total)}</strong>
                  </p>
                  {b.specialRequests && (
                    <p className="text-xs text-slate-500">Requests: {b.specialRequests}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {b.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleBookingAction(b.id, 'Confirmed')}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingAction(b.id, 'Rejected')}
                        className="px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {b.status === 'Confirmed' && (
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, 'Completed')}
                      className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Flag className="w-3.5 h-3.5" /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-teal-700">{p.type}</span>
                <StatusBadge status={p.status} />
              </div>
              <h3 className="font-bold text-slate-900">{p.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{p.destinationName}</p>
              <p className="text-sm text-slate-600 line-clamp-2 my-3">{p.description}</p>
              <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  {formatINR(p.price)} <span className="text-xs font-normal text-slate-500">({p.capacity} cap)</span>
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(p)}
                    className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    title="Edit package"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletePkgTarget(p)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete package"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletePkgTarget)}
        title="Delete Package?"
        message={`Delete "${deletePkgTarget?.title}"? Existing bookings for this package will also be removed.`}
        confirmLabel="Delete"
        loading={deletingPkg}
        onConfirm={handleDeletePackage}
        onCancel={() => setDeletePkgTarget(null)}
      />
    </div>
  );
}
