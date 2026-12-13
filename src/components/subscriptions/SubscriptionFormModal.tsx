import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Ticket } from 'lucide-react';
import {
  subscriptionsApi,
  subscriptionKeys,
  subscriptionDuePaymentKeys,
  addWeeksToDate,
  type Subscription,
  type ClientType,
  type SubscriptionType,
  type CoachCommissionType,
  type CreateSubscriptionPayload,
  type UpdateSubscriptionPayload,
} from '../../modules/subscriptions';
import { coachDueKeys } from '../../modules/coachDues';
import { cashTransactionKeys } from '../../modules/cashTransactions';
import { showToast } from '../../lib/sonner';
import { SubscriptionFormFields } from './SubscriptionFormFields';
import type { SelectOption } from '../ui/AsyncSearchableSelect';
import { useModalEscape } from '../../lib/useModalEscape';
import type { PaymentMethod, PaymentMethodItem } from '../../modules/duePayments';

interface SubscriptionFormModalProps {
  isOpen: boolean;
  editingSubscription: Subscription | null;
  onClose: () => void;
  onSuccess: () => void;
}

function getTodayString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getOneWeekLaterString(): string {
  return addWeeksToDate(getTodayString(), 1);
}

export const SubscriptionFormModal = ({
  isOpen,
  editingSubscription,
  onClose,
  onSuccess,
}: SubscriptionFormModalProps) => {
  useModalEscape(onClose, isOpen);

  const queryClient = useQueryClient();
  const [selectedClient, setSelectedClient] = useState<SelectOption | null>(null);
  const [clientType, setClientType] = useState<ClientType>('Academy');
  const [selectedCoach, setSelectedCoach] = useState<SelectOption | null>(null);
  const [commissionType, setCommissionType] = useState<CoachCommissionType>('Percentage');
  const [commissionValue, setCommissionValue] = useState<number | ''>('');
  const [subscriptionType, setSubscriptionType] = useState<SubscriptionType>('Sessions');
  const [startDate, setStartDate] = useState(getTodayString());
  const [endDate, setEndDate] = useState(getOneWeekLaterString());
  const [totalSessions, setTotalSessions] = useState<number>(8);
  const [amount, setAmount] = useState<number | ''>('');
  const [discountAmount, setDiscountAmount] = useState<number | ''>(0);
  const [paidAmount, setPaidAmount] = useState<number | ''>(0);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('Cash');
  const [isSplit, setIsSplit] = useState(false);
  const [splitRows, setSplitRows] = useState<PaymentMethodItem[]>([
    { paymentMethod: 'Cash', amount: 0 },
    { paymentMethod: 'InstaPay', amount: 0 },
  ]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (editingSubscription) {
      setSelectedClient({
        id: editingSubscription.clientId,
        label: editingSubscription.clientName,
      });
      setClientType(editingSubscription.clientType);
      if (editingSubscription.commissionCoachId) {
        setSelectedCoach({
          id: editingSubscription.commissionCoachId,
          label: editingSubscription.commissionCoachName || `مدرب #${editingSubscription.commissionCoachId}`,
        });
      } else {
        setSelectedCoach(null);
      }
      setCommissionType('Percentage');
      setCommissionValue('');
      setSubscriptionType(editingSubscription.subscriptionType);
      setStartDate(editingSubscription.startDate ? editingSubscription.startDate.slice(0, 10) : getTodayString());
      setEndDate(editingSubscription.endDate ? editingSubscription.endDate.slice(0, 10) : getOneWeekLaterString());
      setTotalSessions(editingSubscription.totalSessions || 0);
      setAmount(editingSubscription.amount);
      setDiscountAmount(editingSubscription.discountAmount);
      setPaidAmount(editingSubscription.paidAmount);
      setSelectedMethod('Cash');
      setIsSplit(false);
      setNotes(editingSubscription.notes || '');
    } else {
      setSelectedClient(null);
      setClientType('Academy');
      setSelectedCoach(null);
      setCommissionType('Percentage');
      setCommissionValue('');
      setSubscriptionType('Sessions');
      setStartDate(getTodayString());
      setEndDate(getOneWeekLaterString());
      setTotalSessions(8);
      setAmount('');
      setDiscountAmount(0);
      setPaidAmount(0);
      setSelectedMethod('Cash');
      setIsSplit(false);
      setSplitRows([
        { paymentMethod: 'Cash', amount: 0 },
        { paymentMethod: 'InstaPay', amount: 0 },
      ]);
      setNotes('');
    }
  }, [editingSubscription, isOpen]);

  const createMutation = useMutation({
    mutationFn: (p: CreateSubscriptionPayload) => subscriptionsApi.create(p),
    meta: { invalidate: [subscriptionKeys.all, subscriptionDuePaymentKeys.all, cashTransactionKeys.all] },
    onSuccess: async () => {
      showToast.success('تم إنشاء الاشتراك بنجاح');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: subscriptionKeys.all }),
        queryClient.invalidateQueries({ queryKey: subscriptionDuePaymentKeys.all }),
        queryClient.invalidateQueries({ queryKey: coachDueKeys.all }),
        queryClient.invalidateQueries({ queryKey: cashTransactionKeys.all }),
      ]);
      onSuccess();
    },
    onError: (err: unknown) =>
      showToast.apiError(err, 'فشل في إنشاء الاشتراك'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSubscriptionPayload }) =>
      subscriptionsApi.update(id, payload),
    meta: { invalidate: [subscriptionKeys.all, subscriptionDuePaymentKeys.all, cashTransactionKeys.all] },
    onSuccess: async () => {
      showToast.success('تم تحديث بيانات الاشتراك بنجاح');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: subscriptionKeys.all }),
        queryClient.invalidateQueries({ queryKey: subscriptionDuePaymentKeys.all }),
        queryClient.invalidateQueries({ queryKey: cashTransactionKeys.all }),
      ]);
      onSuccess();
    },
    onError: (err: unknown) =>
      showToast.apiError(err, 'فشل في تحديث الاشتراك'),
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const numAmount = Number(amount) || 0;
  const numDiscount = Number(discountAmount) || 0;
  const numPaid = Number(paidAmount) || 0;

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!editingSubscription && !selectedClient) {
      showToast.warning('يرجى اختيار العميل أولاً');
      return;
    }

    if (clientType === 'External' && !selectedCoach) {
      showToast.warning('يرجى اختيار مدرب العمولة للعميل الخارجي');
      return;
    }

    if (!editingSubscription && selectedCoach && (commissionValue === '' || commissionValue <= 0)) {
      showToast.warning('يرجى إدخال قيمة عمولة أكبر من الصفر');
      return;
    }

    const startTime = Date.parse(`${startDate}T00:00:00.000Z`);
    const endTime = Date.parse(`${endDate}T00:00:00.000Z`);
    if (!startDate || !endDate || !Number.isFinite(startTime) || !Number.isFinite(endTime)) {
      showToast.warning('يرجى إدخال تاريخي بدء وانتهاء صحيحين');
      return;
    }

    if (endTime < startTime) {
      showToast.warning('تاريخ انتهاء الاشتراك لا يمكن أن يسبق تاريخ البدء');
      return;
    }

    if (numAmount <= 0) {
      showToast.warning('يرجى إدخال مبلغ اشتراك صحيح');
      return;
    }

    const finalAmount = Math.max(0, numAmount - numDiscount);
    if (numPaid > finalAmount) {
      showToast.warning('المبلغ المدفوع لا يمكن أن يتجاوز صافي قيمة الاشتراك');
      return;
    }

    let finalPayments: PaymentMethodItem[] = [];
    if (!editingSubscription && numPaid > 0) {
      if (isSplit) {
        finalPayments = splitRows
          .map((r) => ({ paymentMethod: r.paymentMethod, amount: parseFloat(r.amount.toString()) || 0 }))
          .filter((r) => r.amount > 0);
        const splitTotal = finalPayments.reduce((s, r) => s + r.amount, 0);
        if (splitTotal !== numPaid) {
          showToast.warning(`إجمالي مبالغ طرق الدفع (${splitTotal} ج.م) يجب أن يساوي المبلغ المدفوع مقدماً (${numPaid} ج.م)`);
          return;
        }
      } else {
        finalPayments = [{ paymentMethod: selectedMethod, amount: numPaid }];
      }
    }

    const payload = {
      clientType,
      subscriptionType,
      commissionCoachId: selectedCoach ? selectedCoach.id : null,
      startDate,
      endDate,
      totalSessions: Number(totalSessions),
      amount: numAmount,
      discountAmount: numDiscount,
      paidAmount: numPaid,
      notes: notes.trim() || null,
    };

    if (editingSubscription) {
      updateMutation.mutate({ id: editingSubscription.id, payload });
    } else {
      createMutation.mutate({
        ...payload,
        clientId: selectedClient!.id,
        payments: finalPayments,
        ...(selectedCoach
          ? { commissionType, commissionValue: Number(commissionValue) }
          : {}),
      });
    }
  };

  return (
    <div className="modal-backdrop">
      <div
        className="modal-card"
        style={{ maxWidth: '640px', width: '95%' }}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 107, 34, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ff6b22',
              }}
            >
              <Ticket size={20} />
            </div>
            <div>
              <h3 className="modal-title" style={{ margin: 0, fontSize: '1.15rem' }}>
                {editingSubscription ? 'تعديل بيانات الاشتراك' : 'تسجيل اشتراك جديد'}
              </h3>
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                تحديد العميل، نوع الخطة، الحصص، والمبالغ المالية
              </span>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ maxHeight: '74vh', overflowY: 'auto', padding: '1.1rem' }}>
            <SubscriptionFormFields
              editingSubscription={editingSubscription}
              selectedClient={selectedClient}
              setSelectedClient={setSelectedClient}
              clientType={clientType}
              setClientType={setClientType}
              selectedCoach={selectedCoach}
              setSelectedCoach={setSelectedCoach}
              commissionType={commissionType}
              setCommissionType={setCommissionType}
              commissionValue={commissionValue}
              setCommissionValue={setCommissionValue}
              subscriptionType={subscriptionType}
              setSubscriptionType={setSubscriptionType}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              totalSessions={totalSessions}
              setTotalSessions={setTotalSessions}
              amount={amount}
              setAmount={setAmount}
              discountAmount={discountAmount}
              setDiscountAmount={setDiscountAmount}
              paidAmount={paidAmount}
              setPaidAmount={setPaidAmount}
              selectedMethod={selectedMethod}
              setSelectedMethod={setSelectedMethod}
              isSplit={isSplit}
              setIsSplit={setIsSplit}
              splitRows={splitRows}
              setSplitRows={setSplitRows}
              notes={notes}
              setNotes={setNotes}
              isSaving={isSaving}
            />
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn-add"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <div className="spinner" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <span>{editingSubscription ? 'حفظ التعديلات' : 'تسجيل الاشتراك'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
