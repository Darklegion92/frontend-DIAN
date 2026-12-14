import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import Button from '../Button';
import {
  BranchAuthType,
  BranchConnectionMode,
  CompanyBranch,
  SaveBranchPayload,
} from '../../types/radianAutomation';

interface BranchFormModalProps {
  isOpen: boolean;
  branch: CompanyBranch | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: SaveBranchPayload) => Promise<void>;
}

const parseCompanyCodesList = (raw?: string | null, list?: string[]): string[] => {
  const source = list && list.length > 0 ? list : (raw || '').split(/[,;\s]+/);
  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const item of source) {
    const trimmed = (item || '').trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    normalized.push(trimmed);
  }
  return normalized;
};

const BranchFormModal: React.FC<BranchFormModalProps> = ({
  isOpen,
  branch,
  saving,
  onClose,
  onSave,
}) => {
  const [connectionMode, setConnectionMode] = useState<BranchConnectionMode>('TUNNEL');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [companyCodes, setCompanyCodes] = useState<string[]>([]);
  const [companyCodeInput, setCompanyCodeInput] = useState('');
  const [serviceUrl, setServiceUrl] = useState('');
  const [authType, setAuthType] = useState<BranchAuthType>('LOGIN_TOKEN');
  const [authLoginUrl, setAuthLoginUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [headerName, setHeaderName] = useState('X-API-Key');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (branch) {
        setConnectionMode(branch.connectionMode || 'HTTP');
        setName(branch.name || '');
        setCode(branch.code || '');
        setCompanyCodes(parseCompanyCodesList(branch.companyCode, branch.companyCodes));
        setCompanyCodeInput('');
        setServiceUrl(branch.serviceUrl || '');
        setAuthType(branch.authType || 'LOGIN_TOKEN');
        setAuthLoginUrl(branch.authLoginUrl || '');
        setUsername('');
        setPassword('');
        setToken('');
        setApiKey('');
        setHeaderName(branch.credentialsMasked?.headerName || 'X-API-Key');
        setIsActive(branch.isActive);
      } else {
        setConnectionMode('TUNNEL');
        setName('');
        setCode('');
        setCompanyCodes([]);
        setCompanyCodeInput('');
        setServiceUrl('');
        setAuthType('LOGIN_TOKEN');
        setAuthLoginUrl('');
        setUsername('');
        setPassword('');
        setToken('');
        setApiKey('');
        setHeaderName('X-API-Key');
        setIsActive(true);
      }
    }
  }, [isOpen, branch]);

  if (!isOpen) return null;

  const mergeTypedCompanyCodes = (existing: string[], typed: string): string[] => {
    return parseCompanyCodesList(undefined, [...existing, ...typed.split(/[,;\s]+/)]);
  };

  const handleAddCompanyCode = () => {
    if (!companyCodeInput.trim()) return;
    const next = mergeTypedCompanyCodes(companyCodes, companyCodeInput);
    const invalid = next.find((c) => !/^[A-Za-z0-9_-]{1,50}$/.test(c));
    if (invalid) {
      setError(
        `Código de empresa SysPlus inválido ("${invalid}"). Use solo letras, números, guiones o guion bajo.`,
      );
      return;
    }
    setError(null);
    setCompanyCodes(next);
    setCompanyCodeInput('');
  };

  const handleRemoveCompanyCode = (targetCode: string) => {
    setCompanyCodes((prev) => prev.filter((c) => c !== targetCode));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('El nombre de la sucursal es obligatorio.');
      return;
    }

    const mergedCompanyCodes = mergeTypedCompanyCodes(companyCodes, companyCodeInput);
    const invalidCode = mergedCompanyCodes.find((c) => !/^[A-Za-z0-9_-]{1,50}$/.test(c));
    if (invalidCode) {
      setError(
        `Código de empresa SysPlus inválido ("${invalidCode}"). Use solo letras, números, guiones o guion bajo.`,
      );
      return;
    }
    const serializedCompanyCodes = mergedCompanyCodes.join(',');

    if (connectionMode === 'TUNNEL') {
      const payload: SaveBranchPayload = {
        connectionMode: 'TUNNEL',
        name: name.trim(),
        code: code.trim() || undefined,
        companyCode: serializedCompanyCodes,
        companyCodes: mergedCompanyCodes,
        isActive,
      };
      try {
        await onSave(payload);
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Error al guardar la sucursal',
        );
      }
      return;
    }

    if (!serviceUrl.trim()) {
      setError('El nombre y la URL del servicio son obligatorios en modo HTTP directo.');
      return;
    }

    if (authType === 'LOGIN_TOKEN' && !authLoginUrl.trim()) {
      setError('La URL de Login es obligatoria para autenticación LOGIN_TOKEN.');
      return;
    }

    if (!branch) {
      if (authType === 'LOGIN_TOKEN' || authType === 'BASIC') {
        if (!username.trim() || !password.trim()) {
          setError('Debe ingresar usuario y contraseña.');
          return;
        }
      } else if (authType === 'BEARER' && !token.trim()) {
        setError('Debe ingresar el token Bearer.');
        return;
      } else if (authType === 'API_KEY' && !apiKey.trim()) {
        setError('Debe ingresar la API Key.');
        return;
      }
    }

    const credentials: SaveBranchPayload['credentials'] = {};
    if (username.trim()) credentials.username = username.trim();
    if (password.trim()) credentials.password = password.trim();
    if (token.trim()) credentials.token = token.trim();
    if (apiKey.trim()) credentials.apiKey = apiKey.trim();
    if (authType === 'API_KEY' && headerName.trim()) {
      credentials.headerName = headerName.trim();
    }

    const payload: SaveBranchPayload = {
      connectionMode: 'HTTP',
      name: name.trim(),
      code: code.trim() || undefined,
      companyCode: serializedCompanyCodes,
      companyCodes: mergedCompanyCodes,
      serviceUrl: serviceUrl.trim(),
      authType,
      authLoginUrl: authType === 'LOGIN_TOKEN' ? authLoginUrl.trim() : undefined,
      isActive,
      ...(Object.keys(credentials).length > 0 || !branch ? { credentials } : {}),
    };

    try {
      await onSave(payload);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Error al guardar la sucursal',
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            {branch ? 'Editar Sucursal' : 'Nueva Sucursal'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre de Sucursal *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Sede La Campiña"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Código (opcional)
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej. CAMPINA"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Empresas SysPlus en este servidor (opcional)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={companyCodeInput}
                onChange={(e) => setCompanyCodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCompanyCode();
                  }
                }}
                placeholder="Ej. 001 (o varios separados por coma: 001, 002)"
                maxLength={100}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
              />
              <Button type="button" variant="outline" onClick={handleAddCompanyCode}>
                <Plus className="h-4 w-4 mr-1" />
                Agregar
              </Button>
            </div>
            {companyCodes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {companyCodes.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200"
                  >
                    {c}
                    <button
                      type="button"
                      onClick={() => handleRemoveCompanyCode(c)}
                      className="text-amber-600 hover:text-amber-900"
                      title={`Quitar empresa ${c}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-500 mt-1">
              Si este cliente atiende varias empresas en SysPlus, agrégalas aquí (ej. 001, 002). En cada proceso RADIAN se consultarán todas automáticamente.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Modo de Conexión *
            </label>
            <select
              value={connectionMode}
              onChange={(e) => setConnectionMode(e.target.value as BranchConnectionMode)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
            >
              <option value="TUNNEL">
                Túnel Seguro Integrado (Recomendado - sin abrir puertos ni IP pública)
              </option>
              <option value="HTTP">HTTP / HTTPS Directo</option>
            </select>
          </div>

          {connectionMode === 'TUNNEL' ? (
            <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 rounded-md text-xs space-y-1">
              <p className="font-semibold">Conexión saliente vía WebSocket (WSS)</p>
              <p>
                No necesita abrir puertos en el router ni configurar IP fija. Al guardar, el sistema
                generará un <strong>Token de Túnel</strong> para pegar en <strong>InvoicesClient</strong> en la sucursal.
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  URL Base del Servicio *
                </label>
                <input
                  type="url"
                  value={serviceUrl}
                  onChange={(e) => setServiceUrl(e.target.value)}
                  placeholder="https://sucursal.empresa.com/api/radian"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Se consultarán los endpoints <code>/health</code> y <code>/documents</code> sobre esta URL.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Autenticación *
                </label>
                <select
                  value={authType}
                  onChange={(e) => setAuthType(e.target.value as BranchAuthType)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                >
                  <option value="LOGIN_TOKEN">Login Token (Usuario / Contraseña → JWT)</option>
                  <option value="BEARER">Bearer Token fijo</option>
                  <option value="API_KEY">API Key en Header</option>
                  <option value="BASIC">HTTP Basic Auth</option>
                </select>
              </div>

              {authType === 'LOGIN_TOKEN' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    URL de Login *
                  </label>
                  <input
                    type="url"
                    value={authLoginUrl}
                    onChange={(e) => setAuthLoginUrl(e.target.value)}
                    placeholder="https://sucursal.empresa.com/api/auth/login"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                    required
                  />
                </div>
              )}

              {(authType === 'LOGIN_TOKEN' || authType === 'BASIC') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Usuario {branch ? '(dejar vacío para mantener)' : '*'}
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={branch?.credentialsMasked?.username || 'usuario'}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contraseña {branch ? '(dejar vacío para mantener)' : '*'}
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={branch?.credentialsMasked?.hasPassword ? '••••••••' : 'contraseña'}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                    />
                  </div>
                </div>
              )}

              {authType === 'BEARER' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bearer Token {branch ? '(dejar vacío para mantener)' : '*'}
                  </label>
                  <input
                    type="password"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder={branch?.credentialsMasked?.hasToken ? '••••••••' : 'eyJ...'}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                  />
                </div>
              )}

              {authType === 'API_KEY' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del Header
                    </label>
                    <input
                      type="text"
                      value={headerName}
                      onChange={(e) => setHeaderName(e.target.value)}
                      placeholder="X-API-Key"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      API Key {branch ? '(dejar vacío para mantener)' : '*'}
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder={branch?.credentialsMasked?.hasApiKey ? '••••••••' : 'api-key'}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-soltec-primary focus:border-soltec-primary"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex items-center space-x-2 pt-2">
            <input
              id="branch-active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 text-soltec-primary border-gray-300 rounded"
            />
            <label htmlFor="branch-active" className="text-sm text-gray-700">
              Sucursal activa para consultas RADIAN
            </label>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar Sucursal'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BranchFormModal;
