export default function DashboardLoading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading home">
      <div className="skeleton h-8 w-64" />
      <div className="skeleton mt-3 h-4 w-40" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <div className="flex flex-col gap-6">
          <div className="skeleton h-[220px]" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="skeleton h-[76px]" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="skeleton h-[170px]" />
          <div className="skeleton h-[260px]" />
        </div>
      </div>
    </div>
  );
}
