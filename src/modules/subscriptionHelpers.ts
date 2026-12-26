import type {
  ClientType,
  SubscriptionType,
  SubscriptionStatus,
  PaymentStatus,
  DuePaymentStatus,
} from './subscriptions';

const CLIENT_TYPE_MAP: Record<ClientType, string> = {
  Academy: 'أكاديمية',
  External: 'خارجي',
};
export const clientTypeLabel = (type: ClientType): string => CLIENT_TYPE_MAP[type] || type;

const SUB_TYPE_MAP: Record<SubscriptionType, string> = {
  Sessions: 'بالحصص',
  Duration: 'بالمدة الزمنية',
  PrivateTraining: 'تدريب خاص',
};
export const subscriptionTypeLabel = (type: SubscriptionType): string => SUB_TYPE_MAP[type] || type;

const SUB_STATUS_LABEL_MAP: Record<SubscriptionStatus, string> = {
  Active: 'نشط',
  Completed: 'مكتمل',
  Expired: 'منتهي',
  Cancelled: 'ملغي',
};
export const subscriptionStatusLabel = (status: SubscriptionStatus): string =>
  SUB_STATUS_LABEL_MAP[status] || status;

const SUB_STATUS_BADGE_MAP: Record<SubscriptionStatus, string> = {
  Active: 'active',
  Completed: 'completed',
  Expired: 'inactive',
  Cancelled: 'cancelled',
};
export const subscriptionStatusBadgeClass = (status: SubscriptionStatus): string =>
  SUB_STATUS_BADGE_MAP[status] || 'inactive';

const PAYMENT_STATUS_LABEL_MAP: Record<PaymentStatus, string> = {
  Paid: 'مدفوع بالكامل',
  PartiallyPaid: 'مدفوع جزئياً',
  Unpaid: 'غير مدفوع',
};
export const paymentStatusLabel = (status: PaymentStatus): string =>
  PAYMENT_STATUS_LABEL_MAP[status] || status;

const PAYMENT_STATUS_BADGE_MAP: Record<PaymentStatus, string> = {
  Paid: 'active',
  PartiallyPaid: 'partial',
  Unpaid: 'inactive',
};
export const paymentStatusBadgeClass = (status: PaymentStatus): string =>
  PAYMENT_STATUS_BADGE_MAP[status] || 'inactive';

const DUE_PAYMENT_STATUS_MAP: Record<DuePaymentStatus, string> = {
  Paid: 'مسدد بالكامل',
  PartiallyPaid: 'مدفوع جزئياً',
  Unpaid: 'غير مدفوع',
};
export const duePaymentStatusLabel = (status: DuePaymentStatus): string =>
  DUE_PAYMENT_STATUS_MAP[status] || status;
