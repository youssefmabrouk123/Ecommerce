import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface Common {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
}

function Frame({ id, label, hint, error, children }: Common & { children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {children}
      {error && (
        <p className="error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
const described = ({ id, hint, error }: Common) => ({
  id,
  className: 'input',
  'aria-invalid': error ? true : undefined,
  'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
});

export function TextField({ id, label, hint, error, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const common = { id, label, hint, error };
  return (
    <Frame {...common}>
      <input {...rest} {...described(common)} />
    </Frame>
  );
}

export function TextArea({ id, label, hint, error, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const common = { id, label, hint, error };
  return (
    <Frame {...common}>
      <textarea {...rest} {...described(common)} />
    </Frame>
  );
}

export function SelectField({ id, label, hint, error, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const common = { id, label, hint, error };
  return (
    <Frame {...common}>
      <select {...rest} {...described(common)}>
        {children}
      </select>
    </Frame>
  );
}
