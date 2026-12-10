export interface Company {
  id: number;
  identificationNumber: string;
  dv: string;
  typeDocumentIdentificationId: number;
  typeOrganizationId: number;
  languageId: number;
  taxId: number;
  typeOperationId: number;
  typeRegimeId: number;
  typeLiabilityId: number;
  municipalityId: number;
  typeEnvironmentId: number;
  payrollTypeEnvironmentId?: number;
  eqdocsTypeEnvironmentId?: number;
  address: string;
  phone: string;
  merchantRegistration: string;
  state: boolean;
  password?: string;
  allowSellerLogin: boolean;
  imapServer?: string | null;
  imapPort?: string | null;
  imapUser?: string | null;
  imapPassword?: string | null;
  imapEncryption?: string | null;
  soltecUserId: string;
  userId?: number;
  createdAt: string;
  updatedAt: string;
  certificateExpirationDate?: string;
  certificateId?: number;
  certificateName?: string;
  tokenDian?: string;
  usuarioDian?: string;
  userEmail?: string;
  mailHost?: string;
  mailPort?: string;
  mailUsername?: string;
  mailPassword?: string;
  mailEncryption?: string;
  mailFromAddress?: string;
  mailFromName?: string;
  tokenPassword?: string | null;
  tokenEmpresa?: string | null;
  expirationDate?: string | null;
  clientExpirationNotifiedAt?: string | null;
  certificateExpirationNotifiedAt?: string | null;
  soltecUserName?: string | null;
  soltecUserEmail?: string | null;
}

export interface PaginationMeta {
  currentPage: number;
  itemsPerPage: number;
  totalItems: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  dato?: string;
  expirationStatus?: 'expiring_soon' | 'expired' | 'valid' | 'no_date' | '';
  dealerId?: string;
}

export interface DealerQuota {
  assignedCount: number;
  maxCompanies: number | null;
  remainingSlots: number | null;
  canCreateMore: boolean;
}

export type ExpirationReminderType = 'CLIENT' | 'CERTIFICATE' | 'BOTH';

export interface SendExpirationReminderPayload {
  type: ExpirationReminderType;
  recipientEmail?: string;
  ccEmail?: string;
  includeDealerCopy?: boolean;
  customMessage?: string;
}

export interface SendExpirationReminderResponse {
  success: boolean;
  message: string;
  sentTo: string;
  cc: string | null;
  type: ExpirationReminderType;
  sentAt: string;
}

export interface BatchExpirationCheckDetail {
  companyId: number;
  nit: string;
  companyName: string;
  status: 'sent' | 'skipped' | 'failed';
  reasons: string[];
  recipient?: string;
  error?: string;
}

export interface BatchExpirationCheckResult {
  checked: number;
  sent: number;
  skipped: number;
  failed: number;
  details: BatchExpirationCheckDetail[];
}