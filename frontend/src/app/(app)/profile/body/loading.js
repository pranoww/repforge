export default function Loading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-8 w-40" />
      <div className="mt-6 flex flex-col gap-4 lg:max-w-2xl">
        <div className="skeleton h-[120px]" />
        <div className="skeleton h-[240px]" />
      </div>
    </div>
  );
}
