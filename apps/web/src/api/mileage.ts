import { api, getAccessToken } from './client.js';
import type { MileageReportDTO } from './types.js';

export const getMileageReport = (from: string, to: string): Promise<MileageReportDTO> =>
  api.get(`/mileage?from=${from}&to=${to}`);

/** GET requests can't carry a Bearer header from a plain <a href>, so this fetches the CSV as a
 * blob (with the token attached) and triggers the download itself — see 08_frontend_pwa.md §3.11. */
export async function downloadMileageCsv(from: string, to: string, tourIds: string[]): Promise<void> {
  const token = getAccessToken();
  const res = await fetch('/api/mileage/export.csv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ from, to, tourIds }),
    credentials: 'include',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error?.message ?? 'Failed to export mileage CSV');
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tourpulse-mileage-${from}_${to}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
