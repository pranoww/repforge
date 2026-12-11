export default function ProgressLoading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading progress">
      <div className="skeleton h-8 w-44" />
      <div className="skeleton mt-6 h-[84px]" />
      <div className="skeleton mt-6 h-[380px]" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="skeleton h-[300px]" />
        <div className="skeleton h-[300px]" />
      </div>
    </div>
  );
}
