import {
  cloneElement,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react';
import './components.css';

export type ControlSize = 'sm' | 'md' | 'lg';
type Tone = 'neutral' | 'success' | 'warning' | 'danger';
type ButtonProps = Omit<ComponentProps<'button'>, 'size'> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'quiet';
  size?: ControlSize;
  busy?: boolean;
};

export function Button({
  variant = 'primary',
  size = 'md',
  busy = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      data-size={size}
      className={`ds-button ds-button--${variant} ${className}`}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
    >
      {busy ? (
        <>
          <span className="ds-spinner" aria-hidden="true" />
          <span>Aguarde…</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

type FieldControlProps = Pick<ComponentProps<'input'>, 'id' | 'aria-describedby' | 'aria-invalid'>;

/** A direct child must forward the provided attributes to its labelable control. */
export function Field({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  children:
    ReactElement<FieldControlProps> | ((props: FieldControlProps & { id: string }) => ReactNode);
}) {
  const generatedId = useId();
  const existing = typeof children === 'function' ? undefined : children.props;
  const id = existing?.id || generatedId;
  const description = [existing?.['aria-describedby'], help && `${id}-help`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  const controlProps = {
    id,
    'aria-describedby': description || undefined,
    'aria-invalid': error ? true : existing?.['aria-invalid'],
  };
  return (
    <div className="ds-field">
      <label htmlFor={id}>{label}</label>
      {typeof children === 'function'
        ? children(controlProps)
        : cloneElement(children, controlProps)}
      {help && (
        <small id={`${id}-help`} className="ds-help">
          {help}
        </small>
      )}
      {error && (
        <small id={`${id}-error`} className="ds-error">
          {error}
        </small>
      )}
    </div>
  );
}

export function TextInput({ className = '', ...props }: ComponentProps<'input'>) {
  return <input {...props} className={`ds-input ${className}`} />;
}

export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return <select {...props} className={`ds-input ${className}`} />;
}

export function TextArea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return <textarea {...props} className={`ds-input ds-textarea ${className}`} />;
}

export function Checkbox({
  children,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'children'> & { children: ReactNode }) {
  return (
    <label className="ds-choice">
      <input {...props} type="checkbox" />
      {children}
    </label>
  );
}

export function Status({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`ds-status ds-status--${tone}`}>{children}</span>;
}

export function Notice({
  tone = 'neutral',
  title,
  children,
}: {
  tone?: Tone;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={`ds-notice ds-notice--${tone}`}>
      <strong>{title}</strong>
      <div>{children}</div>
    </div>
  );
}

export function PageHeading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export function Table({ className = '', ...props }: ComponentProps<'table'>) {
  return (
    <div
      className="ds-table-scroll"
      role="region"
      aria-label="Tabela com rolagem horizontal"
      tabIndex={0}
    >
      <table {...props} className={`ds-table ${className}`} />
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="ds-empty">{children}</div>;
}

export function Progress({ value, label }: { value: number; label: string }) {
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <label className="ds-progress">
      <span>
        {label} · {percent}%
      </span>
      <progress max={100} value={percent} />
    </label>
  );
}

export function ConfirmAction({
  trigger = 'Excluir',
  title,
  description,
  onConfirm,
}: {
  trigger?: string;
  title: string;
  description: string;
  onConfirm: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const id = useId();
  return (
    <>
      <Button
        variant="danger"
        onClick={(event) => {
          if (!dialog.current) return;
          opener.current = event.currentTarget;
          dialog.current.returnValue = '';
          dialog.current.showModal();
        }}
      >
        {trigger}
      </Button>
      <dialog
        className="ds-dialog"
        ref={dialog}
        aria-labelledby={id}
        aria-describedby={`${id}-description`}
        onClose={() => {
          if (dialog.current?.returnValue === 'confirm') onConfirm();
          opener.current?.focus();
        }}
      >
        <h2 id={id}>{title}</h2>
        <p id={`${id}-description`}>{description}</p>
        <div className="ds-row">
          <Button variant="secondary" autoFocus onClick={() => dialog.current?.close('cancel')}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => dialog.current?.close('confirm')}>
            Confirmar
          </Button>
        </div>
      </dialog>
    </>
  );
}

export function Tabs({
  items,
  label = 'Seções',
}: {
  items: readonly { label: string; content: ReactNode }[];
  label?: string;
}) {
  const [selected, setSelected] = useState(0);
  const active = Math.min(selected, Math.max(0, items.length - 1));
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  if (items.length === 0) return null;
  return (
    <>
      <div role="tablist" aria-label={label} className="ds-row ds-tabs">
        {items.map((item, i) => (
          <button
            key={item.label}
            className="ds-tab"
            type="button"
            role="tab"
            ref={(node) => {
              refs.current[i] = node;
            }}
            id={`${id}-tab-${i}`}
            aria-selected={active === i}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setSelected(i)}
            onKeyDown={(e) => {
              let next: number;
              if (e.key === 'ArrowRight') next = (i + 1) % items.length;
              else if (e.key === 'ArrowLeft') next = (i + items.length - 1) % items.length;
              else if (e.key === 'Home') next = 0;
              else if (e.key === 'End') next = items.length - 1;
              else return;
              e.preventDefault();
              setSelected(next);
              refs.current[next]?.focus();
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, i) => (
        <div
          key={item.label}
          className="ds-tab-panel"
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={active !== i}
          tabIndex={0}
        >
          {item.content}
        </div>
      ))}
    </>
  );
}
