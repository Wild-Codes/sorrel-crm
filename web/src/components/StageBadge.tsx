import type { Deal } from '../types';

export function StageBadge({ stage }: { stage: Deal['stage'] }) {
  return <span className={`badge badge-${stage.kind}`}>{stage.name}</span>;
}
