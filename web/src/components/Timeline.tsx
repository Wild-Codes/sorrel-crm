import { ACTIVITY_LABELS, formatDate } from '../format';
import type { Activity } from '../types';

export function Timeline({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return <p className="muted">No activity yet.</p>;
  }
  return (
    <ol className="timeline">
      {activities.map((activity) => (
        <li key={activity.id}>
          <div className="row">
            <span className="badge">{ACTIVITY_LABELS[activity.type]}</span>
            <span>{formatDate(activity.occurredAt)}</span>
            <span className="muted">{activity.user.name}</span>
          </div>
          <p>{activity.body}</p>
        </li>
      ))}
    </ol>
  );
}
