export default function WorkoutLoading() {
  return (
    <div aria-busy="true" aria-label="Loading workout">
      <div className="flex h-16 items-center gap-3 border-b border-line px-4">
        <div className="skeleton h-9 w-9" />
        <div className="skeleton h-5 w-44" />
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-3 pt-4 sm:px-6 lg:pt-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel p-4">
            <div className="skeleton h-5 w-40" />
            <div className="skeleton mt-2 h-4 w-28" />
            <div className="mt-4 flex flex-col gap-2">
              {[0, 1, 2].map((j) => (
                <div key={j} className="skeleton h-12" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
