import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { OpportunityStatus } from '../../types';

export const PIPELINE_STAGES: OpportunityStatus[] = [
  'Nouveau contact',
  'En discussion',
  'Devis à préparer',
  'Devis envoyé',
  'Négociation',
  'Gagné',
  'Perdu',
];

interface SalesforceStylePipelineProps {
  currentStatus: OpportunityStatus;
  onStageClick: (stage: OpportunityStatus) => void;
  canEdit?: boolean;
  onMarkComplete?: () => void;
}

const SHORT_LABELS: Partial<Record<OpportunityStatus, string>> = {
  'Nouveau contact': 'Nouveau',
  'En discussion': 'Discussion',
  'Devis à préparer': 'Devis à préparer',
  'Devis envoyé': 'Devis envoyé',
  Négociation: 'Négociation',
  Gagné: 'Gagné',
  Perdu: 'Perdu',
};

export const SalesforceStylePipeline: React.FC<SalesforceStylePipelineProps> = ({
  currentStatus,
  onStageClick,
  canEdit = false,
  onMarkComplete,
}) => {
  const currentIndex = PIPELINE_STAGES.indexOf(currentStatus);
  const isLost = currentStatus === 'Perdu';
  const isWon = currentStatus === 'Gagné';

  const nextStage =
    !isLost && !isWon && currentIndex >= 0 && currentIndex < PIPELINE_STAGES.length - 2
      ? PIPELINE_STAGES[currentIndex + 1]
      : null;

  return (
    <div className="mt-5">
      <div className="text-[10px] uppercase tracking-wider text-[#7A7A7A] mb-2.5 font-medium">
        Progression Pipeline Commercial
      </div>

      <div className="flex items-stretch gap-2">
        <div className="flex-1 min-w-0 overflow-x-auto">
          <div className="flex items-stretch h-9 min-w-[640px]">
            {PIPELINE_STAGES.map((stage, idx) => {
              const isCurrent = currentStatus === stage;
              const isPassed = !isLost && currentIndex > idx;
              const isLostCurrent = isLost && stage === 'Perdu';
              const isFirst = idx === 0;
              const isLast = idx === PIPELINE_STAGES.length - 1;

              let fill = 'bg-white dark:bg-zinc-800';
              let text = 'text-[#5C5C5C] dark:text-zinc-300';
              let border = 'border border-[#D4D0C8] dark:border-zinc-600';

              if (isCurrent && isLostCurrent) {
                fill = 'bg-rose-600';
                text = 'text-white';
                border = 'border border-rose-600';
              } else if (isCurrent) {
                fill = 'bg-[#D99A00]';
                text = 'text-white';
                border = 'border border-[#D99A00]';
              } else if (isPassed) {
                fill = 'bg-[#E8C56A]';
                text = 'text-[#5A4200]';
                border = 'border border-[#E8C56A]';
              }

              const clipPath = isFirst
                ? 'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)'
                : isLast
                  ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 10px 50%)'
                  : 'polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%, 10px 50%)';

              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => canEdit && onStageClick(stage)}
                  disabled={!canEdit}
                  title={canEdit ? `Passer à : ${stage}` : stage}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`
                    relative flex-1 min-w-0 h-full flex items-center justify-center gap-1 px-2
                    text-[10px] font-semibold leading-tight transition-all
                    ${fill} ${text} ${border}
                    ${canEdit ? 'cursor-pointer hover:brightness-[0.97]' : 'cursor-default'}
                    ${!isFirst ? '-ml-[1px]' : ''}
                    ${isFirst ? 'rounded-l-md' : ''}
                    ${isLast ? 'rounded-r-md' : ''}
                  `}
                  style={{
                    clipPath,
                    zIndex: isCurrent ? 3 : isPassed ? 2 : 1,
                  }}
                >
                  <span
                    className={`truncate px-1 ${!isFirst ? 'pl-2' : ''} ${!isLast ? 'pr-2' : ''}`}
                  >
                    {isPassed && (
                      <Check className="w-3 h-3 inline-block mr-0.5 -mt-0.5 shrink-0" strokeWidth={3} />
                    )}
                    {SHORT_LABELS[stage] || stage}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {canEdit && nextStage && onMarkComplete && (
          <button
            type="button"
            onClick={onMarkComplete}
            className="shrink-0 self-center inline-flex items-center gap-1 px-3 py-2 rounded-md text-[11px] font-semibold bg-[#D99A00] text-white hover:bg-[#C48A00] transition-colors cursor-pointer shadow-xs whitespace-nowrap"
            title={`Marquer comme terminé → ${nextStage}`}
          >
            Marquer terminé
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
