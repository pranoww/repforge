import TimezoneSync from '@/components/shell/TimezoneSync';

export const metadata = { robots: { index: false, follow: false } };

// Full-screen modes with no tab bar: the workout logger.
export default function FocusLayout({ children }) {
  return (
    <div className="min-h-dvh">
      <TimezoneSync />
      {children}
    </div>
  );
}
