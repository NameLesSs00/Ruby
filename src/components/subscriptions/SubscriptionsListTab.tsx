import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QrCode } from 'lucide-react';
import {
  subscriptionsApi,
  subscriptionKeys,
  type Subscription,
  type SubscriptionStatus,
  type PaymentStatus,
} from '../../modules/subscriptions';
import { clientsApi, clientKeys } from '../../modules/clients';
import { SubscriptionsTable } from './SubscriptionsTable';
import { SubscriptionsKpiCards } from './SubscriptionsKpiCards';
import { SubscriptionsDateFilter, type DateFilterMode } from './SubscriptionsDateFilter';
import { PaginationBar } from '../ui/PaginationBar';
import {
  PAYMENT_METHODS,
  paymentMethodLabel,
  type PaymentMethod,
} from '../../modules/duePayments';
import {
  AsyncSearchableSelect,
  type SelectOption,
} from '../ui/AsyncSearchableSelect';

interface SubscriptionsListTabProps {
  onEdit: (sub: Subscription) => void;
  onDelete: (sub: Subscription) => void;
  onRecordPayment: (sub: Subscription) => void;
  onManageAssignments: (sub: Subscription) => void;
  onCancelSubscription: (sub: Subscription) => void;
  onToggleTermination: (sub: Subscription, isTerminated: boolean) => void;
}

export const SubscriptionsListTab = ({
  onEdit,
  onDelete,
  onRecordPayment,
  onManageAssignments,
  onCancelSubscription,
  onToggleTermination,
}: SubscriptionsListTabProps) => {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [filterClient, setFilterClient] = useState<SelectOption | null>(null);
  const [barcodeQuery, setBarcodeQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<SubscriptionStatus | ''>('');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<PaymentStatus | ''>('');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<PaymentMethod | ''>('');
  const [dateMode, setDateMode] = useState<DateFilterMode>('range');
  const [specificDate, setSpecificDate] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filterClientId = filterClient ? filterClient.id : undefined;
  const activeBarcode = barcodeQuery.trim();

  // Compute effective FromDate / ToDate (supports FromDate alone without ToDate, or single specific day)
  const effectiveFromDate = dateMode === 'singleDay' ? (specificDate || undefined) : (fromDate || undefined);
  const effectiveToDate = dateMode === 'singleDay' ? (specificDate || undefined) : (toDate || undefined);

  // If a barcode is entered, fetch via client subscriptions endpoint
  const {
    data: barcodeData,
    isLoading: isBarcodeLoading,
    isError: isBarcodeError,
  } = useQuery({
    queryKey: clientKeys.subscriptions({
      barcode: activeBarcode,
      subscriptionStatus: filterStatus || undefined,
      page,
      pageSize,
    }),
    queryFn: () =>
      clientsApi.getSubscriptions({
        barcode: activeBarcode,
        subscriptionStatus: filterStatus || undefined,
        page,
        pageSize,
      }),
    enabled: Boolean(activeBarcode),
  });

  // Standard subscriptions query when not filtering by barcode
  const {
    data: standardData,
    isLoading: isStandardLoading,
    isError: isStandardError,
  } = useQuery({
    queryKey: subscriptionKeys.list({
      page,
      pageSize,
      clientId: filterClientId,
      status: filterStatus || undefined,
      paymentStatus: filterPaymentStatus || undefined,
      paymentMethod: filterPaymentMethod || undefined,
      fromDate: effectiveFromDate,
      toDate: effectiveToDate,
    }),
    queryFn: () =>
      subscriptionsApi.getAll({
        page,
        pageSize,
        clientId: filterClientId,
        status: filterStatus || undefined,
        paymentStatus: filterPaymentStatus || undefined,
        paymentMethod: filterPaymentMethod || undefined,
        fromDate: effectiveFromDate,
        toDate: effectiveToDate,
      }),
    enabled: !activeBarcode,
  });

  const data = activeBarcode ? barcodeData : standardData;
  const isLoading = activeBarcode ? isBarcodeLoading : isStandardLoading;
  const isError = activeBarcode ? isBarcodeError : isStandardError;

  const subscriptions = data?.items || [];
  const totalCount = data?.totalCount || 0;
  const totalPages = data?.totalPages || 1;
  const totalRevenue = data?.totalRevenue ?? 0;

  const { totalPaid, totalRemaining } = useMemo(() => {
    let paid = 0;
    let rem = 0;
    (data?.items || []).forEach((s) => {
      paid += s.paidAmount || 0;
      rem += s.remainingAmount || 0;
    });
    return { totalPaid: paid, totalRemaining: rem };
  }, [data?.items]);

  const loadFilterClients = async (query: string): Promise<SelectOption[]> => {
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

  const hasActiveFilters = Boolean(
    filterClient ||
      barcodeQuery ||
      filterStatus ||
      filterPaymentStatus ||
      filterPaymentMethod ||
      specificDate ||
      fromDate ||
      toDate
  );

  const resetFilters = () => {
    setFilterClient(null);
    setBarcodeQuery('');
    setFilterStatus('');
    setFilterPaymentStatus('');
    setFilterPaymentMethod('');
    setSpecificDate('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  return (
    <>
      {/* KPI Metric Cards (Filtered Total Count & Total Revenue + Page Collected/Remaining) */}
      <SubscriptionsKpiCards
        totalCount={totalCount}
        totalRevenue={totalRevenue}
        totalPaid={totalPaid}
        totalRemaining={totalRemaining}
      />

      {/* Filters Toolbar */}
      <div
        className="view-toolbar"
        style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.75rem', marginBottom: '1rem' }}
      >
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Barcode Search / Scan Input */}
          <div style={{ position: 'relative', minWidth: 190, maxWidth: 250, flex: 1 }}>
            <input
              type="text"
              className="form-input"
              placeholder="البحث بالباركود..."
              value={barcodeQuery}
              onChange={(e) => {
                setBarcodeQuery(e.target.value);
                if (e.target.value) setFilterClient(null);
                setPage(1);
              }}
              dir="ltr"
              style={{ textAlign: 'start', paddingInlineEnd: '2.4rem' }}
            />
            <QrCode
              size={16}
              style={{
                position: 'absolute',
                insetInlineEnd: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
                pointerEvents: 'none',
              }}
            />
          </div>

          <AsyncSearchableSelect
            placeholder="تصفية حسب العميل (الاسم أو الهاتف)..."
            selectedItem={filterClient}
            onChange={(c) => {
              setFilterClient(c);
              if (c) setBarcodeQuery('');
              setPage(1);
            }}
            loadOptions={loadFilterClients}
            disabled={Boolean(activeBarcode)}
            className=""
            style={{ minWidth: 220, maxWidth: 320, margin: 0, flex: 1 }}
          />

          <select
            className="select-filter"
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value as SubscriptionStatus | '');
              setPage(1);
            }}
          >
            <option value="">جميع حالات الاشتراك</option>
            <option value="Active">نشط</option>
            <option value="Completed">مكتمل</option>
            <option value="Expired">منتهي</option>
            <option value="Cancelled">ملغي</option>
          </select>

          <select
            className="select-filter"
            value={filterPaymentStatus}
            onChange={(e) => {
              setFilterPaymentStatus(e.target.value as PaymentStatus | '');
              setPage(1);
            }}
          >
            <option value="">جميع حالات السداد</option>
            <option value="Paid">مدفوع بالكامل</option>
            <option value="PartiallyPaid">مدفوع جزئياً</option>
            <option value="Unpaid">غير مدفوع</option>
          </select>

          <select
            className="select-filter"
            value={filterPaymentMethod}
            disabled={Boolean(activeBarcode)}
            onChange={(e) => {
              setFilterPaymentMethod(e.target.value as PaymentMethod | '');
              setPage(1);
            }}
          >
            <option value="">جميع طرق الدفع</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>{paymentMethodLabel(method)}</option>
            ))}
          </select>
        </div>

        {/* Date Filters Row */}
        <SubscriptionsDateFilter
          dateMode={dateMode}
          specificDate={specificDate}
          fromDate={fromDate}
          toDate={toDate}
          disabled={Boolean(activeBarcode)}
          hasActiveFilters={hasActiveFilters}
          onDateModeChange={(mode) => {
            setDateMode(mode);
            setPage(1);
          }}
          onSpecificDateChange={(val) => {
            setSpecificDate(val);
            setPage(1);
          }}
          onFromDateChange={(val) => {
            setFromDate(val);
            setPage(1);
          }}
          onToDateChange={(val) => {
            setToDate(val);
            setPage(1);
          }}
          onReset={resetFilters}
        />
      </div>

      <SubscriptionsTable
        subscriptions={subscriptions}
        isLoading={isLoading}
        isError={isError}
        onEdit={onEdit}
        onDelete={onDelete}
        onRecordPayment={onRecordPayment}
        onManageAssignments={onManageAssignments}
        onCancelSubscription={onCancelSubscription}
        onToggleTermination={onToggleTermination}
      />

      {totalPages > 1 && (
        <PaginationBar
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          label="إجمالي الاشتراكات"
          isLoading={isLoading}
          onPageChange={setPage}
        />
      )}
    </>
  );
};

