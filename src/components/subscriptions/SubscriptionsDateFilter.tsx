import { Calendar } from 'lucide-react';

export type DateFilterMode = 'range' | 'singleDay';

interface SubscriptionsDateFilterProps {
  dateMode: DateFilterMode;
  specificDate: string;
  fromDate: string;
  toDate: string;
  disabled: boolean;
  hasActiveFilters: boolean;
  onDateModeChange: (mode: DateFilterMode) => void;
  onSpecificDateChange: (val: string) => void;
  onFromDateChange: (val: string) => void;
  onToDateChange: (val: string) => void;
  onReset: () => void;
}

export const SubscriptionsDateFilter = ({
  dateMode,
  specificDate,
  fromDate,
  toDate,
  disabled,
  hasActiveFilters,
  onDateModeChange,
  onSpecificDateChange,
  onFromDateChange,
  onToDateChange,
  onReset,
}: SubscriptionsDateFilterProps) => {
  const modeBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '0.3rem 0.7rem',
    borderRadius: '4px',
    border: 'none',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
    backgroundColor: active ? '#ffffff' : 'transparent',
    color: active ? '#0d1527' : '#64748b',
    boxShadow: active ? 'var(--shadow-sm)' : 'none',
  });

  return (
    <div
      style={{
        display: 'flex',
        gap: '0.75rem',
        flexWrap: 'wrap',
        alignItems: 'center',
        paddingTop: '0.5rem',
        borderTop: '1px solid #f1f5f9',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          color: '#475569',
          fontSize: '0.82rem',
          fontWeight: 700,
        }}
      >
        <Calendar size={15} color="#0284c7" />
        <span>الفلترة بالتاريخ:</span>
      </div>

      <div
        style={{
          display: 'inline-flex',
          backgroundColor: '#f1f5f9',
          padding: '0.2rem',
          borderRadius: 'var(--radius-sm)',
          gap: '0.2rem',
        }}
      >
        <button
          type="button"
          onClick={() => onDateModeChange('range')}
          style={modeBtnStyle(dateMode === 'range')}
        >
          فترة زمنية
        </button>
        <button
          type="button"
          onClick={() => onDateModeChange('singleDay')}
          style={modeBtnStyle(dateMode === 'singleDay')}
        >
          يوم محدد
        </button>
      </div>

      {dateMode === 'singleDay' ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>التاريخ:</label>
          <input
            type="date"
            className="form-input"
            value={specificDate}
            onChange={(e) => onSpecificDateChange(e.target.value)}
            disabled={disabled}
            style={{ width: 165, padding: '0.42rem 0.6rem', fontSize: '0.84rem' }}
          />
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>من تاريخ:</label>
            <input
              type="date"
              className="form-input"
              value={fromDate}
              onChange={(e) => onFromDateChange(e.target.value)}
              disabled={disabled}
              style={{ width: 160, padding: '0.42rem 0.6rem', fontSize: '0.84rem' }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
              إلى تاريخ (اختياري):
            </label>
            <input
              type="date"
              className="form-input"
              value={toDate}
              onChange={(e) => onToDateChange(e.target.value)}
              disabled={disabled}
              style={{ width: 160, padding: '0.42rem 0.6rem', fontSize: '0.84rem' }}
            />
          </div>
        </>
      )}

      {hasActiveFilters && (
        <button
          type="button"
          className="btn-secondary"
          onClick={onReset}
          style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem', marginInlineStart: 'auto' }}
        >
          إعادة تعيين
        </button>
      )}
    </div>
  );
};
