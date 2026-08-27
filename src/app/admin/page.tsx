export const dynamic = 'force-dynamic';

import { prisma } from '@/lib/prisma';
import BookingRow from '@/components/BookingRow';
import AdminHeader from '@/components/AdminHeader';

type BookingRow_ = Awaited<ReturnType<typeof prisma.booking.findMany<{
  include: { customer: true; service: true; package: true };
}>>>[number];

function parseTimeLabel(label: string) {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === 'PM';
  if (hour === 12) hour = isPM ? 12 : 0;
  else if (isPM) hour += 12;
  return { hour, minute };
}

/** Combines the date-only bookingDate with the "10:30 AM"-style startTime into a real timestamp. */
function appointmentDateTime(bookingDate: Date, startTime: string) {
  const dt = new Date(bookingDate);
  const time = parseTimeLabel(startTime);
  if (time) dt.setHours(time.hour, time.minute, 0, 0);
  return dt;
}

export default async function AdminDashboardPage() {
  const bookings = await prisma.booking.findMany({
    include: { customer: true, service: true, package: true },
    orderBy: { bookingDate: 'asc' },
  });

  const now = new Date();
  const upcoming = bookings.filter(
    (b: BookingRow_) => b.status !== 'CANCELLED' && appointmentDateTime(b.bookingDate, b.startTime) >= now
  ).length;
  const pendingDeposits = bookings.filter((b: BookingRow_) => b.paymentStatus === 'UNPAID').length;
  const revenue = bookings
    .filter((b: BookingRow_) => b.paymentStatus !== 'UNPAID')
    .reduce((sum: number, b: BookingRow_) => sum + Number(b.depositAmount), 0);

  return (
    <main className="wrap" style={{ maxWidth: 1180, paddingTop: 140, paddingBottom: 80 }}>
      <AdminHeader />
      <div className="admin-topbar">
        <div>
          <p className="eyebrow">Studio Admin</p>
          <h1 style={{ fontSize: 32, marginTop: 8 }}>Booking dashboard</h1>
        </div>
      </div>

      <div className="admin-grid">
        <Stat label="Upcoming Bookings" value={upcoming} />
        <Stat label="Unpaid Bookings" value={pendingDeposits} />
        <Stat label="Deposits Collected" value={`₹${revenue.toFixed(0)}`} />
        <Stat label="Total Bookings" value={bookings.length} />
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Customer</th>
            <th>Service</th>
            <th>Package</th>
            <th>Date</th>
            <th>Status</th>
            <th>Payment</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b: BookingRow_) => (
            <BookingRow
              key={b.id}
              booking={{
                id: b.id,
                customer: b.customer,
                service: b.service,
                package: b.package,
                bookingDate: b.bookingDate.toISOString(),
                startTime: b.startTime,
                status: b.status,
                paymentStatus: b.paymentStatus,
              }}
            />
          ))}
          {bookings.length === 0 && (
            <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px 20px', color: 'var(--espresso-soft)' }}>No bookings yet.</td></tr>
          )}
        </tbody>
      </table>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="admin-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
