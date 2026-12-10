import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Search, Plus, Eye, Calendar, MapPin, Phone, Mail, MoreVertical, FileText, Shield, FolderOpen, ChevronDown, ArrowUpCircle, Settings, Upload, Image, X, FlaskConical, Users, CheckCircle2, BellRing, AlertTriangle } from 'lucide-react';
import { BatchExpirationCheckResult, Company, DealerQuota, PaginatedResponse, PaginationQuery } from '../types/company';
import { User, authService } from '../services/authService';
import { companyService } from '../services/companyService';
import { invoiceService, GenerateTestInvoiceResult } from '../services/invoiceService';
import { payrollService, GenerateTestPayrollResult } from '../services/payrollService';
import LoadingSpinner from './LoadingSpinner';
import Button from './Button';
import Input from './Input';
import CertificateUploadModal from './CertificateUploadModal';
import ProductionModal from './ProductionModal';
import SoftwareModal from './SoftwareModal';
import CompanyExpirationModal from './CompanyExpirationModal';
import SendReminderModal from './SendReminderModal';
import { usePermissions } from '../hooks/usePermissions';
import { formatYmdDisplay, getExpirationStatus } from '../utils/expirationUtils';

const CompanyList: React.FC = () => {
  const navigate = useNavigate();
  const {
    canCreateCompany,
    canEditCompany,
    canSendExpirationReminder,
    canRunBatchExpirationCheck,
    isAdmin,
    isDealer,
  } = usePermissions();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    itemsPerPage: 10,
    totalItems: 0,
    totalPages: 0,
    hasPreviousPage: false,
    hasNextPage: false
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [expirationStatusFilter, setExpirationStatusFilter] = useState<PaginationQuery['expirationStatus']>('');
  const [dealerFilter, setDealerFilter] = useState('');
  const [dealers, setDealers] = useState<User[]>([]);
  const [dealerQuota, setDealerQuota] = useState<DealerQuota | null>(null);
  const [checkingExpirations, setCheckingExpirations] = useState(false);
  const [batchCheckResult, setBatchCheckResult] = useState<BatchExpirationCheckResult | null>(null);
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);

  const [expirationModal, setExpirationModal] = useState<{
    isOpen: boolean;
    company: Company | null;
  }>({
    isOpen: false,
    company: null,
  });

  const [reminderModal, setReminderModal] = useState<{
    isOpen: boolean;
    company: Company | null;
  }>({
    isOpen: false,
    company: null,
  });
  
  // Estado del modal de certificados
  const [certificateModal, setCertificateModal] = useState<{
    isOpen: boolean;
    companyId: number | null;
    companyName: string;
    bearerToken: string;
  }>({
    isOpen: false,
    companyId: null,
    companyName: '',
    bearerToken: ''
  });

  // Estado del modal de producción
  const [productionModal, setProductionModal] = useState<{
    isOpen: boolean;
    company: Company | null;
  }>({
    isOpen: false,
    company: null
  });

  // Estado del modal de software
  const [softwareModal, setSoftwareModal] = useState<{
    isOpen: boolean;
    company: Company | null;
  }>({
    isOpen: false,
    company: null
  });

  // Estado para loading de subida de logo
  const [uploadingLogoId, setUploadingLogoId] = useState<number | null>(null);
  // Cambia el estado de logoError a un objeto por empresa:
  const [logoError, setLogoError] = useState<{ [companyId: number]: string }>({});
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);

  // Estado del modal de pruebas de facturación
  const [invoiceTestModal, setInvoiceTestModal] = useState<{
    isOpen: boolean;
    testId: string;
    company: Company | null;
    loading: boolean;
    result: GenerateTestInvoiceResult | null;
    error: string | null;
  }>({
    isOpen: false,
    testId: '',
    company: null,
    loading: false,
    result: null,
    error: null,
  });

  // Estado del modal de habilitación / pruebas de nómina electrónica
  const [payrollTestModal, setPayrollTestModal] = useState<{
    isOpen: boolean;
    testId: string;
    company: Company | null;
    loading: boolean;
    result: GenerateTestPayrollResult | null;
    error: string | null;
  }>({
    isOpen: false,
    testId: '',
    company: null,
    loading: false,
    result: null,
    error: null,
  });

  // Estado del modal de logo
  const [logoModal, setLogoModal] = useState<{
    isOpen: boolean;
    companyId: number | null;
    companyName: string;
    logoUrl: string | null;
    loading: boolean;
    error: string | null;
  }>({
    isOpen: false,
    companyId: null,
    companyName: '',
    logoUrl: null,
    loading: false,
    error: null
  });

  // Cargar empresas
  const loadCompanies = async (params?: PaginationQuery) => {
    try {
      setLoading(true);
      setError(null);
      
      const queryParams: PaginationQuery = {
        page: params?.page || pagination.currentPage,
        limit: params?.limit || 10,
        dato: params?.dato !== undefined ? params.dato : searchTerm || undefined,
        expirationStatus:
          params?.expirationStatus !== undefined
            ? params.expirationStatus
            : expirationStatusFilter || undefined,
        dealerId:
          params?.dealerId !== undefined
            ? params.dealerId
            : dealerFilter || undefined,
      };

      // Remover parámetros vacíos o undefined
      Object.keys(queryParams).forEach(key => {
        if (queryParams[key as keyof typeof queryParams] === '' || queryParams[key as keyof typeof queryParams] === undefined) {
          delete queryParams[key as keyof typeof queryParams];
        }
      });

      const response: PaginatedResponse<Company> = await companyService.getCompanies(queryParams);
      
      // Verificar que la respuesta tenga la estructura correcta
      if (response && response.data && Array.isArray(response.data) && response.meta) {
        setCompanies(response.data);
        setPagination({
          currentPage: response.meta.currentPage,
          itemsPerPage: response.meta.itemsPerPage,
          totalItems: response.meta.totalItems,
          totalPages: response.meta.totalPages,
          hasPreviousPage: response.meta.hasPreviousPage,
          hasNextPage: response.meta.hasNextPage
        });
      } else {
        setError('La respuesta del servidor no tiene el formato esperado');
        setCompanies([]); // Asegurar que companies sea un array
      }
    } catch (err: any) {
      setError(err.message || 'Error al cargar las empresas');
      setCompanies([]); // Asegurar que companies sea un array en caso de error
    } finally {
      setLoading(false);
    }
  };

  const loadDealerQuota = async () => {
    if (!isDealer) return;
    try {
      const quota = await companyService.getDealerQuota();
      setDealerQuota(quota);
    } catch {
      // Silencioso si no aplica
    }
  };

  // Efecto para cargar empresas al montar el componente
  useEffect(() => {
    loadCompanies();
    if (isDealer) {
      loadDealerQuota();
    }
    if (isAdmin) {
      authService
        .getDealers()
        .then(setDealers)
        .catch(() => setDealers([]));
    }
  }, [isDealer, isAdmin]);

  // Efecto para cerrar dropdown al hacer scroll o presionar Escape
  useEffect(() => {
    const handleScroll = () => {
      setOpenDropdown(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
      }
    };

    if (openDropdown !== null) {
      window.addEventListener('scroll', handleScroll, true);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown]);

  // Manejar búsqueda
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await loadCompanies({
      page: 1,
      dato: searchTerm.trim(),
      expirationStatus: expirationStatusFilter,
      dealerId: dealerFilter,
    });
  };

  // Limpiar filtros
  const handleClearFilters = async () => {
    setSearchTerm('');
    setExpirationStatusFilter('');
    setDealerFilter('');
    await loadCompanies({ page: 1, dato: '', expirationStatus: '', dealerId: '' });
  };

  // Manejar cambio de página
  const handlePageChange = async (newPage: number) => {
    await loadCompanies({
      page: newPage,
      dato: searchTerm.trim(),
      expirationStatus: expirationStatusFilter,
      dealerId: dealerFilter,
    });
  };

  const handleRunBatchExpirationCheck = async () => {
    try {
      setCheckingExpirations(true);
      setError(null);
      const res = await companyService.runExpirationCheck();
      setBatchCheckResult(res);
      await loadCompanies();
    } catch (err: any) {
      setError(err.message || 'Error al verificar vencimientos');
    } finally {
      setCheckingExpirations(false);
    }
  };

  // Manejar acciones de empresa
  const handleAction = (action: string, company: Company) => {
    console.log(`Ejecutando acción: ${action} para empresa ${company.id}`);
    
    // Cerrar dropdown si está abierto
    setOpenDropdown(null);
    
    // Implementar acciones específicas
    switch (action) {
      case 'ver-empresa':
        // Navegar a vista detallada de empresa (edición)
        navigate(`/companies/${company.id}`);
        break;
      case 'agregar-certificado':
        // Abrir modal para agregar/actualizar certificado
        setCertificateModal({
          isOpen: true,
          companyId: company.id,
          companyName: `${company.identificationNumber}-${company.dv}`,
          bearerToken: company.tokenDian || ''
        });
        break;
      case 'ver-resoluciones':
        // Navegar a lista de resoluciones
        navigate(`/companies/${company.id}/resolutions`);
        break;
      case 'ver-documentos':
        // Navegar a documentos de la empresa con filtro aplicado
        navigate(`/documents?company=${company.identificationNumber}`);
        break;
      case 'pasar-produccion':
        // Abrir modal para pasar a producción
        setProductionModal({
          isOpen: true,
          company: company
        });
        break;
      case 'crear-software':
        // Abrir modal para crear software
        setSoftwareModal({
          isOpen: true,
          company: company
        });
        break;
      case 'pruebas-facturacion':
        setInvoiceTestModal({
          isOpen: true,
          testId: company.identificationNumber || '',
          company,
          loading: false,
          result: null,
          error: null,
        });
        break;
      case 'pruebas-nomina':
        setPayrollTestModal({
          isOpen: true,
          testId: '',
          company,
          loading: false,
          result: null,
          error: null,
        });
        break;
      case 'gestionar-vencimiento':
        setExpirationModal({
          isOpen: true,
          company,
        });
        break;
      case 'enviar-recordatorio':
        setReminderModal({
          isOpen: true,
          company,
        });
        break;
      default:
        break;
    }
  };

  // Manejar éxito del modal de certificados
  const handleCertificateSuccess = () => {
    // Recargar la lista de empresas para actualizar el estado del certificado
    loadCompanies();
  };

  // Cerrar modal de certificados
  const handleCertificateModalClose = () => {
    setCertificateModal({
      isOpen: false,
      companyId: null,
      companyName: '',
      bearerToken: ''
    });
  };

  // Manejar éxito del modal de producción
  const handleProductionSuccess = (updatedCompany: Company) => {
    // Actualizar la empresa en la lista local
    setCompanies(prevCompanies => 
      prevCompanies.map(company => 
        company.id === updatedCompany.id ? updatedCompany : company
      )
    );
  };

  // Cerrar modal de producción
  const handleProductionModalClose = () => {
    setProductionModal({
      isOpen: false,
      company: null
    });
  };

  // Manejar éxito del modal de software
  const handleSoftwareSuccess = (message: string) => {
    // Mostrar mensaje de éxito (puedes implementar un toast aquí)
    console.log('Software creado exitosamente:', message);
    // Recargar la lista de empresas si es necesario
    loadCompanies();
  };

  // Cerrar modal de software
  const handleSoftwareModalClose = () => {
    setSoftwareModal({
      isOpen: false,
      company: null
    });
  };

  // Función para manejar click en botón de subir logo
  const handleUploadLogoClick = (companyId: number) => {
    setSelectedCompanyId(companyId);
    fileInputRef.current?.click();
  };

  // Función para manejar selección de archivo
  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedCompanyId) return;
    setUploadingLogoId(selectedCompanyId);
    setLogoError((prev) => ({ ...prev, [selectedCompanyId]: '' }));
    try {
      // Convertir a base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
      // Solo el string base64 (sin el prefijo data:image...)
      // const base64Data = base64.split(',')[1];
      await companyService.uploadCompanyLogo(selectedCompanyId, base64);
      await loadCompanies();
    } catch (err: any) {
      setLogoError((prev) => ({ ...prev, [selectedCompanyId]: err.message || 'Error al subir el logo' }));
      // Limpiar error automáticamente después de 4 segundos
      setTimeout(() => {
        setLogoError((prev) => ({ ...prev, [selectedCompanyId]: '' }));
      }, 4000);
    } finally {
      setUploadingLogoId(null);
      setSelectedCompanyId(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Función para convertir blob a base64
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        resolve(base64String);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Función para manejar click en botón de ver logo
  const handleViewLogoClick = async (company: Company) => {
    setLogoModal({
      isOpen: true,
      companyId: company.id,
      companyName: `${company.identificationNumber}-${company.dv}`,
      logoUrl: null,
      loading: true,
      error: null
    });

    try {
      const logoBlob = await companyService.getCompanyLogo(company.id);
      
      if (logoBlob) {
        // Validar que sea una imagen JPG
        if (logoBlob.type !== 'image/jpeg' && logoBlob.type !== 'image/jpg') {
          setLogoModal(prev => ({
            ...prev,
            logoUrl: null,
            loading: false,
            error: 'Cliente sin imagen'
          }));
          return;
        }

        // Convertir blob a base64 para evitar problemas con CSP
        const base64Url = await blobToBase64(logoBlob);
        setLogoModal(prev => ({
          ...prev,
          logoUrl: base64Url,
          loading: false
        }));
      } else {
        setLogoModal(prev => ({
          ...prev,
          logoUrl: null,
          loading: false,
          error: 'Cliente sin imagen'
        }));
      }
    } catch (err: any) {
      setLogoModal(prev => ({
        ...prev,
        logoUrl: null,
        loading: false,
        error: 'Cliente sin imagen'
      }));
    }
  };

  // Ejecutar pruebas de facturación
  const handleInvoiceTestSubmit = async () => {
    const testId = invoiceTestModal.testId.trim();
    if (!testId) {
      setInvoiceTestModal((prev) => ({ ...prev, error: 'Ingrese el Test ID (test id)' }));
      return;
    }
    setInvoiceTestModal((prev) => ({ ...prev, loading: true, error: null, result: null }));
    try {
      const result = await invoiceService.generateTestInvoice(testId);
      setInvoiceTestModal((prev) => ({ ...prev, loading: false, result, error: null }));
    } catch (err: any) {
      const message = err?.response?.data?.message ?? err?.message ?? 'Error al ejecutar pruebas de facturación';
      setInvoiceTestModal((prev) => ({ ...prev, loading: false, error: message, result: null }));
    }
  };

  // Cerrar modal de pruebas de facturación
  const handleInvoiceTestModalClose = () => {
    setInvoiceTestModal({
      isOpen: false,
      testId: '',
      company: null,
      loading: false,
      result: null,
      error: null,
    });
  };

  // Ejecutar habilitación de nómina electrónica (4 nóminas + 4 ajustes de eliminación)
  const handlePayrollTestSubmit = async () => {
    const testId = payrollTestModal.testId.trim();
    const nit = payrollTestModal.company?.identificationNumber?.trim() || '';

    if (!testId) {
      setPayrollTestModal((prev) => ({
        ...prev,
        error: 'Ingrese el TestSetId de nómina proporcionado por la DIAN',
      }));
      return;
    }

    if (!nit) {
      setPayrollTestModal((prev) => ({
        ...prev,
        error: 'No se encontró el NIT de la empresa seleccionada',
      }));
      return;
    }

    setPayrollTestModal((prev) => ({
      ...prev,
      loading: true,
      error: null,
      result: null,
    }));

    try {
      const result = await payrollService.generateTestPayroll(nit, testId);
      setPayrollTestModal((prev) => ({
        ...prev,
        loading: false,
        result,
        error: null,
      }));

      // Si pasó automáticamente a producción, actualizar el estado local de la empresa
      if (result.switchedToProduction && payrollTestModal.company) {
        const companyId = payrollTestModal.company.id;
        setCompanies((prevCompanies) =>
          prevCompanies.map((c) =>
            c.id === companyId ? { ...c, payrollTypeEnvironmentId: 1 } : c,
          ),
        );
      }
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        err?.message ??
        'Error al ejecutar la habilitación de nómina electrónica';
      setPayrollTestModal((prev) => ({
        ...prev,
        loading: false,
        error: Array.isArray(message) ? message.join(', ') : message,
        result: null,
      }));
    }
  };

  // Cerrar modal de habilitación de nómina electrónica
  const handlePayrollTestModalClose = () => {
    setPayrollTestModal({
      isOpen: false,
      testId: '',
      company: null,
      loading: false,
      result: null,
      error: null,
    });
  };

  // Cerrar modal de logo
  const handleLogoModalClose = () => {
    // No necesitamos liberar nada porque usamos base64 en lugar de blob URLs
    setLogoModal({
      isOpen: false,
      companyId: null,
      companyName: '',
      logoUrl: null,
      loading: false,
      error: null
    });
  };

  // Formatear fecha
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES');
  };

  // Componente ActionDropdown
  const ActionDropdown: React.FC<{ company: Company }> = ({ company }) => {
    const isOpen = openDropdown === company.id;
    const hasCertificate = !!company.certificateId;

    const toggleDropdown = () => {
      setOpenDropdown(isOpen ? null : company.id);
    };

    const closeDropdown = () => {
      setOpenDropdown(null);
    };

    return (
      <div className="relative">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleDropdown}
          className={`text-xs px-2 sm:px-3 ${isOpen ? 'bg-gray-100' : ''}`}
        >
          <MoreVertical className="h-3 w-3 sm:h-4 sm:w-4" />
          <ChevronDown className={`h-3 w-3 ml-1 hidden sm:block transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </Button>

        {isOpen && (
          <>
            {/* Overlay para cerrar el dropdown */}
            <div
              className="fixed inset-0 z-10"
              onClick={closeDropdown}
            />
            
            {/* Dropdown menu */}
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-md shadow-lg border border-gray-200 z-20 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="py-1">
                {/* Información de la empresa */}
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-xs font-medium text-gray-900">
                    {company.identificationNumber}-{company.dv}
                  </p>
                  <p className="text-xs text-gray-500">
                   {company.usuarioDian}
                  </p>
                </div>

                {/* Acciones principales */}
                <button
                  onClick={() => handleAction('ver-empresa', company)}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <Eye className="h-4 w-4 mr-3 text-blue-500" />
                  {canEditCompany ? 'Ver/Editar Empresa' : 'Ver Empresa (Solo Lectura)'}
                </button>
                
                {/* Separador */}
                <div className="border-t border-gray-100 my-1" />
                
                {/* Acciones de certificado (solo editable si canEditCompany) */}
                {canEditCompany && (
                  <>
                    <button
                      onClick={() => handleAction('agregar-certificado', company)}
                      className={`flex items-center w-full px-4 py-2 text-sm transition-colors ${
                        hasCertificate 
                          ? 'text-gray-700 hover:bg-yellow-50 hover:text-yellow-700' 
                          : 'text-gray-700 hover:bg-green-50 hover:text-green-700'
                      }`}
                    >
                      <Shield className={`h-4 w-4 mr-3 ${hasCertificate ? 'text-yellow-500' : 'text-green-500'}`} />
                      {hasCertificate ? 'Actualizar Certificado' : 'Agregar Certificado'}
                      {!hasCertificate && (
                        <span className="ml-auto text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full">
                          Requerido
                        </span>
                      )}
                    </button>
                    
                    {/* Separador */}
                    <div className="border-t border-gray-100 my-1" />
                  </>
                )}
                
                {/* Acciones de software */}
                {canEditCompany && (
                  <>
                    <button
                      onClick={() => handleAction('crear-software', company)}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                    >
                      <Settings className="h-4 w-4 mr-3 text-blue-500" />
                      Crear Software
                    </button>
                    
                    {/* Separador */}
                    <div className="border-t border-gray-100 my-1" />
                  </>
                )}
                
                {/* Acciones de documentos */}
                <button
                  onClick={() => handleAction('ver-resoluciones', company)}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-purple-50 hover:text-purple-700 transition-colors"
                >
                  <FileText className="h-4 w-4 mr-3 text-purple-500" />
                  Ver Resoluciones
                </button>
                
                <button
                  onClick={() => handleAction('ver-documentos', company)}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-orange-50 hover:text-orange-700 transition-colors"
                >
                  <FolderOpen className="h-4 w-4 mr-3 text-orange-500" />
                  Ver Documentos
                </button>

                {canEditCompany && (
                  <button
                    onClick={() => handleAction('gestionar-vencimiento', company)}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                  >
                    <Calendar className="h-4 w-4 mr-3 text-sky-500" />
                    Vencimiento Cliente
                  </button>
                )}

                {canSendExpirationReminder && (
                  <button
                    onClick={() => handleAction('enviar-recordatorio', company)}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                  >
                    <Mail className="h-4 w-4 mr-3 text-rose-500" />
                    Enviar Recordatorio
                  </button>
                )}
                
                {/* Acciones avanzadas solo para admin */}
                {canEditCompany && (
                  <>
                    {/* Separador */}
                    <div className="border-t border-gray-100 my-1" />
                    
                    {/* Acción de pasar a producción */}
                    <button
                      onClick={() => handleAction('pasar-produccion', company)}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                    >
                      <ArrowUpCircle className="h-4 w-4 mr-3 text-emerald-500" />
                      Pasar a Producción
                    </button>

                    {/* Botón para subir logo */}
                    <button
                      onClick={() => { closeDropdown(); handleUploadLogoClick(company.id); }}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                    >
                      <Upload className="h-4 w-4 mr-3 text-indigo-500" />
                      Subir Logo
                    </button>
                  </>
                )}

                {/* Botón para ver logo */}
                <button
                  onClick={() => { closeDropdown(); handleViewLogoClick(company); }}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                >
                  <Image className="h-4 w-4 mr-3 text-blue-500" />
                  Ver Logo
                </button>

                <div className="border-t border-gray-100 my-1" />
                <button
                  onClick={() => handleAction('pruebas-facturacion', company)}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                >
                  <FlaskConical className="h-4 w-4 mr-3 text-amber-500" />
                  Pruebas Facturación
                </button>
                <button
                  onClick={() => handleAction('pruebas-nomina', company)}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                >
                  <Users className="h-4 w-4 mr-3 text-teal-600" />
                  Habilitar Nómina
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  // Mostrar loading
  if (loading && companies.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <LoadingSpinner size="xl" color="primary" />
          <p className="mt-4 text-gray-600">Cargando empresas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <Building2 className="h-6 w-6 sm:h-8 sm:w-8 text-soltec-primary" />
            <span>Gestión de Empresas</span>
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            Administra y consulta la información de las empresas registradas (10 por página)
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          {canRunBatchExpirationCheck && (
            <Button
              variant="outline"
              size="md"
              onClick={handleRunBatchExpirationCheck}
              disabled={checkingExpirations}
              className="w-full sm:w-auto"
            >
              <BellRing className="h-4 w-4 mr-2 text-amber-600" />
              {checkingExpirations ? 'Verificando...' : 'Notificar vencimientos (7 días)'}
            </Button>
          )}
          {canCreateCompany && (
            <span
              title={
                isDealer && dealerQuota && !dealerQuota.canCreateMore
                  ? 'Has alcanzado el límite máximo de clientes permitidos'
                  : undefined
              }
            >
              <Button
                variant="primary"
                size="md"
                className="w-full sm:w-auto"
                disabled={isDealer && dealerQuota !== null && !dealerQuota.canCreateMore}
                onClick={() => navigate('/companies/create')}
              >
                <Plus className="h-5 w-5 mr-2" />
                Nueva Empresa
              </Button>
            </span>
          )}
        </div>
      </div>

      {/* Tarjeta de cupo para distribuidor */}
      {isDealer && dealerQuota && (
        <div
          className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
            !dealerQuota.canCreateMore
              ? 'bg-red-50 border-red-200'
              : 'bg-blue-50 border-blue-200'
          }`}
        >
          <div className="flex items-start space-x-3">
            {!dealerQuota.canCreateMore ? (
              <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            ) : (
              <Building2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            )}
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Cupo de clientes asignados:{' '}
                {dealerQuota.maxCompanies !== null
                  ? `${dealerQuota.assignedCount} de ${dealerQuota.maxCompanies}`
                  : `${dealerQuota.assignedCount} (Sin límite)`}
              </p>
              <p className="text-xs text-gray-600 mt-0.5">
                {dealerQuota.maxCompanies === null
                  ? 'Tu cuenta de distribuidor no tiene límite de creación de clientes.'
                  : dealerQuota.canCreateMore
                  ? `Puedes dar de alta ${dealerQuota.remainingSlots} cliente(s) adicional(es).`
                  : 'Has alcanzado el límite máximo de clientes permitidos. Contacta al administrador para ampliarlo.'}
              </p>
            </div>
          </div>
          {dealerQuota.maxCompanies !== null && dealerQuota.maxCompanies > 0 && (
            <div className="w-full sm:w-48">
              <div className="w-full bg-white/80 rounded-full h-2.5 border border-gray-200 overflow-hidden">
                <div
                  className={`h-2.5 rounded-full ${
                    !dealerQuota.canCreateMore ? 'bg-red-500' : 'bg-blue-600'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((dealerQuota.assignedCount / dealerQuota.maxCompanies) * 100),
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Resumen de verificación de vencimientos */}
      {batchCheckResult && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start justify-between gap-4">
          <div className="text-sm text-amber-900 space-y-1">
            <p className="font-semibold">
              Revisión de vencimientos próximos (7 días) completada
            </p>
            <p>
              Empresas evaluadas: <strong>{batchCheckResult.checked}</strong> | Enviados:{' '}
              <strong>{batchCheckResult.sent}</strong> | Omitidos:{' '}
              <strong>{batchCheckResult.skipped}</strong> | Fallidos:{' '}
              <strong>{batchCheckResult.failed}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBatchCheckResult(null)}
            className="text-amber-700 hover:text-amber-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Barra de búsqueda */}
      <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6">
        <form onSubmit={handleSearch} className="space-y-4">
          <div className={`grid grid-cols-1 gap-4 ${isAdmin ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
            <div className="md:col-span-2">
              <Input
                type="text"
                label="Buscar"
                placeholder="NIT, nombre o comodín (ej: EMPRESA*, *SOLTEC*)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                helperText="Busca por NIT, razón social o nombre de la empresa (soporta comodín *)."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estado vencimiento cliente
              </label>
              <select
                value={expirationStatusFilter}
                onChange={(e) =>
                  setExpirationStatusFilter(
                    e.target.value as PaginationQuery['expirationStatus'],
                  )
                }
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl bg-white text-sm focus:outline-none focus:border-soltec-primary focus:ring-2 focus:ring-soltec-primary/20"
              >
                <option value="">Todos</option>
                <option value="expiring_soon">Por vencer (≤ 7 días)</option>
                <option value="expired">Vencidos</option>
                <option value="valid">Vigentes (&gt; 7 días)</option>
                <option value="no_date">Sin fecha asignada</option>
              </select>
            </div>

            {isAdmin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Distribuidor
                </label>
                <select
                  value={dealerFilter}
                  onChange={(e) => setDealerFilter(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl bg-white text-sm focus:outline-none focus:border-soltec-primary focus:ring-2 focus:ring-soltec-primary/20"
                >
                  <option value="">Todos los distribuidores</option>
                  {dealers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (@{d.username})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          
          <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-4">
            <Button type="submit" variant="primary" size="md" disabled={loading} className="w-full sm:w-auto">
              {loading ? <LoadingSpinner size="sm" color="white" /> : (
                <>
                  <Search className="h-4 w-4 mr-2" />
                  Buscar
                </>
              )}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              size="md" 
              onClick={handleClearFilters}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              Limpiar
            </Button>
          </div>
        </form>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 text-sm sm:text-base">{error}</p>
        </div>
      )}

      {/* Lista de empresas */}
      <div className="bg-white rounded-lg shadow-sm">
        {!Array.isArray(companies) || companies.length === 0 && !loading ? (
          <div className="text-center py-12 px-4">
            <Building2 className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No hay empresas registradas</h3>
            <p className="text-sm sm:text-base text-gray-600">
              {searchTerm 
                ? 'No se encontraron resultados para la búsqueda realizada' 
                : 'Comienza agregando tu primera empresa'
              }
            </p>
          </div>
        ) : (
          <>
            {/* Tabla de empresas */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[768px]">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase min-w-[140px]">
                      Identificación
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase min-w-[200px]">
                      Contacto
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase min-w-[100px]">
                      Estado
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase min-w-[140px]">
                      Certificado
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase min-w-[160px]">
                      Venc. Cliente
                    </th>
                    <th className="px-3 sm:px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase min-w-[100px] sm:min-w-[320px]">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {Array.isArray(companies) && companies.map((company) => (
                    <tr key={company.id} className="hover:bg-gray-50">
                      <td className="px-3 sm:px-4 py-3">
                        <div>
                          <p className="text-xs sm:text-sm text-gray-500">
                            {company.usuarioDian}
                          </p>
                          <p className="font-medium text-sm sm:text-base text-gray-900">
                            {company.identificationNumber}-{company.dv}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-600">
                            {company.merchantRegistration}
                          </p>
                          {isAdmin && company.soltecUserName && (
                            <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700">
                              Dist: {company.soltecUserName}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 sm:px-4 py-3">
                        <div className="space-y-1">
                          <div className="flex items-start text-xs sm:text-sm text-gray-600">
                            <MapPin className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0 mt-0.5" />
                            <span className="break-words line-clamp-2">{company.address}</span>
                          </div>
                          <div className="flex items-center text-xs sm:text-sm text-gray-600">
                            <Phone className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                            <span>{company.phone}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 sm:px-4 py-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          company.state 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {company.state ? 'Activa' : 'Inactiva'}
                        </span>
                      </td>
                      <td className="px-3 sm:px-4 py-3">
                        {company.certificateExpirationDate ? (
                          (() => {
                            const certStatus = getExpirationStatus(
                              company.certificateExpirationDate,
                            );
                            return (
                              <div className="text-xs sm:text-sm space-y-1">
                                <p className="text-gray-900 font-medium">
                                  {formatYmdDisplay(company.certificateExpirationDate)}
                                </p>
                                <span
                                  className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded-full ${certStatus.badgeClassName}`}
                                >
                                  {certStatus.badgeText}
                                </span>
                                {company.certificateExpirationNotifiedAt && (
                                  <p className="text-[11px] text-gray-400">
                                    Avisado: {formatDate(company.certificateExpirationNotifiedAt)}
                                  </p>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          <span className="text-xs sm:text-sm text-gray-400">Sin certificado</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-4 py-3">
                        {(() => {
                          const clientStatus = getExpirationStatus(
                            company.expirationDate,
                            'Sin fecha',
                          );
                          return (
                            <div className="text-xs space-y-1">
                              {company.expirationDate ? (
                                <p className="text-sm text-gray-900 font-medium">
                                  {formatYmdDisplay(company.expirationDate)}
                                </p>
                              ) : null}
                              <span
                                className={`inline-flex px-2 py-0.5 text-[11px] font-medium rounded-full ${clientStatus.badgeClassName}`}
                              >
                                {clientStatus.badgeText}
                              </span>
                              {company.clientExpirationNotifiedAt && (
                                <p className="text-[11px] text-gray-400">
                                  Avisado: {formatDate(company.clientExpirationNotifiedAt)}
                                </p>
                              )}
                              <p className="text-[11px] text-gray-400">
                                Creado: {formatDate(company.createdAt)}
                              </p>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-3 sm:px-4 py-3">
                        {/* Dropdown para móviles */}
                        <div className="sm:hidden flex justify-center">
                          <ActionDropdown company={company} />
                        </div>
                        
                        {/* Botones visibles para desktop */}
                        <div className="hidden sm:flex sm:flex-wrap sm:gap-1 sm:justify-center">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAction('ver-empresa', company)}
                            className="text-xs px-2 py-1 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Ver
                          </Button>
                          
                          <Button
                            variant={company.certificateId ? "outline" : "primary"}
                            size="sm"
                            onClick={() => handleAction('agregar-certificado', company)}
                            className={`text-xs px-2 py-1 ${
                              company.certificateId 
                                ? 'hover:bg-yellow-50 hover:text-yellow-700 hover:border-yellow-200' 
                                : 'bg-green-600 hover:bg-green-700 text-white border-green-600'
                            }`}
                          >
                            <Shield className="h-3 w-3 mr-1" />
                            {company.certificateId ? 'Cert.' : 'Cert.'}
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAction('crear-software', company)}
                            className="text-xs px-2 py-1 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
                          >
                            <Settings className="h-3 w-3 mr-1" />
                            Soft.
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAction('ver-resoluciones', company)}
                            className="text-xs px-2 py-1 hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200"
                          >
                            <FileText className="h-3 w-3 mr-1" />
                            Res.
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAction('ver-documentos', company)}
                            className="text-xs px-2 py-1 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200"
                          >
                            <FolderOpen className="h-3 w-3 mr-1" />
                            Docs.
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAction('pasar-produccion', company)}
                            className="text-xs px-2 py-1 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                          >
                            <ArrowUpCircle className="h-3 w-3 mr-1" />
                            Prod.
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUploadLogoClick(company.id)}
                            className="text-xs px-2 py-1 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200"
                            disabled={uploadingLogoId === company.id}
                          >
                            <Upload className="h-3 w-3 mr-1" />
                            {uploadingLogoId === company.id ? 'Subiendo...' : 'Logo'}
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewLogoClick(company)}
                            className="text-xs px-2 py-1 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
                          >
                            <Image className="h-3 w-3 mr-1" />
                            Ver Logo
                          </Button>

                          <span title="Pruebas Facturación">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAction('pruebas-facturacion', company)}
                              className="text-xs px-2 py-1 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200"
                            >
                              <FlaskConical className="h-3 w-3" />
                            </Button>
                          </span>

                          <span title="Habilitar Nómina Electrónica (4 Nóminas + 4 Ajustes)">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAction('pruebas-nomina', company)}
                              className="text-xs px-2 py-1 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200"
                            >
                              <Users className="h-3 w-3 mr-1" />
                              Hab. Nómina
                            </Button>
                          </span>

                          {canEditCompany && (
                            <span title="Asignar fecha de vencimiento del cliente">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAction('gestionar-vencimiento', company)}
                                className="text-xs px-2 py-1 hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200"
                              >
                                <Calendar className="h-3 w-3 mr-1" />
                                Venc.
                              </Button>
                            </span>
                          )}

                          {canSendExpirationReminder && (
                            <span title="Enviar recordatorio de vencimiento por correo">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAction('enviar-recordatorio', company)}
                                className="text-xs px-2 py-1 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                              >
                                <Mail className="h-3 w-3 mr-1" />
                                Aviso
                              </Button>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {pagination.totalPages > 1 && (
              <div className="px-4 sm:px-6 py-4 border-t border-gray-200 flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                <div className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
                  Mostrando {((pagination.currentPage - 1) * 10) + 1} - {Math.min(pagination.currentPage * 10, pagination.totalItems)} de {pagination.totalItems} empresas
                  <span className="block sm:inline sm:ml-2 text-gray-400">({pagination.itemsPerPage} por página)</span>
                </div>
                <div className="flex justify-center sm:justify-end space-x-1 sm:space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasPreviousPage || loading}
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    className="text-xs px-2 sm:px-3"
                  >
                    <span className="hidden sm:inline">Anterior</span>
                    <span className="sm:hidden">‹</span>
                  </Button>
                  
                  {/* Números de página */}
                  {Array.from({ length: Math.min(3, pagination.totalPages) }, (_, i) => {
                    const pageNum = Math.max(1, Math.min(
                      pagination.totalPages - 2,
                      pagination.currentPage - 1
                    )) + i;
                    
                    if (pageNum <= pagination.totalPages) {
                      return (
                        <Button
                          key={pageNum}
                          variant={pageNum === pagination.currentPage ? "primary" : "outline"}
                          size="sm"
                          disabled={loading}
                          onClick={() => handlePageChange(pageNum)}
                          className="text-xs px-2 sm:px-3 min-w-[32px]"
                        >
                          {pageNum}
                        </Button>
                      );
                    }
                    return null;
                  })}

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasNextPage || loading}
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    className="text-xs px-2 sm:px-3"
                  >
                    <span className="hidden sm:inline">Siguiente</span>
                    <span className="sm:hidden">›</span>
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      
      {/* Modal de Certificados */}
      <CertificateUploadModal
        isOpen={certificateModal.isOpen}
        onClose={handleCertificateModalClose}
        companyId={certificateModal.companyId || 0}
        companyName={certificateModal.companyName}
        onSuccess={handleCertificateSuccess}
        bearerToken={certificateModal.bearerToken}
      />
      
      {/* Modal de Producción */}
      <ProductionModal
        isOpen={productionModal.isOpen}
        onClose={handleProductionModalClose}
        company={productionModal.company}
        onSuccess={handleProductionSuccess}
      />
      
      {/* Modal de Software */}
      <SoftwareModal
        isOpen={softwareModal.isOpen}
        onClose={handleSoftwareModalClose}
        company={softwareModal.company}
        onSuccess={handleSoftwareSuccess}
      />

      {/* Modal de Vencimiento y Asignación */}
      <CompanyExpirationModal
        isOpen={expirationModal.isOpen}
        onClose={() => setExpirationModal({ isOpen: false, company: null })}
        company={expirationModal.company}
        isAdmin={isAdmin}
        dealers={dealers}
        onSuccess={(updatedCompany) => {
          setCompanies((prev) =>
            prev.map((c) => (c.id === updatedCompany.id ? updatedCompany : c)),
          );
          if (isAdmin) {
            authService.getDealers().then(setDealers).catch(() => {});
          }
        }}
      />

      {/* Modal de Recordatorio por Correo */}
      <SendReminderModal
        isOpen={reminderModal.isOpen}
        onClose={() => setReminderModal({ isOpen: false, company: null })}
        company={reminderModal.company}
        onSuccess={() => {
          loadCompanies();
        }}
      />

      {/* Input file oculto global */}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleLogoFileChange}
      />
      {/* Mostrar error de logo si existe */}
      {logoError[selectedCompanyId || 0] && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-2 mt-1">
          <p className="text-red-800 text-xs">{logoError[selectedCompanyId || 0]}</p>
        </div>
      )}

      {/* Modal de Logo */}
      {logoModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            {/* Header del modal */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Logo de la Empresa</h2>
                <p className="text-sm text-gray-600 mt-1">{logoModal.companyName}</p>
              </div>
              <button
                onClick={handleLogoModalClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido del modal */}
            <div className="p-6">
              {logoModal.loading ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <LoadingSpinner size="lg" color="primary" />
                  <p className="mt-4 text-gray-600">Cargando logo...</p>
                </div>
              ) : logoModal.error ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="bg-gray-100 rounded-full p-6 mb-4">
                    <Image className="h-12 w-12 text-gray-400" />
                  </div>
                  <p className="text-lg font-medium text-gray-900">{logoModal.error}</p>
                  <p className="text-sm text-gray-600 mt-2">Esta empresa no tiene un logo registrado</p>
                </div>
              ) : logoModal.logoUrl ? (
                <div className="flex flex-col items-center">
                  <img
                    src={logoModal.logoUrl}
                    alt={`Logo de ${logoModal.companyName}`}
                    className="max-w-full max-h-[500px] object-contain rounded-lg shadow-md"
                  />
                </div>
              ) : null}
            </div>

            {/* Footer del modal */}
            <div className="flex justify-end p-4 border-t border-gray-200">
              <Button
                variant="outline"
                size="md"
                onClick={handleLogoModalClose}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Pruebas de Facturación */}
      {invoiceTestModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-semibold text-gray-900">Pruebas Facturación</h2>
              </div>
              <button
                onClick={handleInvoiceTestModalClose}
                disabled={invoiceTestModal.loading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {!invoiceTestModal.result ? (
                <>
                  <Input
                    label="Test ID"
                    placeholder="Ej: 900123456"
                    value={invoiceTestModal.testId}
                    onChange={(e) => setInvoiceTestModal((prev) => ({ ...prev, testId: e.target.value, error: null }))}
                    disabled={invoiceTestModal.loading}
                    helperText="Envía 5 facturas y 5 notas crédito de prueba a apidian."
                  />
                  {invoiceTestModal.error && (
                    <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                      <p className="text-sm text-red-800">{invoiceTestModal.error}</p>
                    </div>
                  )}
                  {invoiceTestModal.loading && (
                    <div className="flex flex-col items-center justify-center py-8">
                      <LoadingSpinner size="lg" color="primary" />
                      <p className="mt-3 text-sm text-gray-600">Ejecutando pruebas (5 facturas + 5 notas crédito)...</p>
                      <p className="text-xs text-gray-500 mt-1">Puede tardar unos minutos.</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div
                    className={`rounded-lg border p-4 ${
                      invoiceTestModal.result.allAccepted
                        ? 'bg-green-50 border-green-200'
                        : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          invoiceTestModal.result.allAccepted ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {invoiceTestModal.result.allAccepted ? 'Todos aceptados' : 'Parcial'}
                      </span>
                      <span className="text-sm text-gray-600">
                        {invoiceTestModal.result.acceptedCount} / {invoiceTestModal.result.totalDocuments} documentos
                      </span>
                    </div>
                    <p className="text-sm text-gray-800">{invoiceTestModal.result.message}</p>
                  </div>
                  <div className="text-xs text-gray-600 space-y-1">
                    <p>
                      Facturas: {invoiceTestModal.result.invoices.filter((d) => d.accepted).length}/5 aceptadas
                    </p>
                    <p>
                      Notas crédito: {invoiceTestModal.result.creditNotes.filter((d) => d.accepted).length}/5 aceptadas
                    </p>
                    {(!invoiceTestModal.result.allAccepted && (invoiceTestModal.result.invoices.some((d) => d.error) || invoiceTestModal.result.creditNotes.some((d) => d.error))) && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-amber-700 font-medium">Ver errores</summary>
                        <ul className="mt-1 list-disc list-inside space-y-0.5 text-red-700">
                          {invoiceTestModal.result.invoices
                            .filter((d) => d.error)
                            .map((d) => (
                              <li key={d.index}>
                                Factura {d.number}: {d.error}
                              </li>
                            ))}
                          {invoiceTestModal.result.creditNotes
                            .filter((d) => d.error)
                            .map((d) => (
                              <li key={d.index}>
                                NC {d.number}: {d.error}
                              </li>
                            ))}
                        </ul>
                      </details>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 p-4 border-t border-gray-200">
              {invoiceTestModal.result ? (
                <Button variant="outline" size="md" onClick={handleInvoiceTestModalClose}>
                  Cerrar
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="md" onClick={handleInvoiceTestModalClose} disabled={invoiceTestModal.loading}>
                    Cancelar
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleInvoiceTestSubmit}
                    disabled={invoiceTestModal.loading || !invoiceTestModal.testId.trim()}
                  >
                    {invoiceTestModal.loading ? (
                      <LoadingSpinner size="sm" color="white" />
                    ) : (
                      <>
                        <FlaskConical className="h-4 w-4 mr-2" />
                        Ejecutar
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Habilitación / Pruebas de Nómina Electrónica */}
      {payrollTestModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-teal-600" />
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Habilitación Nómina Electrónica
                  </h2>
                  {payrollTestModal.company && (
                    <p className="text-xs text-gray-500">
                      {payrollTestModal.company.usuarioDian} ({payrollTestModal.company.identificationNumber}-{payrollTestModal.company.dv})
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={handlePayrollTestModalClose}
                disabled={payrollTestModal.loading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {!payrollTestModal.result ? (
                <>
                  <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 text-xs text-teal-900 space-y-1">
                    <p className="font-semibold">Proceso automático de habilitación DIAN:</p>
                    <p>
                      1. Envía <strong>4 Nóminas Individuales</strong> bien liquidadas y valida su aceptación.
                    </p>
                    <p>
                      2. Envía <strong>4 Notas de Ajuste (Eliminación)</strong> asociadas a las nóminas generadas.
                    </p>
                    <p>
                      3. Si los <strong>8 documentos</strong> son aceptados, pasa automáticamente Nómina Electrónica a <strong>Producción</strong>.
                    </p>
                  </div>

                  <Input
                    label="TestSetId de Nómina (DIAN)"
                    placeholder="Ej: 85d66719-3d34-4a53-9dca-e1a38a2a63fd"
                    value={payrollTestModal.testId}
                    onChange={(e) =>
                      setPayrollTestModal((prev) => ({
                        ...prev,
                        testId: e.target.value,
                        error: null,
                      }))
                    }
                    disabled={payrollTestModal.loading}
                    helperText="Ingrese el identificador del set de pruebas (TestSetId) entregado por la DIAN para el software de nómina."
                  />

                  {payrollTestModal.error && (
                    <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                      <p className="text-sm text-red-800">{payrollTestModal.error}</p>
                    </div>
                  )}

                  {payrollTestModal.loading && (
                    <div className="flex flex-col items-center justify-center py-8">
                      <LoadingSpinner size="lg" color="primary" />
                      <p className="mt-3 text-sm font-medium text-gray-700">
                        Ejecutando habilitación (4 nóminas + 4 ajustes)...
                      </p>
                      <p className="text-xs text-gray-500 mt-1 text-center">
                        Validando documentos ante la DIAN y actualizando ambiente. Esto puede tardar entre 1 y 3 minutos.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div
                    className={`rounded-lg border p-4 ${
                      payrollTestModal.result.allAccepted
                        ? 'bg-green-50 border-green-200'
                        : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          payrollTestModal.result.allAccepted
                            ? 'bg-green-100 text-green-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {payrollTestModal.result.allAccepted ? 'Habilitado (8/8)' : 'Parcial'}
                      </span>
                      <span className="text-sm text-gray-600">
                        {payrollTestModal.result.acceptedCount} / {payrollTestModal.result.totalDocuments} documentos aceptados
                      </span>
                    </div>
                    <p className="text-sm text-gray-800">{payrollTestModal.result.message}</p>
                  </div>

                  {payrollTestModal.result.switchedToProduction && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                      <p className="text-xs font-medium text-emerald-900">
                        Ambiente de Nómina Electrónica actualizado automáticamente a Producción.
                      </p>
                    </div>
                  )}

                  {payrollTestModal.result.productionError && (
                    <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                      <p className="text-xs text-red-800">
                        <strong>Aviso Producción:</strong> {payrollTestModal.result.productionError}
                      </p>
                    </div>
                  )}

                  <div className="text-xs text-gray-700 space-y-1 bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <p>
                      <strong>Nóminas Individuales:</strong>{' '}
                      {payrollTestModal.result.payrolls.filter((d) => d.accepted).length} / 4 aceptadas
                    </p>
                    <p>
                      <strong>Notas de Ajuste (Eliminación):</strong>{' '}
                      {payrollTestModal.result.adjustNotes.filter((d) => d.accepted).length} / 4 aceptadas
                    </p>

                    {(payrollTestModal.result.payrolls.some((d) => d.error) ||
                      payrollTestModal.result.adjustNotes.some((d) => d.error)) && (
                      <details className="mt-2 pt-2 border-t border-gray-200" open={!payrollTestModal.result.allAccepted}>
                        <summary className="cursor-pointer text-amber-700 font-medium">
                          Ver errores reportados
                        </summary>
                        <ul className="mt-2 list-disc list-inside space-y-1 text-red-700 break-words">
                          {payrollTestModal.result.payrolls
                            .filter((d) => d.error)
                            .map((d) => (
                              <li key={`ni-${d.index}`}>
                                <strong>Nómina {d.number}:</strong> {d.error}
                              </li>
                            ))}
                          {payrollTestModal.result.adjustNotes
                            .filter((d) => d.error)
                            .map((d) => (
                              <li key={`na-${d.index}`}>
                                <strong>Ajuste {d.number}:</strong> {d.error}
                              </li>
                            ))}
                        </ul>
                      </details>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 p-4 border-t border-gray-200">
              {payrollTestModal.result ? (
                <Button variant="outline" size="md" onClick={handlePayrollTestModalClose}>
                  Cerrar
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handlePayrollTestModalClose}
                    disabled={payrollTestModal.loading}
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handlePayrollTestSubmit}
                    disabled={payrollTestModal.loading || !payrollTestModal.testId.trim()}
                  >
                    {payrollTestModal.loading ? (
                      <LoadingSpinner size="sm" color="white" />
                    ) : (
                      <>
                        <Users className="h-4 w-4 mr-2" />
                        Ejecutar Habilitación
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyList; 