import {
  Circle,
  Defs,
  Document,
  Ellipse,
  G,
  Image,
  Line,
  LinearGradient,
  Page,
  Path,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  GrowthIndicatorResult,
  GrowthMeasurement,
  GrowthReferenceLine,
  GrowthSex,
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
import { SHADOW_COLOR, buildFigure, figureGradients, type FigurePaint } from "./figure";
import {
  formatCm,
  formatDate,
  formatIndicator,
  formatKg,
  formatMeasurementAge,
  formatNumber,
  isOutOfRange,
  percentileWords,
  type PatientPoint,
  type ValueMode,
} from "./growth.utils";

const LOGO_SRC =
  "https://res.cloudinary.com/dfoqki8kt/image/upload/v1747680733/jzpshzgbcrtne9fbkhxm.png";
const CONTENT_WIDTH = 523;

const styles = StyleSheet.create({
  page: { paddingTop: 32, paddingBottom: 52, paddingHorizontal: 36, fontSize: 10, color: "#0f172a" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: ACCENT,
  },
  logo: { width: 118, height: 42 },
  headerRight: { alignItems: "flex-end" },
  title: { fontSize: 15, fontFamily: "Helvetica-Bold" },
  subtitle: { fontSize: 9, color: "#64748b", marginTop: 2 },
  band: {
    flexDirection: "row",
    marginTop: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  bandItem: { flex: 1, paddingRight: 8 },
  bandLabel: { fontSize: 7.5, color: "#64748b", marginBottom: 2, textTransform: "uppercase" },
  bandValue: { fontSize: 10, fontFamily: "Helvetica-Bold" },
  bandSub: { fontSize: 8.5, color: "#475569", marginTop: 1 },
  sectionTitle: { marginTop: 16, marginBottom: 6, fontSize: 12, fontFamily: "Helvetica-Bold" },
  sectionHint: { fontSize: 8.5, color: "#64748b", marginBottom: 6 },
  summary: { flexDirection: "row", alignItems: "flex-end" },
  summaryValues: { flex: 1, marginLeft: 18 },
  valueRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  valueLabel: { width: 60, color: "#475569", fontSize: 10 },
  valueNumber: { width: 90, fontSize: 15, fontFamily: "Helvetica-Bold" },
  valueWords: { flex: 1, fontSize: 9.5, color: "#475569" },
  valueWarn: { flex: 1, fontSize: 9.5, color: "#c2410c", fontFamily: "Helvetica-Bold" },
  summaryNote: { marginTop: 8, fontSize: 9, color: "#475569" },
  chartNote: { fontSize: 8, color: "#64748b", marginTop: 4 },
  table: { borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 3 },
  headRow: { flexDirection: "row", backgroundColor: "#f1f5f9" },
  row: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#e2e8f0" },
  rowFirst: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#e2e8f0", backgroundColor: "#f8fafc" },
  dateCell: { width: 120, paddingVertical: 5, paddingHorizontal: 6 },
  cell: { flex: 1, paddingVertical: 5, paddingHorizontal: 6, textAlign: "right" },
  headCell: { flex: 1, paddingVertical: 6, paddingHorizontal: 6, textAlign: "right", fontFamily: "Helvetica-Bold", fontSize: 8.5 },
  headDateCell: { width: 120, paddingVertical: 6, paddingHorizontal: 6, fontFamily: "Helvetica-Bold", fontSize: 8.5 },
  cellMain: { fontSize: 10 },
  cellSub: { fontSize: 8, color: "#64748b", marginTop: 1 },
  cellWarn: { fontSize: 8, color: "#c2410c", marginTop: 1 },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 6,
    fontSize: 8,
    color: "#64748b",
  },
});

export interface GrowthPdfChart {
  title: string;
  unit: string;
  domain: XDomain;
  lines: GrowthReferenceLine[];
  points: PatientPoint[];
  sourceNote: string;
  showTarget: boolean;
}

export interface GrowthPdfProps {
  patientName: string;
  sex: GrowthSex | null;
  sexText: string;
  birthIso: string;
  ageDays: number;
  ageText: string;
  referenceText: string;
  mode: ValueMode;
  issuedAt: string;
  issuedBy: string | null;
  measurements: GrowthMeasurement[];
  targetHeight: TargetHeight | null;
  birthText: string | null;
  charts: GrowthPdfChart[];
}

const FigurePdf = ({ sex, ageDays }: { sex: GrowthSex | null; ageDays: number }) => {
  const shapes = buildFigure(sex, ageDays);
  const size = 120;
  const fill = (paint: FigurePaint) => (paint === "shadow" ? SHADOW_COLOR : `url(#pdf-${paint})`);
  return (
    <Svg width={90} height={size + 6}>
      <Defs>
        {figureGradients(false).map((gradient) =>
          gradient.type === "radial" ? (
            <RadialGradient key={gradient.id} id={`pdf-${gradient.id}`} cx="35%" cy="30%" r="80%">
              {gradient.stops.map((stop) => (
                <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
              ))}
            </RadialGradient>
          ) : (
            <LinearGradient key={gradient.id} id={`pdf-${gradient.id}`} x1="0" y1="0" x2="1" y2="0.3">
              {gradient.stops.map((stop) => (
                <Stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
              ))}
            </LinearGradient>
          )
        )}
      </Defs>
      <G transform={`translate(45, 3) scale(${size})`}>
        {shapes.map((shape, index) => {
          if (shape.kind === "ellipse") {
            return (
              <Ellipse
                key={index}
                cx={shape.cx}
                cy={shape.cy}
                rx={shape.rx}
                ry={shape.ry}
                fill={fill(shape.paint)}
                fillOpacity={shape.paint === "shadow" ? 0.12 : 1}
              />
            );
          }
          if (shape.kind === "rect") {
            return (
              <Rect
                key={index}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                rx={shape.r}
                ry={shape.r}
                fill={fill(shape.paint)}
              />
            );
          }
          return <Path key={index} d={shape.d} fill={fill(shape.paint)} />;
        })}
      </G>
    </Svg>
  );
};

const indicatorText = (result: GrowthIndicatorResult | undefined, mode: ValueMode): string | null => {
  const indicator = formatIndicator(result, mode);
  return indicator ? `${indicator} · ${percentileWords(result)}` : null;
};

const SummaryRow = ({
  label,
  value,
  result,
  mode,
}: {
  label: string;
  value: string | null;
  result: GrowthIndicatorResult | undefined;
  mode: ValueMode;
}) => (
  <View style={styles.valueRow}>
    <Text style={styles.valueLabel}>{label}</Text>
    <Text style={styles.valueNumber}>{value ?? "—"}</Text>
    <Text style={isOutOfRange(result) ? styles.valueWarn : styles.valueWords}>
      {value ? indicatorText(result, mode) ?? "" : ""}
    </Text>
  </View>
);

const PLOT_LEFT = 34;
const PLOT_TOP = 10;
const PLOT_RIGHT = 30;
const PLOT_BOTTOM = 22;

const ChartPdf = ({
  chart,
  targetHeight,
  height,
}: {
  chart: GrowthPdfChart;
  targetHeight: TargetHeight | null;
  height: number;
}) => {
  const width = CONTENT_WIDTH;
  const plotWidth = width - PLOT_LEFT - PLOT_RIGHT;
  const plotHeight = height - PLOT_TOP - PLOT_BOTTOM;
  const showTarget = chart.showTarget && Boolean(targetHeight);
  const scale = yScale(
    chart.lines,
    chart.points,
    chart.domain,
    showTarget && targetHeight ? [targetHeight.minCm, targetHeight.maxCm] : []
  );
  const toX = (x: number) =>
    PLOT_LEFT + ((x - chart.domain.from) / (chart.domain.to - chart.domain.from)) * plotWidth;
  const toY = (y: number) => PLOT_TOP + plotHeight - ((y - scale.min) / (scale.max - scale.min)) * plotHeight;
  const points = chart.points.filter((point) => point.x >= chart.domain.from && point.x <= chart.domain.to);
  const ticks = xTicks(chart.domain);

  return (
    <Svg width={width} height={height}>
      <Rect x={PLOT_LEFT} y={PLOT_TOP} width={plotWidth} height={plotHeight} fill="#ffffff" stroke="#cbd5e1" strokeWidth={0.6} />
      {scale.ticks.map((tick) => (
        <Line key={`gy-${tick}`} x1={PLOT_LEFT} x2={PLOT_LEFT + plotWidth} y1={toY(tick)} y2={toY(tick)} stroke="#e2e8f0" strokeWidth={0.5} />
      ))}
      {ticks.map((tick) => (
        <Line key={`gx-${tick}`} x1={toX(tick)} x2={toX(tick)} y1={PLOT_TOP} y2={PLOT_TOP + plotHeight} stroke="#f1f5f9" strokeWidth={0.5} />
      ))}
      {scale.ticks.map((tick) => (
        <Text key={`ty-${tick}`} x={PLOT_LEFT - 5} y={toY(tick) + 3} textAnchor="end" style={{ fontSize: 7.5 }} fill="#64748b">
          {formatNumber(tick, 1)}
        </Text>
      ))}
      {ticks.map((tick) => (
        <Text key={`tx-${tick}`} x={toX(tick)} y={PLOT_TOP + plotHeight + 12} textAnchor="middle" style={{ fontSize: 7.5 }} fill="#64748b">
          {formatXTick(chart.domain, tick)}
        </Text>
      ))}
      {showTarget && targetHeight && (
        <Rect
          x={PLOT_LEFT + plotWidth - 7}
          y={toY(targetHeight.maxCm)}
          width={7}
          height={toY(targetHeight.minCm) - toY(targetHeight.maxCm)}
          fill={ACCENT}
          fillOpacity={0.3}
        />
      )}
      {showTarget && targetHeight && (
        <Line
          x1={PLOT_LEFT}
          x2={PLOT_LEFT + plotWidth}
          y1={toY(targetHeight.cm)}
          y2={toY(targetHeight.cm)}
          stroke={ACCENT}
          strokeWidth={0.7}
          strokeDasharray="3 3"
        />
      )}
      {chart.lines.map((line) =>
        line.points.length > 1 ? (
          <Polyline
            key={`l-${line.percentile}`}
            points={line.points.map((point) => `${toX(point.x)},${toY(point.y)}`).join(" ")}
            stroke={line.percentile === 50 ? MEDIAN_COLOR : LINE_COLOR}
            strokeWidth={line.percentile === 50 ? 1.2 : 0.7}
            fill="none"
          />
        ) : null
      )}
      {chart.lines.map((line) => {
        const last = line.points[line.points.length - 1];
        return last ? (
          <Text key={`p-${line.percentile}`} x={toX(last.x) + 3} y={toY(last.y) + 2.5} style={{ fontSize: 7 }} fill={line.percentile === 50 ? MEDIAN_COLOR : "#64748b"}>
            {percentileLabel(line.percentile)}
          </Text>
        ) : null;
      })}
      {points.length > 1 && (
        <Polyline
          points={points.map((point) => `${toX(point.x)},${toY(point.y)}`).join(" ")}
          stroke={ACCENT}
          strokeWidth={1.6}
          fill="none"
        />
      )}
      {points.map((point) => (
        <Circle
          key={`c-${point.id}`}
          cx={toX(point.x)}
          cy={toY(point.y)}
          r={3}
          fill={isOutOfRange(point.result) ? OUT_OF_RANGE : ACCENT}
          stroke="#ffffff"
          strokeWidth={0.8}
        />
      ))}
    </Svg>
  );
};

const Header = ({ subtitle }: { subtitle: string }) => (
  <View style={styles.header} fixed>
    <Image src={LOGO_SRC} style={styles.logo} />
    <View style={styles.headerRight}>
      <Text style={styles.title}>Control de crecimiento</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  </View>
);

const Footer = ({ issuedBy, issuedAt }: { issuedBy: string | null; issuedAt: string }) => (
  <View style={styles.footer} fixed>
    <Text>
      {issuedBy ? `${issuedBy} · ` : ""}Emitido el {formatDate(issuedAt)}
    </Text>
    <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
  </View>
);

const ChartSection = ({
  chart,
  targetHeight,
  height,
}: {
  chart: GrowthPdfChart;
  targetHeight: TargetHeight | null;
  height: number;
}) => (
  <View wrap={false}>
    <Text style={styles.sectionTitle}>
      {chart.title} <Text style={{ fontSize: 9, color: "#64748b", fontFamily: "Helvetica" }}>({chart.unit})</Text>
    </Text>
    <ChartPdf chart={chart} targetHeight={targetHeight} height={height} />
    <Text style={styles.chartNote}>
      {chart.sourceNote}. Puntos verdes: controles del paciente; en naranja, fuera de P3–P97.
    </Text>
  </View>
);

export const GrowthPdfDocument = ({
  patientName,
  sex,
  sexText,
  birthIso,
  ageDays,
  ageText,
  referenceText,
  mode,
  issuedAt,
  issuedBy,
  measurements,
  targetHeight,
  birthText,
  charts,
}: GrowthPdfProps) => {
  const latest = measurements[0] ?? null;
  const [firstChart, ...otherCharts] = charts;
  const subtitle = `Referencia ${referenceText}`;

  return (
    <Document title={`Control de crecimiento - ${patientName}`}>
      <Page size="A4" style={styles.page}>
        <Header subtitle={subtitle} />
        <View style={styles.band}>
          <View style={[styles.bandItem, { flex: 1.6 }]}>
            <Text style={styles.bandLabel}>Paciente</Text>
            <Text style={styles.bandValue}>{patientName}</Text>
            <Text style={styles.bandSub}>{sexText}</Text>
          </View>
          <View style={styles.bandItem}>
            <Text style={styles.bandLabel}>Nacimiento</Text>
            <Text style={styles.bandValue}>{formatDate(birthIso)}</Text>
            <Text style={styles.bandSub}>{ageText}</Text>
          </View>
          <View style={styles.bandItem}>
            <Text style={styles.bandLabel}>Talla diana</Text>
            <Text style={styles.bandValue}>{targetHeight ? formatCm(targetHeight.cm) : "—"}</Text>
            <Text style={styles.bandSub}>
              {targetHeight ? `${formatNumber(targetHeight.minCm, 1)} a ${formatCm(targetHeight.maxCm)}` : "sin altura de los padres"}
            </Text>
          </View>
          <View style={styles.bandItem}>
            <Text style={styles.bandLabel}>Referencia</Text>
            <Text style={styles.bandValue}>{referenceText}</Text>
            <Text style={styles.bandSub}>{mode === "z" ? "Puntaje Z" : "Percentiles"}</Text>
          </View>
        </View>

        {latest && (
          <View wrap={false}>
            <Text style={styles.sectionTitle}>Último control · {formatDate(latest.date)}</Text>
            <View style={styles.summary}>
              {latest.heightCm !== null && <FigurePdf sex={sex} ageDays={ageDays} />}
              <View style={styles.summaryValues}>
                <SummaryRow label="Peso" value={latest.weightKg === null ? null : formatKg(latest.weightKg)} result={latest.indicators.WFA} mode={mode} />
                <SummaryRow label="Talla" value={latest.heightCm === null ? null : formatCm(latest.heightCm)} result={latest.indicators.LHFA} mode={mode} />
                <SummaryRow
                  label="Cabeza"
                  value={latest.headCircumferenceCm === null ? null : formatCm(latest.headCircumferenceCm)}
                  result={latest.indicators.HCFA}
                  mode={mode}
                />
                {birthText && <Text style={styles.summaryNote}>{birthText}</Text>}
              </View>
            </View>
          </View>
        )}

        {firstChart && <ChartSection chart={firstChart} targetHeight={targetHeight} height={300} />}
        <Footer issuedBy={issuedBy} issuedAt={issuedAt} />
      </Page>

      {otherCharts.map((chart) => (
        <Page key={chart.title} size="A4" style={styles.page}>
          <Header subtitle={`${patientName} · ${subtitle}`} />
          <ChartSection chart={chart} targetHeight={targetHeight} height={540} />
          <Footer issuedBy={issuedBy} issuedAt={issuedAt} />
        </Page>
      ))}

      <Page size="A4" style={styles.page}>
        <Header subtitle={`${patientName} · ${subtitle}`} />
        <Text style={styles.sectionTitle}>Controles</Text>
        <Text style={styles.sectionHint}>
          Del más reciente al más antiguo. Debajo de cada valor, {mode === "z" ? "el puntaje Z" : "el percentil"}.
        </Text>
        <View style={styles.table}>
          <View style={styles.headRow} fixed>
            <Text style={styles.headDateCell}>Fecha y edad</Text>
            <Text style={styles.headCell}>Peso (kg)</Text>
            <Text style={styles.headCell}>Talla (cm)</Text>
            <Text style={styles.headCell}>Cabeza (cm)</Text>
            <Text style={styles.headCell}>IMC</Text>
          </View>
          {measurements.map((measurement, index) => {
            const cells: { value: number | null; decimals: number; result: GrowthIndicatorResult | undefined }[] = [
              { value: measurement.weightKg, decimals: 3, result: measurement.indicators.WFA },
              { value: measurement.heightCm, decimals: 1, result: measurement.indicators.LHFA },
              { value: measurement.headCircumferenceCm, decimals: 1, result: measurement.indicators.HCFA },
              { value: measurement.bmi, decimals: 1, result: measurement.indicators.BMIFA },
            ];
            return (
              <View key={measurement.id} style={index === 0 ? styles.rowFirst : styles.row} wrap={false}>
                <View style={styles.dateCell}>
                  <Text style={styles.cellMain}>{formatDate(measurement.date)}</Text>
                  <Text style={styles.cellSub}>{formatMeasurementAge(birthIso, measurement)}</Text>
                </View>
                {cells.map((cell, cellIndex) => (
                  <View key={cellIndex} style={styles.cell}>
                    <Text style={styles.cellMain}>{cell.value === null ? "—" : formatNumber(cell.value, cell.decimals)}</Text>
                    {cell.value !== null && formatIndicator(cell.result, mode) && (
                      <Text style={isOutOfRange(cell.result) ? styles.cellWarn : styles.cellSub}>
                        {formatIndicator(cell.result, mode)}
                      </Text>
                    )}
                  </View>
                ))}
              </View>
            );
          })}
        </View>
        <Footer issuedBy={issuedBy} issuedAt={issuedAt} />
      </Page>
    </Document>
  );
};
