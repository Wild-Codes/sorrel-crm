import { DealCard } from '../components/DealCard';
import { ErrorMessage, Loading } from '../components/Status';
import { formatDate, formatDealCount, formatMoney } from '../format';
import { useDeals, usePipelineSummary, useStages } from '../hooks';
import type { Deal } from '../types';

function byAmountThenTitle(a: Deal, b: Deal): number {
  return b.amountCents - a.amountCents || a.title.localeCompare(b.title);
}

// The board. Column headers come from the pipeline summary, the cards from the list of open deals.
export function PipelinePage() {
  const summary = usePipelineSummary();
  const deals = useDeals({ status: 'open' });
  const stages = useStages();

  if (summary.isPending || deals.isPending || stages.isPending) return <Loading />;
  if (summary.isError || deals.isError || stages.isError) {
    return <ErrorMessage error={summary.error ?? deals.error ?? stages.error} />;
  }

  return (
    <>
      <h1>Pipeline</h1>
      <div className="board">
        {summary.data.map((column) => (
          <section key={column.stageId} className="column">
            <header>
              <h2>
                {column.name} · {column.probability}%
              </h2>
              <div className="row">
                <span className="grow">{formatDealCount(column.dealCount)}</span>
                <strong>{formatMoney(column.totalAmountCents)}</strong>
              </div>
              <div className="muted">
                {column.lastActivityAt
                  ? `Last activity ${formatDate(column.lastActivityAt)}`
                  : 'No activity yet'}
              </div>
            </header>
            {deals.data
              .filter((deal) => deal.stage.id === column.stageId)
              .sort(byAmountThenTitle)
              .map((deal) => (
                <DealCard key={deal.id} deal={deal} stages={stages.data} />
              ))}
          </section>
        ))}
      </div>
    </>
  );
}
