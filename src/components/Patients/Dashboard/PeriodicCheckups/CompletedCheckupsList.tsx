import { format, parseISO } from "date-fns";
import { CheckupCompletion } from "@/types/Periodic-Checkup/PeriodicCheckup";

interface CompletedCheckupsListProps {
  completions: CheckupCompletion[];
  title?: string;
}

export function CompletedCheckupsList({
  completions,
  title = "Controles hechos",
}: CompletedCheckupsListProps) {
  if (completions.length === 0) return null;

  return (
    <div className="mt-3 text-sm">
      <p className="text-gray-500">{title}</p>
      <ul className="mt-1 space-y-1">
        {completions.map((completion) => (
          <li key={completion.id}>
            <span className="font-medium">
              {format(parseISO(completion.completedDate), "dd/MM/yyyy")}
            </span>
            {completion.notes && (
              <span className="text-gray-600"> · {completion.notes}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
