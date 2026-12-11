export default function ProfileLoading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading profile">
      <div className="skeleton h-8 w-40" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="flex flex-col gap-6">
          <div className="skeleton h-[180px]" />
          <div className="skeleton h-[240px]" />
        </div>
        <div className="skeleton h-[200px]" />
      </div>
    </div>
  );
}
