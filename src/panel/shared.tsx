import type { Status } from '../lib/store'
import { statusLabel } from '../lib/format'

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge-${status}`}>{statusLabel[status]}</span>
}
