const mongoose = require('mongoose');
const AppError = require('./AppError');

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(dateStr + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(dateStr);
}

function assertDateRange(startDate, endDate) {
  if (!isValidDateString(startDate) || !isValidDateString(endDate)) {
    throw new AppError('Valid start and end dates (YYYY-MM-DD) are required.', 400);
  }
  if (new Date(endDate) < new Date(startDate)) {
    throw new AppError('End date cannot be earlier than start date.', 400);
  }
}

function assertObjectId(id, label = 'ID') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
}

function normalizeStringArray(input) {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function toPositiveInt(val, fieldName = 'value') {
  const num = Number(val);
  if (!Number.isInteger(num) || num < 1) {
    throw new AppError(`${fieldName} must be a positive integer.`, 400);
  }
  return num;
}

module.exports = {
  isValidEmail,
  isValidDateString,
  assertDateRange,
  assertObjectId,
  normalizeStringArray,
  toPositiveInt,
};
