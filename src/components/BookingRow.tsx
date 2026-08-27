'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Row = {
  id: string;
  customer: { firstName: string; lastName: string };
  service: { name: string };
  package: { name: string } | null;
  bookingDate: string;
  startTime: string;
  status: string;
  paymentStatus: string;
};

const STATUS_OPTIONS = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

export default function BookingRow({ booking }: { booking: Row }) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);

  async function updateStatus(status: string) {
    setUpdating(true);
    await fetch(`/api/bookings/${booking.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    setUpdating(false);
    router.refresh();
  }

  return (
    <tr style={{ borderBottom: '1px solid var(--line)' }}>
      <td className="py-4 px-5">{booking.customer.firstName} {booking.customer.lastName}</td>
      <td className="py-4 px-5">{booking.service.name}</td>
      <td className="py-4 px-5">{booking.package?.name ?? '—'}</td>
      <td className="py-4 px-5">{new Date(booking.bookingDate).toLocaleDateString()} · {booking.startTime}</td>
      <td className="py-4 px-5">
        <select
          value={booking.status}
          disabled={updating}
          onChange={(e) => updateStatus(e.target.value)}
          className="border rounded-full text-xs px-3 py-1"
          style={{ borderColor: 'var(--line)' }}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </td>
      <td className="py-4 px-5 text-xs">{booking.paymentStatus}</td>
    </tr>
  );
}
