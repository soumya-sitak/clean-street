import { STATUS_STYLE } from '../lib/utils';
export default function StatusBadge({ s }) {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLE[s]}`}>{s}</span>;
}
