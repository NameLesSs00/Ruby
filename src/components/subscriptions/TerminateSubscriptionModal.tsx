import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PowerOff, RotateCcw, X, Info } from 'lucide-react';
import {
  subscriptionsApi,
  subscriptionKeys,
  type Subscription,
} from '../../modules/subscriptions';
import { showToast } from '../../lib/sonner';
import { useModalEscape } from '../../lib/useModalEscape';

interface TerminateSubscriptionModalProps {
  subscription: Subscription | null;
  targetTerminated: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const TerminateSubscriptionModal = ({
  subscription,
  targetTerminated,
  onClose,
  onSuccess,
}: TerminateSubscriptionModalProps) => {
  const isOpen = Boolean(subscription);
  useModalEscape(onClose, isOpen);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => subscriptionsApi.updateTermination(subscription!.id, targetTerminated),
    meta: { invalidate: subscriptionKeys.all },
    onSuccess: async () => {
      showToast.success(
        targetTerminated
          ? 'تم إنهاء الاشتراك بنجاح ومنع تسجيل حضور جديد عليه'
          : 'تم إعادة تفعيل الاشتراك بنجاح'
      );
      await queryClient.invalidateQueries({ queryKey: subscriptionKeys.all });
      onSuccess();
    },
    onError: (err: unknown) => {
      showToast.apiError(
        err,
        targetTerminated ? 'فشل في إنهاء الاشتراك' : 'فشل في إعادة تفعيل الاشتراك'
      );
    },
  });

  if (!subscription) return null;

  const remainingSessions =
    subscription.totalSessions === null
      ? 'غير محدد'
      : `${Math.max(0, subscription.totalSessions - (subscription.usedSessions || 0))} حصة`;

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '8px',
                backgroundColor: targetTerminated ? '#fff7ed' : '#ecfdf5',
                color: targetTerminated ? '#ea580c' : '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {targetTerminated ? <PowerOff size={18} /> : <RotateCcw size={18} />}
            </div>
            <div>
              <h3 className="modal-title">
                {targetTerminated ? 'تأكيد إنهاء الاشتراك' : 'إعادة تفعيل الاشتراك'}
              </h3>
              <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
                اشتراك #{subscription.id} — {subscription.clientName}
              </p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="إغلاق">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              backgroundColor: targetTerminated ? '#fff7ed' : '#f0fdf4',
              border: `1px solid ${targetTerminated ? '#fed7aa' : '#bbf7d0'}`,
              borderRadius: 'var(--radius-sm)',
              padding: '0.85rem 1rem',
              display: 'flex',
              gap: '0.6rem',
              fontSize: '0.85rem',
              color: targetTerminated ? '#9a3412' : '#166534',
              lineHeight: 1.6,
            }}
          >
            <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              {targetTerminated ? (
                <>
                  عند إنهاء هذا الاشتراك، سيتم <strong>منع تسجيل أي حضور جديد</strong> عليه فوراً.
                  سيتم الاحتفاظ بالحصص المتبقية والمديونيات والمدفوعات دون تغيير، مع استمرار إمكانية
                  سداد المديونيات المتبقية.
                </>
              ) : (
                <>
                  عند إعادة تفعيل هذا الاشتراك، سيُسمح مجدداً <strong>بتسجيل الحضور</strong> عليه
                  وفقاً للقواعد الحالية (تاريخ الصلاحية والحصص المتبقية).
                </>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '0.75rem',
              backgroundColor: '#f8fafc',
              padding: '0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid #e2e8f0',
              fontSize: '0.82rem',
            }}
          >
            <div>
              <span style={{ color: '#64748b', display: 'block' }}>الحصص المتبقية</span>
              <strong style={{ color: '#0d1527' }}>{remainingSessions}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', display: 'block' }}>المديونية المتبقية</span>
              <strong style={{ color: subscription.remainingAmount > 0 ? '#dc2626' : '#16a34a' }}>
                {subscription.remainingAmount.toLocaleString('ar-EG')} ج.م
              </strong>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            إلغاء
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{
              backgroundColor: targetTerminated ? '#ea580c' : '#059669',
            }}
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <>
                <div className="spinner" />
                <span>جاري التنفيذ...</span>
              </>
            ) : targetTerminated ? (
              <span>تأكيد إنهاء الاشتراك</span>
            ) : (
              <span>تأكيد إعادة التفعيل</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
