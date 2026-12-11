import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BloodPressureControl } from "@/types/BloodPressure/BloodPressure";
import { chronological, formatDate, formatShortDate } from "./bloodPressure.utils";

const SYSTOLIC_COLOR = "#0f766e";
const DIASTOLIC_COLOR = "#64748b";

interface Props {
  controls: BloodPressureControl[];
}

export const BloodPressureChart = ({ controls }: Props) => {
  const data = chronological(controls).map((control) => ({
    key: `${control.date} ${control.time}`,
    label: formatShortDate(control.date),
    fullLabel: `${formatDate(control.date)} ${control.time}`,
    Sistólica: control.systolic,
    Diastólica: control.diastolic,
  }));

  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Evolución de la presión sistólica y diastólica en el período"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
          <CartesianGrid stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="key"
            tickFormatter={(_, index) => data[index]?.label ?? ""}
            tick={{ fontSize: 12, fill: "#64748b" }}
            tickLine={false}
            axisLine={{ stroke: "#cbd5e1" }}
          />
          <YAxis
            domain={[
              (min: number) => Math.floor((min - 5) / 10) * 10,
              (max: number) => Math.ceil((max + 5) / 10) * 10,
            ]}
            tickCount={6}
            tick={{ fontSize: 12, fill: "#64748b" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            labelFormatter={(_, payload) =>
              (payload?.[0]?.payload as { fullLabel?: string } | undefined)
                ?.fullLabel ?? ""
            }
            formatter={(value: number) => `${value} mmHg`}
          />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: 13 }} />
          <Line
            type="monotone"
            dataKey="Sistólica"
            stroke={SYSTOLIC_COLOR}
            strokeWidth={2}
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="Diastólica"
            stroke={DIASTOLIC_COLOR}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={{ r: 3 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
