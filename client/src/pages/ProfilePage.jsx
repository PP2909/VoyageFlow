import { useState } from 'react';
import { User, Users, Lock, Plus, Trash2, Save } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PREF_CATEGORIES = ['Beach', 'Mountain', 'Heritage', 'Adventure', 'Wellness', 'City'];

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    companyName: user?.companyName || '',
    bio: user?.bio || '',
  });

  const [preferences, setPreferences] = useState({
    travelStyle: user?.preferences?.travelStyle || 'Balanced',
    budgetTier: user?.preferences?.budgetTier || 'Mid-range',
    preferredCategories: user?.preferences?.preferredCategories || [],
    dietaryNotes: user?.preferences?.dietaryNotes || '',
  });

  const [savedTravellers, setSavedTravellers] = useState(user?.savedTravellers || []);
  const [newCompanion, setNewCompanion] = useState({
    name: '',
    relation: 'Friend',
    ageGroup: 'Adult',
    notes: '',
  });

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const togglePrefCategory = (cat) => {
    setPreferences((prev) => {
      const exists = prev.preferredCategories.includes(cat);
      return {
        ...prev,
        preferredCategories: exists
          ? prev.preferredCategories.filter((c) => c !== cat)
          : [...prev.preferredCategories, cat],
      };
    });
  };

  const handleAddCompanion = () => {
    if (!newCompanion.name.trim()) {
      showToast('Enter companion name first.', 'error');
      return;
    }
    setSavedTravellers((prev) => [
      ...prev,
      { ...newCompanion, id: `comp-${Date.now()}`, name: newCompanion.name.trim() },
    ]);
    setNewCompanion({ name: '', relation: 'Friend', ageGroup: 'Adult', notes: '' });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        ...profileForm,
        preferences,
        savedTravellers,
      });
      updateUserState(res.user);
      showToast('Profile, preferences, and saved travellers updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      const res = await api.changePassword(passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Profile & Preferences</h1>
        <p className="text-slate-600 mt-1">
          Manage your account details, travel companions, and personalized travel preferences.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <User className="w-5 h-5 text-teal-700" /> Personal Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email (Read-only)</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Home City</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          {user?.role === 'provider' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name</label>
              <input
                type="text"
                value={profileForm.companyName}
                onChange={(e) => setProfileForm({ ...profileForm, companyName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Bio</label>
            <textarea
              rows={2}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {/* Travel Preferences */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-slate-900">Travel Preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Travel Style</label>
              <select
                value={preferences.travelStyle}
                onChange={(e) => setPreferences({ ...preferences, travelStyle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Balanced">Balanced</option>
                <option value="Cultural & Scenic">Cultural & Scenic</option>
                <option value="Luxury & Relaxed">Luxury & Relaxed</option>
                <option value="Backpacker & Budget">Backpacker & Budget</option>
                <option value="Fast-Paced Adventure">Fast-Paced Adventure</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Budget Tier</label>
              <select
                value={preferences.budgetTier}
                onChange={(e) => setPreferences({ ...preferences, budgetTier: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Budget">Budget</option>
                <option value="Mid-range">Mid-range</option>
                <option value="Premium">Premium</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">
              Preferred Destination Categories
            </label>
            <div className="flex flex-wrap gap-2">
              {PREF_CATEGORIES.map((cat) => {
                const selected = preferences.preferredCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => togglePrefCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                      selected
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Dietary / Accessibility Notes
            </label>
            <input
              type="text"
              value={preferences.dietaryNotes}
              onChange={(e) => setPreferences({ ...preferences, dietaryNotes: e.target.value })}
              placeholder="e.g. Vegetarian, aisle seat"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {/* Saved Travellers */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-700" /> Saved Travellers / Companions
          </h2>
          {savedTravellers.length > 0 && (
            <div className="space-y-2">
              {savedTravellers.map((c, idx) => (
                <div
                  key={c.id || idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm"
                >
                  <div>
                    <span className="font-semibold text-slate-900">{c.name}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      {c.relation} • {c.ageGroup}
                      {c.notes ? ` • ${c.notes}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSavedTravellers((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2">
            <input
              type="text"
              value={newCompanion.name}
              onChange={(e) => setNewCompanion({ ...newCompanion, name: e.target.value })}
              placeholder="Companion name"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={newCompanion.relation}
              onChange={(e) => setNewCompanion({ ...newCompanion, relation: e.target.value })}
              placeholder="Relation (e.g. Spouse)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={newCompanion.notes}
              onChange={(e) => setNewCompanion({ ...newCompanion, notes: e.target.value })}
              placeholder="Notes (optional)"
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={handleAddCompanion}
              className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Companion
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile & Preferences'}
        </button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2">
          <Lock className="w-5 h-5 text-teal-700" /> Change Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            placeholder="Current password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New password (min 6 chars)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-sm font-semibold text-slate-800"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}
