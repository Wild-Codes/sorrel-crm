import { type ReactNode, useState } from 'react';
import { dollarsFromCents, dollarsToCents } from '../format';
import type { DealFields, Stage, User } from '../types';
import { Options } from './Options';
import { ErrorMessage } from './Status';

type Props = {
  initial: Partial<DealFields>;
  users: User[];
  stages: Stage[];
  submitLabel: string;
  isSaving: boolean;
  error: Error | null;
  onSubmit: (fields: DealFields) => void;
  // Extra fields, shown below the title.
  children?: ReactNode;
};

// The fields that new and existing deals have in common. The amount is typed in dollars.
export function DealForm(props: Props) {
  const { initial, users, stages, submitLabel, isSaving, error, onSubmit, children } = props;
  const [title, setTitle] = useState(initial.title ?? '');
  const [ownerId, setOwnerId] = useState(String(initial.ownerId ?? ''));
  const [stageId, setStageId] = useState(String(initial.stageId ?? ''));
  const [amount, setAmount] = useState(
    initial.amountCents === undefined ? '' : dollarsFromCents(initial.amountCents),
  );
  const [expectedCloseDate, setExpectedCloseDate] = useState(initial.expectedCloseDate ?? '');
  const [amountIsInvalid, setAmountIsInvalid] = useState(false);

  function submit() {
    const amountCents = dollarsToCents(amount);
    setAmountIsInvalid(amountCents === null);
    if (amountCents === null) return;
    onSubmit({
      title,
      ownerId: Number(ownerId),
      stageId: Number(stageId),
      amountCents,
      expectedCloseDate: expectedCloseDate || null,
    });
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
        Title
        <input
          required
          maxLength={120}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>
      {children}
      <label>
        Owner
        <select required value={ownerId} onChange={(event) => setOwnerId(event.target.value)}>
          <Options items={users} />
        </select>
      </label>
      <label>
        Stage
        <select required value={stageId} onChange={(event) => setStageId(event.target.value)}>
          <Options items={stages} />
        </select>
      </label>
      <label>
        Amount (USD)
        <input
          required
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      {amountIsInvalid && (
        <p className="error" role="alert">
          Enter the amount in dollars, for example 1250 or 1,250.50.
        </p>
      )}
      <label>
        Expected close date
        <input
          type="date"
          value={expectedCloseDate}
          onChange={(event) => setExpectedCloseDate(event.target.value)}
        />
      </label>
      <ErrorMessage error={error} />
      <button className="button button-primary" disabled={isSaving}>
        {isSaving ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}
