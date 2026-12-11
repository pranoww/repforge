export default function ExercisesLoading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading exercises">
      <div className="skeleton h-8 w-44" />
      <div className="skeleton mt-6 h-11 lg:max-w-md" />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-[180px]" />
        ))}
      </div>
    </div>
  );
}
