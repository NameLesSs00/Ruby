/**
 * Centralized API Error Extraction Utility for Ruby Swimming Academy
 * Parses diverse backend error response shapes (ASP.NET Core ProblemDetails,
 * ModelState errors, custom domain error objects, and raw strings)
 * without masking or translating raw technical backend messages.
 */

export interface ApiErrorResponse {
  error?: string;
  message?: string;
  title?: string;
  detail?: string;
  errors?: Record<string, string[] | string>;
  data?: string;
}

export function extractApiError(err: unknown, fallback?: string): string {
  if (!err) return fallback || 'حدث خطأ غير متوقع';

  const axiosErr = err as {
    code?: string;
    response?: {
      data?: ApiErrorResponse | string | Blob;
      status?: number;
    };
    message?: string;
  };

  if (axiosErr.code === 'ERR_CANCELED') {
    return fallback || 'تم إلغاء الطلب';
  }

  const data = axiosErr.response?.data;

  // 1. Raw string response body
  if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }

  // 2. Structured JSON response body (skip Blob instances)
  if (data && typeof data === 'object' && !(data instanceof Blob)) {
    const body = data as ApiErrorResponse;
    // 2a. data.error (used by Warehouse Transactions, Auth, etc.)
    if (typeof body.error === 'string' && body.error.trim()) {
      return body.error.trim();
    }

    // 2b. data.message (standard message field)
    if (typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }

    // 2c. data.errors (ASP.NET Core ModelState validation dictionary)
    if (body.errors && typeof body.errors === 'object') {
      const messages = Object.entries(body.errors)
        .flatMap(([, val]) => (Array.isArray(val) ? val : [val]))
        .filter((msg): msg is string => typeof msg === 'string' && msg.trim().length > 0);

      if (messages.length > 0) {
        return messages.join(' — ');
      }
    }

    // 2d. data.detail (RFC 7807 ProblemDetails detail)
    if (typeof body.detail === 'string' && body.detail.trim()) {
      return body.detail.trim();
    }

    // 2e. data.title (RFC 7807 ProblemDetails title)
    if (typeof body.title === 'string' && body.title.trim()) {
      return body.title.trim();
    }
  }

  // 3. HTTP Status fallback (check before generic network message when a response exists)
  if (axiosErr.response?.status) {
    const status = axiosErr.response.status;
    if (status === 401) return 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول';
    if (status === 403) return 'ليس لديك الصلاحية لتنفيذ هذا الإجراء';
    if (status === 404) return 'البيانات المطلوبة غير موجودة';
    if (status === 502 || status === 503 || status === 504) {
      return 'الخادم مشغول مؤقتاً، يرجى المحاولة مرة أخرى بعد قليل';
    }
    if (status >= 500) return `حدث خطأ في الخادم الداخلي (${status})`;
  }

  // 4. Network or connection errors (only when no HTTP response was received)
  if (axiosErr.message) {
    const lower = axiosErr.message.toLowerCase();
    if (lower.includes('timeout') || axiosErr.code === 'ECONNABORTED') {
      return 'انتهت مهلة الاتصال بالخادم، يرجى إعادة المحاولة';
    }
    if (lower === 'network error' || axiosErr.code === 'ERR_NETWORK') {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return 'لا يوجد اتصال بالإنترنت، يرجى التحقق من الشبكة';
      }
      return 'حدث انقطاع مؤقت في الاتصال بالخادم، يرجى إعادة المحاولة';
    }
  }

  return fallback || 'فشل تنفيذ العملية';
}

