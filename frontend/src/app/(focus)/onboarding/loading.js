export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-10" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-8 w-48" />
      <div className="skeleton h-[200px]" />
      <div className="skeleton h-12" />
    </div>
  );
}
