import type { ReactNode } from 'react';

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  autoComplete?: string;
  icon?: ReactNode;
  minLength?: number;
  maxLength?: number;
  hint?: string;
};

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  autoComplete,
  icon,
  minLength,
  maxLength,
  hint,
}: TextFieldProps) {
  // Green/red only means something when the browser has a rule to check: with `required`
  // alone (login), any text would turn green even if it's wrong.
  const validates = minLength !== undefined || maxLength !== undefined || type === 'email';

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id}>{label}</label>
      <label className={`input w-full ${validates ? 'validator' : ''}`}>
        {icon}
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          minLength={minLength}
          maxLength={maxLength}
        />
      </label>

      {hint && <p className="text-xs opacity-60">{hint}</p>}
    </div>
  );
}

export default TextField;
