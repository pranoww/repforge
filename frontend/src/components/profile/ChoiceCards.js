/** Radio group drawn as cards. options: [{ value, label, hint, extra? }] */
export default function ChoiceCards({ name, legend, options, value, onChange, error, columns = 2, idPrefix }) {
  return (
    <fieldset aria-describedby={error ? `${idPrefix}-err` : undefined}>
      {legend && <legend className="label">{legend}</legend>}
      <div className={`grid grid-cols-1 gap-2 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
        {options.map((o, i) => (
          <label
            key={o.value}
            className={`flex min-h-16 cursor-pointer flex-col justify-center rounded-[10px] border px-4 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
              value === o.value ? 'border-ink bg-raised' : 'border-line hover:border-line-strong'
            }`}
          >
            <input
              id={i === 0 ? idPrefix : undefined}
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span className="font-medium">{o.label}</span>
            {o.hint && <span className="text-sm text-muted">{o.hint}</span>}
            {o.extra}
          </label>
        ))}
      </div>
      {error && (
        <p id={`${idPrefix}-err`} role="alert" className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}
