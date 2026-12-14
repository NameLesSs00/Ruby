import type { Dispatch, SetStateAction } from 'react';
import { Layers } from 'lucide-react';
import { addWeeksToDate, type SubscriptionType } from '../../modules/subscriptions';
import { showToast } from '../../lib/sonner';

interface SubscriptionPlanSectionProps {
  subscriptionType: SubscriptionType;
  setSubscriptionType: Dispatch<SetStateAction<SubscriptionType>>;
  totalSessions: number | '';
  setTotalSessions: Dispatch<SetStateAction<number | ''>>;
  startDate: string;
  setStartDate: Dispatch<SetStateAction<string>>;
  endDate: string;
  setEndDate: Dispatch<SetStateAction<string>>;
  isSaving: boolean;
}

export const SubscriptionPlanSection = ({
  subscriptionType,
  setSubscriptionType,
  totalSessions,
  setTotalSessions,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  isSaving,
}: SubscriptionPlanSectionProps) => {
  const durationOptions = Array.from({ length: 52 }, (_, index) => index + 1);
  const startTime = startDate ? Date.parse(`${startDate}T00:00:00.000Z`) : NaN;
  const endTime = endDate ? Date.parse(`${endDate}T00:00:00.000Z`) : NaN;
  const durationInDays = (endTime - startTime) / (24 * 60 * 60 * 1000);
  const durationInWeeks =
    Number.isInteger(durationInDays / 7) && durationInDays >= 7
      ? durationInDays / 7
      : '';

  const handleDurationChange = (weeksValue: string) => {
    const weeks = Number(weeksValue);
    if (!weeksValue || !Number.isInteger(weeks) || weeks < 1) return;
    if (!startDate) {
      showToast.warning('يرجى تحديد تاريخ البدء أولاً');
      return;
    }

    setEndDate(addWeeksToDate(startDate, weeks));
  };

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: 'var(--radius-md)',
        padding: '1rem',
        border: '1px solid #e2e8f0',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          marginBottom: '0.85rem',
          color: '#0d1527',
          fontWeight: 800,
          fontSize: '0.95rem',
        }}
      >
        <Layers size={18} color="#ff6b22" />
        <span>خطة الاشتراك وعدد الحصص</span>
      </div>

      {/* Subscription Type Selector */}
      <div className="form-group">
        <label className="form-label">
          نوع نظام الاشتراك <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '0.4rem',
            backgroundColor: '#f1f5f9',
            padding: '0.3rem',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          {[
            { type: 'Sessions', label: 'بالحصص' },
            { type: 'Duration', label: 'بالمدة الزمنية' },
            { type: 'PrivateTraining', label: 'تدريب خاص (Private)' },
          ].map((p) => {
            const isSelected = subscriptionType === p.type;
            return (
              <button
                key={p.type}
                type="button"
                onClick={() => setSubscriptionType(p.type as SubscriptionType)}
                style={{
                  padding: '0.45rem 0.6rem',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: isSelected ? '#ffffff' : 'transparent',
                  color: isSelected ? '#0d1527' : '#64748b',
                  boxShadow: isSelected ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sessions Count & Quick Steppers */}
      <div className="form-group" style={{ marginTop: '0.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
          <label className="form-label" htmlFor="sub-sessions" style={{ margin: 0 }}>
            إجمالي الحصص (اختياري)
          </label>
          <div style={{ display: 'flex', gap: '0.3rem' }}>
            {[4, 8, 12, 16].map((cnt) => {
              const isSelected = totalSessions === cnt;
              return (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setTotalSessions(cnt)}
                  style={{
                    border: isSelected ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? '#eff6ff' : '#ffffff',
                    color: isSelected ? '#0284c7' : '#64748b',
                    fontSize: '0.75rem',
                    fontWeight: isSelected ? 800 : 600,
                    borderRadius: '4px',
                    padding: '0.15rem 0.5rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: isSelected ? '0 1px 2px rgba(2, 132, 199, 0.15)' : 'none',
                  }}
                >
                  {cnt} حصص
                </button>
              );
            })}
          </div>
        </div>
        <input
          id="sub-sessions"
          type="number"
          min="1"
          className="form-input"
          value={totalSessions}
          placeholder="اتركه فارغاً لعدد غير محدد"
          onChange={(e) => setTotalSessions(e.target.value === '' ? '' : Math.max(1, Number(e.target.value)))}
          disabled={isSaving}
        />
        <span style={{ display: 'block', marginTop: '0.25rem', color: '#64748b', fontSize: '0.72rem' }}>
          اترك الحقل فارغاً لإرسال عدد الحصص كقيمة null.
        </span>
      </div>

      {/* Dates Range with Presets */}
      <div style={{ marginTop: '0.75rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(130px, 1fr) minmax(150px, 1fr)', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <label className="form-label" htmlFor="sub-duration-weeks" style={{ margin: 0 }}>
            مدة الاشتراك (بالأسابيع)
          </label>
          <select
            id="sub-duration-weeks"
            className="form-input"
            value={durationInWeeks}
            onChange={(e) => handleDurationChange(e.target.value)}
            disabled={isSaving}
          >
            <option value="">مدة مخصصة</option>
            {durationOptions.map((weeks) => (
              <option key={weeks} value={weeks}>
                {weeks === 1
                  ? 'أسبوع واحد'
                  : weeks === 2
                    ? 'أسبوعان'
                    : weeks >= 3 && weeks <= 10
                      ? `${weeks} أسابيع`
                      : `${weeks} أسبوعًا`}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" htmlFor="sub-start" style={{ fontSize: '0.8rem' }}>
              تاريخ البدء <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              id="sub-start"
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => {
                const newStart = e.target.value;
                const selectedWeeks = durationInWeeks;
                setStartDate(newStart);
                if (selectedWeeks && newStart) {
                  setEndDate(addWeeksToDate(newStart, selectedWeeks));
                }
              }}
              required
              disabled={isSaving}
            />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="sub-end" style={{ fontSize: '0.8rem' }}>
                تاريخ الانتهاء (اختياري)
              </label>
              <button
                type="button"
                onClick={() => setEndDate('')}
                disabled={isSaving || !endDate}
                style={{
                  border: 0,
                  background: 'none',
                  color: endDate ? '#0284c7' : '#94a3b8',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: endDate && !isSaving ? 'pointer' : 'default',
                }}
              >
                مسح التاريخ
              </button>
            </div>
            <input
              id="sub-end"
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={isSaving}
            />
          </div>
        </div>
        <p style={{ margin: '0.45rem 0 0', color: '#64748b', fontSize: '0.75rem' }}>
          اترك تاريخ الانتهاء فارغاً لإرساله كقيمة null. يمكن إدخال تواريخ سابقة عند الحاجة.
        </p>
      </div>
    </div>
  );
};

