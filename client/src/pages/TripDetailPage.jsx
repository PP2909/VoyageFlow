import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Plus,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  Clock,
  Check,
  X,
  Briefcase,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/currency';

const ITEM_CATEGORIES = ['Sightseeing', 'Activity', 'Dining', 'Stay', 'Transit'];

export default function TripDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [items, setItems] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingTrip, setEditingTrip] = useState(false);
  const [tripForm, setTripForm] = useState({});

  const [newItem, setNewItem] = useState({
    dayNumber: 1,
    title: '',
    location: '',
    time: '09:00',
    category: 'Activity',
    notes: '',
  });
  const [addingItem, setAddingItem] = useState(false);

  const [editingItemId, setEditingItemId] = useState(null);
  const [editItemForm, setEditItemForm] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getTrip(id)
      .then((res) => {
        if (!active) return;
        setTrip(res.trip);
        setTripForm({
          title: res.trip.title,
          startDate: res.trip.startDate,
          endDate: res.trip.endDate,
          travellers: res.trip.travellers,
          budget: res.trip.budget,
          notes: res.trip.notes,
        });
        setItems(res.itineraryItems || []);
        setBookings(res.bookings || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, showToast]);

  const totalDays = useMemo(() => {
    if (!trip) return 1;
    const diff = Math.round(
      (new Date(trip.endDate) - new Date(trip.startDate)) / (1000 * 60 * 60 * 24)
    );
    const maxItemDay = items.reduce((max, it) => Math.max(max, it.dayNumber), 1);
    return Math.max(1, diff + 1, maxItemDay);
  }, [trip, items]);

  const groupedByDay = useMemo(() => {
    const map = {};
    for (let d = 1; d <= totalDays; d += 1) map[d] = [];
    items.forEach((item) => {
      if (!map[item.dayNumber]) map[item.dayNumber] = [];
      map[item.dayNumber].push(item);
    });
    return map;
  }, [items, totalDays]);

  const handleSaveTripDetails = async (e) => {
    e.preventDefault();
    try {
      const res = await api.updateTrip(trip.id, tripForm);
      setTrip(res.trip);
      setEditingTrip(false);
      showToast('Trip details updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!newItem.title.trim()) {
      showToast('Activity title is required.', 'error');
      return;
    }
    setAddingItem(true);
    try {
      const res = await api.addItineraryItem(trip.id, {
        ...newItem,
        dayNumber: Number(newItem.dayNumber),
      });
      setItems((prev) => [...prev, res.item]);
      setNewItem((prev) => ({ ...prev, title: '', location: '', notes: '' }));
      showToast('Added to itinerary!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAddingItem(false);
    }
  };

  const handleSaveEditItem = async (itemId) => {
    try {
      const res = await api.updateItineraryItem(trip.id, itemId, {
        ...editItemForm,
        dayNumber: Number(editItemForm.dayNumber),
      });
      setItems((prev) => prev.map((it) => (it.id === itemId ? res.item : it)));
      setEditingItemId(null);
      showToast('Itinerary item updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteItem = async (itemId) => {
    try {
      await api.deleteItineraryItem(trip.id, itemId);
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      showToast('Activity removed.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMoveItem = async (dayNumber, index, direction) => {
    const dayItems = [...(groupedByDay[dayNumber] || [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= dayItems.length) return;

    const [moved] = dayItems.splice(index, 1);
    dayItems.splice(targetIdx, 0, moved);

    const payload = dayItems.map((it, idx) => ({
      id: it.id,
      dayNumber,
      sortOrder: idx,
    }));

    try {
      const res = await api.reorderItineraryItems(trip.id, payload);
      setItems(res.itineraryItems);
      showToast('Itinerary order saved.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading trip itinerary..." />;
  if (!trip) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Trip not found"
          action={
            <Link to="/trips" className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold">
              Back to Trips
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/trips"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Trips
      </Link>

      {/* Trip Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm mb-8">
        {editingTrip ? (
          <form onSubmit={handleSaveTripDetails} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Trip Title</label>
                <input
                  type="text"
                  required
                  value={tripForm.title}
                  onChange={(e) => setTripForm({ ...tripForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Travellers</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={tripForm.travellers}
                  onChange={(e) => setTripForm({ ...tripForm, travellers: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Start Date</label>
                <input
                  type="date"
                  required
                  value={tripForm.startDate}
                  onChange={(e) => setTripForm({ ...tripForm, startDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">End Date</label>
                <input
                  type="date"
                  required
                  value={tripForm.endDate}
                  onChange={(e) => setTripForm({ ...tripForm, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
              <textarea
                rows={2}
                value={tripForm.notes}
                onChange={(e) => setTripForm({ ...tripForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditingTrip(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <StatusBadge status={trip.status} />
                <span className="text-xs font-semibold text-teal-700 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {trip.destinationName}
                  {trip.destinationCountry ? `, ${trip.destinationCountry}` : ''}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {trip.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 mt-2.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  {trip.startDate} → {trip.endDate} ({totalDays} days)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-400" />
                  {trip.travellers} travellers
                  {trip.travellerNames?.length > 0 ? ` (${trip.travellerNames.join(', ')})` : ''}
                </span>
              </div>
              {trip.notes && <p className="text-sm text-slate-500 mt-3">{trip.notes}</p>}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setEditingTrip(true)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <Pencil className="w-4 h-4" /> Edit Trip
              </button>
              <Link
                to={
                  trip.destinationId
                    ? `/packages?destinationId=${trip.destinationId}`
                    : '/packages'
                }
                className="px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Briefcase className="w-4 h-4" /> Browse Packages to Book
              </Link>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Day-by-Day Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">Day-Wise Itinerary</h2>

          {Object.keys(groupedByDay).map((dayKey) => {
            const dayNum = Number(dayKey);
            const dayItems = groupedByDay[dayNum] || [];
            return (
              <div
                key={dayNum}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-teal-700 text-white text-xs font-bold flex items-center justify-center">
                      D{dayNum}
                    </span>
                    Day {dayNum}
                  </h3>
                  <span className="text-xs text-slate-500">
                    {dayItems.length} {dayItems.length === 1 ? 'activity' : 'activities'}
                  </span>
                </div>

                {dayItems.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-2">
                    No activities planned for Day {dayNum} yet. Add one using the form.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {dayItems.map((item, idx) =>
                      editingItemId === item.id ? (
                        <div
                          key={item.id}
                          className="p-4 rounded-xl bg-teal-50/50 border border-teal-200 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editItemForm.title}
                              onChange={(e) =>
                                setEditItemForm({ ...editItemForm, title: e.target.value })
                              }
                              placeholder="Activity title"
                              className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            />
                            <input
                              type="number"
                              min="1"
                              value={editItemForm.dayNumber}
                              onChange={(e) =>
                                setEditItemForm({ ...editItemForm, dayNumber: e.target.value })
                              }
                              placeholder="Day #"
                              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editItemForm.location}
                              onChange={(e) =>
                                setEditItemForm({ ...editItemForm, location: e.target.value })
                              }
                              placeholder="Location"
                              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            />
                            <input
                              type="time"
                              value={editItemForm.time}
                              onChange={(e) =>
                                setEditItemForm({ ...editItemForm, time: e.target.value })
                              }
                              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            />
                            <select
                              value={editItemForm.category}
                              onChange={(e) =>
                                setEditItemForm({ ...editItemForm, category: e.target.value })
                              }
                              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                            >
                              {ITEM_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>
                          <input
                            type="text"
                            value={editItemForm.notes}
                            onChange={(e) =>
                              setEditItemForm({ ...editItemForm, notes: e.target.value })
                            }
                            placeholder="Notes"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveEditItem(item.id)}
                              className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingItemId(null)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold inline-flex items-center gap-1 bg-white"
                            >
                              <X className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.time && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                                  <Clock className="w-3 h-3" /> {item.time}
                                </span>
                              )}
                              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-200/70 text-slate-700">
                                {item.category}
                              </span>
                            </div>
                            <h4 className="font-semibold text-sm text-slate-900">{item.title}</h4>
                            {item.location && (
                              <p className="text-xs text-slate-600 flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-slate-400" /> {item.location}
                              </p>
                            )}
                            {item.notes && <p className="text-xs text-slate-500">{item.notes}</p>}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveItem(dayNum, idx, -1)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-teal-700 disabled:opacity-30"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === dayItems.length - 1}
                              onClick={() => handleMoveItem(dayNum, idx, 1)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-teal-700 disabled:opacity-30"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingItemId(item.id);
                                setEditItemForm({
                                  dayNumber: item.dayNumber,
                                  title: item.title,
                                  location: item.location,
                                  time: item.time,
                                  category: item.category,
                                  notes: item.notes,
                                });
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-teal-700"
                              title="Edit activity"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete activity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Add Activity Form & Linked Bookings */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-4 h-4 text-teal-700" /> Add Itinerary Activity
            </h3>
            <form onSubmit={handleAddItem} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Day #</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    required
                    value={newItem.dayNumber}
                    onChange={(e) => setNewItem({ ...newItem, dayNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Time</label>
                  <input
                    type="time"
                    value={newItem.time}
                    onChange={(e) => setNewItem({ ...newItem, time: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Activity Title</label>
                <input
                  type="text"
                  required
                  value={newItem.title}
                  onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
                  placeholder="e.g. Visit Historic Old Town"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Location / Place</label>
                  <input
                    type="text"
                    value={newItem.location}
                    onChange={(e) => setNewItem({ ...newItem, location: e.target.value })}
                    placeholder="e.g. City Center"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newItem.notes}
                  onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                  placeholder="Tickets, tips, dress code..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={addingItem}
                className="w-full py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {addingItem ? 'Adding...' : 'Add to Day Plan'}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-3">Linked Bookings ({bookings.length})</h3>
            {bookings.length === 0 ? (
              <p className="text-xs text-slate-500">
                No packages booked for this trip yet. Browse packages and link this trip during checkout!
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <Link
                    key={b.id}
                    to={`/bookings/${b.id}`}
                    className="block p-3 rounded-xl border border-slate-200 hover:border-teal-400 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-teal-700">{b.bookingRef}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{b.packageTitle}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {b.startDate} → {b.endDate} • {formatINR(b.total)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
