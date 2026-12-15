import React, { useEffect, useState } from 'react';
import {
  Download,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import Button from '../Button';
import LoadingSpinner from '../LoadingSpinner';
import { radianAutomationService } from '../../services/radianAutomationService';
import {
  BranchDocumentRecord,
  RadianAutomationBatch,
  RadianReviewItem,
} from '../../types/radianAutomation';
import {
  getBatchStatusLabel,
  getMismatchFieldLabel,
  getRadianStatusLabel,
  getReviewStatusLabel,
  getSingleEventStatusLabel,
} from '../../utils/radianStatusLabels';

interface RadianBatchDetailViewProps {
  batch: RadianAutomationBatch;
  onRefreshBatch: () => Promise<void>;
}

const formatMoney = (val: number | null | undefined) => {
  if (val === null || val === undefined) return '-';
  return Number(val).toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const RadianBatchDetailView: React.FC<RadianBatchDetailViewProps> = ({
  batch,
  onRefreshBatch,
}) => {
  const [activeTab, setActiveTab] = useState<'items' | 'branchDocs'>('items');
  const [items, setItems] = useState<RadianReviewItem[]>([]);
  const [itemsTotal, setItemsTotal] = useState(0);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemsTotalPages, setItemsTotalPages] = useState(1);

  const [branchDocs, setBranchDocs] = useState<BranchDocumentRecord[]>([]);
  const [docsTotal, setDocsTotal] = useState(0);
  const [docsPage, setDocsPage] = useState(1);
  const [docsTotalPages, setDocsTotalPages] = useState(1);

  const [reviewStatusFilter, setReviewStatusFilter] = useState('');
  const [radianStatusFilter, setRadianStatusFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const [loadingTab, setLoadingTab] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const loadItems = async (page = 1) => {
    setLoadingTab(true);
    try {
      const res = await radianAutomationService.getBatchItems(batch.id, {
        reviewStatus: reviewStatusFilter || undefined,
        radianStatus: radianStatusFilter || undefined,
        search: searchFilter || undefined,
        page,
        limit: 20,
      });
      setItems(res.items);
      setItemsTotal(res.total);
      setItemsPage(res.page);
      setItemsTotalPages(res.totalPages || 1);
    } finally {
      setLoadingTab(false);
    }
  };

  const loadBranchDocs = async (page = 1) => {
    setLoadingTab(true);
    try {
      const res = await radianAutomationService.getBatchBranchDocuments(
        batch.id,
        {
          search: searchFilter || undefined,
          page,
          limit: 20,
        },
      );
      setBranchDocs(res.items);
      setDocsTotal(res.total);
      setDocsPage(res.page);
      setDocsTotalPages(res.totalPages || 1);
    } finally {
      setLoadingTab(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'items') {
      loadItems(1);
    } else {
      loadBranchDocs(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batch.id, batch.status, activeTab]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'items') loadItems(1);
    else loadBranchDocs(1);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await radianAutomationService.downloadBatchReport(batch.id);
    } finally {
      setDownloading(false);
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await radianAutomationService.retryBatchEvents(batch.id);
      await onRefreshBatch();
      await loadItems(itemsPage);
    } finally {
      setRetrying(false);
    }
  };

  const getReviewBadge = (status: string) => {
    switch (status) {
      case 'MATCHED_OK':
        return 'bg-green-100 text-green-800';
      case 'DISCREPANCY':
      case 'INVALID_EXCEL_ROW':
      case 'NOT_FOUND_IN_BRANCHES':
      case 'DUPLICATE_IN_BRANCHES':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getRadianBadge = (status: string) => {
    switch (status) {
      case 'APPLIED_ALL_3':
      case 'SKIPPED_ALREADY_ACCEPTED':
        return 'bg-emerald-100 text-emerald-800';
      case 'APPLIED_030_ONLY':
        return 'bg-sky-100 text-sky-800';
      case 'FAILED':
      case 'PARTIAL_ERROR':
        return 'bg-red-100 text-red-800';
      case 'SKIPPED_DRY_RUN':
        return 'bg-amber-100 text-amber-800';
      case 'PENDING':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Detalle del Lote: {batch.originalFilename}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            ID: {batch.id} | NIT: {batch.companyNit} | Rango sucursales:{' '}
            <strong>{batch.dateFrom}</strong> a <strong>{batch.dateTo}</strong> | Estado:{' '}
            <strong>{getBatchStatusLabel(batch.status)}</strong> {batch.dryRun ? '(Modo Prueba)' : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownload}
            disabled={downloading}
          >
            <Download className="h-4 w-4 mr-1" />
            {downloading ? 'Descargando...' : 'Descargar Excel'}
          </Button>
          {(batch.dryRun || batch.totalEventsFailed > 0) &&
            batch.status !== 'PENDING' && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleRetry}
                disabled={retrying}
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                {retrying
                  ? 'Procesando...'
                  : batch.dryRun
                  ? 'Aplicar Acuses Ahora'
                  : 'Reintentar Fallidos'}
              </Button>
            )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-xs text-gray-500">Filas Excel</p>
          <p className="text-xl font-bold text-gray-900">{batch.totalExcelRows}</p>
        </div>
        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-xs text-blue-700">Docs Sucursales</p>
          <p className="text-xl font-bold text-blue-900">
            {batch.totalBranchDocuments}
          </p>
        </div>
        <div className="p-3 bg-green-50 rounded-lg border border-green-200">
          <p className="text-xs text-green-700">Revisión OK</p>
          <p className="text-xl font-bold text-green-900">{batch.totalMatchedOk}</p>
        </div>
        <div className="p-3 bg-red-50 rounded-lg border border-red-200">
          <p className="text-xs text-red-700">Discrep. / Inválidas</p>
          <p className="text-xl font-bold text-red-900">
            {batch.totalDiscrepancies + batch.totalInvalidRows + batch.totalNotFound}
          </p>
        </div>
        <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
          <p className="text-xs text-amber-700">Contado Omitidas</p>
          <p className="text-xl font-bold text-amber-900">{batch.totalNonCredit}</p>
        </div>
        <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
          <p className="text-xs text-emerald-700">3 Acuses Aplicados</p>
          <p className="text-xl font-bold text-emerald-900">
            {batch.totalEventsApplied}
            {batch.totalEventsFailed > 0 && (
              <span className="text-xs text-red-600 ml-1">
                ({batch.totalEventsFailed} err)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Estado por Sucursal */}
      {Array.isArray(batch.branchSyncSummary) &&
        batch.branchSyncSummary.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-gray-800">
              Consulta por Sucursal
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {batch.branchSyncSummary.map((b) => (
                <div
                  key={b.branchId}
                  className={`p-3 rounded-md border text-xs flex items-start gap-2 ${
                    b.success
                      ? 'bg-green-50/50 border-green-200 text-green-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {b.success ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold">{b.branchName}</p>
                    <p>
                      {b.success
                        ? `${b.documentsCount} documentos (${b.durationMs} ms)`
                        : b.errorMessage}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Email status */}
      {batch.emailSentTo && (
        <div
          className={`p-3 rounded-md text-xs flex items-center gap-2 border ${
            batch.emailSent
              ? 'bg-blue-50 border-blue-200 text-blue-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>
            {batch.emailSent
              ? `Correo consolidado enviado a: ${batch.emailSentTo}`
              : `No se pudo enviar el correo a (${batch.emailSentTo}): ${batch.errorMessage || ''}`}
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 flex gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('items')}
          className={`pb-2 text-sm font-medium border-b-2 ${
            activeTab === 'items'
              ? 'border-soltec-primary text-soltec-primary'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Revisión y Acuses ({itemsTotal})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('branchDocs')}
          className={`pb-2 text-sm font-medium border-b-2 ${
            activeTab === 'branchDocs'
              ? 'border-soltec-primary text-soltec-primary'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Documentos Sucursales ({docsTotal})
        </button>
      </div>

      {/* Filtros */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Buscar (Folio / NIT / Proveedor)
          </label>
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Ej. FE197 o 1092346826"
            className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-sm"
          />
        </div>

        {activeTab === 'items' && (
          <>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Estado Revisión
              </label>
              <select
                value={reviewStatusFilter}
                onChange={(e) => setReviewStatusFilter(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Todos</option>
                <option value="MATCHED_OK">{getReviewStatusLabel('MATCHED_OK')}</option>
                <option value="DISCREPANCY">{getReviewStatusLabel('DISCREPANCY')}</option>
                <option value="INVALID_EXCEL_ROW">{getReviewStatusLabel('INVALID_EXCEL_ROW')}</option>
                <option value="NOT_FOUND_IN_BRANCHES">{getReviewStatusLabel('NOT_FOUND_IN_BRANCHES')}</option>
                <option value="DUPLICATE_IN_BRANCHES">{getReviewStatusLabel('DUPLICATE_IN_BRANCHES')}</option>
                <option value="SKIPPED_NON_INVOICE">{getReviewStatusLabel('SKIPPED_NON_INVOICE')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Estado RADIAN
              </label>
              <select
                value={radianStatusFilter}
                onChange={(e) => setRadianStatusFilter(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm"
              >
                <option value="">Todos</option>
                <option value="APPLIED_ALL_3">{getRadianStatusLabel('APPLIED_ALL_3')}</option>
                <option value="APPLIED_030_ONLY">{getRadianStatusLabel('APPLIED_030_ONLY')}</option>
                <option value="SKIPPED_NOT_CREDIT">{getRadianStatusLabel('SKIPPED_NOT_CREDIT')}</option>
                <option value="SKIPPED_REVIEW_FAILED">{getRadianStatusLabel('SKIPPED_REVIEW_FAILED')}</option>
                <option value="SKIPPED_DRY_RUN">{getRadianStatusLabel('SKIPPED_DRY_RUN')}</option>
                <option value="FAILED">{getRadianStatusLabel('FAILED')}</option>
                <option value="PARTIAL_ERROR">{getRadianStatusLabel('PARTIAL_ERROR')}</option>
              </select>
            </div>
          </>
        )}

        <Button type="submit" variant="primary" size="sm">
          <Search className="h-4 w-4 mr-1" />
          Filtrar
        </Button>
      </form>

      {loadingTab ? (
        <div className="flex justify-center py-8">
          <LoadingSpinner size="lg" color="primary" />
        </div>
      ) : activeTab === 'items' ? (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Fila</th>
                  <th className="px-3 py-2 text-left">Documento</th>
                  <th className="px-3 py-2 text-left">Emisor</th>
                  <th className="px-3 py-2 text-left">Pago</th>
                  <th className="px-3 py-2 text-left">Fecha Emisión</th>
                  <th className="px-3 py-2 text-right">Total (Excel / Suc.)</th>
                  <th className="px-3 py-2 text-right">IVA (Excel / Suc.)</th>
                  <th className="px-3 py-2 text-right">Otros Imp.</th>
                  <th className="px-3 py-2 text-left">Revisión</th>
                  <th className="px-3 py-2 text-left">Acuses RADIAN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2">{item.excelRowNumber}</td>
                    <td className="px-3 py-2">
                      <p className="font-semibold text-gray-900">
                        {item.excelDocumentNumber || '(Vacío)'}
                      </p>
                      <p className="text-gray-500">
                        {item.excelPrefix ? `Pref: ${item.excelPrefix} | ` : ''}Fol: {item.excelFolio || '∅'}
                      </p>
                    </td>
                    <td className="px-3 py-2">
                      <p className="font-medium">{item.excelSupplierDocument}</p>
                      <p className="text-gray-500 truncate max-w-[180px]">
                        {item.excelSupplierName}
                      </p>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 rounded font-medium ${
                          item.isCredit
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {item.isCredit ? 'Crédito (2)' : 'Contado (1)'}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <p>Ex: {item.excelIssueDate || '-'}</p>
                      {item.branchIssueDate && (
                        <p className="text-gray-500">Su: {item.branchIssueDate}</p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <p>{formatMoney(item.excelInvoiceAmount)}</p>
                      {item.branchInvoiceAmount !== null && (
                        <p className="text-gray-500">
                          {formatMoney(item.branchInvoiceAmount)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <p>{formatMoney(item.excelTaxAmount)}</p>
                      {item.branchTaxAmount !== null && (
                        <p className="text-gray-500">
                          {formatMoney(item.branchTaxAmount)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <p>{formatMoney(item.excelOtherTaxesAmount)}</p>
                      {item.branchOtherTaxesAmount !== null && (
                        <p className="text-gray-500">
                          {formatMoney(item.branchOtherTaxesAmount)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2 max-w-[240px]">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full font-semibold ${getReviewBadge(
                          item.reviewStatus,
                        )}`}
                      >
                        {getReviewStatusLabel(item.reviewStatus)}
                      </span>
                      {item.mismatchFields && item.mismatchFields.length > 0 && (
                        <p className="text-red-700 font-medium mt-1">
                          Campos: {item.mismatchFields.map(getMismatchFieldLabel).join(', ')}
                        </p>
                      )}
                      {item.reviewNotes && (
                        <p className="text-gray-500 mt-0.5">{item.reviewNotes}</p>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full font-semibold ${getRadianBadge(
                          item.radianStatus,
                        )}`}
                      >
                        {getRadianStatusLabel(item.radianStatus)}
                      </span>
                      {(item.event030Status || item.event032Status || item.event033Status) && (
                        <p className="text-gray-500 mt-1">
                          030: {getSingleEventStatusLabel(item.event030Status)} | 032:{' '}
                          {getSingleEventStatusLabel(item.event032Status)} | 033:{' '}
                          {getSingleEventStatusLabel(item.event033Status)}
                        </p>
                      )}
                      {item.radianErrorMessage && (
                        <p className="text-red-600 mt-0.5">{item.radianErrorMessage}</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-600 pt-2">
            <span>
              Página {itemsPage} de {itemsTotalPages} ({itemsTotal} registros)
            </span>
            <div className="space-x-2">
              <Button
                variant="outline"
                size="sm"
                disabled={itemsPage <= 1}
                onClick={() => loadItems(itemsPage - 1)}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={itemsPage >= itemsTotalPages}
                onClick={() => loadItems(itemsPage + 1)}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Sucursal</th>
                  <th className="px-3 py-2 text-left">Número</th>
                  <th className="px-3 py-2 text-left">NIT Proveedor</th>
                  <th className="px-3 py-2 text-left">Proveedor</th>
                  <th className="px-3 py-2 text-left">Fecha Emisión</th>
                  <th className="px-3 py-2 text-right">IVA</th>
                  <th className="px-3 py-2 text-right">Otros Imp.</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {branchDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{doc.branchName}</td>
                    <td className="px-3 py-2 font-semibold">{doc.fullNumber}</td>
                    <td className="px-3 py-2">{doc.supplierDocument}</td>
                    <td className="px-3 py-2">{doc.supplierName || '-'}</td>
                    <td className="px-3 py-2">{doc.issueDate || '-'}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(doc.taxAmount)}</td>
                    <td className="px-3 py-2 text-right">
                      {formatMoney(doc.otherTaxesAmount)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {formatMoney(doc.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-gray-600 pt-2">
            <span>
              Página {docsPage} de {docsTotalPages} ({docsTotal} registros)
            </span>
            <div className="space-x-2">
              <Button
                variant="outline"
                size="sm"
                disabled={docsPage <= 1}
                onClick={() => loadBranchDocs(docsPage - 1)}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={docsPage >= docsTotalPages}
                onClick={() => loadBranchDocs(docsPage + 1)}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default RadianBatchDetailView;
