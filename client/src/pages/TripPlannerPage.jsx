import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Compass, UserPlus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function TripPlannerPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialDestId = searchParams.get('destinationId') || '';

  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState({
    title: '',
    destinationId: initialDestId,
    destinationName: '',
    startDate: '2026-12-20',
    endDate: '2026-12-24',
    travellers: 2,
    travellerNames: user?.name ? [user.name] : [],
    budget: '',
    notes: '',
  });
  const [customName, setCustomName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getDestinations().then((res) => setDestinations(res.destinations)).catch(() => {});
  }, []);

  const toggleSavedCompanion = (companionName) => {
    setForm((prev) => {
      const exists = prev.travellerNames.includes(companionName);
      const nextNames = exists
        ? prev.travellerNames.filter((n) => n !== companionName)
        : [...prev.travellerNames, companionName];
      return {
        ...prev,
        travellerNames: nextNames,
        travellers: Math.max(prev.travellers, nextNames.length || 1),
      };
    });
  };

  const addCustomCompanion = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    if (!form.travellerNames.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        travellerNames: [...prev.travellerNames, trimmed],
        travellers: Math.max(prev.travellers, prev.travellerNames.length + 1),
      }));
    }
    setCustomName('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please give your trip a title.', 'error');
      return;
    }
    if (!form.destinationId && !form.destinationName.trim()) {
      showToast('Please select a destination or type a custom one.', 'error');
      return;
    }
    if (new Date(form.endDate) < new Date(form.startDate)) {
      showToast('End date cannot be earlier than start date.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createTrip({
        ...form,
        destinationId: form.destinationId ? Number(form.destinationId) : null,
        travellers: Number(form.travellers),
        budget: form.budget ? Number(form.budget) : 0,
      });
      showToast('Trip created! Now add day-by-day activities.');
      navigate(`/trips/${res.trip.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/trips"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Trips
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-teal-50 text-teal-700">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Create a New Trip</h1>
            <p className="text-sm text-slate-500">
              Set your destination, dates, and travel group to start building an itinerary.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Trip Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Winter Escape to Swiss Alps"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Choose Catalogue Destination
              </label>
              <select
                value={form.destinationId}
                onChange={(e) => setForm({ ...form, destinationId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-teal-500 outline-none"
              >
                <option value="">-- Custom / Other Destination --</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}, {d.country}
                  </option>
                ))}
              </select>
            </div>

            {!form.destinationId && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Custom Destination Name
                </label>
                <input
                  type="text"
                  value={form.destinationName}
                  onChange={(e) => setForm({ ...form, destinationName: e.target.value })}
                  placeholder="e.g. Prague, Czechia"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Travellers</label>
              <input
                type="number"
                min="1"
                max="30"
                required
                value={form.travellers}
                onChange={(e) => setForm({ ...form, travellers: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          {/* Saved companions */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-800">Traveller Group</span>
              <span className="text-xs text-slate-500">Pick saved companions or add names</span>
            </div>

            {user?.savedTravellers?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {user.savedTravellers.map((comp) => {
                  const selected = form.travellerNames.includes(comp.name);
                  return (
                    <button
                      key={comp.id || comp.name}
                      type="button"
                      onClick={() => toggleSavedCompanion(comp.name)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                        selected
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-teal-500'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {comp.name} ({comp.relation})
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Add another traveller name"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              />
              <button
                type="button"
                onClick={addCustomCompanion}
                className="px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            {form.travellerNames.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.travellerNames.map((n) => (
                  <span
                    key={n}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-100 text-teal-800 text-xs font-medium"
                  >
                    {n}
                    <button
                      type="button"
                      onClick={() => toggleSavedCompanion(n)}
                      className="ml-1 text-teal-700 hover:text-rose-700"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Estimated Budget ($ USD)
              </label>
              <input
                type="number"
                min="0"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="e.g. 2200"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Trip Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Flight preferences, must-see sights, packing reminders..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link
              to="/trips"
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create Trip & Build Itinerary'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
