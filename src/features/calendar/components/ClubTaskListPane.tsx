'use client';

import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/MemberAvatar';
import { TaskDeadlineBadge } from '@/features/tasks/components/TaskPriorityBadge';
import {
  formatShortVnDate,
  formatTaskDueDate,
  utcIsoToHoChiMinhInput,
} from '@/features/tasks/formatters';
import type { DepartmentDto, TaskDto } from '@/features/tasks/hooks/useTasks';
import {
  getCalendarDeadlineTier,
  sortTasksForSplitList,
  type CalendarDeadlineFilter,
} from '../calendar-math';

export type SplitTaskStatusTab = 'all' | 'active' | 'done';

const URGENCY_OPTIONS: readonly { readonly id: CalendarDeadlineFilter; readonly key: string }[] = [
  { id: 'all', key: 'urgencyAll' },
  { id: 'overdue', key: 'urgencyOverdue' },
  { id: 'urgent', key: 'urgencyUrgent' },
  { id: 'soon', key: 'urgencySoon' },
  { id: 'safe', key: 'urgencySafe' },
  { id: 'done', key: 'urgencyDone' },
];

function HiddenTaskLockIcon() {
  return (
    <svg className="ic hcal-task-lock" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function formatIsoDisplayDate(iso: string): string {
  return iso.length >= 10 ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso;
}

function computeSplitListData(params: {
  readonly tasks: readonly TaskDto[];
  readonly departmentId: string;
  readonly deadlineFilter: CalendarDeadlineFilter;
  readonly selectedDate: string | null;
  readonly statusTab: SplitTaskStatusTab;
  readonly todayIso: string;
}) {
  const { tasks, departmentId, deadlineFilter, selectedDate, statusTab, todayIso } = params;
  const baseTasks = tasks.filter((task) => {
    if (departmentId && !task.assignedDepartments.some((d) => d.id === departmentId)) return false;
    if (selectedDate && utcIsoToHoChiMinhInput(task.dueAt) !== selectedDate) return false;
    if (deadlineFilter !== 'all' && getCalendarDeadlineTier(task, todayIso) !== deadlineFilter) return false;
    return true;
  });
  const activeCount = baseTasks.filter((t) => !t.isCompleted).length;
  const doneCount = baseTasks.length - activeCount;
  const tabTasks =
    statusTab === 'active'
      ? baseTasks.filter((t) => !t.isCompleted)
      : statusTab === 'done'
        ? baseTasks.filter((t) => t.isCompleted)
        : baseTasks;
  return { allCount: baseTasks.length, activeCount, doneCount, visibleTasks: sortTasksForSplitList(tabTasks) };
}

function SplitStatusTabs({
  statusTab,
  allCount,
  activeCount,
  doneCount,
  onStatusTabChange,
}: {
  readonly statusTab: SplitTaskStatusTab;
  readonly allCount: number;
  readonly activeCount: number;
  readonly doneCount: number;
  readonly onStatusTabChange: (tab: SplitTaskStatusTab) => void;
}) {
  const t = useTranslations('calendar');
  const tabs: readonly { readonly id: SplitTaskStatusTab; readonly label: string }[] = [
    { id: 'all', label: t('statusTabAll', { count: allCount }) },
    { id: 'active', label: t('statusTabActive', { count: activeCount }) },
    { id: 'done', label: t('statusTabDone', { count: doneCount }) },
  ];

  return (
    <div className="split-status-tabs" role="tablist" aria-label={t('statusTabAriaLabel')}>
      {tabs.map((tab) => (
        <button key={tab.id} type="button" role="tab" aria-selected={statusTab === tab.id} className={`split-status-tab${statusTab === tab.id ? ' is-active' : ''}`} onClick={() => onStatusTabChange(tab.id)}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function SplitFilterControls({
  departmentId,
  deadlineFilter,
  q,
  departments,
  onDepartmentChange,
  onDeadlineFilterChange,
  onSearchChange,
}: {
  readonly departmentId: string;
  readonly deadlineFilter: CalendarDeadlineFilter;
  readonly q: string;
  readonly departments: readonly DepartmentDto[];
  readonly onDepartmentChange: (departmentId: string) => void;
  readonly onDeadlineFilterChange: (filter: CalendarDeadlineFilter) => void;
  readonly onSearchChange: (q: string) => void;
}) {
  const t = useTranslations('calendar');

  return (
    <div className="split-filter-row">
      <select className="ui-select split-dept-select" value={departmentId} aria-label={t('departmentFilterLabel')} onChange={(e) => onDepartmentChange(e.target.value)}>
        <option value="">{t('allDepartments')}</option>
        {departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
      </select>
      <select className="ui-select split-urgency-select" value={deadlineFilter} aria-label={t('urgencyFilterLabel')} onChange={(e) => onDeadlineFilterChange(e.target.value as CalendarDeadlineFilter)}>
        {URGENCY_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{t(opt.key)}</option>)}
      </select>
      <input type="search" className="ui-input split-search-input" value={q} placeholder={t('searchPlaceholder')} aria-label={t('searchLabel')} onChange={(e) => onSearchChange(e.target.value)} />
    </div>
  );
}

function SplitAssigneeStack({ task }: { readonly task: TaskDto }) {
  const t = useTranslations('calendar');
  const accepted = task.assignees.filter((a) => Boolean(a.acceptedAt)).length;
  const total = task.assignees.length;
  const visibleAssignees = task.assignees.slice(0, 3);
  const extraCount = total - visibleAssignees.length;

  return (
    <div className="split-row-progress">
      {total > 0 ? (
        <div className="split-avatar-stack" title={task.assignees.map((a) => a.fullName).join(', ')}>
          {visibleAssignees.map((person) => (
            <MemberAvatar key={person.id} memberId={person.id} fullName={person.fullName} avatarUrl={person.avatarUrl} isActive={person.isActive} size="xs" />
          ))}
          {extraCount > 0 ? <span className="split-avatar-extra">+{extraCount}</span> : null}
        </div>
      ) : null}
      <span className={`split-accept-chip${total > 0 && accepted === total ? ' is-accepted' : ' is-pending'}`}>
        {total > 0 ? t('acceptedRatio', { accepted, total }) : t('unassignedMeta')}
      </span>
      {task.deliverableCount > 0 ? <span className="split-deliv-chip">{t('deliverableShortCount', { count: task.deliverableCount })}</span> : null}
    </div>
  );
}

function SplitTaskRow({
  task,
  todayIso,
  locale,
  isHovered,
  onHoverTask,
  onOpenTask,
}: {
  readonly task: TaskDto;
  readonly todayIso: string;
  readonly locale: string;
  readonly isHovered: boolean;
  readonly onHoverTask: (taskId: string | null) => void;
  readonly onOpenTask: (taskId: string) => void;
}) {
  const t = useTranslations('calendar');
  const tier = getCalendarDeadlineTier(task, todayIso);
  const deptLabel = task.assignedDepartments.map((d) => d.name).join(', ') || t('clubWideDept');

  return (
    <button
      type="button"
      data-task-id={task.id}
      className={`split-task-row deadline-${tier}${isHovered ? ' is-hovered' : ''}`}
      onMouseEnter={() => onHoverTask(task.id)}
      onMouseLeave={() => onHoverTask(null)}
      onFocus={() => onHoverTask(task.id)}
      onBlur={() => onHoverTask(null)}
      onClick={() => onOpenTask(task.id)}
    >
      <span className="split-row-main">
        <span className="split-row-title-line">
          {task.isHidden ? <HiddenTaskLockIcon /> : null}
          <span className={`split-row-title${task.isCompleted ? ' is-done' : ''}`}>{task.title}</span>
        </span>
        <span className="split-row-meta">
          <span className="split-dept-pill">{deptLabel}</span>
          <span className="split-date-span mono">{formatShortVnDate(task.startAt)} → {formatShortVnDate(task.dueAt)}</span>
        </span>
      </span>
      <SplitAssigneeStack task={task} />
      <span className="split-row-due">
        <TaskDeadlineBadge dueAt={task.dueAt} isCompleted={task.isCompleted} todayIso={todayIso} />
        <span className="split-due-date mono">{formatTaskDueDate(task.dueAt, locale)}</span>
      </span>
    </button>
  );
}

function SplitListBody({
  visibleTasks,
  todayIso,
  locale,
  hoveredTaskId,
  hasFilters,
  onHoverTask,
  onOpenTask,
  onResetFilters,
}: {
  readonly visibleTasks: readonly TaskDto[];
  readonly todayIso: string;
  readonly locale: string;
  readonly hoveredTaskId: string | null;
  readonly hasFilters: boolean;
  readonly onHoverTask: (taskId: string | null) => void;
  readonly onOpenTask: (taskId: string) => void;
  readonly onResetFilters: () => void;
}) {
  const t = useTranslations('calendar');
  if (visibleTasks.length === 0) {
    return (
      <div className="split-empty-state">
        <p className="split-empty-title">{t('emptySplitListTitle')}</p>
        <p className="split-empty-hint">{t('emptySplitListHint')}</p>
        {hasFilters ? <button type="button" className="ui-btn secondary is-sm" onClick={onResetFilters}>{t('resetFilters')}</button> : null}
      </div>
    );
  }
  return (
    <div className="split-task-list">
      {visibleTasks.map((task) => (
        <SplitTaskRow key={task.id} task={task} todayIso={todayIso} locale={locale} isHovered={hoveredTaskId === task.id} onHoverTask={onHoverTask} onOpenTask={onOpenTask} />
      ))}
    </div>
  );
}

export interface ClubTaskListPaneProps {
  readonly tasks: readonly TaskDto[];
  readonly departments: readonly DepartmentDto[];
  readonly todayIso: string;
  readonly statusTab: SplitTaskStatusTab;
  readonly departmentId: string;
  readonly deadlineFilter: CalendarDeadlineFilter;
  readonly q: string;
  readonly selectedDate: string | null;
  readonly hoveredTaskId: string | null;
  readonly onStatusTabChange: (tab: SplitTaskStatusTab) => void;
  readonly onDepartmentChange: (departmentId: string) => void;
  readonly onDeadlineFilterChange: (filter: CalendarDeadlineFilter) => void;
  readonly onSearchChange: (q: string) => void;
  readonly onClearDate: () => void;
  readonly onResetFilters: () => void;
  readonly onHoverTask: (taskId: string | null) => void;
  readonly onOpenTask: (taskId: string) => void;
}

export function ClubTaskListPane(props: ClubTaskListPaneProps) {
  const locale = useLocale();
  const t = useTranslations('calendar');
  const { allCount, activeCount, doneCount, visibleTasks } = computeSplitListData(props);
  const hasFilters = Boolean(props.departmentId || props.deadlineFilter !== 'all' || props.q.trim() || props.selectedDate || props.statusTab !== 'all');

  return (
    <section className="split-pane split-list-pane" aria-label={t('fullListTitle')}>
      <div className="split-pane-head">
        <div className="split-head-top">
          <div className="split-title-group">
            <h2 className="split-pane-title">{t('fullListTitle')}</h2>
            <span className="split-count-chip">{t('clubVisibleCount', { count: visibleTasks.length })}</span>
          </div>
          <SplitStatusTabs statusTab={props.statusTab} allCount={allCount} activeCount={activeCount} doneCount={doneCount} onStatusTabChange={props.onStatusTabChange} />
        </div>
        <SplitFilterControls departmentId={props.departmentId} deadlineFilter={props.deadlineFilter} q={props.q} departments={props.departments} onDepartmentChange={props.onDepartmentChange} onDeadlineFilterChange={props.onDeadlineFilterChange} onSearchChange={props.onSearchChange} />
        {props.selectedDate ? (
          <div className="split-date-chip-bar" role="status">
            <span>{t('selectedDateChip', { date: formatIsoDisplayDate(props.selectedDate), count: visibleTasks.length })}</span>
            <button type="button" className="ui-btn secondary is-sm" onClick={props.onClearDate}>✕ {t('clearDateFilter')}</button>
          </div>
        ) : null}
      </div>
      <div className="split-list-cols" aria-hidden="true">
        <span>{t('colTaskAndDept')}</span>
        <span>{t('colAssigneesProgress')}</span>
        <span className="is-right">{t('colDeadline')}</span>
      </div>
      <div className="split-list-scroll">
        <SplitListBody visibleTasks={visibleTasks} todayIso={props.todayIso} locale={locale} hoveredTaskId={props.hoveredTaskId} hasFilters={hasFilters} onHoverTask={props.onHoverTask} onOpenTask={props.onOpenTask} onResetFilters={props.onResetFilters} />
      </div>
    </section>
  );
}
