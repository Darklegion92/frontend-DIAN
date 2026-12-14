import api from '../config/api';
import {
  BranchDocumentRecord,
  BranchTestConnectionResult,
  CompanyBranch,
  CompanyRadianConfig,
  PaginatedResult,
  RadianAutomationBatch,
  RadianReviewItem,
  RotateTunnelTokenResponse,
  SaveBranchPayload,
  UpsertCompanyRadianConfigPayload,
} from '../types/radianAutomation';

export const radianAutomationService = {
  async getRadianConfig(companyId: number): Promise<CompanyRadianConfig | null> {
    const res = await api.get(`/companies/${companyId}/radian-config`);
    return res.data?.data ?? null;
  },

  async upsertRadianConfig(
    companyId: number,
    payload: UpsertCompanyRadianConfigPayload,
  ): Promise<CompanyRadianConfig> {
    const res = await api.put(`/companies/${companyId}/radian-config`, payload);
    return res.data?.data;
  },

  async getBranches(companyId: number): Promise<CompanyBranch[]> {
    const res = await api.get(`/companies/${companyId}/branches`);
    return res.data?.data ?? [];
  },

  async createBranch(
    companyId: number,
    payload: SaveBranchPayload,
  ): Promise<CompanyBranch> {
    const res = await api.post(`/companies/${companyId}/branches`, payload);
    return res.data?.data;
  },

  async updateBranch(
    companyId: number,
    branchId: number,
    payload: Partial<SaveBranchPayload>,
  ): Promise<CompanyBranch> {
    const res = await api.put(
      `/companies/${companyId}/branches/${branchId}`,
      payload,
    );
    return res.data?.data;
  },

  async deleteBranch(companyId: number, branchId: number): Promise<void> {
    await api.delete(`/companies/${companyId}/branches/${branchId}`);
  },

  async testBranchConnection(
    companyId: number,
    branchId: number,
  ): Promise<BranchTestConnectionResult> {
    const res = await api.post(
      `/companies/${companyId}/branches/${branchId}/test-connection`,
    );
    return res.data;
  },

  async rotateBranchTunnelToken(
    companyId: number,
    branchId: number,
  ): Promise<RotateTunnelTokenResponse> {
    const res = await api.post(
      `/companies/${companyId}/branches/${branchId}/rotate-tunnel-token`,
    );
    return res.data?.data;
  },

  async uploadExcelBatch(params: {
    file: File;
    companyId: number;
    dateFrom: string;
    dateTo: string;
    dryRun: boolean;
  }): Promise<{ batch: RadianAutomationBatch; notifyEmails: string | null }> {
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('companyId', String(params.companyId));
    formData.append('dateFrom', params.dateFrom);
    formData.append('dateTo', params.dateTo);
    formData.append('dryRun', String(params.dryRun));

    const res = await api.post('/radian-automation/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return {
      batch: res.data?.data,
      notifyEmails:
        res.data?.notifyEmails || res.data?.data?.notifyEmails || null,
    };
  },

  async getBatches(params?: {
    companyId?: number;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<RadianAutomationBatch>> {
    const res = await api.get('/radian-automation/batches', { params });
    return res.data;
  },

  async getBatchById(batchId: string): Promise<RadianAutomationBatch> {
    const res = await api.get(`/radian-automation/batches/${batchId}`);
    return res.data?.data;
  },

  async getBatchItems(
    batchId: string,
    params?: {
      reviewStatus?: string;
      radianStatus?: string;
      branchId?: number;
      search?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<PaginatedResult<RadianReviewItem>> {
    const res = await api.get(`/radian-automation/batches/${batchId}/items`, {
      params,
    });
    return res.data;
  },

  async getBatchBranchDocuments(
    batchId: string,
    params?: {
      branchId?: number;
      search?: string;
      page?: number;
      limit?: number;
    },
  ): Promise<PaginatedResult<BranchDocumentRecord>> {
    const res = await api.get(
      `/radian-automation/batches/${batchId}/branch-documents`,
      { params },
    );
    return res.data;
  },

  async downloadBatchReport(batchId: string): Promise<void> {
    const res = await api.get(`/radian-automation/batches/${batchId}/export`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `radian-resultado-${batchId.slice(0, 8)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async retryBatchEvents(batchId: string): Promise<RadianAutomationBatch> {
    const res = await api.post(
      `/radian-automation/batches/${batchId}/retry-events`,
    );
    return res.data?.data;
  },
};
