const mongoose = require('mongoose');

const savedTravellerSchema = new mongoose.Schema(
  {
    id: { type: String },
    name: { type: String, required: true, trim: true },
    relation: { type: String, default: 'Friend', trim: true },
    ageGroup: { type: String, default: 'Adult', trim: true },
    notes: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'traveller', 'provider'], default: 'traveller' },
    phone: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    bio: { type: String, default: '', trim: true },
    companyName: { type: String, default: '', trim: true },
    preferences: {
      travelStyle: { type: String, default: 'Balanced' },
      budgetTier: { type: String, default: 'Mid-range' },
      preferredCategories: { type: [String], default: [] },
      dietaryNotes: { type: String, default: '' },
    },
    savedTravellers: { type: [savedTravellerSchema], default: [] },
    isActive: { type: Boolean, default: true },
    resetToken: { type: String, default: null },
    resetExpires: { type: Date, default: null },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);

function formatUser(doc, includeSecrets = false) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  const user = {
    id: String(obj._id),
    name: obj.name,
    email: obj.email,
    role: obj.role,
    phone: obj.phone || '',
    city: obj.city || '',
    bio: obj.bio || '',
    companyName: obj.companyName || '',
    preferences: obj.preferences || {
      travelStyle: 'Balanced',
      budgetTier: 'Mid-range',
      preferredCategories: [],
      dietaryNotes: '',
    },
    savedTravellers: obj.savedTravellers || [],
    isActive: Boolean(obj.isActive),
    createdAt: obj.createdAt,
  };
  if (includeSecrets) {
    user.passwordHash = obj.passwordHash;
    user.resetToken = obj.resetToken;
    user.resetExpires = obj.resetExpires;
  }
  return user;
}

async function findById(id, includeSecrets = false) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await User.findById(id);
  return formatUser(doc, includeSecrets);
}

async function findByEmail(email, includeSecrets = false) {
  const doc = await User.findOne({ email: String(email).trim().toLowerCase() });
  return formatUser(doc, includeSecrets);
}

async function create({ name, email, passwordHash, role = 'traveller', phone = '', city = '', companyName = '' }) {
  const doc = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    role,
    phone: phone.trim(),
    city: city.trim(),
    companyName: companyName.trim(),
  });
  return formatUser(doc);
}

async function updateProfile(id, data) {
  const doc = await User.findById(id);
  if (!doc) return null;

  if (data.name !== undefined) doc.name = String(data.name).trim();
  if (data.phone !== undefined) doc.phone = String(data.phone).trim();
  if (data.city !== undefined) doc.city = String(data.city).trim();
  if (data.bio !== undefined) doc.bio = String(data.bio).trim();
  if (data.companyName !== undefined) doc.companyName = String(data.companyName).trim();
  if (data.preferences !== undefined) doc.preferences = data.preferences;
  if (data.savedTravellers !== undefined) doc.savedTravellers = data.savedTravellers;

  await doc.save();
  return formatUser(doc);
}

async function updatePassword(id, passwordHash) {
  await User.findByIdAndUpdate(id, {
    passwordHash,
    resetToken: null,
    resetExpires: null,
  });
}

async function setResetToken(email, token, expiresIso) {
  await User.findOneAndUpdate(
    { email: String(email).trim().toLowerCase() },
    { resetToken: token, resetExpires: new Date(expiresIso) }
  );
}

async function findByResetToken(token) {
  const doc = await User.findOne({ resetToken: token });
  return formatUser(doc, true);
}

async function listAll({ role, search } = {}) {
  const query = {};
  if (role && role !== 'all') query.role = role;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }, { companyName: regex }];
  }
  const docs = await User.find(query).sort({ createdAt: -1 });
  return docs.map((d) => formatUser(d));
}

async function adminUpdateUser(id, { role, isActive }) {
  const doc = await User.findById(id);
  if (!doc) return null;
  if (role !== undefined) doc.role = role;
  if (isActive !== undefined) doc.isActive = Boolean(isActive);
  await doc.save();
  return formatUser(doc);
}

module.exports = {
  User,
  findById,
  findByEmail,
  create,
  updateProfile,
  updatePassword,
  setResetToken,
  findByResetToken,
  listAll,
  adminUpdateUser,
};
