import { Link } from 'react-router';
import { formatDate, formatMoney } from '../format';
import { useMoveDeal } from '../hooks';
import type { Deal, Stage } from '../types';
import { Options } from './Options';
import { ErrorMessage } from './Status';

export function DealCard({ deal, stages }: { deal: Deal; stages: Stage[] }) {
  const moveDeal = useMoveDeal();

  return (
    <article className="card">
      <Link to={`/deals/${deal.id}`} className="card-title">
        {deal.title}
      </Link>
      <div className="muted">{deal.company.name}</div>
      <strong>{formatMoney(deal.amountCents)}</strong>
      <dl className="facts">
        <dt>Owner</dt>
        <dd>{deal.owner.name}</dd>
        <dt>Expected close</dt>
        <dd>{formatDate(deal.expectedCloseDate)}</dd>
      </dl>
      <select
        aria-label={`Move ${deal.title} to another stage`}
        value=""
        disabled={moveDeal.isPending}
        onChange={(event) => moveDeal.mutate({ id: deal.id, stageId: Number(event.target.value) })}
      >
        <option value="">Move to...</option>
        <Options items={stages.filter((stage) => stage.id !== deal.stage.id)} />
      </select>
      <ErrorMessage error={moveDeal.error} />
    </article>
  );
}
