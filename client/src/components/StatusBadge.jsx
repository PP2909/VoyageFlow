const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  Confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Completed: 'bg-teal-100 text-teal-800 border-teal-200',
  Cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  Unpaid: 'bg-amber-50 text-amber-700 border-amber-200',
  'Paid (Test)': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Refunded (Test)': 'bg-purple-50 text-purple-700 border-purple-200',
  active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  inactive: 'bg-slate-100 text-slate-700 border-slate-200',
  draft: 'bg-amber-100 text-amber-800 border-amber-200',
  planning: 'bg-sky-100 text-sky-800 border-sky-200',
  booked: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  completed: 'bg-teal-100 text-teal-800 border-teal-200',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}>
      {status}
    </span>
  );
}
