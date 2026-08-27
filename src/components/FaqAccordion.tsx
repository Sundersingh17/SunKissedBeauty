'use client';

import { useState } from 'react';

const FAQS = [
  {
    q: 'How far in advance should I book bridal makeup?',
    a: 'We recommend booking 3–6 months ahead for weekend weddings, and holding your trial 4–6 weeks before the big day.',
  },
  {
    q: 'Do I need to pay the full amount upfront?',
    a: 'A deposit secures your date; the remaining balance is due on the day of service or per your package terms.',
  },
  {
    q: 'Can I reschedule if plans change?',
    a: 'Yes — reschedule up to 48 hours before your appointment at no charge through your confirmation email.',
  },
  {
    q: 'Do you travel on-site for weddings?',
    a: 'Gold and Platinum packages include on-site artistry; Silver is studio-only, with travel available as an add-on.',
  },
];

export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div>
      {FAQS.map((item, i) => (
        <div key={item.q} className={`faq-item ${openIndex === i ? 'open' : ''}`} onClick={() => setOpenIndex(openIndex === i ? null : i)}>
          <div className="faq-q">
            <span>{item.q}</span>
            <span className="plus">+</span>
          </div>
          <div className="faq-a">{item.a}</div>
        </div>
      ))}
    </div>
  );
}
