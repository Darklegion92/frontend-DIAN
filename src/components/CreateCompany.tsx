import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Building2, Save, ArrowLeft, AlertCircle, Copy, Check, Lock, AlertTriangle } from 'lucide-react';
import Button from './Button';
import Input from './Input';
import LoadingSpinner from './LoadingSpinner';
import MunicipalitySearchSelector from './MunicipalitySearchSelector';
import { companyService } from '../services/companyService';
import { catalogService, CatalogOption } from '../services/catalogService';
import { authService, User } from '../services/authService';
import { DealerQuota } from '../types/company';
import { extractYmd } from '../utils/expirationUtils';
import { usePermissions } from '../hooks/usePermissions';
import Tabs from './Tabs';

interface CreateCompanyForm {
  nit: string;
  digito: string;
  type_document_identification_id: number | '';
  type_organization_id: number | '';
  type_regime_id: number | '';
  type_liability_id: number | '';
  business_name: string;
  merchant_registration: string;
  municipality_id: number | '';
  address: string;
  phone: string;
  email: string;
  // Campos de buzón de correo
  mail_host: string | null;
  mail_port: string | null;
  mail_username: string | null;
  mail_password: string | null;
  mail_encryption: string | null;
  mail_from_address: string | null;
  mail_from_name: string | null;
  // Campos de correo Radianes
  imap_server: string | null;
  imap_user: string | null;
  imap_password: string | null;
  imap_port: string | null;
  imap_encryption: string | null;
  // Campos de token
  tokenPassword: string | null;
  tokenEmpresa: string | null;
  // Gestión comercial / vencimiento
  expiration_date: string;
  soltec_user_id: string;
}

const TABS = [
  { id: 'basic', label: 'Información Básica' },
  { id: 'tax', label: 'Configuración Tributaria' },
  { id: 'location', label: 'Ubicación y Contacto' },
  { id: 'mailbox', label: 'Buzón de Correo' },
  { id: 'radianes', label: 'Correo Radianes' },
];

// Mapeo de campos a pestañas
const FIELD_TO_TAB_MAP: Record<keyof CreateCompanyForm, string> = {
  // Pestaña básica
  nit: 'basic',
  digito: 'basic',
  business_name: 'basic',
  tokenPassword: 'basic',
  tokenEmpresa: 'basic',
  expiration_date: 'basic',
  soltec_user_id: 'basic',
  
  // Pestaña tributaria
  type_document_identification_id: 'tax',
  type_organization_id: 'tax',
  type_regime_id: 'tax',
  type_liability_id: 'tax',
  
  // Pestaña de ubicación y contacto
  municipality_id: 'location',
  merchant_registration: 'location',
  address: 'location',
  phone: 'location',
  email: 'location',
  
  // Pestaña de buzón de correo
  mail_host: 'mailbox',
  mail_port: 'mailbox',
  mail_username: 'mailbox',
  mail_password: 'mailbox',
  mail_encryption: 'mailbox',
  mail_from_address: 'mailbox',
  mail_from_name: 'mailbox',
  
  // Pestaña de Radianes
  imap_server: 'radianes',
  imap_user: 'radianes',
  imap_password: 'radianes',
  imap_port: 'radianes',
  imap_encryption: 'radianes'
};

// Función de utilidad para copiar al portapapeles
const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Error al copiar:', err);
    return false;
  }
};

// Componente para campo copiable
interface CopyableFieldProps {
  label: string;
  value: string | null;
  disabled?: boolean;
}

const CopyableField: React.FC<CopyableFieldProps> = ({ label, value, disabled }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (value && await copyToClipboard(value)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="flex">
        <input
          type="text"
          value={value || ''}
          readOnly
          disabled={disabled}
          className="block w-full px-3 py-2 border border-gray-300 rounded-l-md bg-gray-50 text-gray-500 sm:text-sm"
        />
        {value && (
          <button
            type="button"
            onClick={handleCopy}
            disabled={disabled}
            className="px-3 py-2 border border-l-0 border-gray-300 rounded-r-md bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-soltec-primary disabled:opacity-50"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-500" />
            ) : (
              <Copy className="h-4 w-4 text-gray-400" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

const CreateCompany: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditing = !!id;
  const { canCreateCompany, canEditCompany, isAdmin, isDealer } = usePermissions();

  useEffect(() => {
    // Si no tiene permisos para crear empresa y está intentando crear una
    if (!isEditing && !canCreateCompany) {
      navigate('/companies', { replace: true });
    }
  }, [isEditing, canCreateCompany, navigate]);
  
  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(false);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [loadingCompany, setLoadingCompany] = useState(isEditing);
  const [error, setError] = useState<string | null>(null);
  const [dealers, setDealers] = useState<User[]>([]);
  const [dealerQuota, setDealerQuota] = useState<DealerQuota | null>(null);
  const isReadOnly = isEditing && !canEditCompany;
  const isQuotaBlocked = !isEditing && isDealer && dealerQuota !== null && !dealerQuota.canCreateMore;
  const isFormDisabled = loading || isReadOnly || isQuotaBlocked;
  const [formData, setFormData] = useState<CreateCompanyForm>({
    nit: '',
    digito: '',
    type_document_identification_id: '',
    type_organization_id: '',
    type_regime_id: '',
    type_liability_id: '',
    business_name: '',
    merchant_registration: '',
    municipality_id: '',
    address: '',
    phone: '',
    email: '',
    // Inicializar campos de buzón de correo
    mail_host: null,
    mail_port: null,
    mail_username: null,
    mail_password: null,
    mail_encryption: null,
    mail_from_address: null,
    mail_from_name: null,
    // Inicializar campos de correo Radianes
    imap_server: null,
    imap_user: null,
    imap_password: null,
    imap_port: null,
    imap_encryption: null,
    // Inicializar campos de token
    tokenPassword: null,
    tokenEmpresa: null,
    // Gestión comercial / vencimiento
    expiration_date: '',
    soltec_user_id: '',
  });

  // Estados para los catálogos
  const [typeDocumentOptions, setTypeDocumentOptions] = useState<CatalogOption[]>([]);
  const [typeOrganizationOptions, setTypeOrganizationOptions] = useState<CatalogOption[]>([]);
  const [typeRegimeOptions, setTypeRegimeOptions] = useState<CatalogOption[]>([]);
  const [typeLiabilityOptions, setTypeLiabilityOptions] = useState<CatalogOption[]>([]);

  // Cargar catálogos al montar el componente
  useEffect(() => {
    const loadCatalogs = async () => {
      try {
        setLoadingCatalogs(true);
        const [documentTypes, organizationTypes, regimeTypes, liabilityTypes] = await Promise.all([
          catalogService.getDocumentTypes(),
          catalogService.getOrganizationTypes(),
          catalogService.getRegimeTypes(),
          catalogService.getLiabilityTypes(),
        ]);

        setTypeDocumentOptions(documentTypes);
        setTypeOrganizationOptions(organizationTypes);
        setTypeRegimeOptions(regimeTypes);
        setTypeLiabilityOptions(liabilityTypes);
      } catch (err: any) {
        setError(err.message || 'Error al cargar los catálogos');
      } finally {
        setLoadingCatalogs(false);
      }
    };

    loadCatalogs();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      authService
        .getDealers()
        .then(setDealers)
        .catch(() => setDealers([]));
    }
    if (isDealer && !isEditing) {
      companyService
        .getDealerQuota()
        .then(setDealerQuota)
        .catch(() => setDealerQuota(null));
    }
  }, [isAdmin, isDealer, isEditing]);

  // Cargar datos de la empresa si estamos editando
  useEffect(() => {
    const loadCompany = async () => {
      if (!isEditing || !id) return;

      try {
        setLoadingCompany(true);
        const company = await companyService.getCompanyById(Number(id));
        
        // Mapear los datos de la empresa al formato del formulario
        const newFormData: CreateCompanyForm = {
          nit: company.identificationNumber || '',
          digito: company.dv || '',
          type_document_identification_id: company.typeDocumentIdentificationId ? Number(company.typeDocumentIdentificationId) : '',
          type_organization_id: company.typeOrganizationId ? Number(company.typeOrganizationId) : '',
          type_regime_id: company.typeRegimeId ? Number(company.typeRegimeId) : '',
          type_liability_id: company.typeLiabilityId ? Number(company.typeLiabilityId) : '',
          business_name: company.usuarioDian || '',
          merchant_registration: company.merchantRegistration || '',
          municipality_id: company.municipalityId ? Number(company.municipalityId) : '',
          address: company.address || '',
          phone: company.phone || '',
          email: company.userEmail || '',
          // Datos de buzón de correo
          mail_host: company.mailHost || null,
          mail_port: company.mailPort?.toString() || null,
          mail_username: company.mailUsername || null,
          mail_password: company.mailPassword || null,
          mail_encryption: company.mailEncryption || null,
          mail_from_address: company.mailFromAddress || null,
          mail_from_name: company.mailFromName || null,
          // Datos de correo Radianes
          imap_server: company.imapServer || null,
          imap_user: company.imapUser || null,
          imap_password: company.imapPassword || null,
          imap_port: company.imapPort?.toString() || null,
          imap_encryption: company.imapEncryption || null,
          // Datos de token
          tokenPassword: company.tokenPassword || null,
          tokenEmpresa: company.tokenEmpresa || null,
          // Gestión comercial / vencimiento
          expiration_date: extractYmd(company.expirationDate) || '',
          soltec_user_id: company.soltecUserId || '',
        };
        
        setFormData(newFormData);
      } catch (err: any) {
        setError(err.message || 'Error al cargar los datos de la empresa');
      } finally {
        setLoadingCompany(false);
      }
    };

    loadCompany();
  }, [isEditing, id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Para campos numéricos, convertir a número o mantener como string vacía
    const numericFields = [
      'type_document_identification_id',
      'type_organization_id', 
      'type_regime_id',
      'type_liability_id',
      'municipality_id'
    ];
    
    setFormData(prev => ({
      ...prev,
      [name]: numericFields.includes(name) ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleMunicipalityChange = (value: number | '') => {
    setFormData(prev => ({
      ...prev,
      municipality_id: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Definir campos opcionales que no requieren validación en el cliente
      const optionalFields: (keyof CreateCompanyForm)[] = [
        'imap_server',
        'imap_user',
        'imap_password',
        'imap_port',
        'imap_encryption',
        'tokenPassword',
        'tokenEmpresa',
        'mail_host',
        'mail_port',
        'mail_username',
        'mail_password',
        'mail_encryption',
        'mail_from_address',
        'mail_from_name',
        'expiration_date',
        'soltec_user_id',
      ];

      const requiredFields = (Object.keys(formData) as (keyof CreateCompanyForm)[]).filter(
        field => !optionalFields.includes(field)
      );

      const emptyFields = requiredFields.filter(field => formData[field] === '' || formData[field] === null);
      
      if (emptyFields.length > 0) {
        // Encontrar la primera pestaña que contiene un campo vacío
        const firstEmptyField = emptyFields[0];
        const tabWithError = FIELD_TO_TAB_MAP[firstEmptyField];
        
        // Cambiar a la pestaña que contiene el error
        setActiveTab(tabWithError);
        
        throw new Error(`Por favor complete todos los campos obligatorios en la pestaña "${TABS.find(tab => tab.id === tabWithError)?.label}"`);
      }

      // Crear una copia de los datos del formulario excluyendo los campos de token
      const {
        tokenPassword,
        tokenEmpresa,
        expiration_date,
        soltec_user_id,
        ...restFormData
      } = formData;

      const dataToSend: Record<string, any> = {
        ...restFormData,
      };

      if (expiration_date.trim()) {
        dataToSend.expiration_date = expiration_date.trim();
      } else if (isEditing) {
        dataToSend.expiration_date = null;
      }

      if (isAdmin) {
        if (soltec_user_id.trim()) {
          dataToSend.soltec_user_id = soltec_user_id.trim();
        } else if (isEditing) {
          dataToSend.soltec_user_id = null;
        }
      }

      // Usar el método correcto según el modo
      await companyService.createCompany(dataToSend);
      
      // Redirigir a la lista con mensaje de éxito
      navigate('/companies', { 
        state: { 
          message: isEditing ? 'Empresa actualizada exitosamente' : 'Empresa creada exitosamente',
          type: 'success' 
        }
      });
    } catch (err: any) {
      setError(err.message || `Error al ${isEditing ? 'actualizar' : 'crear'} la empresa`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/companies');
  };

  const renderBasicInfo = () => (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Información Básica</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="md:col-span-2 lg:col-span-1">
          <Input
            label="NIT"
            value={formData.nit}
            onChange={handleInputChange}
            placeholder="900123456"
            helperText="Sin dígito de verificación"
            required
            disabled={isFormDisabled}
            {...{ name: "nit", maxLength: 15, pattern: "[0-9]*" }}
          />
        </div>
        
        <div>
          <Input
            label="Dígito de Verificación"
            value={formData.digito}
            onChange={handleInputChange}
            placeholder="7"
            required
            disabled={isFormDisabled}
            {...{ name: "digito", maxLength: 1, pattern: "[0-9]" }}
          />
        </div>

        <div className="md:col-span-2 lg:col-span-1">
          <Input
            label="Razón Social"
            value={formData.business_name}
            onChange={handleInputChange}
            placeholder="EMPRESA EJEMPLO S.A.S."
            required
            disabled={isFormDisabled}
            {...{ name: "business_name", maxLength: 255 }}
          />
        </div>

        <div className="md:col-span-2 lg:col-span-1">
          <CopyableField
            label="Token Password"
            value={formData.tokenPassword}
            disabled={isFormDisabled}
          />
        </div>

        <div className="md:col-span-2 lg:col-span-1">
          <CopyableField
            label="Token Empresa"
            value={formData.tokenEmpresa}
            disabled={isFormDisabled}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Fecha de Vencimiento del Cliente (Opcional)
          </label>
          <input
            type="date"
            name="expiration_date"
            value={formData.expiration_date}
            onChange={handleInputChange}
            disabled={isFormDisabled}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
          />
          <p className="mt-1 text-xs text-gray-500">
            Se enviará un aviso por correo 7 días antes de vencer.
          </p>
        </div>

        {isAdmin && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Distribuidor Asignado (Opcional)
            </label>
            <select
              name="soltec_user_id"
              value={formData.soltec_user_id}
              onChange={handleInputChange}
              disabled={isFormDisabled}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
            >
              <option value="">Sin distribuidor asignado (Propio)</option>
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
      </div>
    </div>
  );

  const renderTaxConfig = () => (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Configuración Tributaria</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tipo de Documento *
          </label>
          <select
            name="type_document_identification_id"
            value={formData.type_document_identification_id}
            onChange={handleInputChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
            required
            disabled={isFormDisabled}
          >
            <option value="">Seleccionar...</option>
            {typeDocumentOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tipo de Organización *
          </label>
          <select
            name="type_organization_id"
            value={formData.type_organization_id}
            onChange={handleInputChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
            required
            disabled={isFormDisabled}
          >
            <option value="">Seleccionar...</option>
            {typeOrganizationOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Régimen Tributario *
          </label>
          <select
            name="type_regime_id"
            value={formData.type_regime_id}
            onChange={handleInputChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
            required
            disabled={isFormDisabled}
          >
            <option value="">Seleccionar...</option>
            {typeRegimeOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Responsabilidad Tributaria *
          </label>
          <select
            name="type_liability_id"
            value={formData.type_liability_id}
            onChange={handleInputChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
            required
            disabled={isFormDisabled}
          >
            <option value="">Seleccionar...</option>
            {typeLiabilityOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  const renderLocationContact = () => (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Ubicación y Contacto</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <MunicipalitySearchSelector
            label="Municipio"
            value={formData.municipality_id}
            onChange={handleMunicipalityChange}
            required
            disabled={isFormDisabled}
          />
        </div>

        <div>
          <Input
            label="Matrícula Mercantil"
            value={formData.merchant_registration}
            onChange={handleInputChange}
            placeholder="12345678"
            required
            disabled={isFormDisabled}
            {...{ name: "merchant_registration", maxLength: 20 }}
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Dirección"
            value={formData.address}
            onChange={handleInputChange}
            placeholder="Carrera 15 #93-47, Oficina 501"
            required
            disabled={isFormDisabled}
            {...{ name: "address", maxLength: 255 }}
          />
        </div>

        <div>
          <Input
            label="Teléfono"
            value={formData.phone}
            onChange={handleInputChange}
            placeholder="+57 1 123 4567"
            required
            disabled={isFormDisabled}
            {...{ name: "phone", maxLength: 20 }}
          />
        </div>

        <div>
          <Input
            label="Correo Electrónico"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            placeholder="contacto@empresa.com"
            required
            disabled={isFormDisabled}
            {...{ name: "email", maxLength: 100 }}
          />
        </div>
      </div>
    </div>
  );

  const renderMailbox = () => (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-1">Datos de Buzón de Correo</h3>
      <p className="text-sm text-gray-500 mb-4">
        Estos campos son opcionales. Si se dejan vacíos, el backend utilizará la configuración de correo por defecto (ZeptoMail).
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Servidor de Correo (Opcional)"
          value={formData.mail_host || ''}
          onChange={handleInputChange}
          placeholder="smtp.zeptomail.com"
          helperText="Por defecto: smtp.zeptomail.com"
          disabled={isFormDisabled}
          {...{name:"mail_host"}}
        />
        <Input
          label="Puerto SMTP (Opcional)"
          type="number"
          value={formData.mail_port !== null ? String(formData.mail_port) : ''}
          onChange={handleInputChange}
          placeholder="587"
          helperText="Por defecto: 587"
          disabled={isFormDisabled}
          {...{name:"mail_port"}}
        />
        <Input
          label="Usuario (Opcional)"
          value={formData.mail_username || ''}
          onChange={handleInputChange}
          placeholder="emailapikey"
          helperText="Por defecto: emailapikey"
          disabled={isFormDisabled}
          {...{name:"mail_username"}}
        />
        <Input
          label="Contraseña (Opcional)"
          type="password"
          value={formData.mail_password || ''}
          onChange={handleInputChange}
          placeholder="wSsVR60irxX3Xax6..."
          helperText="Por defecto: contraseña de ZeptoMail"
          disabled={isFormDisabled}
          {...{name:"mail_password"}}
        />
        <Input
          label="Encriptación (Opcional)"
          value={formData.mail_encryption || ''}
          onChange={handleInputChange}
          placeholder="tls"
          helperText="Por defecto: tls"
          disabled={isFormDisabled}
          {...{name:"mail_encryption"}}
        />
        <Input
          label="Dirección de Envío (Opcional)"
          value={formData.mail_from_address || ''}
          onChange={handleInputChange}
          placeholder="facturador@tecnologiaydesarrollo.net"
          helperText="Por defecto: facturador@tecnologiaydesarrollo.net"
          disabled={isFormDisabled}
          {...{name:"mail_from_address"}}
        />
        <Input
          label="Nombre de Envío (Opcional)"
          value={formData.mail_from_name || ''}
          onChange={handleInputChange}
          placeholder="Facturacion Electronica"
          helperText="Por defecto: Facturacion Electronica"
          disabled={isFormDisabled}
          {...{name:"mail_from_name"}}
        />
      </div>
    </div>
  );

  const renderRadianes = () => (
    <div>
      <h3 className="text-lg font-medium text-gray-900 mb-4">Datos de correo Radianes</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Servidor IMAP"
          value={formData.imap_server || ''}
          onChange={handleInputChange}
          placeholder="mail.ejemplo.com"
          disabled={isFormDisabled}
          {...{name:"imap_server"}}
        />
        <Input
          label="Usuario IMAP"
          value={formData.imap_user || ''}
          onChange={handleInputChange}
          placeholder="usuario@ejemplo.com"
          disabled={isFormDisabled}
          {...{name:"imap_user"}}
        />
        <Input
          label="Contraseña IMAP"
          type="password"
          value={formData.imap_password || ''}
          onChange={handleInputChange}
          placeholder="********"
          disabled={isFormDisabled}
          {...{name:"imap_password"}}
        />
        <Input
          label="Puerto IMAP"
          type="number"
          value={formData.imap_port !== null ? String(formData.imap_port) : ''}
          onChange={handleInputChange}
          placeholder="993"
          disabled={isFormDisabled}
          {...{name:"imap_port"}}
        />
        <Input
          label="Encriptación IMAP"
          value={formData.imap_encryption || ''}
          onChange={handleInputChange}
          placeholder="ssl/tls"
          disabled={isFormDisabled}
          {...{name:"imap_encryption"}}
        />
      </div>
    </div>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'basic':
        return renderBasicInfo();
      case 'tax':
        return renderTaxConfig();
      case 'location':
        return renderLocationContact();
      case 'mailbox':
        return renderMailbox();
      case 'radianes':
        return renderRadianes();
      default:
        return null;
    }
  };

  // Mostrar loading mientras se cargan los catálogos o la empresa
  if (loadingCatalogs || loadingCompany) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <LoadingSpinner size="xl" color="primary" />
          <p className="mt-4 text-gray-600">
            {loadingCatalogs ? 'Cargando formulario...' : 'Cargando datos de la empresa...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          disabled={loading}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver
        </Button>
        
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <Building2 className="h-6 w-6 sm:h-8 sm:w-8 text-soltec-primary" />
            <span>{isReadOnly ? 'Ver Empresa (Solo Lectura)' : isEditing ? 'Editar Empresa' : 'Crear Nueva Empresa'}</span>
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">
            {isReadOnly ? 'Consulta la información de la empresa asignada (modo solo lectura)' : isEditing ? 'Modifica la información de la empresa' : 'Registra una nueva empresa en el sistema DIAN'}
          </p>
        </div>
      </div>

      {/* Aviso de Cupo Alcanzado para Distribuidor */}
      {isQuotaBlocked && dealerQuota && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-600 mr-2 flex-shrink-0" />
            <p className="text-red-800 text-sm sm:text-base font-medium">
              Has alcanzado el límite máximo de clientes permitidos ({dealerQuota.assignedCount}/{dealerQuota.maxCompanies}). Contacta al administrador para ampliar tu cupo antes de crear una nueva empresa.
            </p>
          </div>
        </div>
      )}

      {/* Aviso de Solo Lectura */}
      {isReadOnly && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <Lock className="h-5 w-5 text-yellow-600 mr-2" />
            <p className="text-yellow-800 text-sm sm:text-base font-medium">
              Modo Distribuidor: Solo puedes consultar la información de esta empresa, no tienes permisos para editarla.
            </p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            <p className="text-red-800 text-sm sm:text-base">{error}</p>
          </div>
        </div>
      )}

      {/* Formulario */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="px-6 pt-6">
          <Tabs
            tabs={TABS}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="p-6">
            {renderActiveTab()}
          </div>

          {/* Botones */}
          <div className="flex flex-col sm:flex-row sm:justify-end space-y-2 sm:space-y-0 sm:space-x-4 p-6 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              {isReadOnly ? 'Cerrar' : 'Cancelar'}
            </Button>
            
            {!isReadOnly && (
              <Button
                type="submit"
                variant="primary"
                disabled={isFormDisabled}
                className="w-full sm:w-auto"
              >
                {loading ? (
                  <>
                    <LoadingSpinner size="sm" color="white" />
                    <span className="ml-2">Guardando...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {isEditing ? 'Actualizar Empresa' : 'Crear Empresa'}
                  </>
                )}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCompany; 