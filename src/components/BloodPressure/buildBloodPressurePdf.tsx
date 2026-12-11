import { pdf } from "@react-pdf/renderer";
import { BloodPressurePdfDocument, BloodPressurePdfProps } from "./BloodPressurePdf";

export const buildBloodPressurePdf = (props: BloodPressurePdfProps): Promise<Blob> =>
  pdf(<BloodPressurePdfDocument {...props} />).toBlob();
