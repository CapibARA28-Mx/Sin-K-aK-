import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCurrentDaysInStorage,
  getOutageReviewGuidance
} from '../src/mocks/foodCatalog.ts';
import {
  normalizePhoneNumber,
  splitPhoneNumber,
  toWhatsAppNumber
} from '../src/features/comunicacion/phoneNumber.ts';
import { initialAppData, parseStoredAppData } from '../src/state/appData.ts';
import { changesBetween, fromDbDate, toDbDate } from '../src/state/appDataSyncLogic.ts';

test('los días guardados avanzan con la fecha, sin depender de las horas', () => {
  const recordedAt = '2026-11-30T18:00:00.000Z';
  assert.equal(getCurrentDaysInStorage(2, recordedAt, new Date('2026-11-30T20:00:00.000Z')), 2);
  assert.equal(getCurrentDaysInStorage(2, recordedAt, new Date('2026-12-02T20:00:00.000Z')), 4);
  assert.equal(getCurrentDaysInStorage(2, 'fecha-inválida', new Date('2026-12-02T20:00:00.000Z')), 2);
});

test('el tiempo de apagón indica cuándo revisar, no horas de seguridad', () => {
  assert.deepEqual(getOutageReviewGuidance('Refrigerador', 4 * 3600 - 1), {
    reviewAfterHours: 4,
    reviewNow: false,
    label: 'Revisa al llegar a 4 h sin luz'
  });
  assert.equal(getOutageReviewGuidance('Refrigerador', 4 * 3600).reviewNow, true);
  assert.equal(getOutageReviewGuidance('Congelador', 24 * 3600 - 1).reviewNow, false);
  assert.equal(getOutageReviewGuidance('Congelador', 24 * 3600).reviewNow, true);
});

test('los contactos mexicanos conservan el formato correcto para SMS y WhatsApp', () => {
  assert.equal(normalizePhoneNumber('55 1234 5678', '+52'), '+525512345678');
  assert.equal(normalizePhoneNumber('+52 1 55 1234 5678', '+52'), '+525512345678');
  assert.deepEqual(splitPhoneNumber('+525512345678'), { code: '+52', national: '5512345678' });
  assert.equal(toWhatsAppNumber('+525512345678'), '5215512345678');
  assert.equal(normalizePhoneNumber('12345', '+52'), null);
});

test('un número internacional conserva su código de país', () => {
  assert.deepEqual(splitPhoneNumber('+34612345678'), { code: '+34', national: '612345678' });
  assert.equal(normalizePhoneNumber('612345678', '+34'), '+34612345678');
  assert.equal(toWhatsAppNumber('+34612345678'), '34612345678');
});

test('la lectura local recupera un apagón y su inventario completos', () => {
  const saved = {
    ...initialAppData,
    mode: 'apagon',
    outageStartedAt: '2026-11-30T18:00:00.000Z',
    foodItems: [{
      id: 'food-1', name: 'Leche', storage: 'Refrigerador', priority: 'alta',
      note: '', reviewed: false, shelfLifeDays: 7, daysInStorage: 1,
      recordedAt: '2026-11-30T18:00:00.000Z'
    }]
  };
  assert.deepEqual(parseStoredAppData(JSON.stringify(saved)), saved);
  assert.deepEqual(parseStoredAppData(null), initialAppData);
});

test('la lectura local rechaza datos incompletos en vez de sustituirlos', () => {
  assert.throws(() => parseStoredAppData('{'), SyntaxError);
  assert.throws(() => parseStoredAppData(JSON.stringify({
    ...initialAppData,
    mode: 'apagon',
    outageStartedAt: null
  })));
  assert.throws(() => parseStoredAppData(JSON.stringify({
    ...initialAppData,
    foodItems: [{ id: 'food-1', name: 'Registro incompleto' }]
  })));
});

test('los cambios sin conexión distinguen alimentos, reporte y estado del dashboard', () => {
  const food = { id: 'a', name: 'Leche', storage: 'Refrigerador', priority: 'alta',
    note: '', reviewed: false, shelfLifeDays: 7, daysInStorage: 1 };
  const withFood = { ...initialAppData, foodItems: [food] };
  assert.deepEqual(changesBetween(initialAppData, withFood), [
    { kind: 'food', id: 'a', action: 'upsert' }
  ]);
  assert.deepEqual(changesBetween(withFood, initialAppData), [
    { kind: 'food', id: 'a', action: 'delete' }
  ]);
  const inOutage = { ...initialAppData, mode: 'apagon', outageStartedAt: '2026-11-30T18:00:00.000Z' };
  assert.deepEqual(changesBetween(initialAppData, inOutage), [
    { kind: 'dashboard', id: 'dashboard', action: 'upsert' }
  ]);
  const report = { numeroServicio: '', titular: '', ubicacion: '', referenciaVisual: '',
    telefonoContacto: '', fecha: '', horaInicio: '', duracionEstimada: '',
    descripcionFalla: '', observaciones: '' };
  assert.deepEqual(changesBetween(initialAppData, { ...initialAppData, reportForm: report }), [
    { kind: 'report', id: 'draft', action: 'upsert' }
  ]);
});

test('la fecha de compra conserva el formato de la app al pasar por Supabase', () => {
  assert.equal(toDbDate('30/11/2026'), '2026-11-30');
  assert.equal(fromDbDate('2026-11-30'), '30/11/2026');
  assert.equal(toDbDate(undefined), null);
});
