import {
  Circle,
  Document,
  Image,
  Line,
  Page,
  Polyline,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  BloodPressureControl,
  BloodPressurePeriod,
  BloodPressureSummary,
} from "@/types/BloodPressure/BloodPressure";
import {
  chartGeometry,
  chronological,
  formatAverage,
  formatDate,
  formatPeriod,
} from "./bloodPressure.utils";

const LOGO_SRC =
  "https://res.cloudinary.com/dfoqki8kt/image/upload/v1747680733/jzpshzgbcrtne9fbkhxm.png";
const SYSTOLIC_COLOR = "#0f766e";
const DIASTOLIC_COLOR = "#64748b";
const CHART_WIDTH = 470;
const CHART_HEIGHT = 170;
const CHART_LEFT = 30;
const CHART_TOP = 10;

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#0f172a" },
  logo: { width: 125, height: 45, marginBottom: 14 },
  title: { fontSize: 17, fontWeight: "bold", marginBottom: 12 },
  meta: { marginBottom: 3, fontSize: 11 },
  metaLabel: { fontWeight: "bold" },
  table: { marginTop: 14, borderWidth: 1, borderColor: "#cbd5e1" },
  row: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#e2e8f0" },
  headerRow: { flexDirection: "row", backgroundColor: "#f1f5f9" },
  cell: { flex: 1, paddingVertical: 5, textAlign: "center" },
  headerCell: { flex: 1, paddingVertical: 6, textAlign: "center", fontWeight: "bold" },
  summary: { marginTop: 12, fontSize: 12, fontWeight: "bold" },
  sectionTitle: { marginTop: 22, marginBottom: 6, fontSize: 13, fontWeight: "bold" },
  legend: { flexDirection: "row", marginBottom: 4 },
  legendItem: { flexDirection: "row", alignItems: "center", marginRight: 16 },
  legendSwatch: { width: 14, height: 2, marginRight: 5 },
  empty: { marginTop: 18, color: "#64748b" },
});

export interface BloodPressurePdfProps {
  patientName: string;
  period: BloodPressurePeriod;
  controls: BloodPressureControl[];
  summary: BloodPressureSummary;
  responsible?: string;
}

const EvolutionChart = ({ controls }: { controls: BloodPressureControl[] }) => {
  const { points, ticks } = chartGeometry(controls, CHART_WIDTH, CHART_HEIGHT);
  const line = (key: "systolicY" | "diastolicY") =>
    points.map((point) => `${CHART_LEFT + point.x},${CHART_TOP + point[key]}`).join(" ");
  const labelEvery = Math.max(1, Math.ceil(points.length / 10));

  return (
    <Svg width={CHART_LEFT + CHART_WIDTH + 20} height={CHART_TOP + CHART_HEIGHT + 24}>
      {ticks.map((tick) => (
        <Line
          key={`grid-${tick.value}`}
          x1={CHART_LEFT}
          x2={CHART_LEFT + CHART_WIDTH}
          y1={CHART_TOP + tick.y}
          y2={CHART_TOP + tick.y}
          stroke="#e2e8f0"
          strokeWidth={0.6}
        />
      ))}
      {ticks.map((tick) => (
        <Text
          key={`tick-${tick.value}`}
          x={CHART_LEFT - 6}
          y={CHART_TOP + tick.y + 3}
          textAnchor="end"
          style={{ fontSize: 8 }}
          fill="#64748b"
        >
          {String(tick.value)}
        </Text>
      ))}
      {points.length > 1 && (
        <Polyline points={line("systolicY")} stroke={SYSTOLIC_COLOR} strokeWidth={1.6} fill="none" />
      )}
      {points.length > 1 && (
        <Polyline
          points={line("diastolicY")}
          stroke={DIASTOLIC_COLOR}
          strokeWidth={1.6}
          strokeDasharray="4 3"
          fill="none"
        />
      )}
      {points.map((point, index) => (
        <Circle
          key={`s-${index}`}
          cx={CHART_LEFT + point.x}
          cy={CHART_TOP + point.systolicY}
          r={2.2}
          fill={SYSTOLIC_COLOR}
        />
      ))}
      {points.map((point, index) => (
        <Circle
          key={`d-${index}`}
          cx={CHART_LEFT + point.x}
          cy={CHART_TOP + point.diastolicY}
          r={2.2}
          fill={DIASTOLIC_COLOR}
        />
      ))}
      {points.map((point, index) =>
        index % labelEvery === 0 ? (
          <Text
            key={`x-${index}`}
            x={CHART_LEFT + point.x}
            y={CHART_TOP + CHART_HEIGHT + 14}
            textAnchor="middle"
            style={{ fontSize: 8 }}
            fill="#64748b"
          >
            {point.label}
          </Text>
        ) : null
      )}
    </Svg>
  );
};

export const BloodPressurePdfDocument = ({
  patientName,
  period,
  controls,
  summary,
  responsible = "Enfermería INCOR",
}: BloodPressurePdfProps) => {
  const ordered = chronological(controls);

  return (
    <Document title={`Control de presión arterial - ${patientName}`}>
      <Page size="A4" style={styles.page}>
        <Image src={LOGO_SRC} style={styles.logo} />
        <Text style={styles.title}>Control y seguimiento de presión arterial</Text>
        <Text style={styles.meta}>
          <Text style={styles.metaLabel}>Paciente: </Text>
          {patientName}
        </Text>
        <Text style={styles.meta}>
          <Text style={styles.metaLabel}>Período: </Text>
          {formatPeriod(period)}
        </Text>
        <Text style={styles.meta}>
          <Text style={styles.metaLabel}>Responsable: </Text>
          {responsible}
        </Text>

        {ordered.length === 0 ? (
          <Text style={styles.empty}>No hay controles cargados en este período.</Text>
        ) : (
          <>
            <View style={styles.table}>
              <View style={styles.headerRow}>
                <Text style={styles.headerCell}>Fecha</Text>
                <Text style={styles.headerCell}>Hora</Text>
                <Text style={styles.headerCell}>PAS (mmHg)</Text>
                <Text style={styles.headerCell}>PAD (mmHg)</Text>
              </View>
              {ordered.map((control) => (
                <View key={control.id} style={styles.row} wrap={false}>
                  <Text style={styles.cell}>{formatDate(control.date)}</Text>
                  <Text style={styles.cell}>{control.time}</Text>
                  <Text style={styles.cell}>{control.systolic}</Text>
                  <Text style={styles.cell}>{control.diastolic}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.summary}>
              Promedio del período: {formatAverage(summary)} | Total de controles:{" "}
              {summary.count}
            </Text>

            <View wrap={false}>
              <Text style={styles.sectionTitle}>Evolución de la presión arterial</Text>
              <View style={styles.legend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendSwatch, { backgroundColor: SYSTOLIC_COLOR }]} />
                  <Text>Sistólica</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendSwatch, { backgroundColor: DIASTOLIC_COLOR }]} />
                  <Text>Diastólica</Text>
                </View>
              </View>
              <EvolutionChart controls={ordered} />
            </View>
          </>
        )}
      </Page>
    </Document>
  );
};
