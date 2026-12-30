import { apiClient } from '../lib/axios';

export interface ApiResponse<T> {
  message?: string;
  data: T;
}

// ==========================================
// Coach Dues Types (/api/coachdues)
// ==========================================

export interface CoachDue {
  id: number;
  coachId: number;
  coachName: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  description: string;
  createdAt: string;
  subscriptionStartDate?: string | null;
}

export interface CoachDueListResponse {
  items: CoachDue[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages?: number;
}

export interface CoachDueReportSummary {
  totalDuesCount: number;
  totalAmount: number;
  totalPaidAmount: number;
  totalRemainingAmount: number;
}

export interface CoachDueReportResponse {
  summary: CoachDueReportSummary;
  items: CoachDue[] | null;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface CreateCoachDuePayload {
  coachId: number;
  amount: number;
  description: string;
  createdAt: string;
}

export interface UpdateCoachDuePayload {
  coachId: number;
  amount: number;
  description: string;
  createdAt: string;
}

export interface CoachDueQueryParams {
  coachId?: number;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface CoachDueReportQueryParams extends CoachDueQueryParams {
  fromDate?: string;
  toDate?: string;
}

export interface CoachDueFinancialReportParams {
  coachId: number;
  fromDate?: string;
  toDate?: string;
}

export type CoachDetailedReportParams = CoachDueFinancialReportParams;

export interface CoachDueFinancialReport {
  coachId: number;
  coachName: string | null;
  fromDate: string | null;
  toDate: string | null;
  totalDuesCount: number;
  totalDuesAmount: number;
  totalPaidAmount: number;
  totalAdvancesAmount: number;
  totalRemainingAmount: number;
}

// ==========================================
// Coach Payments & Advances Types (/api/coachpayments)
// ==========================================

export type CoachPaymentType = 'DuePayment' | 'Advance';

export interface CoachPayment {
  id: number;
  coachId: number;
  coachName: string;
  coachDueId?: number | null;
  paymentType: CoachPaymentType;
  amount: number;
  paymentDate: string;
  cashboxType?: string;
  notes?: string | null;
  createdAt: string;
}

export interface CoachPaymentListResponse {
  items: CoachPayment[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages?: number;
}

export interface CreateCoachPaymentPayload {
  coachId: number;
  paymentType: CoachPaymentType;
  coachDueId?: number | null;
  amount: number;
  notes?: string | null;
  idempotencyKey: string;
  createdAt: string;
}

export interface UpdateCoachPaymentPayload {
  coachId: number;
  paymentType: CoachPaymentType;
  coachDueId?: number | null;
  amount: number;
  notes?: string | null;
  createdAt: string;
}

export interface CoachPaymentQueryParams {
  coachId?: number;
  paymentType?: CoachPaymentType | '';
  coachDueId?: number;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export function generateCoachPaymentIdempotencyKey(prefix = 'coach_pay'): string {
  const timestamp = Date.now();
  const uuid = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).substring(2, 11);
  return `${prefix}_${timestamp}_${uuid}`;
}

// ==========================================
// TanStack Query Keys
// ==========================================

export const coachDueKeys = {
  all: ['coach-dues'] as const,
  lists: () => [...coachDueKeys.all, 'list'] as const,
  list: (params?: CoachDueQueryParams) => [...coachDueKeys.lists(), params] as const,
  reports: () => [...coachDueKeys.all, 'report'] as const,
  report: (params?: CoachDueReportQueryParams) => [...coachDueKeys.reports(), params] as const,
  financialReports: () => [...coachDueKeys.all, 'financial-report'] as const,
  financialReport: (params: CoachDueFinancialReportParams) =>
    [...coachDueKeys.financialReports(), params] as const,
  details: () => [...coachDueKeys.all, 'detail'] as const,
  detail: (id: number) => [...coachDueKeys.details(), id] as const,
};

export const coachPaymentKeys = {
  all: ['coach-payments'] as const,
  lists: () => [...coachPaymentKeys.all, 'list'] as const,
  list: (params?: CoachPaymentQueryParams) => [...coachPaymentKeys.lists(), params] as const,
  details: () => [...coachPaymentKeys.all, 'detail'] as const,
  detail: (id: number) => [...coachPaymentKeys.details(), id] as const,
};

// ==========================================
// API Services
// ==========================================

const downloadCoachDueReportBlob = async (
  urlPath: string,
  params: CoachDueFinancialReportParams,
  defaultFilename: string
): Promise<void> => {
  const response = await apiClient.get(urlPath, {
    params: {
      CoachId: params.coachId,
      FromDate: params.fromDate || undefined,
      ToDate: params.toDate || undefined,
    },
    responseType: 'blob',
  });

  const disposition = response.headers['content-disposition'];
  let filename = defaultFilename;
  if (disposition) {
    const match = disposition.match(/filename\*?=(?:UTF-8'')?([^;]+)/i);
    if (match && match[1]) {
      filename = decodeURIComponent(match[1].replace(/['"]/g, '').trim());
    }
  }

  const contentType = response.headers['content-type']
    ? String(response.headers['content-type'])
    : 'application/octet-stream';
  const blob = new Blob([response.data], { type: contentType });
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};

export const coachDuesApi = {
  getAll: async (params?: CoachDueQueryParams): Promise<CoachDueListResponse> => {
    const res = await apiClient.get<CoachDueListResponse>('/api/coachdues', {
      params: {
        coachId: params?.coachId || undefined,
        fromDate: params?.fromDate || undefined,
        toDate: params?.toDate || undefined,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    });
    return res.data;
  },

  getReport: async (params?: CoachDueReportQueryParams): Promise<CoachDueReportResponse> => {
    const res = await apiClient.get<CoachDueReportResponse>('/api/coachdues/report', {
      params: {
        CoachId: params?.coachId || undefined,
        FromDate: params?.fromDate || undefined,
        ToDate: params?.toDate || undefined,
        Page: params?.page ?? 1,
        PageSize: params?.pageSize ?? 20,
      },
    });
    return res.data;
  },

  getFinancialReport: async (
    params: CoachDueFinancialReportParams
  ): Promise<CoachDueFinancialReport> => {
    const res = await apiClient.get<CoachDueFinancialReport>('/api/coachdues/financial-report', {
      params: {
        CoachId: params.coachId,
        FromDate: params.fromDate || undefined,
        ToDate: params.toDate || undefined,
      },
    });
    return res.data;
  },

  downloadFinancialReportPdf: (params: CoachDueFinancialReportParams): Promise<void> => {
    return downloadCoachDueReportBlob(
      '/api/coachdues/financial-report/pdf',
      params,
      `CoachDuesFinancialReport_${params.coachId}.pdf`
    );
  },

  downloadFinancialReportExcel: (params: CoachDueFinancialReportParams): Promise<void> => {
    return downloadCoachDueReportBlob(
      '/api/coachdues/financial-report/excel',
      params,
      `CoachDuesFinancialReport_${params.coachId}.xlsx`
    );
  },

  downloadDetailedReportPdf: (params: CoachDetailedReportParams): Promise<void> => {
    return downloadCoachDueReportBlob(
      '/api/coachdues/coach-detailed-report/pdf',
      params,
      `CoachDetailedReport_${params.coachId}.pdf`
    );
  },

  downloadDetailedReportExcel: (params: CoachDetailedReportParams): Promise<void> => {
    return downloadCoachDueReportBlob(
      '/api/coachdues/coach-detailed-report/excel',
      params,
      `CoachDetailedReport_${params.coachId}.xlsx`
    );
  },

  getById: async (id: number): Promise<CoachDue> => {
    const res = await apiClient.get<CoachDue>(`/api/coachdues/${id}`);
    return res.data;
  },

  create: async (payload: CreateCoachDuePayload): Promise<ApiResponse<CoachDue>> => {
    const res = await apiClient.post<ApiResponse<CoachDue>>('/api/coachdues', payload);
    return res.data;
  },

  update: async (id: number, payload: UpdateCoachDuePayload): Promise<ApiResponse<CoachDue>> => {
    const res = await apiClient.put<ApiResponse<CoachDue>>(`/api/coachdues/${id}`, payload);
    return res.data;
  },
};

export const coachPaymentsApi = {
  getAll: async (params?: CoachPaymentQueryParams): Promise<CoachPaymentListResponse> => {
    const res = await apiClient.get<CoachPaymentListResponse>('/api/coachpayments', {
      params: {
        coachId: params?.coachId || undefined,
        paymentType: params?.paymentType || undefined,
        coachDueId: params?.coachDueId || undefined,
        fromDate: params?.fromDate || undefined,
        toDate: params?.toDate || undefined,
        page: params?.page ?? 1,
        pageSize: params?.pageSize ?? 20,
      },
    });
    return res.data;
  },

  getById: async (id: number): Promise<CoachPayment> => {
    const res = await apiClient.get<CoachPayment>(`/api/coachpayments/${id}`);
    return res.data;
  },

  create: async (payload: CreateCoachPaymentPayload): Promise<ApiResponse<CoachPayment>> => {
    const res = await apiClient.post<ApiResponse<CoachPayment>>('/api/coachpayments', payload);
    return res.data;
  },

  update: async (id: number, payload: UpdateCoachPaymentPayload): Promise<ApiResponse<CoachPayment>> => {
    const res = await apiClient.put<ApiResponse<CoachPayment>>(`/api/coachpayments/${id}`, payload);
    return res.data;
  },
};

export function coachPaymentTypeLabel(type: CoachPaymentType): string {
  return type === 'DuePayment' ? 'سداد مستحق' : 'سلفة نقدية';
}

