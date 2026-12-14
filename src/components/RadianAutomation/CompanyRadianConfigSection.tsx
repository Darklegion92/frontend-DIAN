import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Edit2,
  KeyRound,
  Mail,
  Plus,
  PlugZap,
  RefreshCw,
  Save,
  Trash2,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import Button from '../Button';
import LoadingSpinner from '../LoadingSpinner';
import { radianAutomationService } from '../../services/radianAutomationService';
import {
  CompanyBranch,
  SaveBranchPayload,
} from '../../types/radianAutomation';
import BranchFormModal from './BranchFormModal';

interface CompanyRadianConfigSectionProps {
  companyId: number;
  defaultEmail?: string;
}

const CompanyRadianConfigSection: React.FC<CompanyRadianConfigSectionProps> = ({
  companyId,
  defaultEmail,
}) => {
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingBranch, setSavingBranch] = useState(false);

  const [resultEmails, setResultEmails] = useState('');
  const [amountTolerance, setAmountTolerance] = useState<number>(1.0);
  const [autoApplyEvents, setAutoApplyEvents] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [hasSavedConfig, setHasSavedConfig] = useState(false);
  const [configDirty, setConfigDirty] = useState(false);

  const [branches, setBranches] = useState<CompanyBranch[]>([]);
  const [refreshingBranches, setRefreshingBranches] = useState(false);
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<CompanyBranch | null>(null);
  const [testingBranchId, setTestingBranchId] = useState<number | null>(null);
  const [rotatingBranchId, setRotatingBranchId] = useState<number | null>(null);
  const [tunnelCredentialsModal, setTunnelCredentialsModal] = useState<{
    branchName: string;
    tunnelToken: string;
    tunnelWsUrl: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'url' | 'token' | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [configData, branchList] = await Promise.all([
        radianAutomationService.getRadianConfig(companyId),
        radianAutomationService.getBranches(companyId),
      ]);
      if (configData) {
        setResultEmails(configData.resultEmails || '');
        setAmountTolerance(Number(configData.amountTolerance ?? 1.0));
        setAutoApplyEvents(Boolean(configData.autoApplyEvents));
        setIsActive(Boolean(configData.isActive));
        setHasSavedConfig(true);
        setConfigDirty(false);
      } else {
        setHasSavedConfig(false);
        setConfigDirty(false);
        if (defaultEmail) {
          setResultEmails(defaultEmail);
        }
      }
      setBranches(branchList);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Error al cargar configuración RADIAN',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setFeedback(null);
    try {
      await radianAutomationService.upsertRadianConfig(companyId, {
        resultEmails,
        amountTolerance: Number(amountTolerance),
        autoApplyEvents,
        isActive,
      });
      setHasSavedConfig(true);
      setConfigDirty(false);
      setFeedback({
        type: 'success',
        text: 'Configuración de correos y tolerancia guardada correctamente.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text:
          err?.response?.data?.message ||
          err?.message ||
          'Error al guardar configuración RADIAN',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveBranch = async (payload: SaveBranchPayload) => {
    setSavingBranch(true);
    try {
      let savedBranch: CompanyBranch;
      if (editingBranch) {
        savedBranch = await radianAutomationService.updateBranch(
          companyId,
          editingBranch.id,
          payload,
        );
        setFeedback({
          type: 'success',
          text: `Sucursal "${payload.name}" actualizada correctamente.`,
        });
      } else {
        savedBranch = await radianAutomationService.createBranch(companyId, payload);
        setFeedback({
          type: 'success',
          text: `Sucursal "${payload.name}" creada correctamente.`,
        });
      }
      setBranchModalOpen(false);
      setEditingBranch(null);
      if (savedBranch?.tunnelToken) {
        setTunnelCredentialsModal({
          branchName: savedBranch.name,
          tunnelToken: savedBranch.tunnelToken,
          tunnelWsUrl:
            savedBranch.tunnelWsUrl ||
            'wss://new-api.tecnologiaydesarrollo.net/api/radian-tunnel',
        });
      }
      const updated = await radianAutomationService.getBranches(companyId);
      setBranches(updated);
    } finally {
      setSavingBranch(false);
    }
  };

  const handleRefreshBranches = async () => {
    setRefreshingBranches(true);
    try {
      const updated = await radianAutomationService.getBranches(companyId);
      setBranches(updated);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Error actualizando sucursales',
      });
    } finally {
      setRefreshingBranches(false);
    }
  };

  const handleRotateTunnelToken = async (branch: CompanyBranch) => {
    if (
      branch.hasTunnelToken &&
      !window.confirm(
        `¿Generar un nuevo Token de Túnel para "${branch.name}"? El token anterior dejará de funcionar inmediatamente.`,
      )
    ) {
      return;
    }
    setRotatingBranchId(branch.id);
    setFeedback(null);
    try {
      const res = await radianAutomationService.rotateBranchTunnelToken(
        companyId,
        branch.id,
      );
      setTunnelCredentialsModal({
        branchName: branch.name,
        tunnelToken: res.tunnelToken,
        tunnelWsUrl: res.tunnelWsUrl,
      });
      const updated = await radianAutomationService.getBranches(companyId);
      setBranches(updated);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text:
          err?.response?.data?.message ||
          err?.message ||
          'Error generando token de túnel',
      });
    } finally {
      setRotatingBranchId(null);
    }
  };

  const copyToClipboard = async (text: string, field: 'url' | 'token') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback silencioso
    }
  };

  const handleDeleteBranch = async (branch: CompanyBranch) => {
    if (
      !window.confirm(
        `¿Está seguro de eliminar la sucursal "${branch.name}"?`,
      )
    ) {
      return;
    }
    setFeedback(null);
    try {
      await radianAutomationService.deleteBranch(companyId, branch.id);
      setBranches((prev) => prev.filter((b) => b.id !== branch.id));
      setFeedback({
        type: 'success',
        text: `Sucursal "${branch.name}" eliminada.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text:
          err?.response?.data?.message ||
          err?.message ||
          'Error eliminando sucursal',
      });
    }
  };

  const handleTestConnection = async (branch: CompanyBranch) => {
    setTestingBranchId(branch.id);
    setFeedback(null);
    try {
      const res = await radianAutomationService.testBranchConnection(
        companyId,
        branch.id,
      );
      setFeedback({
        type: res.success ? 'success' : 'error',
        text: `[${branch.name}] ${res.message} (${res.latencyMs} ms)`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: `[${branch.name}] Error probando conexión: ${
          err?.response?.data?.message || err?.message
        }`,
      });
    } finally {
      setTestingBranchId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-48 py-8">
        <LoadingSpinner size="lg" color="primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`p-4 rounded-lg border text-sm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          ) : (
            <XCircle className="h-5 w-5 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Sección 1: Configuración General */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Mail className="h-5 w-5 text-soltec-primary" />
            <span>Correo de Resultados y Reglas de Cruce</span>
          </h2>
          {!hasSavedConfig ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
              Sin guardar
            </span>
          ) : configDirty ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
              Cambios sin guardar
            </span>
          ) : isActive ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Activa y guardada
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
              Guardada (inactiva)
            </span>
          )}
        </div>

        {!hasSavedConfig && (
          <div className="mb-4 p-3 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-sm flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <span>
              Esta configuración aún no está guardada en el sistema. El correo mostrado es solo una sugerencia: haga clic en «Guardar Configuración» para activar la automatización RADIAN.
            </span>
          </div>
        )}

        <form onSubmit={handleSaveConfig} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Correos Destino de Resultados *
              </label>
              <input
                type="text"
                value={resultEmails}
                onChange={(e) => {
                  setResultEmails(e.target.value);
                  setConfigDirty(true);
                }}
                placeholder="contabilidad@empresa.com, gerencia@empresa.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Separe múltiples correos con coma (,). Aquí llegará el resumen y el Excel detallado.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tolerancia por Redondeo (COP)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10000"
                value={amountTolerance}
                onChange={(e) => {
                  setAmountTolerance(Number(e.target.value));
                  setConfigDirty(true);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
              />
              <p className="text-xs text-gray-500 mt-1">
                Aplicada al comparar Total, IVA y Otros Impuestos (ej. 1.00 COP).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoApplyEvents}
                onChange={(e) => {
                  setAutoApplyEvents(e.target.checked);
                  setConfigDirty(true);
                }}
                className="h-4 w-4 text-soltec-primary border-gray-300 rounded"
              />
              Aplicar automáticamente los 3 acuses RADIAN a facturas de crédito aprobadas
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => {
                  setIsActive(e.target.checked);
                  setConfigDirty(true);
                }}
                className="h-4 w-4 text-soltec-primary border-gray-300 rounded"
              />
              Configuración activa
            </label>
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" disabled={savingConfig}>
              <Save className="h-4 w-4 mr-2" />
              {savingConfig ? 'Guardando...' : 'Guardar Configuración'}
            </Button>
          </div>
        </form>
      </div>

      {/* Sección 2: Sucursales */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Sucursales Configuradas ({branches.length})
            </h2>
            <p className="text-xs text-gray-500">
              Todas las sucursales activas serán consultadas al ejecutar la automatización RADIAN.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleRefreshBranches}
              disabled={refreshingBranches}
            >
              <RefreshCw
                className={`h-4 w-4 mr-1.5 ${refreshingBranches ? 'animate-spin' : ''}`}
              />
              Actualizar estado
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setEditingBranch(null);
                setBranchModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Nueva Sucursal
            </Button>
          </div>
        </div>

        {branches.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm border border-dashed border-gray-300 rounded-lg">
            No hay sucursales registradas para esta empresa. Cree al menos una sucursal para iniciar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Sucursal</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Conexión / URL</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Modo / Autenticación</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Estado</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {branches.map((branch) => {
                  const isTunnel = branch.connectionMode === 'TUNNEL';
                  return (
                    <tr key={branch.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{branch.name}</p>
                        {branch.code && (
                          <p className="text-xs text-gray-500">Código: {branch.code}</p>
                        )}
                        {((branch.companyCodes && branch.companyCodes.length > 0) ||
                          branch.companyCode) && (
                          <div className="flex flex-wrap items-center gap-1 mt-1">
                            <span className="text-xs text-gray-500">Empresas SysPlus:</span>
                            {(branch.companyCodes && branch.companyCodes.length > 0
                              ? branch.companyCodes
                              : (branch.companyCode || '')
                                  .split(',')
                                  .map((c) => c.trim())
                                  .filter(Boolean)
                            ).map((c) => (
                              <span
                                key={c}
                                className="inline-flex px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700 break-all max-w-xs">
                        {isTunnel ? (
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                                branch.tunnelOnline
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {branch.tunnelOnline ? (
                                <Wifi className="h-3.5 w-3.5" />
                              ) : (
                                <WifiOff className="h-3.5 w-3.5" />
                              )}
                              {branch.tunnelOnline
                                ? 'Túnel en línea'
                                : 'Túnel desconectado'}
                            </span>
                            {branch.tunnelClientVersion && branch.tunnelOnline && (
                              <p className="text-xs text-gray-500">
                                Cliente v{branch.tunnelClientVersion}
                              </p>
                            )}
                          </div>
                        ) : (
                          branch.serviceUrl
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isTunnel ? (
                          <span className="inline-flex px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-medium">
                            WSS TUNNEL
                          </span>
                        ) : (
                          <>
                            <span className="inline-flex px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-medium">
                              {branch.authType}
                            </span>
                            {branch.credentialsMasked?.username && (
                              <p className="text-xs text-gray-500 mt-1">
                                Usr: {branch.credentialsMasked.username}
                              </p>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                            branch.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {branch.isActive ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {isTunnel && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={rotatingBranchId === branch.id}
                            onClick={() => handleRotateTunnelToken(branch)}
                          >
                            <KeyRound className="h-3.5 w-3.5 mr-1" />
                            {rotatingBranchId === branch.id
                              ? 'Generando...'
                              : 'Token'}
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={testingBranchId === branch.id}
                          onClick={() => handleTestConnection(branch)}
                        >
                          <PlugZap className="h-3.5 w-3.5 mr-1" />
                          {testingBranchId === branch.id ? 'Probando...' : 'Probar'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingBranch(branch);
                            setBranchModalOpen(true);
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5 mr-1" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteBranch(branch)}
                          className="text-red-600 hover:bg-red-50 border-red-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BranchFormModal
        isOpen={branchModalOpen}
        branch={editingBranch}
        saving={savingBranch}
        onClose={() => {
          setBranchModalOpen(false);
          setEditingBranch(null);
        }}
        onSave={handleSaveBranch}
      />

      {tunnelCredentialsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-soltec-primary" />
                <span>Credenciales de Túnel — {tunnelCredentialsModal.branchName}</span>
              </h3>
              <button
                type="button"
                onClick={() => setTunnelCredentialsModal(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-md text-xs">
                Copia estos datos en <strong>InvoicesClient</strong> (Configuración → pestaña{' '}
                <strong>Firebird y Túnel Seguro</strong>). Por seguridad, el token solo se muestra al generarlo.
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  URL WebSocket Backend
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={tunnelCredentialsModal.tunnelWsUrl}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs bg-gray-50 font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(tunnelCredentialsModal.tunnelWsUrl, 'url')
                    }
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    {copiedField === 'url' ? 'Copiado' : 'Copiar'}
                  </Button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Token de Túnel
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={tunnelCredentialsModal.tunnelToken}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs bg-gray-50 font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(tunnelCredentialsModal.tunnelToken, 'token')
                    }
                  >
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    {copiedField === 'token' ? 'Copiado' : 'Copiar'}
                  </Button>
                </div>
              </div>
            </div>
            <div className="px-6 py-3 border-t border-gray-200 flex justify-end">
              <Button
                type="button"
                variant="primary"
                onClick={() => setTunnelCredentialsModal(null)}
              >
                Entendido
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyRadianConfigSection;
