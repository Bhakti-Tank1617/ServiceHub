import { Check } from 'lucide-react';
import { REPAIR_STATUSES, STATUS_CONFIG } from '../utils/constants';

export default function RepairStepper({ status }) {
  const activeIdx = STATUS_CONFIG[status]?.stepIndex ?? 0;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto pb-2">
        {REPAIR_STATUSES.map((step, index) => {
          const isCompleted = index < activeIdx;
          const isCurrent = index === activeIdx;

          return (
            <div key={step} className="flex items-center flex-1 min-w-[78px] last:flex-none">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 border ${
                    isCompleted
                      ? 'bg-[#7C3AED] border-[#7C3AED] text-white shadow-sm shadow-[#7C3AED]/25'
                      : isCurrent
                        ? 'bg-[#171717] border-[#171717] text-white ring-4 ring-[#A78BFA]/30'
                        : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4" strokeWidth={2.5} /> : index + 1}
                </div>
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap ${
                    isCurrent
                      ? 'text-[#171717]'
                      : isCompleted
                        ? 'text-[#7C3AED]'
                        : 'text-slate-400'
                  }`}
                >
                  {step}
                </span>
              </div>

              {index < REPAIR_STATUSES.length - 1 && (
                <div className="flex-1 h-[3px] mx-2 -mt-6 rounded-full bg-slate-200/80 overflow-hidden min-w-[20px]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      index < activeIdx ? 'w-full bg-gradient-to-r from-[#7C3AED] to-[#A78BFA]' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
