import React, { useEffect, useState } from 'react';
import { Calendar, UserCheck, X, AlertCircle } from 'lucide-react';
import { Company } from '../types/company';
import { User } from '../services/authService';
import { companyService } from '../services/companyService';
import { extractYmd } from '../utils/expirationUtils';
import Button from './Button';

interface CompanyExpirationModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: Company | null;
  isAdmin: boolean;
  dealers: User[];
  onSuccess: (updatedCompany: Company) => void;
}

const CompanyExpirationModal: React.FC<CompanyExpirationModalProps> = ({
  isOpen,
  onClose,
  company,
  isAdmin,
  dealers,
  onSuccess,
}) => {
  const [expirationDate, setExpirationDate] = useState('');
  const [dealerId, setDealerId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (company && isOpen) {
      setExpirationDate(extractYmd(company.expirationDate) || '');
      setDealerId(company.soltecUserId || '');
      setError(null);
    }
  }, [company, isOpen]);

  if (!isOpen || !company) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload: { expiration_date?: string | null; soltec_user_id?: string | null } = {
        expiration_date: expirationDate.trim() ? expirationDate.trim() : null,
      };
      if (isAdmin) {
        payload.soltec_user_id = dealerId.trim() ? dealerId.trim() : null;
      }

      const updated = await companyService.updateCompanyManagement(
        company.id,
        payload,
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al guardar la configuración del cliente');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 py-6">
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={onClose}
        />

        <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6 z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-soltec-primary" />
              <h3 className="text-lg font-semibold text-gray-900">
                Vencimiento y Asignación
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm">
            <p className="font-medium text-gray-900">
              {company.usuarioDian || company.merchantRegistration}
            </p>
            <p className="text-gray-500">
              NIT: {company.identificationNumber}-{company.dv}
            </p>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-3 flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="expiration_date"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Fecha de vencimiento del cliente
              </label>
              <div className="flex space-x-2">
                <input
                  id="expiration_date"
                  type="date"
                  value={expirationDate}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
                />
                {expirationDate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setExpirationDate('')}
                  >
                    Limpiar
                  </Button>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-500">
                El sistema enviará un recordatorio automático 7 días antes de esta fecha.
              </p>
            </div>

            {isAdmin && (
              <div>
                <label
                  htmlFor="soltec_user_id"
                  className="block text-sm font-medium text-gray-700 mb-1 flex items-center"
                >
                  <UserCheck className="h-4 w-4 mr-1 text-gray-500" />
                  Distribuidor asignado
                </label>
                <select
                  id="soltec_user_id"
                  value={dealerId}
                  onChange={(e) => setDealerId(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
                >
                  <option value="">Sin distribuidor asignado</option>
                  {dealers.map((dealer) => (
                    <option key={dealer.id} value={dealer.id}>
                      {dealer.name} (@{dealer.username})
                      {dealer.max_companies !== null &&
                      dealer.max_companies !== undefined
                        ? ` [${dealer.assigned_companies_count ?? 0}/${dealer.max_companies}]`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={loading}>
                {loading ? 'Guardando...' : 'Guardar Cambios'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CompanyExpirationModal;
