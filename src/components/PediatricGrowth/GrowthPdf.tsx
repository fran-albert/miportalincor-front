import {
  Circle,
  Document,
  Image,
  Line,
  Page,
  Polyline,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  GrowthMeasurement,
  GrowthReferenceLine,
  TargetHeight,
} from "@/types/Pediatric-Growth/PediatricGrowth";
import {
  ACCENT,
  LINE_COLOR,
  MEDIAN_COLOR,
  OUT_OF_RANGE,
  formatXTick,
  percentileLabel,
  xTicks,
  yScale,
  type XDomain,
} from "./chart.utils";
import {
  formatBmi,
  formatCm,
  formatDate,
  formatIndicator,
  formatKg,
  formatMeasurementAge,
  formatNumber,
  isOutOfRange,
  type PatientPoint,
  type ValueMode,
} from "./growth.utils";
import type { GrowthIndicatorResult } from "@/types/Pediatric-Growth/PediatricGrowth";

const LOGO_SRC =
  "https://res.cloudinary.com/dfoqki8kt/image/upload/v1747680733/jzpshzgbcrtne9fbkhxm.png";
const PLOT_LEFT = 36;
const PLOT_TOP = 8;
const PLOT_WIDTH = 440;
const PLOT_HEIGHT = 250;

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#0f172a" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: ACCENT,
    paddingBottom: 10,
    marginBottom: 12,
  },
  logo: { width: 125, height: 45 },
  headerRight: { alignItems: "flex-end" },
  title: { fontSize: 15, fontWeight: "bold" },
  subtitle: { fontSize: 9, color: "#475569", marginTop: 2 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", marginBottom: 2 },
  meta: { marginRight: 16, marginBottom: 3, fontSize: 10 },
  metaLabel: { fontWeight: "bold" },
  sectionTitle: { marginTop: 14, marginBottom: 6, fontSize: 12, fontWeight: "bold" },
  note: { fontSize: 8, color: "#64748b", marginTop: 2 },
  table: { borderWidth: 1, borderColor: "#cbd5e1" },
  headerRow: { flexDirection: "row", backgroundColor: "#f1f5f9" },
  row: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#e2e8f0" },
  cell: { flex: 1, paddingVertical: 4, paddingHorizontal: 3, textAlign: "center", fontSize: 9 },
  ageCell: { flex: 1.6, paddingVertical: 4, paddingHorizontal: 3, textAlign: "center", fontSize: 9 },
  headCell: { flex: 1, paddingVertical: 5, textAlign: "center", fontWeight: "bold", fontSize: 9 },
  headAgeCell: { flex: 1.6, paddingVertical: 5, textAlign: "center", fontWeight: "bold", fontSize: 9 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    fontSize: 8,
    color: "#64748b",
    textAlign: "center",
  },
});

export interface GrowthPdfChart {
  title: string;
  unit: string;
  domain: XDomain;
  lines: GrowthReferenceLine[];
  points: PatientPoint[];
  sourceNote: string;
}

export interface GrowthPdfProps {
  patientName: string;
  sexText: string;
  birthIso: string;
  ageText: string;
  referenceText: string;
  mode: ValueMode;
  measurements: GrowthMeasurement[];
  targetHeight: TargetHeight | null;
  parentsText: string | null;
  chart: GrowthPdfChart | null;
}

const withIndicator = (
  text: string,
  result: GrowthIndicatorResult | undefined,
  mode: ValueMode
): string => {
  const indicator = text === "—" ? null : formatIndicator(result, mode);
  return indicator ? `${text} (${indicator})` : text;
};

const Chart = ({ chart, targetHeight }: { chart: GrowthPdfChart; targetHeight: TargetHeight | null }) => {
  const showTarget = Boolean(targetHeight) && chart.domain.unit === "days" && chart.domain.to >= 18 * 365;
  const scale = yScale(
    chart.lines,
    chart.points,
    chart.domain,
    showTarget && targetHeight ? [targetHeight.minCm, targetHeight.maxCm] : []
  );
  const toX = (x: number) =>
    PLOT_LEFT + ((x - chart.domain.from) / (chart.domain.to - chart.domain.from)) * PLOT_WIDTH;
  const toY = (y: number) =>
    PLOT_TOP + PLOT_HEIGHT - ((y - scale.min) / (scale.max - scale.min)) * PLOT_HEIGHT;
  const points = chart.points.filter((point) => point.x >= chart.domain.from && point.x <= chart.domain.to);

  return (
    <Svg width={PLOT_LEFT + PLOT_WIDTH + 34} height={PLOT_TOP + PLOT_HEIGHT + 22}>
      {scale.ticks.map((tick) => (
        <Line
          key={`gy-${tick}`}
          x1={PLOT_LEFT}
          x2={PLOT_LEFT + PLOT_WIDTH}
          y1={toY(tick)}
          y2={toY(tick)}
          stroke="#e2e8f0"
          strokeWidth={0.5}
        />
      ))}
      {scale.ticks.map((tick) => (
        <Text
          key={`ty-${tick}`}
          x={PLOT_LEFT - 4}
          y={toY(tick) + 3}
          textAnchor="end"
          style={{ fontSize: 7 }}
          fill="#64748b"
        >
          {formatNumber(tick, 1)}
        </Text>
      ))}
      {xTicks(chart.domain).map((tick) => (
        <Line
          key={`gx-${tick}`}
          x1={toX(tick)}
          x2={toX(tick)}
          y1={PLOT_TOP}
          y2={PLOT_TOP + PLOT_HEIGHT}
          stroke="#f1f5f9"
          strokeWidth={0.5}
        />
      ))}
      {xTicks(chart.domain).map((tick) => (
        <Text
          key={`tx-${tick}`}
          x={toX(tick)}
          y={PLOT_TOP + PLOT_HEIGHT + 12}
          textAnchor="middle"
          style={{ fontSize: 7 }}
          fill="#64748b"
        >
          {formatXTick(chart.domain, tick)}
        </Text>
      ))}
      {showTarget && targetHeight && (
        <Rect
          x={PLOT_LEFT + PLOT_WIDTH - 8}
          y={toY(targetHeight.maxCm)}
          width={8}
          height={toY(targetHeight.minCm) - toY(targetHeight.maxCm)}
          fill={ACCENT}
          fillOpacity={0.25}
        />
      )}
      {chart.lines.map((line) =>
        line.points.length > 1 ? (
          <Polyline
            key={`l-${line.percentile}`}
            points={line.points.map((point) => `${toX(point.x)},${toY(point.y)}`).join(" ")}
            stroke={line.percentile === 50 ? MEDIAN_COLOR : LINE_COLOR}
            strokeWidth={line.percentile === 50 ? 1.1 : 0.7}
            fill="none"
          />
        ) : null
      )}
      {chart.lines.map((line) => {
        const last = line.points[line.points.length - 1];
        return last ? (
          <Text
            key={`p-${line.percentile}`}
            x={toX(last.x) + 3}
            y={toY(last.y) + 2.5}
            style={{ fontSize: 7 }}
            fill="#64748b"
          >
            {percentileLabel(line.percentile)}
          </Text>
        ) : null;
      })}
      {points.length > 1 && (
        <Polyline
          points={points.map((point) => `${toX(point.x)},${toY(point.y)}`).join(" ")}
          stroke={ACCENT}
          strokeWidth={1.4}
          fill="none"
        />
      )}
      {points.map((point) => (
        <Circle
          key={`c-${point.id}`}
          cx={toX(point.x)}
          cy={toY(point.y)}
          r={2.6}
          fill={isOutOfRange(point.result) ? OUT_OF_RANGE : ACCENT}
        />
      ))}
    </Svg>
  );
};

export const GrowthPdfDocument = ({
  patientName,
  sexText,
  birthIso,
  ageText,
  referenceText,
  mode,
  measurements,
  targetHeight,
  parentsText,
  chart,
}: GrowthPdfProps) => (
  <Document title={`Crecimiento - ${patientName}`}>
    <Page size="A4" style={styles.page}>
      <View style={styles.header}>
        <Image src={LOGO_SRC} style={styles.logo} />
        <View style={styles.headerRight}>
          <Text style={styles.title}>Control de crecimiento</Text>
          <Text style={styles.subtitle}>Referencia {referenceText}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.meta}>
          <Text style={styles.metaLabel}>Paciente: </Text>
          {patientName}
        </Text>
        <Text style={styles.meta}>
          <Text style={styles.metaLabel}>Sexo: </Text>
          {sexText}
        </Text>
        <Text style={styles.meta}>
          <Text style={styles.metaLabel}>Nacimiento: </Text>
          {formatDate(birthIso)} ({ageText})
        </Text>
      </View>
      {(parentsText || targetHeight) && (
        <View style={styles.metaRow}>
          {parentsText && <Text style={styles.meta}>{parentsText}</Text>}
          {targetHeight && (
            <Text style={styles.meta}>
              <Text style={styles.metaLabel}>Talla diana: </Text>
              {formatCm(targetHeight.cm)} ({formatNumber(targetHeight.minCm, 1)} a{" "}
              {formatCm(targetHeight.maxCm)})
            </Text>
          )}
        </View>
      )}

      {chart && (
        <View wrap={false}>
          <Text style={styles.sectionTitle}>
            {chart.title} ({chart.unit})
          </Text>
          <Chart chart={chart} targetHeight={targetHeight} />
          <Text style={styles.note}>{chart.sourceNote}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Controles</Text>
      <View style={styles.table}>
        <View style={styles.headerRow}>
          <Text style={styles.headCell}>Fecha</Text>
          <Text style={styles.headAgeCell}>Edad</Text>
          <Text style={styles.headCell}>Peso</Text>
          <Text style={styles.headCell}>Talla</Text>
          <Text style={styles.headCell}>PC</Text>
          <Text style={styles.headCell}>IMC</Text>
        </View>
        {measurements.map((measurement) => (
          <View key={measurement.id} style={styles.row} wrap={false}>
            <Text style={styles.cell}>{formatDate(measurement.date)}</Text>
            <Text style={styles.ageCell}>{formatMeasurementAge(birthIso, measurement)}</Text>
            <Text style={styles.cell}>
              {withIndicator(formatKg(measurement.weightKg), measurement.indicators.WFA, mode)}
            </Text>
            <Text style={styles.cell}>
              {withIndicator(formatCm(measurement.heightCm), measurement.indicators.LHFA, mode)}
            </Text>
            <Text style={styles.cell}>
              {withIndicator(formatCm(measurement.headCircumferenceCm), measurement.indicators.HCFA, mode)}
            </Text>
            <Text style={styles.cell}>
              {withIndicator(formatBmi(measurement.bmi), measurement.indicators.BMIFA, mode)}
            </Text>
          </View>
        ))}
      </View>

      <Text
        style={styles.footer}
        fixed
        render={({ pageNumber, totalPages }) =>
          `Incor Centro Médico · Página ${pageNumber} de ${totalPages}`
        }
      />
    </Page>
  </Document>
);
