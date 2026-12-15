export type BranchAuthType = 'LOGIN_TOKEN' | 'BEARER' | 'BASIC' | 'API_KEY';

export type BranchConnectionMode = 'HTTP' | 'TUNNEL';

export type RadianBatchStatus =
  | 'PENDING'
  | 'FETCHING_BRANCHES'
  | 'CROSS_CHECKING'
  | 'APPLYING_EVENTS'
  | 'SENDING_EMAIL'
  | 'COMPLETED'
  | 'COMPLETED_WITH_ERRORS'
  | 'FAILED';

export type RadianReviewStatus =
  | 'MATCHED_OK'
  | 'DISCREPANCY'
  | 'NOT_FOUND_IN_BRANCHES'
  | 'DUPLICATE_IN_BRANCHES'
  | 'SKIPPED_NON_INVOICE'
  | 'SKIPPED_NOT_RECEIVED'
  | 'INVALID_EXCEL_ROW';

export type RadianEventApplyStatus =
  | 'PENDING'
  | 'SKIPPED_NOT_INVOICE'
  | 'SKIPPED_NOT_RECEIVED'
  | 'SKIPPED_REVIEW_FAILED'
  | 'SKIPPED_NOT_CREDIT'
  | 'SKIPPED_NO_CUFE'
  | 'SKIPPED_ALREADY_ACCEPTED'
  | 'SKIPPED_DRY_RUN'
  | 'APPLIED_030_ONLY'
  | 'APPLIED_ALL_3'
  | 'PARTIAL_ERROR'
  | 'FAILED';

export interface CompanyRadianConfig {
  id: number;
  companyId: number;
  resultEmails: string;
  amountTolerance: number;
  autoApplyEvents: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertCompanyRadianConfigPayload {
  resultEmails: string;
  amountTolerance: number;
  autoApplyEvents: boolean;
  isActive: boolean;
}

export interface MaskedBranchCredentials {
  username?: string;
  hasPassword: boolean;
  hasToken: boolean;
  hasApiKey: boolean;
  headerName?: string;
}

export interface BranchCredentialsInput {
  username?: string;
  password?: string;
  token?: string;
  apiKey?: string;
  headerName?: string;
}

export interface CompanyBranch {
  id: number;
  companyId: number;
  connectionMode: BranchConnectionMode;
  name: string;
  code: string | null;
  companyCode?: string | null;
  companyCodes?: string[];
  serviceUrl: string;
  authType: BranchAuthType;
  authLoginUrl: string | null;
  credentialsMasked: MaskedBranchCredentials;
  hasTunnelToken?: boolean;
  tunnelOnline?: boolean;
  tunnelConnectedAt?: string | null;
  tunnelClientVersion?: string | null;
  tunnelToken?: string;
  tunnelWsUrl?: string;
  isActive: boolean;
  lastSyncAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SaveBranchPayload {
  connectionMode?: BranchConnectionMode;
  name: string;
  code?: string;
  companyCode?: string;
  companyCodes?: string[];
  serviceUrl?: string;
  authType?: BranchAuthType;
  authLoginUrl?: string;
  credentials?: BranchCredentialsInput;
  isActive: boolean;
}

export interface RotateTunnelTokenResponse {
  branch: CompanyBranch;
  tunnelToken: string;
  tunnelWsUrl: string;
}

export interface BranchTestConnectionResult {
  success: boolean;
  status: string;
  message: string;
  branchCode?: string;
  branchName?: string;
  latencyMs: number;
  companyResults?: Array<{
    companyCode: string;
    success: boolean;
    message: string;
    latencyMs: number;
  }>;
}

export interface BranchSyncSummaryItem {
  branchId: number;
  branchName: string;
  branchCode: string | null;
  companyCode?: string | null;
  success: boolean;
  documentsCount: number;
  errorMessage?: string;
  durationMs: number;
}

export interface RadianAutomationBatch {
  id: string;
  companyId: number;
  companyNit: string;
  triggeredByUserId: string;
  originalFilename: string;
  status: RadianBatchStatus;
  dryRun: boolean;
  dateFrom: string;
  dateTo: string;
  totalExcelRows: number;
  totalInvoices: number;
  totalNonInvoices: number;
  totalInvalidRows: number;
  totalBranchDocuments: number;
  totalMatchedOk: number;
  totalDiscrepancies: number;
  totalNotFound: number;
  totalCreditEligible: number;
  totalNonCredit: number;
  totalEventsApplied: number;
  totalEventsFailed: number;
  branchSyncSummary: BranchSyncSummaryItem[] | null;
  emailSent: boolean;
  emailSentTo: string | null;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RadianReviewItem {
  id: number;
  batchId: string;
  companyId: number;
  excelRowNumber: number;
  excelDocumentType: string | null;
  excelCufe: string | null;
  excelPrefix: string | null;
  excelFolio: string | null;
  excelDocumentNumber: string | null;
  excelPaymentForm: string | null;
  isCredit: boolean;
  excelIssueDate: string | null;
  excelSupplierDocument: string | null;
  excelSupplierName: string | null;
  excelInvoiceAmount: number;
  excelTaxAmount: number;
  excelOtherTaxesAmount: number;
  excelDianStatus: string | null;
  excelGroup: string | null;
  branchDocumentId: number | null;
  branchId: number | null;
  branchName: string | null;
  branchIssueDate: string | null;
  branchInvoiceAmount: number | null;
  branchTaxAmount: number | null;
  branchOtherTaxesAmount: number | null;
  amountDifference: number | null;
  taxDifference: number | null;
  otherTaxesDifference: number | null;
  reviewStatus: RadianReviewStatus;
  mismatchFields: string[] | null;
  reviewNotes: string | null;
  radianStatus: RadianEventApplyStatus;
  event030Status: string | null;
  event032Status: string | null;
  event033Status: string | null;
  radianErrorMessage: string | null;
  processedAt: string | null;
}

export interface BranchDocumentRecord {
  id: number;
  batchId: string;
  companyId: number;
  branchId: number;
  branchName: string;
  externalId: string | null;
  prefix: string | null;
  documentNumber: string;
  fullNumber: string;
  supplierDocument: string;
  supplierName: string | null;
  issueDate: string | null;
  subtotalAmount: number | null;
  taxAmount: number;
  otherTaxesAmount: number;
  totalAmount: number;
  paymentForm: string | null;
  cufe: string | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
