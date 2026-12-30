import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Edit2 } from 'lucide-react';
import {
  coachPaymentsApi,
  coachPaymentKeys,
  type CoachPayment,
  type CoachPaymentType,
} from '../../modules/coachDues';
import { coachesApi } from '../../modules/coaches';
import { cashTransactionKeys } from '../../modules/cashTransactions';
import { AsyncSearchableSelect, type SelectOption } from '../ui/AsyncSearchableSelect';
import { showToast } from '../../lib/sonner';
import { useModalEscape } from '../../lib/useModalEscape';

interface EditCoachPaymentModalProps {
  payment: CoachPayment | null;
  onClose: () => void;
  onSuccess: () => void;
}

const toDateTimeLocal = (value: string): string => {
  const match = value.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  return match ? match[1] : '';
};

export const EditCoachPaymentModal = ({
  payment,
  onClose,
  onSuccess,
}: EditCoachPaymentModalProps) => {
  useModalEscape(onClose, Boolean(payment));
  const queryClient = useQueryClient();
  const [coach, setCoach] = useState<SelectOption | null>(null);
  const [paymentType, setPaymentType] = useState<CoachPaymentType>('DuePayment');
  const [coachDueId, setCoachDueId] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [createdAt, setCreatedAt] = useState('');

  useEffect(() => {
    if (!payment) return;
    setPaymentType(payment.paymentType);
    setCoachDueId(payment.coachDueId ? String(payment.coachDueId) : '');
    setAmount(String(payment.amount));
    setNotes(payment.notes || '');
    setCreatedAt(toDateTimeLocal(payment.paymentDate || payment.createdAt));
    setCoach({ id: payment.coachId, label: payment.coachName || `مدرب #${payment.coachId}` });
  }, [payment]);

  const mutation = useMutation({
    mutationFn: ({ id, payload }: {
      id: number;
      payload: Parameters<typeof coachPaymentsApi.update>[1];
    }) => coachPaymentsApi.update(id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: coachPaymentKeys.all }),
        queryClient.invalidateQueries({ queryKey: cashTransactionKeys.all }),
      ]);
      showToast.success('تم تعديل حركة المدرب بنجاح');
      onSuccess();
    },
    onError: (err: unknown) => showToast.apiError(err, 'فشل في تعديل حركة المدرب'),
  });

  if (!payment) return null;

  const loadCoaches = async (query: string): Promise<SelectOption[]> => {
    const res = await coachesApi.getAll({ search: query.trim() || undefined, page: 1, pageSize: 20 });
    return (res.items || []).map((item) => ({
      id: item.id,
      label: item.fullName,
      subLabel: item.phoneNumber ? `هاتف: ${item.phoneNumber}` : undefined,
      tag: 'مدرب',
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const amountNumber = Number(amount);
    if (!coach) return showToast.warning('يرجى اختيار المدرب');
    if (!Number.isFinite(amountNumber) || amountNumber < 0) {
      return showToast.warning('يرجى إدخال مبلغ صحيح لا يقل عن صفر');
    }
    if (!createdAt) return showToast.warning('يرجى تحديد تاريخ الحركة');
    if (paymentType === 'DuePayment' && (!coachDueId || Number(coachDueId) <= 0)) {
      return showToast.warning('يرجى إدخال رقم المستحق المرتبط');
    }

    mutation.mutate({
      id: payment.id,
      payload: {
        coachId: coach.id,
        paymentType,
        coachDueId: paymentType === 'DuePayment' && coachDueId ? Number(coachDueId) : null,
        amount: amountNumber,
        notes: notes.trim() || null,
        createdAt,
      },
    });
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <Edit2 size={18} />
            <h3 className="modal-title">تعديل حركة المدرب #{payment.id}</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="إغلاق"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <AsyncSearchableSelect
                label="المدرب"
                selectedItem={coach}
                onChange={setCoach}
                loadOptions={loadCoaches}
                disabled={mutation.isPending}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="coach-payment-type">نوع الحركة</label>
              <select
                id="coach-payment-type"
                className="form-input"
                value={paymentType}
                onChange={(e) => setPaymentType(e.target.value as CoachPaymentType)}
                disabled={mutation.isPending}
              >
                <option value="DuePayment">سداد مستحق</option>
                <option value="Advance">سلفة نقدية</option>
              </select>
            </div>

            {paymentType === 'DuePayment' && (
              <div className="form-group">
                <label className="form-label" htmlFor="coach-due-id">رقم المستحق المرتبط</label>
                <input
                  id="coach-due-id"
                  type="number"
                  min="1"
                  className="form-input"
                  value={coachDueId}
                  onChange={(e) => setCoachDueId(e.target.value)}
                  disabled={mutation.isPending}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="coach-payment-amount">المبلغ (ج.م)</label>
              <input
                id="coach-payment-amount"
                type="number"
                min="0"
                step="any"
                className="form-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="coach-payment-date">تاريخ الحركة</label>
              <input
                id="coach-payment-date"
                type="datetime-local"
                className="form-input"
                value={createdAt}
                onChange={(e) => setCreatedAt(e.target.value)}
                required
                disabled={mutation.isPending}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="coach-payment-notes">الملاحظات</label>
              <textarea
                id="coach-payment-notes"
                className="form-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={mutation.isPending}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={mutation.isPending}>إلغاء</button>
            <button type="submit" className="btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
