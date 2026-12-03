export function FormField({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  required = false,
  placeholder = '',
  options = [],
  disabled = false,
  ...rest
}) {
  const id = `field-${name}`;

  if (type === 'checkbox') {
    return (
      <div className="form-group">
        <label htmlFor={id} className="checkbox-row">
          <input
            id={id}
            name={name}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(name, e.target.checked)}
            disabled={disabled}
            {...rest}
          />
          <span style={{ fontWeight: 500 }}>{label}</span>
        </label>
        {hint && <div className="form-hint">{hint}</div>}
        {error && <div className="form-error">{error}</div>}
      </div>
    );
  }

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id} className="form-label">
          {label}
          {required && <span className="form-required">*</span>}
        </label>
      )}

      {type === 'select' ? (
        <select
          id={id}
          name={name}
          value={value ?? ''}
          onChange={(e) => onChange(name, e.target.value)}
          className={`form-control ${error ? 'is-invalid' : ''}`}
          disabled={disabled}
          {...rest}
        >
          <option value="">{placeholder || `-- Pilih ${label} --`}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          value={value ?? ''}
          onChange={(e) => onChange(name, e.target.value)}
          placeholder={placeholder}
          className={`form-control ${error ? 'is-invalid' : ''}`}
          disabled={disabled}
          {...rest}
        />
      )}

      {hint && !error && <div className="form-hint">{hint}</div>}
      {error && <div className="form-error">{error}</div>}
    </div>
  );
}
