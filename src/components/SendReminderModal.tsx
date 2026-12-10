import React, { useEffect, useState } from 'react';
import { Mail, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Company, ExpirationReminderType } from '../types/company';
import { companyService } from '../services/companyService';
import {
  formatYmdDisplay,
  getExpirationStatus,
} from '../utils/expirationUtils';
import Button from './Button';

interface SendReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: Company | null;
  onSuccess: () => void;
}

const SendReminderModal: React.FC<SendReminderModalProps> = ({
  isOpen,
  onClose,
  company,
  onSuccess,
}) => {
  const [type, setType] = useState<ExpirationReminderType>('BOTH');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [ccEmail, setCcEmail] = useState('');
  const [includeDealerCopy, setIncludeDealerCopy] = useState(true);
  const [customMessage, setCustomMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (company && isOpen) {
      const hasClient = !!company.expirationDate;
      const hasCert = !!company.certificateExpirationDate;

      const clientStatus = getExpirationStatus(company.expirationDate);
      const certStatus = getExpirationStatus(company.certificateExpirationDate);

      if (hasClient && hasCert) {
        if (
          clientStatus.status === 'expiring_soon' &&
          certStatus.status !== 'expiring_soon'
        ) {
          setType('CLIENT');
        } else if (
          certStatus.status === 'expiring_soon' &&
          clientStatus.status !== 'expiring_soon'
        ) {
          setType('CERTIFICATE');
        } else {
          setType('BOTH');
        }
      } else if (hasClient) {
        setType('CLIENT');
      } else if (hasCert) {
        setType('CERTIFICATE');
      } else {
        setType('BOTH');
      }

      setRecipientEmail(company.userEmail || '');
      setCcEmail('');
      setIncludeDealerCopy(!!company.soltecUserEmail);
      setCustomMessage('');
      setError(null);
      setSuccessMsg(null);
    }
  }, [company, isOpen]);

  if (!isOpen || !company) return null;

  const hasClient = !!company.expirationDate;
  const hasCert = !!company.certificateExpirationDate;
  const clientStatus = getExpirationStatus(company.expirationDate, 'Sin fecha');
  const certStatus = getExpirationStatus(
    company.certificateExpirationDate,
    'Sin certificado',
  );

  const canSendSelected =
    (type === 'CLIENT' && hasClient) ||
    (type === 'CERTIFICATE' && hasCert) ||
    (type === 'BOTH' && (hasClient || hasCert));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSendSelected) {
      setError('No hay fecha de vencimiento configurada para la opción seleccionada.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await companyService.sendExpirationReminder(company.id, {
        type,
        recipientEmail: recipientEmail.trim() || undefined,
        ccEmail: ccEmail.trim() || undefined,
        includeDealerCopy,
        customMessage: customMessage.trim() || undefined,
      });

      setSuccessMsg(
        `Correo enviado a ${res.sentTo}${res.cc ? ` (CC: ${res.cc})` : ''}.`,
      );
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Error al enviar el recordatorio');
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

        <div className="relative bg-white rounded-lg shadow-xl max-w-lg w-full p-6 z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Mail className="h-5 w-5 text-soltec-primary" />
              <h3 className="text-lg font-semibold text-gray-900">
                Enviar Recordatorio de Vencimiento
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

          <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200 text-sm space-y-2">
            <div>
              <p className="font-medium text-gray-900">
                {company.usuarioDian || company.merchantRegistration}
              </p>
              <p className="text-gray-500">
                NIT: {company.identificationNumber}-{company.dv}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-gray-200">
              <div>
                <p className="text-xs text-gray-500">Vencimiento Cliente</p>
                <p className="font-medium text-gray-800">
                  {hasClient ? formatYmdDisplay(company.expirationDate) : 'Sin fecha'}
                </p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded-full ${clientStatus.badgeClassName}`}
                >
                  {clientStatus.badgeText}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-500">Vencimiento Certificado</p>
                <p className="font-medium text-gray-800">
                  {hasCert
                    ? formatYmdDisplay(company.certificateExpirationDate)
                    : 'Sin certificado'}
                </p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 text-xs font-medium rounded-full ${certStatus.badgeClassName}`}
                >
                  {certStatus.badgeText}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-3 flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 bg-green-50 border border-green-200 rounded-md p-3 flex items-start space-x-2">
              <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-green-800">{successMsg}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipo de recordatorio
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label
                  className={`flex items-center p-2.5 border rounded-md cursor-pointer text-sm ${
                    type === 'CLIENT'
                      ? 'border-soltec-primary bg-soltec-primary/5 text-soltec-primary font-medium'
                      : 'border-gray-200 text-gray-700'
                  } ${!hasClient ? 'opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="reminderType"
                    value="CLIENT"
                    checked={type === 'CLIENT'}
                    onChange={() => setType('CLIENT')}
                    disabled={!hasClient}
                    className="mr-2"
                  />
                  Solo Cliente
                </label>
                <label
                  className={`flex items-center p-2.5 border rounded-md cursor-pointer text-sm ${
                    type === 'CERTIFICATE'
                      ? 'border-soltec-primary bg-soltec-primary/5 text-soltec-primary font-medium'
                      : 'border-gray-200 text-gray-700'
                  } ${!hasCert ? 'opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="reminderType"
                    value="CERTIFICATE"
                    checked={type === 'CERTIFICATE'}
                    onChange={() => setType('CERTIFICATE')}
                    disabled={!hasCert}
                    className="mr-2"
                  />
                  Solo Certificado
                </label>
                <label
                  className={`flex items-center p-2.5 border rounded-md cursor-pointer text-sm ${
                    type === 'BOTH'
                      ? 'border-soltec-primary bg-soltec-primary/5 text-soltec-primary font-medium'
                      : 'border-gray-200 text-gray-700'
                  } ${!hasClient && !hasCert ? 'opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="reminderType"
                    value="BOTH"
                    checked={type === 'BOTH'}
                    onChange={() => setType('BOTH')}
                    disabled={!hasClient && !hasCert}
                    className="mr-2"
                  />
                  Ambos
                </label>
              </div>
            </div>

            <div>
              <label
                htmlFor="recipientEmail"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Correo destinatario
              </label>
              <input
                id="recipientEmail"
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="cliente@empresa.com"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
              />
            </div>

            {company.soltecUserEmail && (
              <label className="flex items-center space-x-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={includeDealerCopy}
                  onChange={(e) => setIncludeDealerCopy(e.target.checked)}
                  className="rounded border-gray-300 text-soltec-primary focus:ring-soltec-primary"
                />
                <span>
                  Enviar copia al distribuidor ({company.soltecUserEmail})
                </span>
              </label>
            )}

            <div>
              <label
                htmlFor="ccEmail"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Copia adicional (CC - Opcional)
              </label>
              <input
                id="ccEmail"
                type="email"
                value={ccEmail}
                onChange={(e) => setCcEmail(e.target.value)}
                placeholder="otro@correo.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="customMessage"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Mensaje adicional (Opcional)
              </label>
              <textarea
                id="customMessage"
                rows={3}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Ej: Comuníquese con nuestro equipo comercial para renovar su servicio o certificado antes del vencimiento."
                maxLength={1000}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-soltec-primary focus:border-soltec-primary sm:text-sm"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={loading}
              >
                Cerrar
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading || !canSendSelected}
              >
                {loading ? 'Enviando...' : 'Enviar Recordatorio'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SendReminderModal;
