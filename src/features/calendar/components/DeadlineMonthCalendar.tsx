'use client';

import { useTranslations } from 'next-intl';
import { formatShortVnDate, utcIsoToHoChiMinhInput } from '@/features/tasks/formatters';
import type { TaskDto } from '@/features/tasks/hooks/useTasks';
import {
  buildMonthCalendarGrid,
  computeCalendarTierCounts,
  groupTasksByDueDateIso,
  isIsoWithinTaskSpan,
  type CalendarTierCounts,
  type MonthCalendarCell,
} from '../calendar-math';
import { CalendarLegend } from './CalendarLegend';

const MONDAY_FIRST_DOWS = [1, 2, 3, 4, 5, 6, 0] as const;

const DAY_TIER_BADGES: readonly {
  readonly key: keyof CalendarTierCounts;
  readonly className: string;
  readonly titleKey: string;
  readonly prefix?: string;
}[] = [
  { key: 'overdue', className: 'is-overdue', titleKey: 'cellDueOverdueTitle' },
  { key: 'urgent', className: 'is-urgent', titleKey: 'cellDueUrgentTitle' },
  { key: 'soon', className: 'is-soon', titleKey: 'cellDueSoonTitle' },
  { key: 'safe', className: 'is-safe', titleKey: 'cellDueSafeTitle' },
  { key: 'done', className: 'is-done', titleKey: 'cellDueDoneTitle', prefix: '✓' },
];

function MonthDensityStats({
  tasks,
  year,
  monthIndex,
  todayIso,
}: {
  readonly tasks: readonly TaskDto[];
  readonly year: number;
  readonly monthIndex: number;
  readonly todayIso: string;
}) {
  const t = useTranslations('calendar');
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const monthTasks = tasks.filter((task) => utcIsoToHoChiMinhInput(task.dueAt).startsWith(monthPrefix));
  const counts = computeCalendarTierCounts(monthTasks, todayIso);

  return (
    <div className="dcal-month-stats">
      {counts.overdue > 0 ? <span className="dcal-stat-pill is-overdue">{t('monthStatOverdue', { count: counts.overdue })}</span> : null}
      {counts.urgent > 0 ? <span className="dcal-stat-pill is-urgent">{t('monthStatUrgent', { count: counts.urgent })}</span> : null}
      <span className="dcal-stat-pill is-total">{t('monthStatTotal', { count: monthTasks.length })}</span>
    </div>
  );
}

function HoveredTaskRangeBanner({ hoveredTask }: { readonly hoveredTask: TaskDto | null }) {
  const t = useTranslations('calendar');
  if (!hoveredTask) {
    return <div className="dcal-hover-banner"><span>{t('hoverHint')}</span></div>;
  }
  return (
    <div className="dcal-hover-banner is-active">
      <span className="dcal-hover-title">{hoveredTask.title}</span>
      <span className="dcal-hover-range mono">{formatShortVnDate(hoveredTask.startAt)} → {formatShortVnDate(hoveredTask.dueAt)}</span>
    </div>
  );
}

function DayCellBadges({ dueTasks, todayIso }: { readonly dueTasks: readonly TaskDto[]; readonly todayIso: string }) {
  const t = useTranslations('calendar');
  if (dueTasks.length === 0) return null;
  const counts = computeCalendarTierCounts(dueTasks, todayIso);

  return (
    <>
      <div className="dcal-cell-badges">
        {DAY_TIER_BADGES.map((badge) => {
          const count = counts[badge.key];
          if (count <= 0) return null;
          return (
            <span key={badge.key} className={`dcal-count-pill ${badge.className}`} title={t(badge.titleKey, { count })}>
              {badge.prefix ?? ''}{count}
            </span>
          );
        })}
      </div>
      <span className="dcal-cell-preview">{dueTasks[0]?.title}</span>
    </>
  );
}

function DeadlineDayCell({
  cell,
  dueTasks,
  todayIso,
  isSelected,
  inHoveredSpan,
  isHoveredDue,
  onToggleDate,
}: {
  readonly cell: MonthCalendarCell;
  readonly dueTasks: readonly TaskDto[];
  readonly todayIso: string;
  readonly isSelected: boolean;
  readonly inHoveredSpan: boolean;
  readonly isHoveredDue: boolean;
  readonly onToggleDate: (iso: string) => void;
}) {
  const t = useTranslations('calendar');
  const classes = ['dcal-cell'];
  if (!cell.inCurrentMonth) classes.push('is-outside');
  if (cell.isToday) classes.push('is-today');
  if (inHoveredSpan) classes.push('is-in-span');
  if (isSelected) classes.push('is-selected');

  return (
    <button
      type="button"
      data-date={cell.iso}
      aria-pressed={isSelected}
      aria-label={t('calendarDayAriaLabel', { date: formatShortVnDate(cell.iso), count: dueTasks.length })}
      className={classes.join(' ')}
      onClick={() => onToggleDate(cell.iso)}
    >
      <span className="dcal-cell-head">
        <span className={`dcal-day-num${cell.isToday ? ' is-today' : ''}`}>
          {cell.dayNumber}
          {cell.isToday ? <span className="dcal-today-suffix">{` · ${t('todayShort')}`}</span> : null}
        </span>
        {isHoveredDue ? <span className="dcal-due-target">{t('dueHereBadge')}</span> : null}
      </span>
      <DayCellBadges dueTasks={dueTasks} todayIso={todayIso} />
    </button>
  );
}

function DeadlineMonthGrid({
  gridCells,
  tasksByDue,
  hoveredTask,
  todayIso,
  selectedDate,
  onToggleDate,
}: {
  readonly gridCells: readonly MonthCalendarCell[];
  readonly tasksByDue: Record<string, TaskDto[]>;
  readonly hoveredTask: TaskDto | null;
  readonly todayIso: string;
  readonly selectedDate: string | null;
  readonly onToggleDate: (iso: string) => void;
}) {
  const t = useTranslations('calendar');
  return (
    <div className="dcal-grid" role="grid" aria-label={t('calendarMonthAriaLabel')}>
      {gridCells.map((cell) => (
        <DeadlineDayCell
          key={cell.iso}
          cell={cell}
          dueTasks={tasksByDue[cell.iso] ?? []}
          todayIso={todayIso}
          isSelected={selectedDate === cell.iso}
          inHoveredSpan={hoveredTask ? isIsoWithinTaskSpan(cell.iso, hoveredTask) : false}
          isHoveredDue={hoveredTask ? utcIsoToHoChiMinhInput(hoveredTask.dueAt) === cell.iso : false}
          onToggleDate={onToggleDate}
        />
      ))}
    </div>
  );
}

export interface DeadlineMonthCalendarProps {
  readonly tasks: readonly TaskDto[];
  readonly year: number;
  readonly monthIndex: number;
  readonly todayIso: string;
  readonly selectedDate: string | null;
  readonly hoveredTaskId: string | null;
  readonly onStepMonth: (delta: -1 | 1) => void;
  readonly onJumpToday: () => void;
  readonly onToggleDate: (iso: string) => void;
}

export function DeadlineMonthCalendar(props: DeadlineMonthCalendarProps) {
  const t = useTranslations('calendar');
  const gridCells = buildMonthCalendarGrid(props.year, props.monthIndex, props.todayIso);
  const tasksByDue = groupTasksByDueDateIso(props.tasks);
  const hoveredTask = props.hoveredTaskId ? props.tasks.find((task) => task.id === props.hoveredTaskId) ?? null : null;

  return (
    <section className="split-pane dcal-pane" aria-label={t('deadlineCalTitle')}>
      <div className="dcal-header">
        <div>
          <h2 className="dcal-title">{t('deadlineCalTitle')}</h2>
          <p className="dcal-hint dcal-hint-desktop">{t('deadlineCalHint')}</p>
          <p className="dcal-hint dcal-hint-mobile">{t('deadlineCalHintMobile')}</p>
        </div>
        <button type="button" className="ui-btn secondary is-sm" onClick={props.onJumpToday}>{t('today')}</button>
      </div>
      <div className="dcal-month-bar">
        <div className="hcal-stepper">
          <button type="button" className="hcal-nav-btn" aria-label={t('prevMonth')} onClick={() => props.onStepMonth(-1)}>◀</button>
          <span className="dcal-month-label">{t('monthOption', { month: props.monthIndex + 1, year: props.year })}</span>
          <button type="button" className="hcal-nav-btn" aria-label={t('nextMonth')} onClick={() => props.onStepMonth(1)}>▶</button>
        </div>
        <MonthDensityStats tasks={props.tasks} year={props.year} monthIndex={props.monthIndex} todayIso={props.todayIso} />
      </div>
      <HoveredTaskRangeBanner hoveredTask={hoveredTask} />
      <div className="dcal-weekdays" aria-hidden="true">
        {MONDAY_FIRST_DOWS.map((dow) => (
          <div key={dow} className={`dcal-wd${dow === 0 ? ' is-sunday' : ''}`}>{t(`weekdaysShort.${dow}`)}</div>
        ))}
      </div>
      <DeadlineMonthGrid gridCells={gridCells} tasksByDue={tasksByDue} hoveredTask={hoveredTask} todayIso={props.todayIso} selectedDate={props.selectedDate} onToggleDate={props.onToggleDate} />
      <div className="dcal-foot">
        <CalendarLegend />
        <span className="dcal-legend-note">{t('cellLegendNote')}</span>
      </div>
    </section>
  );
}
