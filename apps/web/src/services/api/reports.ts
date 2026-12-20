import type { ReportService } from "../contracts";
import { api } from "./http";

export const apiReportService: ReportService = {
  create: async (input) => {
    await api.post("/reports", input);
  },
};
