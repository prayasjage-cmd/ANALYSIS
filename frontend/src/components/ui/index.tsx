import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Info, Search, X } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: 'primary' | 'secondary' | 'ghost' | 'link';
  readonly size?: 'md' | 'sm';
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  const sizeClass = size === 'sm' ? 'btn--sm' : '';
  return (
    <button
      type={type}
      className={`btn btn--${variant} ${sizeClass} ${className}`.trim()}
      {...props}
    />
  );
}

export type BadgeTone = 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'error';

export interface BadgeProps {
  readonly tone?: BadgeTone;
  readonly mono?: boolean;
  readonly children: ReactNode;
  readonly className?: string;
}

export function Badge({
  tone = 'neutral',
  mono = false,
  children,
  className = '',
}: BadgeProps) {
  return (
    <span className={`badge badge--${tone} ${mono ? 'badge--mono' : ''} ${className}`.trim()}>
      {children}
    </span>
  );
}

export interface KpiCardProps {
  readonly label: string;
  readonly value: string | number;
  readonly delta?: string;
  readonly deltaTone?: 'success' | 'secondary' | 'warning' | 'error' | 'muted';
  readonly icon?: ReactNode;
  readonly valueClassName?: string;
}

export function KpiCard({
  label,
  value,
  delta,
  deltaTone = 'secondary',
  icon,
  valueClassName = '',
}: KpiCardProps) {
  const toneClass =
    deltaTone === 'success'
      ? 'text-success'
      : deltaTone === 'warning'
        ? 'text-warning'
        : deltaTone === 'error'
          ? 'text-error'
          : deltaTone === 'muted'
            ? 'text-muted'
            : 'text-secondary-accent';

  return (
    <article className="kpi-card">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {icon && <span className="kpi-icon">{icon}</span>}
      </div>
      <div className="kpi-bottom">
        <span className={`kpi-value ${valueClassName}`.trim()}>{value}</span>
        {delta && <span className={`kpi-delta ${toneClass}`}>{delta}</span>}
      </div>
    </article>
  );
}

export interface CardProps {
  readonly children: ReactNode;
  readonly flush?: boolean;
  readonly compact?: boolean;
  readonly className?: string;
}

export function Card({ children, flush = false, compact = false, className = '' }: CardProps) {
  return (
    <section
      className={`card ${flush ? 'card--flush' : ''} ${compact ? 'card--compact' : ''} ${className}`.trim()}
    >
      {children}
    </section>
  );
}

export interface SearchInputProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
  readonly ariaLabel: string;
}

export function SearchInput({ value, onChange, placeholder, ariaLabel }: SearchInputProps) {
  return (
    <div className="search-input-wrap">
      <Search size={14} className="search-input-icon" aria-hidden="true" />
      <input
        type="search"
        className="input input--with-icon"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
    </div>
  );
}

export interface NoticeBannerProps {
  readonly children: ReactNode;
}

export function NoticeBanner({ children }: NoticeBannerProps) {
  return (
    <div className="notice-banner" role="note">
      <Info size={15} className="text-secondary-accent" style={{ flexShrink: 0, marginTop: 1 }} />
      <div>{children}</div>
    </div>
  );
}

export interface ModalProps {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
}

export function Modal({ title, onClose, children, footer }: ModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="modal-heading" className="modal-title">
            {title}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </Button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
