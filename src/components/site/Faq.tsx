import type { Question } from '@/config/faq';
import s from './Faq.module.css';

export function Faq({ items }: { items: Question[] }) {
  return (
    <div className={s.list}>
      {items.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
