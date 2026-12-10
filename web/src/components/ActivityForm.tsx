import { useState } from 'react';
import { ACTIVITY_LABELS } from '../format';
import { useAddActivity } from '../hooks';
import type { ActivityType } from '../types';
import { ErrorMessage } from './Status';

export function ActivityForm({ dealId }: { dealId: number }) {
  const addActivity = useAddActivity();
  const [type, setType] = useState<ActivityType>('note');
  const [body, setBody] = useState('');

  function submit() {
    addActivity.mutate({ dealId, activity: { type, body } }, { onSuccess: () => setBody('') });
  }

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <label>
        Type
        <select value={type} onChange={(event) => setType(event.target.value as ActivityType)}>
          {Object.entries(ACTIVITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        What happened
        <textarea
          required
          rows={3}
          maxLength={2000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </label>
      <ErrorMessage error={addActivity.error} />
      <button className="button" disabled={addActivity.isPending}>
        Add activity
      </button>
    </form>
  );
}
