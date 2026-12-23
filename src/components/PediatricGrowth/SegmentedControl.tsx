import { cn } from "@/lib/utils";

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  /** null: ninguna elegida todavía. */
  value: T | null;
  options: Option<T>[];
  onChange: (value: T) => void;
  className?: string;
}

/** Dos o tres opciones excluyentes, con el mismo aspecto que las pestañas de shadcn. */
export const SegmentedControl = <T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: Props<T>) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={cn(
      "inline-flex h-9 items-center rounded-lg border border-slate-200 bg-slate-100 p-1",
      className
    )}
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex h-7 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            active
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);
