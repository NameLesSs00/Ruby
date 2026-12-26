import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Edit2, X } from 'lucide-react';
import {
  coachDuesApi,
  coachDueKeys,
  type CoachDue,
} from '../../modules/coachDues';
import { coachesApi } from '../../modules/coaches';
import {
  AsyncSearchableSelect,
  type SelectOption,
} from '../ui/AsyncSearchableSelect';
import { showToast } from '../../lib/sonner';
import { useModalEscape } from '../../lib/useModalEscape';
import { blockInvalidNumberKeys } from '../../lib/number-input';

interface EditCoachDueModalProps {
  due: CoachDue | null;
  onClose: () => void;
  onSuccess: () => void;
}

/**
 * Formats an ISO date-time string into a value accepted by <input type="datetime-local" />
 * preserving the local date/time portion (YYYY-MM-DDTHH:mm).
 */
function toDateTimeLocalValue(isoValue?: string | null): string {
  if (!isoValue) return '';
  const match = isoValue.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  if (match) return match[1];
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}T${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export const EditCoachDueModal = ({
  due,
  onClose,
  onSuccess,
}: EditCoachDueModalProps) => {
  const isOpen = Boolean(due);
  useModalEscape(onClose, isOpen);

  if (!due) return null;

  return (
    <EditCoachDueForm
      key={due.id}
      due={due}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

interface EditCoachDueFormProps {
  due: CoachDue;
  onClose: () => void;
  onSuccess: () => void;
}

const EditCoachDueForm = ({ due, onClose, onSuccess }: EditCoachDueFormProps) => {
  const queryClient = useQueryClient();

  const [selectedCoach, setSelectedCoach] = useState<SelectOption | null>({
    id: due.coachId,
    label: due.coachName || `مدرب #${due.coachId}`,
    tag: 'مدرب',
  });
  const [amount, setAmount] = useState(due.amount.toString());
  const [description, setDescription] = useState(due.description || '');
  const [createdAtLocal, setCreatedAtLocal] = useState(toDateTimeLocalValue(due.createdAt));

  const mutation = useMutation({
    mutationFn: (payload: { coachId: number; amount: number; description: string; createdAt: string }) =>
      coachDuesApi.update(due.id, payload),
    meta: { invalidate: coachDueKeys.all },
    onSuccess: async () => {
      showToast.success('تم تحديث مستحق المدرب بنجاح');
      await queryClient.invalidateQueries({ queryKey: coachDueKeys.all });
      onSuccess();
    },
    onError: (err: unknown) => {
      showToast.apiError(err, 'فشل في تحديث مستحق المدرب');
    },
  });

  const loadCoaches = async (query: string): Promise<SelectOption[]> => {
    const res = await coachesApi.getAll({
      search: query.trim() || undefined,
      page: 1,
      pageSize: 20,
    });
    return (res.items || []).map((c) => ({
      id: c.id,
      label: c.fullName,
      subLabel: `هاتف: ${c.phoneNumber}`,
      tag: 'مدرب',
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCoach) {
      showToast.warning('يرجى اختيار المدرب أولاً');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast.warning('يرجى إدخال مبلغ صحيح أكبر من الصفر');
      return;
    }

    if (!createdAtLocal) {
      showToast.warning('يرجى تحديد تاريخ ووقت إنشاء المستحق');
      return;
    }

    // Send ISO-compatible datetime string preserving seconds
    const createdAtIso = createdAtLocal.length === 16 ? `${createdAtLocal}:00` : createdAtLocal;

    mutation.mutate({
      coachId: selectedCoach.id,
      amount: amountNum,
      description: description.trim() || 'مستحق تدريب',
      createdAt: createdAtIso,
    });
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card" style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '8px',
                backgroundColor: '#eff6ff',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Edit2 size={18} />
            </div>
            <div>
              <h3 className="modal-title">تعديل مستحق المدرب #{due.id}</h3>
              <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
                تعديل بيانات المستحق وتاريخ ووقت إنشاء السجل
              </p>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="إغلاق">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Coach Selector */}
            <div className="form-group">
              <label className="form-label required">المدرب المستحق</label>
              <AsyncSearchableSelect
                selectedItem={selectedCoach}
                onChange={setSelectedCoach}
                loadOptions={loadCoaches}
                placeholder="ابحث باسم المدرب أو الهاتف..."
                disabled={mutation.isPending}
              />
            </div>

            {/* Amount */}
            <div className="form-group">
              <label className="form-label required">المبلغ المستحق (ج.م)</label>
              <input
                type="number"
                step="any"
                min="0.01"
                className="form-input"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onKeyDown={blockInvalidNumberKeys}
                required
                disabled={mutation.isPending}
              />
              {due.paidAmount > 0 && (
                <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem', display: 'block' }}>
                  المبلغ المسدد حالياً: {due.paidAmount.toLocaleString('ar-EG')} ج.م
                </span>
              )}
            </div>

            {/* CreatedAt Date & Time */}
            <div className="form-group">
              <label className="form-label required">تاريخ ووقت إنشاء السجل</label>
              <input
                type="datetime-local"
                className="form-input"
                value={createdAtLocal}
                onChange={(e) => setCreatedAtLocal(e.target.value)}
                dir="ltr"
                style={{ textAlign: 'start' }}
                required
                disabled={mutation.isPending}
              />
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label">البيان وسبب الاستحقاق</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="بيان المستحق..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={mutation.isPending}
              />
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
              type="submit"
              className="btn-primary"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <>
                  <div className="spinner" />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <span>حفظ التعديلات</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
