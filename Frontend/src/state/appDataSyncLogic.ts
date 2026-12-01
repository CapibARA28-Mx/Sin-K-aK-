import type { AppChange } from '../services/appDataSync';
import type { AppData } from './appData';

function dashboardOf(data: AppData) {
  return { mode: data.mode, outageStartedAt: data.outageStartedAt, reviewedModules: data.reviewedModules };
}

export function changesBetween(before: AppData, after: AppData): AppChange[] {
  const changes: AppChange[] = [];
  for (const item of after.foodItems) {
    if (JSON.stringify(before.foodItems.find(old => old.id === item.id)) !== JSON.stringify(item)) {
      changes.push({ kind: 'food', id: item.id, action: 'upsert' });
    }
  }
  for (const item of before.foodItems) {
    if (!after.foodItems.some(next => next.id === item.id)) {
      changes.push({ kind: 'food', id: item.id, action: 'delete' });
    }
  }
  if (JSON.stringify(before.reportForm) !== JSON.stringify(after.reportForm)) {
    changes.push({ kind: 'report', id: 'draft', action: after.reportForm ? 'upsert' : 'delete' });
  }
  if (JSON.stringify(dashboardOf(before)) !== JSON.stringify(dashboardOf(after))) {
    changes.push({ kind: 'dashboard', id: 'dashboard', action: 'upsert' });
  }
  return changes;
}

export function toDbDate(value?: string): string | null {
  if (!value) return null;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

export function fromDbDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}
