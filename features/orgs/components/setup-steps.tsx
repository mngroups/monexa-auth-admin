import { cn } from "@mono/utils";

const STEPS = ["Nama", "Aplikasi", "Orang pertama"] as const;

/** Where the guided setup is; `current` counts from 1. */
export function SetupSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Langkah penyiapan" className="flex gap-2">
      {STEPS.map((label, index) => {
        const step = index + 1;
        return (
          <li
            key={label}
            aria-current={step === current ? "step" : undefined}
            className={cn(
              "min-w-0 flex-1 border-t-2 pt-2 text-xs sm:text-sm",
              step <= current ? "border-primary" : "border-border text-muted-foreground",
              step === current && "font-semibold"
            )}
          >
            {step}. {label}
          </li>
        );
      })}
    </ol>
  );
}
