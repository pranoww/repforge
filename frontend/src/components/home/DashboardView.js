import { formatLong } from '@/lib/format';
import ErrorPanel from '@/components/ui/ErrorPanel';
import TodaySection from './TodaySection';
import WeekPanel from './WeekPanel';

function greetingFor(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardView(props) {
  const { today, hour, error } = props;
  if (error) {
    return (
      <div className="page">
        <ErrorPanel title="Home didn't load" message={error} />
      </div>
    );
  }

  return (
    <div className="page">
      <header>
        <h1 className="font-serif text-[28px] font-semibold leading-tight lg:text-[34px]">
          {greetingFor(hour)}
          {props.firstName ? `, ${props.firstName}` : ''}
        </h1>
        <p className="mt-1 text-muted">{formatLong(today)}</p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-8">
        <TodaySection today={today} open={props.open} days={props.days} suggestedId={props.suggestedId} />
        <WeekPanel
          today={today}
          workoutsThisWeek={props.workoutsThisWeek}
          streak={props.streak}
          records={props.records}
        />
      </div>
    </div>
  );
}
