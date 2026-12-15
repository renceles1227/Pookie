import { useEffect, useState } from 'react';
import { calculateTogetherDuration, resolveAssetUrl } from '../utils/duration.ts';
import { UsagiStarIcon } from './UsagiMotifs.tsx';

interface TimeTogetherStripProps {
  startDate: string;
}

export function TimeTogetherStrip({ startDate }: TimeTogetherStripProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const duration = calculateTogetherDuration(startDate, now);
  const totalMonths = duration.years * 12 + duration.months;

  const units = [
    {
      label: totalMonths === 1 ? 'Month' : 'Months',
      value: totalMonths,
      surfaceClass: 'bg-[#FFFDF7] border-[#E8D9BC]',
    },
    {
      label: duration.days === 1 ? 'Day' : 'Days',
      value: duration.days,
      surfaceClass: 'bg-[#FEF6D8] border-[#E8D49D]',
    },
    {
      label: duration.hours === 1 ? 'Hour' : 'Hours',
      value: duration.hours,
      surfaceClass: 'bg-[#FFFDF7] border-[#E8D9BC]',
    },
    {
      label: duration.minutes === 1 ? 'Minute' : 'Minutes',
      value: duration.minutes,
      surfaceClass: 'bg-[#FDEBF0] border-[#EDC8D4]',
    },
    {
      label: duration.seconds === 1 ? 'Second' : 'Seconds',
      value: duration.seconds,
      surfaceClass: 'bg-[#FEF6D8] border-[#E8D49D]',
    },
  ];

  return (
    <section
      id="our-time"
      aria-label="Live time together counter"
      className="relative mt-10 rounded-2xl border border-[#E8D9BC] bg-[#FFF8E1] p-6 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img
            src={resolveAssetUrl('/assets/aistudio/usagi__1__78611912.png')}
            alt="Chiikawa Usagi"
            referrerPolicy="no-referrer"
            className="h-12 w-12 shrink-0 object-contain"
          />
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-semibold tracking-tight text-[#3D2B24] sm:text-2xl">
              {duration.isFuture ? 'Counting down to our beginning' : "How long we've been together"}
            </h2>
            <p className="mt-0.5 text-sm text-[#765D52]">
              <span className="font-semibold text-[#3D2B24] tabular-nums">{duration.totalDays}</span>{' '}
              {duration.totalDays === 1 ? 'day' : 'days'} {duration.isFuture ? 'until' : 'since'}{' '}
              {duration.formattedStartDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-[#765D52]">
          <UsagiStarIcon className="h-5 w-5 shrink-0" />
          <span>Every second counted with care</span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5 sm:gap-4">
        {units.map((unit) => (
          <div
            key={unit.label}
            className={`flex flex-col items-center justify-center rounded-xl border px-4 py-4 text-center ${unit.surfaceClass}`}
          >
            <span className="font-[var(--font-mono)] text-3xl font-semibold tracking-tight text-[#3D2B24] tabular-nums sm:text-4xl">
              {String(unit.value).padStart(2, '0')}
            </span>
            <span className="mt-1 text-xs font-medium text-[#765D52]">{unit.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
