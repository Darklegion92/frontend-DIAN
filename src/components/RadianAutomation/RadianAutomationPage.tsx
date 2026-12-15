import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Mail,
  Play,
  RefreshCw,
  Zap,
} from 'lucide-react';
import Button from '../Button';
import LoadingSpinner from '../LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { companyService } from '../../services/companyService';
import { radianAutomationService } from '../../services/radianAutomationService';
import { Company } from '../../types/company';
import { RadianAutomationBatch } from '../../types/radianAutomation';
import { getBatchStatusLabel } from '../../utils/radianStatusLabels';
import RadianBatchDetailView from './RadianBatchDetailView';

const RadianAutomationPage: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const [assignedCompany, setAssignedCompany] = useState<Company | null>(null);
  const [loadingCompany, setLoadingCompany] = useState(true);
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [file, setFile] = useState<File | null>(null);
  const [dryRun, setDryRun] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [refreshingBatches, setRefreshingBatches] = useState(false);
  const [batches, setBatches] = useState<RadianAutomationBatch[]>([]);
  const [selectedBatch, setSelectedBatch] =
    useState<RadianAutomationBatch | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    notifyEmails?: string | null;
    batchId?: string;
  } | null>(null);

  useEffect(() => {
    const loadAssignedCompany = async () => {
      if (!user?.company_document || user.company_document.trim() === '') {
        setAssignedCompany(null);
        setLoadingCompany(false);
        setLoadingBatches(false);
        return;
      }

      try {
        setLoadingCompany(true);
        const company = await companyService.getCompanyByNit(
          user.company_document.trim(),
        );
        setAssignedCompany(company);
      } catch (err: any) {
        setAssignedCompany(null);
        setFeedback({
          type: 'error',
          text:
            err?.message ||
            `No se pudo cargar la empresa asignada (NIT ${user.company_document}).`,
        });
      } finally {
        setLoadingCompany(false);
      }
    };

    loadAssignedCompany();
  }, [user?.company_document]);

  const loadBatches = async (companyId?: number) => {
    const targetCompanyId = companyId ?? assignedCompany?.id;
    if (!targetCompanyId) {
      setBatches([]);
      setLoadingBatches(false);
      return;
    }

    try {
      const res = await radianAutomationService.getBatches({
        companyId: targetCompanyId,
        page: 1,
        limit: 15,
      });
      setBatches(res.items || []);
      if (selectedBatch) {
        const updated = (res.items || []).find((b) => b.id === selectedBatch.id);
        if (updated) {
          setSelectedBatch(updated);
        }
      }
    } finally {
      setLoadingBatches(false);
    }
  };

  useEffect(() => {
    if (!assignedCompany?.id) return;
    setLoadingBatches(true);
    loadBatches(assignedCompany.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignedCompany?.id]);

  const handleManualRefresh = async () => {
    if (!assignedCompany?.id || refreshingBatches) return;
    setRefreshingBatches(true);
    try {
      await loadBatches(assignedCompany.id);
    } finally {
      setRefreshingBatches(false);
    }
  };

  const handleStartAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!assignedCompany?.id) {
      setFeedback({
        type: 'error',
        text: 'No se encontró la empresa asignada al usuario.',
      });
      return;
    }
    if (!dateFrom || !dateTo) {
      setFeedback({
        type: 'error',
        text: 'Debe programar el rango de fechas para consultar las sucursales.',
      });
      return;
    }
    if (dateFrom > dateTo) {
      setFeedback({
        type: 'error',
        text: 'La fecha inicial no puede ser mayor a la fecha final.',
      });
      return;
    }
    if (!file) {
      setFeedback({
        type: 'error',
        text: 'Debe seleccionar el archivo Excel de documentos recibidos DIAN.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const { batch, notifyEmails } =
        await radianAutomationService.uploadExcelBatch({
          file,
          companyId: assignedCompany.id,
          dateFrom,
          dateTo,
          dryRun,
        });
      setFeedback({
        type: 'success',
        batchId: batch.id,
        notifyEmails: dryRun ? null : notifyEmails,
        text: dryRun
          ? `El proceso en Modo Prueba (Lote ${batch.id.slice(0, 8)}) se ejecutará en segundo plano sin aplicar acuses en DIAN ni enviar correo. Usa el botón "Actualizar" en el historial para revisar el resultado.`
          : `El proceso (Lote ${batch.id.slice(0, 8)}) se ejecutará en segundo plano en el servidor y te avisaremos por correo electrónico${notifyEmails ? ` (${notifyEmails})` : ''} con el reporte en Excel cuando esté listo. Puedes salir de esta pantalla sin interrumpirlo.`,
      });
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setSelectedBatch(batch);
      await loadBatches(assignedCompany.id);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text:
          err?.response?.data?.message ||
          err?.message ||
          'Error al iniciar la automatización RADIAN',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const refreshSelectedBatch = async () => {
    if (!selectedBatch) return;
    const fresh = await radianAutomationService.getBatchById(selectedBatch.id);
    setSelectedBatch(fresh);
    await loadBatches();
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Zap className="h-7 w-7 text-soltec-primary" />
            <span>Automatización de RADIANES</span>
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Consulte las sucursales, cruce contra el Excel DIAN y aplique los 3 acuses automáticamente a facturas de crédito aprobadas.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-lg border text-sm ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-900'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Proceso iniciado en segundo plano
                  {feedback.batchId ? ` (Lote ${feedback.batchId.slice(0, 8)})` : ''}
                </p>
                <p>{feedback.text}</p>
                {feedback.notifyEmails && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-green-800 pt-0.5">
                    <Mail className="h-3.5 w-3.5" />
                    <span>Destinatarios configurados: {feedback.notifyEmails}</span>
                  </p>
                )}
              </div>
            </div>
          ) : (
            feedback.text
          )}
        </div>
      )}

      {/* Panel de Carga y Programación de Fechas */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-soltec-primary" />
          <span>Nueva Ejecución</span>
        </h2>

        <form onSubmit={handleStartAutomation} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Empresa Asignada
              </label>
              <div className="w-full px-3 py-2 border border-gray-200 bg-gray-50 rounded-md text-sm text-gray-800 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-gray-500 flex-shrink-0" />
                {loadingCompany ? (
                  <span className="text-gray-500">Cargando empresa...</span>
                ) : assignedCompany ? (
                  <span className="truncate font-medium">
                    {assignedCompany.identificationNumber}-{assignedCompany.dv} |{' '}
                    {assignedCompany.usuarioDian || assignedCompany.userEmail}
                  </span>
                ) : (
                  <span className="text-red-600">
                    Empresa no disponible (NIT: {user?.company_document || '-'})
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha Inicio Sucursales *
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha Fin Sucursales *
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Archivo Excel DIAN (.xlsx, .xls, .csv) *
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>

            <div className="flex items-center space-x-2 pt-4">
              <input
                id="dry-run-checkbox"
                type="checkbox"
                checked={dryRun}
                onChange={(e) => setDryRun(e.target.checked)}
                className="h-4 w-4 text-soltec-primary border-gray-300 rounded"
              />
              <label htmlFor="dry-run-checkbox" className="text-sm text-gray-700">
                Modo Prueba (solo consultar sucursales y cruzar, sin aplicar acuses en DIAN ni enviar correo)
              </label>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
            <Button
              type="submit"
              variant="primary"
              disabled={submitting || loadingCompany || !assignedCompany}
            >
              <Play className="h-4 w-4 mr-2" />
              {submitting ? 'Iniciando...' : 'Iniciar Automatización RADIAN'}
            </Button>
            <span className="text-xs text-gray-500">
              La ejecución queda en manos del servidor y recibirás un correo con el resultado cuando finalice.
            </span>
          </div>
        </form>
      </div>

      {/* Historial de Lotes */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Historial de Ejecuciones
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleManualRefresh}
            disabled={loadingBatches || refreshingBatches || !assignedCompany}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 mr-1.5 ${refreshingBatches ? 'animate-spin' : ''}`}
            />
            Actualizar
          </Button>
        </div>

        {loadingBatches ? (
          <div className="flex justify-center py-6">
            <LoadingSpinner size="lg" color="primary" />
          </div>
        ) : batches.length === 0 ? (
          <p className="text-sm text-gray-500">No hay ejecuciones registradas aún.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Archivo</th>
                  <th className="px-3 py-2 text-left">Rango Sucursales</th>
                  <th className="px-3 py-2 text-left">Estado</th>
                  <th className="px-3 py-2 text-right">Excel / Suc.</th>
                  <th className="px-3 py-2 text-right">OK / Discrep.</th>
                  <th className="px-3 py-2 text-right">3 Acuses</th>
                  <th className="px-3 py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {batches.map((b) => (
                  <tr
                    key={b.id}
                    className={`hover:bg-gray-50 ${
                      selectedBatch?.id === b.id ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <td className="px-3 py-2">
                      <p className="font-medium text-gray-900">{b.originalFilename}</p>
                      <p className="text-xs text-gray-500">
                        NIT {b.companyNit} {b.dryRun ? '• Prueba' : ''}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-700">
                      {b.dateFrom} → {b.dateTo}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                          b.status === 'COMPLETED'
                            ? 'bg-green-100 text-green-800'
                            : b.status === 'FAILED'
                            ? 'bg-red-100 text-red-800'
                            : b.status === 'COMPLETED_WITH_ERRORS'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {getBatchStatusLabel(b.status)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right text-xs">
                      {b.totalExcelRows} / {b.totalBranchDocuments}
                    </td>
                    <td className="px-3 py-2 text-right text-xs">
                      <span className="text-green-700 font-semibold">
                        {b.totalMatchedOk}
                      </span>{' '}
                      /{' '}
                      <span className="text-red-700">
                        {b.totalDiscrepancies + b.totalInvalidRows + b.totalNotFound}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right text-xs font-semibold text-emerald-700">
                      {b.totalEventsApplied}
                      {b.totalEventsFailed > 0 ? ` (${b.totalEventsFailed} err)` : ''}
                    </td>
                    <td className="px-3 py-2 text-right space-x-2 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedBatch(b)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Ver
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => radianAutomationService.downloadBatchReport(b.id)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detalle del lote seleccionado */}
      {selectedBatch && (
        <RadianBatchDetailView
          batch={selectedBatch}
          onRefreshBatch={refreshSelectedBatch}
        />
      )}
    </div>
  );
};

export default RadianAutomationPage;
