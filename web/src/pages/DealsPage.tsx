import { Link, useSearchParams } from 'react-router';
import { Options } from '../components/Options';
import { StageBadge } from '../components/StageBadge';
import { ErrorMessage, Loading } from '../components/Status';
import { formatDate, formatDealCount, formatMoney } from '../format';
import { useDeals, useStages, useUsers } from '../hooks';
import type { DealFilters, DealSort } from '../types';

const SORT_LABELS: Record<DealSort, string> = {
  updated_desc: 'Recently updated',
  amount_desc: 'Amount, high to low',
  amount_asc: 'Amount, low to high',
  close_date_asc: 'Expected close, soonest first',
};

function toId(value: string | null): number | undefined {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}

// The filters live in the URL (?q=&stageId=&ownerId=&sort=), so a filtered list can be shared.
function readFilters(params: URLSearchParams): DealFilters {
  const sort = params.get('sort') ?? '';
  return {
    q: params.get('q') || undefined,
    stageId: toId(params.get('stageId')),
    ownerId: toId(params.get('ownerId')),
    sort: Object.hasOwn(SORT_LABELS, sort) ? (sort as DealSort) : undefined,
  };
}

export function DealsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const deals = useDeals(filters);
  const stages = useStages();
  const users = useUsers();

  function setFilter(name: keyof DealFilters, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  const total = deals.data?.reduce((sum, deal) => sum + deal.amountCents, 0) ?? 0;

  return (
    <>
      <h1>Deals</h1>
      <div className="row">
        <input
          className="grow"
          type="search"
          placeholder="Search deals and companies"
          aria-label="Search deals and companies"
          maxLength={100}
          value={filters.q ?? ''}
          onChange={(event) => setFilter('q', event.target.value)}
        />
        <select
          aria-label="Stage"
          value={filters.stageId ?? ''}
          onChange={(event) => setFilter('stageId', event.target.value)}
        >
          <option value="">All stages</option>
          <Options items={stages.data ?? []} />
        </select>
        <select
          aria-label="Owner"
          value={filters.ownerId ?? ''}
          onChange={(event) => setFilter('ownerId', event.target.value)}
        >
          <option value="">All owners</option>
          <Options items={users.data ?? []} />
        </select>
        <select
          aria-label="Sort"
          value={filters.sort ?? 'updated_desc'}
          onChange={(event) => setFilter('sort', event.target.value)}
        >
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {deals.isPending && <Loading />}
      <ErrorMessage error={deals.error} />
      {deals.data && (
        <div className="panel">
          <table>
            <thead>
              <tr>
                <th>Deal</th>
                <th>Company</th>
                <th>Stage</th>
                <th>Owner</th>
                <th className="num">Amount</th>
                <th>Expected close</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {deals.data.map((deal) => (
                <tr key={deal.id}>
                  <td>
                    <Link to={`/deals/${deal.id}`}>{deal.title}</Link>
                  </td>
                  <td>{deal.company.name}</td>
                  <td>
                    <StageBadge stage={deal.stage} />
                  </td>
                  <td>{deal.owner.name}</td>
                  <td className="num">{formatMoney(deal.amountCents)}</td>
                  <td>{formatDate(deal.expectedCloseDate)}</td>
                  <td>{formatDate(deal.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">
            {formatDealCount(deals.data.length)} · {formatMoney(total)} total
          </p>
        </div>
      )}
    </>
  );
}
