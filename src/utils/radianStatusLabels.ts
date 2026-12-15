import {
  RadianBatchStatus,
  RadianEventApplyStatus,
  RadianReviewStatus,
} from '../types/radianAutomation';

export const BATCH_STATUS_LABELS: Map<RadianBatchStatus | string, string> = new Map([
  ['PENDING', 'Pendiente'],
  ['FETCHING_BRANCHES', 'Consultando sucursales'],
  ['CROSS_CHECKING', 'Cruzando facturas'],
  ['APPLYING_EVENTS', 'Aplicando acuses DIAN'],
  ['SENDING_EMAIL', 'Enviando correo'],
  ['COMPLETED', 'Completado'],
  ['COMPLETED_WITH_ERRORS', 'Completado con errores'],
  ['FAILED', 'Fallido'],
]);

export const REVIEW_STATUS_LABELS: Map<RadianReviewStatus | string, string> = new Map([
  ['MATCHED_OK', 'Aprobado'],
  ['DISCREPANCY', 'Con discrepancias'],
  ['NOT_FOUND_IN_BRANCHES', 'No encontrado en sucursales'],
  ['DUPLICATE_IN_BRANCHES', 'Duplicado en sucursales'],
  ['SKIPPED_NON_INVOICE', 'Omitido (no es factura)'],
  ['SKIPPED_NOT_RECEIVED', 'Omitido (no recibido)'],
  ['INVALID_EXCEL_ROW', 'Fila inválida en Excel'],
]);

export const RADIAN_EVENT_STATUS_LABELS: Map<RadianEventApplyStatus | string, string> = new Map([
  ['PENDING', 'Pendiente'],
  ['SKIPPED_NOT_INVOICE', 'Omitido (no es factura)'],
  ['SKIPPED_NOT_RECEIVED', 'Omitido (no recibido)'],
  ['SKIPPED_REVIEW_FAILED', 'Omitido (falló validación)'],
  ['SKIPPED_NOT_CREDIT', 'Omitido (contado)'],
  ['SKIPPED_NO_CUFE', 'Omitido (sin CUFE)'],
  ['SKIPPED_ALREADY_ACCEPTED', 'Ya aceptada'],
  ['SKIPPED_DRY_RUN', 'Omitido (modo prueba)'],
  ['APPLIED_030_ONLY', 'Solo 1er acuse (030)'],
  ['APPLIED_ALL_3', '3 acuses aplicados'],
  ['PARTIAL_ERROR', 'Error parcial'],
  ['FAILED', 'Error al aplicar'],
]);

export const SINGLE_EVENT_STATUS_LABELS: Map<string, string> = new Map([
  ['PENDING', 'Pendiente'],
  ['APPLIED', 'Aplicado'],
  ['ALREADY_EXISTS', 'Ya existía'],
  ['FAILED', 'Falló'],
  ['SKIPPED', 'Omitido'],
]);

export const MISMATCH_FIELD_LABELS: Map<string, string> = new Map([
  ['PREFIX', 'Prefijo'],
  ['FOLIO', 'Folio'],
  ['SUPPLIER_DOCUMENT', 'NIT Emisor'],
  ['ISSUE_DATE', 'Fecha Emisión'],
  ['CUFE', 'CUFE'],
  ['TOTAL', 'Total'],
  ['IVA', 'IVA'],
  ['OTHER_TAXES', 'Otros impuestos'],
]);

function resolveMapLabel(map: Map<string, string>, value?: string | null): string {
  if (!value) {
    return '-';
  }
  return map.get(value) ?? value;
}

export function getBatchStatusLabel(status?: string | null): string {
  return resolveMapLabel(BATCH_STATUS_LABELS, status);
}

export function getReviewStatusLabel(status?: string | null): string {
  return resolveMapLabel(REVIEW_STATUS_LABELS, status);
}

export function getRadianStatusLabel(status?: string | null): string {
  return resolveMapLabel(RADIAN_EVENT_STATUS_LABELS, status);
}

export function getSingleEventStatusLabel(status?: string | null): string {
  return resolveMapLabel(SINGLE_EVENT_STATUS_LABELS, status);
}

export function getMismatchFieldLabel(field: string): string {
  return MISMATCH_FIELD_LABELS.get(field) ?? field;
}
