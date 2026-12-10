import { Link, useParams } from 'react-router';
import { ApiError } from '../api';
import { ActivityForm } from '../components/ActivityForm';
import { DealForm } from '../components/DealForm';
import { StageBadge } from '../components/StageBadge';
import { ErrorMessage, Loading } from '../components/Status';
import { Timeline } from '../components/Timeline';
import { formatDate, formatMoney } from '../format';
import { useDeal, useStages, useUpdateDeal, useUsers } from '../hooks';
import type { DealDetail, Stage, User } from '../types';

export function DealPage() {
  const id = Number(useParams().id);
  const deal = useDeal(id);
  const users = useUsers();
  const stages = useStages();

  // The API answers 404 for a deal that does not exist and 400 for an id that is not a number.
  if (deal.error instanceof ApiError && [400, 404].includes(deal.error.status)) {
    return (
      <p className="muted">
        This deal does not exist. <Link to="/deals">Back to all deals</Link>
      </p>
    );
  }
  if (deal.isPending || users.isPending || stages.isPending) return <Loading />;
  if (deal.isError || users.isError || stages.isError) {
    return <ErrorMessage error={deal.error ?? users.error ?? stages.error} />;
  }

  return <DealView key={deal.data.id} deal={deal.data} users={users.data} stages={stages.data} />;
}

function DealView({ deal, users, stages }: { deal: DealDetail; users: User[]; stages: Stage[] }) {
  const updateDeal = useUpdateDeal();
  const { company, contact } = deal;

  return (
    <>
      <header className="row">
        <h1 className="grow">{deal.title}</h1>
        <strong className="deal-amount">{formatMoney(deal.amountCents)}</strong>
        <StageBadge stage={deal.stage} />
      </header>
      <div className="deal-layout">
        <div className="stack">
          <section className="panel">
            <h2>Details</h2>
            <dl className="facts">
              <dt>Company</dt>
              <dd>
                {company.name} · {company.industry}
                {company.website && (
                  <>
                    {' · '}
                    <a href={company.website} target="_blank" rel="noreferrer">
                      {company.website.replace(/^https?:\/\//, '')}
                    </a>
                  </>
                )}
              </dd>
              <dt>Contact</dt>
              <dd>
                {contact ? [contact.name, contact.title].filter(Boolean).join(', ') : '—'}
                {contact?.email && (
                  <>
                    {' · '}
                    <a href={`mailto:${contact.email}`}>{contact.email}</a>
                  </>
                )}
              </dd>
              <dt>Owner</dt>
              <dd>{deal.owner.name}</dd>
              <dt>Expected close</dt>
              <dd>{formatDate(deal.expectedCloseDate)}</dd>
              <dt>In stage since</dt>
              <dd>{formatDate(deal.stageEnteredAt)}</dd>
              {deal.stage.kind !== 'open' && (
                <>
                  <dt>Closed on</dt>
                  <dd>{formatDate(deal.closedAt)}</dd>
                </>
              )}
            </dl>
          </section>
          <section className="panel">
            <h2>Edit deal</h2>
            {/* The key gives the form fresh fields whenever the deal has changed on the server. */}
            <DealForm
              key={deal.updatedAt}
              initial={{
                title: deal.title,
                ownerId: deal.owner.id,
                stageId: deal.stage.id,
                amountCents: deal.amountCents,
                expectedCloseDate: deal.expectedCloseDate,
              }}
              users={users}
              stages={stages}
              submitLabel="Save changes"
              isSaving={updateDeal.isPending}
              error={updateDeal.error}
              onSubmit={(changes) => updateDeal.mutate({ id: deal.id, changes })}
            />
          </section>
        </div>
        <section className="panel">
          <h2>Activity</h2>
          <ActivityForm dealId={deal.id} />
          <Timeline activities={deal.activities} />
        </section>
      </div>
    </>
  );
}
