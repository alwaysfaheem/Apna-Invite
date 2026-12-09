import React from 'react';
import { ChevronRight, Pencil } from 'lucide-react';
import { motion } from 'motion/react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  showLabel?: boolean;
  ariaLabel?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  showLabel = true,
  ariaLabel = 'Toggle section visibility',
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className="inline-flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C3D4B]/40 rounded-full shrink-0"
    >
      {showLabel && (
        <span className={`text-xs font-medium transition-colors ${checked ? 'text-stone-700' : 'text-stone-400'}`}>
          {checked ? 'Show' : 'Hide'}
        </span>
      )}
      <span
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
          checked ? 'bg-[#8C3D4B]' : 'bg-stone-300'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  );
}

interface EditorAccordionCardProps {
  title: string;
  icon: React.ReactNode;
  open: boolean;
  onToggleOpen: () => void;
  visible?: boolean;
  onToggleVisible?: (next: boolean) => void;
  editableTitle?: boolean;
  onEditTitle?: () => void;
  badgeText?: string;
  children: React.ReactNode;
}

export function EditorAccordionCard({
  title,
  icon,
  open,
  onToggleOpen,
  visible,
  onToggleVisible,
  editableTitle = false,
  onEditTitle,
  badgeText,
  children,
}: EditorAccordionCardProps) {
  const isHiddenSection = visible === false;

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.03)] transition-colors">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={onToggleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleOpen();
          }
        }}
        className="w-full px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-stone-50/75 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ChevronRight
            className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-200 ${
              open ? 'rotate-90 text-stone-700' : ''
            }`}
          />
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isHiddenSection
                ? 'bg-stone-100 text-stone-400'
                : 'bg-[#8C3D4B]/8 text-[#8C3D4B]'
            }`}
          >
            {icon}
          </span>
          <div className="flex items-center gap-2 min-w-0">
            <h2
              className={`text-sm sm:text-[15px] font-semibold truncate transition-colors ${
                isHiddenSection ? 'text-stone-400' : 'text-stone-900'
              }`}
            >
              {title}
            </h2>
            {editableTitle && onEditTitle && (
              <button
                type="button"
                title="Rename section heading"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditTitle();
                }}
                className="p-1 rounded-md text-stone-400 hover:text-[#8C3D4B] hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {badgeText && (
              <span className="text-xs text-stone-400 font-normal truncate hidden sm:inline">
                · {badgeText}
              </span>
            )}
          </div>
        </div>

        {onToggleVisible !== undefined && visible !== undefined && (
          <ToggleSwitch
            checked={visible}
            onChange={(next) => {
              onToggleVisible(next);
              if (next && !open) {
                onToggleOpen();
              }
            }}
            ariaLabel={`Show or hide ${title}`}
          />
        )}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-5 pt-4 sm:px-5 sm:pb-6 border-t border-stone-100 space-y-4">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedToggleProps<T extends string> {
  value: T;
  options: Array<SegmentedOption<T>>;
  onChange: (next: T) => void;
  layoutId: string;
  size?: 'sm' | 'md';
  pill?: boolean;
  fullWidth?: boolean;
}

export function SegmentedToggle<T extends string>({
  value,
  options,
  onChange,
  layoutId,
  size = 'md',
  pill = false,
  fullWidth = true,
}: SegmentedToggleProps<T>) {
  return (
    <div
      className={`inline-grid p-1 bg-stone-100 border border-stone-200/70 ${
        pill ? 'rounded-full' : 'rounded-xl'
      } ${fullWidth ? 'w-full' : ''}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap px-2.5 ${
              size === 'sm' ? 'py-1.5 text-xs' : 'py-2 text-xs sm:text-[13px]'
            } ${pill ? 'rounded-full' : 'rounded-lg'} ${
              active ? 'text-stone-900' : 'text-stone-500 hover:text-stone-800'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className={`absolute inset-0 bg-white shadow-xs border border-stone-200/70 -z-10 ${
                  pill ? 'rounded-full' : 'rounded-lg'
                }`}
              />
            )}
            {opt.icon}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
