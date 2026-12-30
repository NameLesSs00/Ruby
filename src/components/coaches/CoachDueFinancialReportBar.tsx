import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, FileSpreadsheet, BarChart3, Info } from 'lucide-react';
import { coachDuesApi, coachDueKeys } from '../../modules/coachDues';
import { showToast } from '../../lib/sonner';

interface CoachDueFinancialReportBarProps {
  coachId?: number;
  coachName?: string;
  fromDate?: string;
  toDate?: string;
}

export const CoachDueFinancialReportBar = ({
  coachId,
  coachName,
  fromDate,
  toDate,
}: CoachDueFinancialReportBarProps) => {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingDetailedPdf, setDownloadingDetailedPdf] = useState(false);
  const [downloadingDetailedExcel, setDownloadingDetailedExcel] = useState(false);

  const { data: report, isLoading } = useQuery({
    queryKey: coachDueKeys.financialReport({
      coachId: coachId ?? 0,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    }),
    queryFn: () =>
      coachDuesApi.getFinancialReport({
        coachId: coachId!,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: Boolean(coachId),
  });

  if (!coachId) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: '#f8fafc',
          border: '1px dashed #cbd5e1',
          borderRadius: 'var(--radius-md)',
          padding: '0.7rem 1rem',
          marginBottom: '1rem',
          fontSize: '0.82rem',
          color: '#64748b',
        }}
      >
        <Info size={16} color="#0284c7" style={{ flexShrink: 0 }} />
        <span>
          اختر مدرباً محدداً من الفلتر أعلاه لعرض الملخص المالي وتصدير التقرير بصيغة PDF أو Excel.
        </span>
      </div>
    );
  }

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await coachDuesApi.downloadFinancialReportPdf({
        coachId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      showToast.success('تم تصدير التقرير المالي (PDF) بنجاح');
    } catch (err) {
      showToast.apiError(err, 'فشل في تصدير تقرير PDF');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    setDownloadingExcel(true);
    try {
      await coachDuesApi.downloadFinancialReportExcel({
        coachId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      showToast.success('تم تصدير التقرير المالي (Excel) بنجاح');
    } catch (err) {
      showToast.apiError(err, 'فشل في تصدير تقرير Excel');
    } finally {
      setDownloadingExcel(false);
    }
  };

  const handleDownloadDetailedPdf = async () => {
    setDownloadingDetailedPdf(true);
    try {
      await coachDuesApi.downloadDetailedReportPdf({
        coachId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      showToast.success('تم تصدير التقرير التفصيلي للمدرب (PDF) بنجاح');
    } catch (err) {
      showToast.apiError(err, 'فشل في تصدير التقرير التفصيلي PDF');
    } finally {
      setDownloadingDetailedPdf(false);
    }
  };

  const handleDownloadDetailedExcel = async () => {
    setDownloadingDetailedExcel(true);
    try {
      await coachDuesApi.downloadDetailedReportExcel({
        coachId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      showToast.success('تم تصدير التقرير التفصيلي للمدرب (Excel) بنجاح');
    } catch (err) {
      showToast.apiError(err, 'فشل في تصدير التقرير التفصيلي Excel');
    } finally {
      setDownloadingDetailedExcel(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #bae6fd',
        borderRadius: 'var(--radius-md)',
        padding: '0.9rem 1.15rem',
        marginBottom: '1rem',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.85rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: '8px',
            backgroundColor: '#e0f2fe',
            color: '#0284c7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <BarChart3 size={18} />
        </div>

        <div>
          <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0d1527' }}>
            التقرير المالي للمدرب: {report?.coachName || coachName || `#${coachId}`}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', gap: '0.85rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
            {isLoading ? (
              <span>جاري تحميل الملخص المالي...</span>
            ) : report ? (
              <>
                <span>القيود: <strong>{report.totalDuesCount}</strong></span>
                <span>إجمالي المستحقات والسلف: <strong style={{ color: '#c2410c' }}>{(report.totalDuesAmount + report.totalAdvancesAmount).toLocaleString('ar-EG')} ج.م</strong></span>
                <span>المسدد: <strong style={{ color: '#047857' }}>{report.totalPaidAmount.toLocaleString('ar-EG')} ج.م</strong></span>
                <span>السلف: <strong style={{ color: '#9a3412' }}>{report.totalAdvancesAmount.toLocaleString('ar-EG')} ج.م</strong></span>
                <span>المتبقي: <strong style={{ color: '#b91c1c' }}>{report.totalRemainingAmount.toLocaleString('ar-EG')} ج.م</strong></span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            background: '#fef2f2',
            color: '#dc2626',
            border: '1px solid #fecaca',
            padding: '0.48rem 0.9rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.83rem',
            fontWeight: 700,
            cursor: downloadingPdf ? 'not-allowed' : 'pointer',
            opacity: downloadingPdf ? 0.6 : 1,
          }}
        >
          <FileText size={15} />
          <span>{downloadingPdf ? 'جاري التحميل...' : 'تصدير PDF'}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadExcel}
          disabled={downloadingExcel}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            background: '#f0fdf4',
            color: '#16a34a',
            border: '1px solid #bbf7d0',
            padding: '0.48rem 0.9rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.83rem',
            fontWeight: 700,
            cursor: downloadingExcel ? 'not-allowed' : 'pointer',
            opacity: downloadingExcel ? 0.6 : 1,
          }}
        >
          <FileSpreadsheet size={15} />
          <span>{downloadingExcel ? 'جاري التحميل...' : 'تصدير Excel'}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadDetailedPdf}
          disabled={downloadingDetailedPdf}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            background: '#f5f3ff',
            color: '#7c3aed',
            border: '1px solid #ddd6fe',
            padding: '0.48rem 0.9rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.83rem',
            fontWeight: 700,
            cursor: downloadingDetailedPdf ? 'not-allowed' : 'pointer',
            opacity: downloadingDetailedPdf ? 0.6 : 1,
          }}
        >
          <FileText size={15} />
          <span>{downloadingDetailedPdf ? 'جاري التحميل...' : 'تقرير تفصيلي PDF'}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadDetailedExcel}
          disabled={downloadingDetailedExcel}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.375rem',
            background: '#ecfeff',
            color: '#0891b2',
            border: '1px solid #a5f3fc',
            padding: '0.48rem 0.9rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.83rem',
            fontWeight: 700,
            cursor: downloadingDetailedExcel ? 'not-allowed' : 'pointer',
            opacity: downloadingDetailedExcel ? 0.6 : 1,
          }}
        >
          <FileSpreadsheet size={15} />
          <span>{downloadingDetailedExcel ? 'جاري التحميل...' : 'تقرير تفصيلي Excel'}</span>
        </button>
      </div>
    </div>
  );
};
