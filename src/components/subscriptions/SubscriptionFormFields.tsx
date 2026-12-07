import type { Dispatch, SetStateAction } from 'react';
import { User } from 'lucide-react';
import type {
  Subscription,
  ClientType,
  SubscriptionType,
  CoachCommissionType,
} from '../../modules/subscriptions';
import type { PaymentMethod, PaymentMethodItem } from '../../modules/duePayments';
import {
  AsyncSearchableSelect,
  type SelectOption,
} from '../ui/AsyncSearchableSelect';
import { clientsApi } from '../../modules/clients';
import { coachesApi } from '../../modules/coaches';
import { blockInvalidNumberKeys } from '../../lib/number-input';
import { SubscriptionPlanSection } from './SubscriptionPlanSection';
import { SubscriptionFinancialsSection } from './SubscriptionFinancialsSection';

interface Props {
  editingSubscription: Subscription | null;
  selectedClient: SelectOption | null;
  setSelectedClient: Dispatch<SetStateAction<SelectOption | null>>;
  clientType: ClientType;
  setClientType: Dispatch<SetStateAction<ClientType>>;
  selectedCoach: SelectOption | null;
  setSelectedCoach: Dispatch<SetStateAction<SelectOption | null>>;
  commissionType: CoachCommissionType;
  setCommissionType: Dispatch<SetStateAction<CoachCommissionType>>;
  commissionValue: number | '';
  setCommissionValue: Dispatch<SetStateAction<number | ''>>;
  subscriptionType: SubscriptionType;
  setSubscriptionType: Dispatch<SetStateAction<SubscriptionType>>;
  startDate: string;
  setStartDate: Dispatch<SetStateAction<string>>;
  endDate: string;
  setEndDate: Dispatch<SetStateAction<string>>;
  totalSessions: number;
  setTotalSessions: Dispatch<SetStateAction<number>>;
  amount: number | '';
  setAmount: Dispatch<SetStateAction<number | ''>>;
  discountAmount: number | '';
  setDiscountAmount: Dispatch<SetStateAction<number | ''>>;
  paidAmount: number | '';
  setPaidAmount: Dispatch<SetStateAction<number | ''>>;
  selectedMethod: PaymentMethod;
  setSelectedMethod: Dispatch<SetStateAction<PaymentMethod>>;
  isSplit: boolean;
  setIsSplit: Dispatch<SetStateAction<boolean>>;
  splitRows: PaymentMethodItem[];
  setSplitRows: Dispatch<SetStateAction<PaymentMethodItem[]>>;
  notes: string;
  setNotes: Dispatch<SetStateAction<string>>;
  isSaving: boolean;
}

export const SubscriptionFormFields = ({
  editingSubscription,
  selectedClient,
  setSelectedClient,
  clientType,
  setClientType,
  selectedCoach,
  setSelectedCoach,
  commissionType,
  setCommissionType,
  commissionValue,
  setCommissionValue,
  subscriptionType,
  setSubscriptionType,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  totalSessions,
  setTotalSessions,
  amount,
  setAmount,
  discountAmount,
  setDiscountAmount,
  paidAmount,
  setPaidAmount,
  selectedMethod,
  setSelectedMethod,
  isSplit,
  setIsSplit,
  splitRows,
  setSplitRows,
  notes,
  setNotes,
  isSaving,
}: Props) => {
  const loadClients = async (query: string): Promise<SelectOption[]> => {
    const res = await clientsApi.getAll({
      search: query.trim() || undefined,
      page: 1,
      pageSize: 20,
    });
    return (res.items || []).map((c) => ({
      id: c.id,
      label: c.fullName,
      subLabel: c.phoneNumber ? `هاتف: ${c.phoneNumber}` : undefined,
      tag: c.barcode ? `باركود: ${c.barcode}` : undefined,
    }));
  };

  const loadCoaches = async (query: string): Promise<SelectOption[]> => {
    const res = await coachesApi.getAll({
      search: query.trim() || undefined,
      page: 1,
      pageSize: 20,
    });
    return (res.items || []).map((coach) => ({
      id: coach.id,
      label: coach.fullName,
      subLabel: `هاتف: ${coach.phoneNumber}`,
    }));
  };
  const netSubscriptionAmount = Math.max(
    0,
    (Number(amount) || 0) - (Number(discountAmount) || 0)
  );
  const commissionAmount = Number(commissionValue) || 0;
  const estimatedCommission =
    commissionType === 'Percentage'
      ? (netSubscriptionAmount * commissionAmount) / 100
      : commissionAmount;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* ── Section 1: Client & Coach Information ── */}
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
          <User size={18} color="#ff6b22" />
          <span>بيانات العميل والكادر التدريبي</span>
        </div>

        {!editingSubscription ? (
          <AsyncSearchableSelect
            label="اختيار العميل"
            placeholder="ابحث باسم العميل، الهاتف، أو كود الباركود..."
            selectedItem={selectedClient}
            onChange={(opt) => setSelectedClient(opt)}
            loadOptions={loadClients}
            required
            disabled={isSaving}
            helperText="يمكنك البحث في قاعدة بيانات جميع العملاء فور كتابة الاسم أو الرقم"
          />
        ) : (
          <div
            style={{
              padding: '0.75rem',
              backgroundColor: '#f8fafc',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid #e2e8f0',
              marginBottom: '0.75rem',
            }}
          >
            <span style={{ color: '#64748b', fontSize: '0.85rem' }}>العميل المشترك: </span>
            <strong style={{ color: '#0d1527', fontSize: '0.95rem' }}>
              {editingSubscription.clientName}
            </strong>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="sub-client-type">
              نوع العميل <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <select
              id="sub-client-type"
              className="select-filter"
              style={{ width: '100%' }}
              value={clientType}
              onChange={(e) => setClientType(e.target.value as ClientType)}
              disabled={isSaving}
            >
              <option value="Academy">أكاديمية (Academy)</option>
              <option value="External">خارجي (External)</option>
            </select>
          </div>

          <AsyncSearchableSelect
            label={clientType === 'External' ? 'مدرب العمولة' : 'مدرب العمولة (اختياري)'}
            placeholder="ابحث باسم المدرب..."
            selectedItem={selectedCoach}
            onChange={(opt) => setSelectedCoach(opt)}
            loadOptions={loadCoaches}
            required={clientType === 'External'}
            disabled={isSaving || Boolean(editingSubscription)}
          />
        </div>

        {editingSubscription ? (
          <div
            role="note"
            style={{
              marginTop: '0.75rem',
              padding: '0.65rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              color: '#92400e',
              fontSize: '0.8rem',
            }}
          >
            تعديل إعداد العمولة غير متاح لهذا الاشتراك؛ واجهة API الحالية تقبل نوع العمولة وقيمتها عند إنشاء الاشتراك فقط.
          </div>
        ) : selectedCoach ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              marginTop: '0.75rem',
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="sub-commission-type">
                طريقة احتساب عمولة المدرب
              </label>
              <select
                id="sub-commission-type"
                className="select-filter"
                style={{ width: '100%' }}
                value={commissionType}
                onChange={(e) => setCommissionType(e.target.value as CoachCommissionType)}
                disabled={isSaving}
              >
                <option value="Percentage">نسبة مئوية</option>
                <option value="Value">مبلغ ثابت</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sub-commission-value">
                {commissionType === 'Percentage' ? 'نسبة العمولة (%)' : 'قيمة العمولة (ج.م)'}
              </label>
              <input
                id="sub-commission-value"
                type="number"
                min="0.01"
                step="any"
                className="form-input"
                placeholder="0"
                value={commissionValue}
                onKeyDown={blockInvalidNumberKeys}
                onChange={(e) =>
                  setCommissionValue(e.target.value === '' ? '' : Number(e.target.value))
                }
                required
                disabled={isSaving}
              />
            </div>

            {commissionValue !== '' && commissionValue > 0 && (
              <div
                style={{
                  gridColumn: '1 / -1',
                  color: '#475569',
                  fontSize: '0.8rem',
                }}
              >
                العمولة التقديرية: {estimatedCommission.toLocaleString('ar-EG', {
                  maximumFractionDigits: 2,
                })} ج.م
                {commissionType === 'Percentage' && ' من صافي الاشتراك بعد الخصم'}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* ── Section 2: Subscription Plan & Dates ── */}
      <SubscriptionPlanSection
        subscriptionType={subscriptionType}
        setSubscriptionType={setSubscriptionType}
        totalSessions={totalSessions}
        setTotalSessions={setTotalSessions}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        isSaving={isSaving}
      />

      {/* ── Section 3: Financials & Payments ── */}
      <SubscriptionFinancialsSection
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
        isSaving={isSaving}
        isEditing={Boolean(editingSubscription)}
      />

      {/* ── Section 4: Optional Notes ── */}
      <div className="form-group" style={{ margin: 0 }}>
        <label className="form-label" htmlFor="sub-notes">
          ملاحظات إضافية على الاشتراك (اختياري)
        </label>
        <textarea
          id="sub-notes"
          className="form-input"
          rows={2}
          placeholder="أي تفاصيل خاصة أو شروط متفق عليها..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={isSaving}
          style={{ resize: 'vertical' }}
        />
      </div>
    </div>
  );
};
