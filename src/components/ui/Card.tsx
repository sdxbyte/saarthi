import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  padded?: boolean;
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  hoverable = false,
  padded = true,
  elevated = false,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`rounded-2xl border border-slate-200/85 dark:border-slate-800/85 bg-white dark:bg-[#0D1525] text-slate-900 dark:text-slate-100 transition-[transform,border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        elevated
          ? 'shadow-[0_4px_18px_rgba(11,31,58,0.06)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.38)]'
          : 'shadow-[0_1px_3px_rgba(11,31,58,0.04)] dark:shadow-none'
      } ${
        hoverable
          ? 'hover:-translate-y-0.5 hover:border-blue-400/70 dark:hover:border-blue-500/50 hover:bg-slate-50/70 dark:hover:bg-[#131E33] hover:shadow-[0_8px_24px_rgba(11,31,58,0.08)] dark:hover:shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
          : ''
      } ${padded ? 'p-4 sm:p-5' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, action, icon, className = '' }) => {
  return (
    <div
      className={`flex items-start justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-slate-800/80 ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {icon && (
          <span className="text-blue-600 dark:text-blue-400 shrink-0 inline-flex items-center">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-[#0B1F3A] dark:text-white tracking-tight truncate leading-snug">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`pt-4 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div
    className={`pt-3 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 ${className}`}
    {...props}
  >
    {children}
  </div>
);
