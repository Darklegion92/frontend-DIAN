import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, XCircle } from 'lucide-react';
import Button from '../Button';
import LoadingSpinner from '../LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { companyService } from '../../services/companyService';
import { Company } from '../../types/company';
import CompanyRadianConfigSection from './CompanyRadianConfigSection';

const CompanyRadianConfigPage: React.FC = () => {
  const { companyId } = useParams<{ companyId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const numericCompanyId = Number(companyId);

  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCompany = async () => {
      try {
        setLoading(true);
        const companyData = await companyService.getCompanyById(numericCompanyId);
        setCompany(companyData);
      } catch (err: any) {
        setError(err?.message || 'Error al cargar los datos de la empresa');
      } finally {
        setLoading(false);
      }
    };

    if (numericCompanyId) {
      loadCompany();
    }
  }, [numericCompanyId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 p-8">
        <LoadingSpinner size="xl" color="primary" />
      </div>
    );
  }

  const hasAssignedCompany = Boolean(
    user?.company_document && user.company_document.trim() !== '',
  );

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/companies')}
            className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Volver a Empresas
          </button>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="h-7 w-7 text-soltec-primary" />
            <span>Configuración RADIAN y Sucursales</span>
          </h1>
          {company && (
            <p className="text-sm text-gray-600 mt-1">
              Empresa: <strong>{company.usuarioDian || company.identificationNumber}</strong> (NIT:{' '}
              {company.identificationNumber}-{company.dv})
            </p>
          )}
        </div>
        {hasAssignedCompany && (
          <Button
            variant="secondary"
            onClick={() => navigate('/radian-automation')}
          >
            Ir a Automatización RADIAN
          </Button>
        )}
      </div>

      {error ? (
        <div className="p-4 rounded-lg border bg-red-50 border-red-200 text-red-700 text-sm flex items-center gap-2">
          <XCircle className="h-5 w-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : (
        <CompanyRadianConfigSection
          companyId={numericCompanyId}
          defaultEmail={company?.userEmail || undefined}
        />
      )}
    </div>
  );
};

export default CompanyRadianConfigPage;
