import * as reportModel from '../models/report.model';

export async function getOverview() {
  return reportModel.getOverviewReport();
}

export async function getRevenue(year?: number) {
  const targetYear = year ?? new Date().getFullYear();
  return {
    year: targetYear,
    months: await reportModel.getMonthlyRevenue(targetYear),
  };
}
