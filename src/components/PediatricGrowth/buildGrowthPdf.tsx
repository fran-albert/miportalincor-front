import { pdf } from "@react-pdf/renderer";
import { GrowthPdfDocument, type GrowthPdfProps } from "./GrowthPdf";

export const buildGrowthPdf = (props: GrowthPdfProps): Promise<Blob> =>
  pdf(<GrowthPdfDocument {...props} />).toBlob();
