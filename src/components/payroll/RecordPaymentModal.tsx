import React, { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, CreditCard, AlertCircle, CheckCircle2 } from 'lucide-react';
import { payrollPaymentsApi, payrollKeys } from '../../modules/payrolls';
import { cashTransactionKeys } from '../../modules/cashTransactions';
import { generateIdempotencyKey } from '../../modules/duePayments';
import type { PayrollRecord } from '../../modules/payrolls';
import type { Employee } from '../../modules/employees';
import { showToast } from '../../lib/sonner';
import { useModalEscape } from '../../lib/useModalEscape';
import { blockInvalidNumberKeys } from '../../lib/number-input';

interface RecordPaymentModalProps {
  isOpen: boolean;
  payroll: PayrollRecord | null;
  employees: Employee[];
  onClose: () => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  payroll,
  employees,
  onClose,
}) => {
  useModalEscape(onClose, isOpen);
  const queryClient = useQueryClient();
  const [amountPaid, setAmountPaid] = useState<number | ''>('');
  const [paymentDate, setPaymentDate] = useState('');
  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  const getDefaultPaymentDate = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  useEffect(() => {
    if (payroll) {
      setAmountPaid(payroll.remainingAmount > 0 ? payroll.remainingAmount : 0);
    }
    if (isOpen) {
      setPaymentDate(getDefaultPaymentDate());
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
  }, [payroll, isOpen]);

  const mutation = useMutation({
    mutationFn: ({ amount, requestKey, date }: { amount: number; requestKey: string; date: string }) => {
      if (!payroll) throw new Error('No payroll selected');
      return payrollPaymentsApi.recordPayment({
        payrollId: payroll.id,
        amountPaid: amount,
        idempotencyKey: requestKey,
        paymentDate: date,
      });
    },
    meta: {
      invalidate: [payrollKeys.all, payrollKeys.payments(), cashTransactionKeys.all],
    },
    onSuccess: async () => {
      const promises = [
        queryClient.invalidateQueries({ queryKey: payrollKeys.all }),
        queryClient.invalidateQueries({ queryKey: payrollKeys.payments() }),
        queryClient.invalidateQueries({ queryKey: cashTransactionKeys.all }),
      ];
      if (payroll) {
        promises.push(queryClient.invalidateQueries({ queryKey: payrollKeys.paymentsByPayroll(payroll.id) }));
      }
      await Promise.all(promises);
      showToast.success('تم تسجيل صرف الراتب بنجاح');
      onClose();
    },
    onError: (err: unknown) => {
      showToast.apiError(err, 'تعذر تسجيل صرف الدفعة');
    },
  });

  if (!isOpen || !payroll) return null;

  const empName = employees.find((e) => e.id === payroll.employeeId)?.fullName || `#${payroll.employeeId}`;
  const monthStr = payroll.payrollMonth.slice(0, 7);
  const numAmount = Number(amountPaid) || 0;
  const isValidAmount = numAmount >= 0 && numAmount <= payroll.remainingAmount && Boolean(paymentDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidAmount) return;
    mutation.mutate({ amount: numAmount, requestKey: idempotencyKeyRef.current, date: paymentDate });
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: 38, height: 38, borderRadius: '8px', backgroundColor: '#0D152715',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D1527'
            }}>
              <CreditCard size={20} />
            </div>
            <div>
              <h3 className="modal-title" style={{ margin: 0, fontSize: '1.1rem' }}>صرف دفعة راتب</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B' }}>
                الموظف: <strong>{empName}</strong> • شهر: <strong>{monthStr}</strong>
              </p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Financial Overview Cards */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem',
              backgroundColor: '#F8FAFC', padding: '0.75rem', borderRadius: '8px', border: '1px solid #E2E8F0',
              textAlign: 'center'
            }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748B', display: 'block' }}>صافي الراتب</span>
                <strong style={{ fontSize: '0.95rem', color: '#0D1527' }}>{payroll.netSalary.toLocaleString()} ج.م</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748B', display: 'block' }}>المدفوع سابقاً</span>
                <strong style={{ fontSize: '0.95rem', color: '#10B981' }}>{payroll.paidAmount.toLocaleString()} ج.م</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748B', display: 'block' }}>المتبقي للصرف</span>
                <strong style={{ fontSize: '0.95rem', color: '#EF4444' }}>{payroll.remainingAmount.toLocaleString()} ج.م</strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>المبلغ المراد صرفه (ج.م) <span style={{ color: '#ef4444' }}>*</span></span>
                {payroll.remainingAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountPaid(payroll.remainingAmount)}
                    style={{
                      fontSize: '0.78rem', color: '#0D1527', background: 'none',
                      border: 'none', cursor: 'pointer', textDecoration: 'underline', fontWeight: 600
                    }}
                  >
                    صرف المتبقي بالكامل
                  </button>
                )}
              </label>
              <input
                type="number"
                step="any"
                min="0"
                max={payroll.remainingAmount}
                className="form-input"
                value={amountPaid}
                onChange={(e) => {
                  setAmountPaid(e.target.value === '' ? '' : Number(e.target.value));
                  idempotencyKeyRef.current = generateIdempotencyKey();
                }}
                onKeyDown={blockInvalidNumberKeys}
                placeholder="0.00"
                required
                autoFocus
                disabled={mutation.isPending}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>تاريخ صرف الراتب <span style={{ color: '#ef4444' }}>*</span></span>
              </label>
              <input
                type="datetime-local"
                className="form-input"
                value={paymentDate}
                onChange={(e) => {
                  setPaymentDate(e.target.value);
                  idempotencyKeyRef.current = generateIdempotencyKey();
                }}
                dir="ltr"
                required
                disabled={mutation.isPending}
              />
            </div>

            {payroll.remainingAmount <= 0 ? (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.75rem', backgroundColor: '#ECFDF5', borderRadius: '6px', color: '#065F46', fontSize: '0.85rem'
              }}>
                <CheckCircle2 size={18} />
                <span>تم صرف هذا الراتب بالكامل ولا يوجد مبالغ متبقية.</span>
              </div>
            ) : !isValidAmount && amountPaid !== '' ? (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.75rem', backgroundColor: '#FEF2F2', borderRadius: '6px', color: '#991B1B', fontSize: '0.85rem'
              }}>
                <AlertCircle size={18} />
                <span>المبلغ يجب أن يكون أكبر من 0 وأقل من أو يساوي {payroll.remainingAmount} ج.م</span>
              </div>
            ) : null}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose} disabled={mutation.isPending}>
              إلغاء
            </button>
            <button
              type="submit"
              className="btn-add"
              disabled={mutation.isPending || !isValidAmount || payroll.remainingAmount <= 0}
              style={{ minWidth: '120px' }}
            >
              {mutation.isPending ? <><div className="spinner" /><span>جاري الصرف...</span></> : <span>تأكيد الصرف</span>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
