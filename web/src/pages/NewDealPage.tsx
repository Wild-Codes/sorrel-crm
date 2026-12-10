import { useState } from 'react';
import { useNavigate } from 'react-router';
import { DealForm } from '../components/DealForm';
import { Options } from '../components/Options';
import { ErrorMessage, Loading } from '../components/Status';
import { useCompanies, useCreateDeal, useCurrentUser, useStages, useUsers } from '../hooks';

export function NewDealPage() {
  const navigate = useNavigate();
  const users = useUsers();
  const stages = useStages();
  const companies = useCompanies();
  const currentUser = useCurrentUser();
  const createDeal = useCreateDeal();
  const [companyId, setCompanyId] = useState('');
  const [contactId, setContactId] = useState('');

  if (users.isPending || stages.isPending || companies.isPending) return <Loading />;
  if (users.isError || stages.isError || companies.isError) {
    return <ErrorMessage error={users.error ?? stages.error ?? companies.error} />;
  }

  const company = companies.data.find((option) => option.id === Number(companyId));
  const firstOpenStage = stages.data.find((stage) => stage.kind === 'open');

  return (
    <section className="panel narrow">
      <h1>New deal</h1>
      <DealForm
        initial={{ ownerId: currentUser?.id, stageId: firstOpenStage?.id }}
        users={users.data}
        stages={stages.data}
        submitLabel="Create deal"
        isSaving={createDeal.isPending}
        error={createDeal.error}
        onSubmit={(fields) =>
          createDeal.mutate(
            { ...fields, companyId: Number(companyId), contactId: Number(contactId) || undefined },
            { onSuccess: (deal) => navigate(`/deals/${deal.id}`) },
          )
        }
      >
        <label>
          Company
          <select
            required
            value={companyId}
            onChange={(event) => {
              setCompanyId(event.target.value);
              setContactId('');
            }}
          >
            <option value="">Choose a company</option>
            <Options items={companies.data} />
          </select>
        </label>
        <label>
          Contact
          <select value={contactId} onChange={(event) => setContactId(event.target.value)}>
            <option value="">No contact</option>
            <Options items={company?.contacts ?? []} />
          </select>
        </label>
      </DealForm>
    </section>
  );
}
