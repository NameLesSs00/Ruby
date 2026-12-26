import { Ticket, TrendingUp, Coins, CreditCard } from 'lucide-react';

interface SubscriptionsKpiCardsProps {
  totalCount: number;
  totalRevenue: number;
  totalPaid: number;
  totalRemaining: number;
}

function fmt(val: number) {
  return val.toLocaleString('ar-EG');
}

const cardStyle: React.CSSProperties = {
  backgroundColor: '#fff',
  padding: '1rem 1.25rem',
  borderRadius: '10px',
  border: '1px solid #E2E8F0',
  display: 'flex',
  alignItems: 'center',
  gap: '0.85rem',
};

const iconBoxBase: React.CSSProperties = {
  width: 42,
  height: 42,
  borderRadius: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
};

export const SubscriptionsKpiCards = ({
  totalCount,
  totalRevenue,
  totalPaid,
  totalRemaining,
}: SubscriptionsKpiCardsProps) => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1rem',
        marginBottom: '1.25rem',
      }}
    >
      {/* Total Subscriptions Count (Filtered) */}
      <div style={cardStyle}>
        <div style={{ ...iconBoxBase, backgroundColor: '#36C5F020', color: '#0284C7' }}>
          <Ticket size={22} />
        </div>
        <div>
          <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
            إجمالي عدد الاشتراكات
          </span>
          <strong style={{ fontSize: '1.2rem', color: '#0D1527' }}>
            {fmt(totalCount)} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>اشتراك</span>
          </strong>
        </div>
      </div>

      {/* Total Subscriptions Revenue (Filtered) */}
      <div style={cardStyle}>
        <div style={{ ...iconBoxBase, backgroundColor: '#FFF3EC', color: '#F37023' }}>
          <TrendingUp size={22} />
        </div>
        <div>
          <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
            إجمالي إيرادات الاشتراكات
          </span>
          <strong style={{ fontSize: '1.2rem', color: '#0D1527' }}>
            {fmt(totalRevenue)} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>ج.م</span>
          </strong>
        </div>
      </div>

      {/* Page Collected */}
      <div style={cardStyle}>
        <div style={{ ...iconBoxBase, backgroundColor: '#10B98115', color: '#10B981' }}>
          <Coins size={22} />
        </div>
        <div>
          <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
            المحصل (الصفحة الحالية)
          </span>
          <strong style={{ fontSize: '1.2rem', color: '#0D1527' }}>
            {fmt(totalPaid)} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>ج.م</span>
          </strong>
        </div>
      </div>

      {/* Page Remaining */}
      <div style={cardStyle}>
        <div style={{ ...iconBoxBase, backgroundColor: '#EF444415', color: '#EF4444' }}>
          <CreditCard size={22} />
        </div>
        <div>
          <span style={{ fontSize: '0.78rem', color: '#64748B', display: 'block' }}>
            المتبقي (الصفحة الحالية)
          </span>
          <strong style={{ fontSize: '1.2rem', color: totalRemaining > 0 ? '#EF4444' : '#10B981' }}>
            {fmt(totalRemaining)} <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>ج.م</span>
          </strong>
        </div>
      </div>
    </div>
  );
};
