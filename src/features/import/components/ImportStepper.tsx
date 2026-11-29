import { Check } from "lucide-react";

interface ImportStepperProps {
  steps: { id: string; label: string }[];
  currentIndex: number;
}

export function ImportStepper({ steps, currentIndex }: ImportStepperProps) {
  return (
    <ol className="flex items-center gap-1 bg-white border border-zinc-100 rounded-2xl p-1.5 w-fit max-w-full overflow-x-auto">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li
            key={step.id}
            aria-current={active ? "step" : undefined}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-[11px] font-black transition-all whitespace-nowrap ${
              active ? "bg-zinc-900 text-white shadow-sm" : done ? "text-emerald-600" : "text-zinc-400"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                active
                  ? "bg-emerald-500 text-white"
                  : done
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-zinc-100 text-zinc-400"
              }`}
            >
              {done ? <Check size={11} strokeWidth={3} /> : index + 1}
            </span>
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}
