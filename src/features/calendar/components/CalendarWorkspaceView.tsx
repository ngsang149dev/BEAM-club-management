'use client';

import { useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ErrorState } from '@/components/ErrorState';
import { CreateTaskModal } from '@/features/tasks/components/CreateTaskModal';
import { TaskDetailDrawer } from '@/features/tasks/components/TaskDetailDrawer';
import { WorkspaceTrashModal } from '@/features/tasks/components/WorkspaceTrashModal';
import { describeTaskError } from '@/features/tasks/error-mapping';
import {
  buildYearCalendar,
  computeCalendarTierCounts,
  filterCalendarTasks,
  packCalendarLanes,
} from '../calendar-math';
import { useCalendarTasks } from '../hooks/useCalendarTasks';
import { useCalendarViewport } from '../hooks/useCalendarViewport';
import { CalendarLegend } from './CalendarLegend';
import { CalendarSplitTopBar } from './CalendarSplitTopBar';
import { CalendarTimeline } from './CalendarTimeline';
import { CalendarToolbar } from './CalendarToolbar';
import { ClubTaskListPane, type SplitTaskStatusTab } from './ClubTaskListPane';
import { DeadlineMonthCalendar } from './DeadlineMonthCalendar';

function CalendarErrorBody({ error, onRetry }: { readonly error: unknown; readonly onRetry: () => void }) {
  const tCal = useTranslations('calendar');
  const tCommon = useTranslations('common');
  const tErr = useTranslations('errors');
  const err = describeTaskError(error);

  return (
    <div className="hcal-error-wrap">
      <ErrorState
        variant="500"
        title={tCal('loadError')}
        description={tErr(err?.key ?? 'unknown')}
        requestId={err?.requestId}
        requestIdLabel={tErr('requestIdLabel')}
        actions={<button type="button" className="ui-btn primary" onClick={onRetry}>{tCommon('retry')}</button>}
      />
    </div>
  );
}

function CalendarModals({
  createOpen,
  trashOpen,
  selectedTaskId,
  onCloseCreate,
  onCloseTrash,
  onCloseTask,
}: {
  readonly createOpen: boolean;
  readonly trashOpen: boolean;
  readonly selectedTaskId: string | null;
  readonly onCloseCreate: () => void;
  readonly onCloseTrash: () => void;
  readonly onCloseTask: () => void;
}) {
  return (
    <>
      {createOpen ? <CreateTaskModal onClose={onCloseCreate} /> : null}
      {trashOpen ? <WorkspaceTrashModal onClose={onCloseTrash} /> : null}
      <TaskDetailDrawer taskId={selectedTaskId} onClose={onCloseTask} />
    </>
  );
}

function useCalendarWorkspaceData() {
  const locale = useLocale();
  const calTasks = useCalendarTasks();
  const { todayIso, state, tasksQuery, departments } = calTasks;
  const calendar = useMemo(
    () => buildYearCalendar(state.year, todayIso, locale === 'en' ? 'en' : 'vi'),
    [state.year, todayIso, locale]
  );
  const isTimelineReady = state.view === 'timeline' && !tasksQuery.isPending && !tasksQuery.isError;
  const viewport = useCalendarViewport(calendar, isTimelineReady);
  const allTasks = useMemo(() => tasksQuery.data?.items ?? [], [tasksQuery.data]);
  const counts = useMemo(() => computeCalendarTierCounts(allTasks, todayIso), [allTasks, todayIso]);
  const filtered = useMemo(() => filterCalendarTasks(allTasks, state.deadlineFilter, todayIso), [allTasks, state.deadlineFilter, todayIso]);
  const packed = useMemo(() => packCalendarLanes(filtered, calendar.yearStartIso, calendar.totalDays), [filtered, calendar.yearStartIso, calendar.totalDays]);

  return {
    calTasks,
    calendar,
    viewport,
    allTasks,
    counts,
    lanes: packed.lanes,
    departments,
    currentVnYear: calTasks.currentVnYear,
    currentVnMonthIndex: Number.parseInt(todayIso.slice(5, 7), 10) - 1,
    hasActiveFilters: Boolean(state.deadlineFilter !== 'all' || state.departmentId || state.q.trim()),
  };
}

function TimelineBodyContent({ data }: { readonly data: ReturnType<typeof useCalendarWorkspaceData> }) {
  const tCommon = useTranslations('common');
  const { tasksQuery, todayIso, openTaskModal, resetFilters } = data.calTasks;

  if (tasksQuery.isPending) return <div className="hcal-loading-wrap"><p className="auth-loading" role="status">{tCommon('loading')}</p></div>;
  if (tasksQuery.isError) return <CalendarErrorBody error={tasksQuery.error} onRetry={() => void tasksQuery.refetch()} />;

  const handleJumpMonthHeader = (mIdx: number) => {
    const mInfo = data.calendar.months[mIdx];
    if (!mInfo) return;
    if (data.viewport.zoomValue < 40) data.viewport.animateZoomTo(50, mInfo.startIndex + mInfo.dayCount / 2);
    else data.viewport.jumpToMonth(mIdx, true);
  };

  return (
    <CalendarTimeline
      scrollerRef={data.viewport.scrollerRef}
      canvasRef={data.viewport.canvasRef}
      calendar={data.calendar}
      zoomTier={data.viewport.zoomTier}
      todayIso={todayIso}
      currentVnMonthIndex={data.currentVnMonthIndex}
      isCurrentYear={data.calTasks.state.year === data.currentVnYear}
      lanes={data.lanes}
      hasActiveFilters={data.hasActiveFilters}
      onScroll={data.viewport.syncMonthFromScroll}
      panHandlers={data.viewport.panHandlers}
      onJumpToMonth={handleJumpMonthHeader}
      onOpenTask={(taskId) => { if (!data.viewport.canSkipClick()) openTaskModal(taskId); }}
      onResetFilters={resetFilters}
    />
  );
}

function scrollSplitListIntoViewOnMobile(container: HTMLElement | null): void {
  if (typeof window === 'undefined' || window.innerWidth >= 1024) return;
  container?.querySelector('.split-list-pane')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function SplitModeSection({
  data,
  onOpenCreate,
  onOpenTrash,
}: {
  readonly data: ReturnType<typeof useCalendarWorkspaceData>;
  readonly onOpenCreate: () => void;
  readonly onOpenTrash: () => void;
}) {
  const tCommon = useTranslations('common');
  const splitBodyRef = useRef<HTMLDivElement>(null);
  const [statusTab, setStatusTab] = useState<SplitTaskStatusTab>('all');
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [calMonth, setCalMonth] = useState(() => ({ year: data.currentVnYear, monthIndex: data.currentVnMonthIndex }));
  const { tasksQuery, todayIso, state, departments, setView, setDepartmentId, setDeadlineFilter, setSearchQuery, setSelectedDate, toggleSelectedDate, openTaskModal, resetFilters } = data.calTasks;

  const stepMonth = (delta: -1 | 1) => setCalMonth((prev) => {
    const next = prev.monthIndex + delta;
    if (next < 0) return { year: prev.year - 1, monthIndex: 11 };
    if (next > 11) return { year: prev.year + 1, monthIndex: 0 };
    return { year: prev.year, monthIndex: next };
  });

  const handleToggleDate = (iso: string) => {
    const isSelecting = state.selectedDate !== iso;
    toggleSelectedDate(iso);
    if (isSelecting) scrollSplitListIntoViewOnMobile(splitBodyRef.current);
  };

  return (
    <>
      <CalendarSplitTopBar view={state.view} showTrashButton onViewChange={setView} onOpenCreate={onOpenCreate} onOpenTrash={onOpenTrash} />
      {tasksQuery.isPending ? (
        <div className="hcal-loading-wrap"><p className="auth-loading" role="status">{tCommon('loading')}</p></div>
      ) : tasksQuery.isError ? (
        <CalendarErrorBody error={tasksQuery.error} onRetry={() => void tasksQuery.refetch()} />
      ) : (
        <div ref={splitBodyRef} className="split-workspace-body">
          <ClubTaskListPane tasks={data.allTasks} departments={departments} todayIso={todayIso} statusTab={statusTab} departmentId={state.departmentId} deadlineFilter={state.deadlineFilter} q={state.q} selectedDate={state.selectedDate} hoveredTaskId={hoveredTaskId} onStatusTabChange={setStatusTab} onDepartmentChange={setDepartmentId} onDeadlineFilterChange={setDeadlineFilter} onSearchChange={setSearchQuery} onClearDate={() => setSelectedDate(null)} onResetFilters={() => { setStatusTab('all'); resetFilters(); }} onHoverTask={setHoveredTaskId} onOpenTask={openTaskModal} />
          <DeadlineMonthCalendar tasks={data.allTasks} year={calMonth.year} monthIndex={calMonth.monthIndex} todayIso={todayIso} selectedDate={state.selectedDate} hoveredTaskId={hoveredTaskId} onStepMonth={stepMonth} onJumpToday={() => setCalMonth({ year: data.currentVnYear, monthIndex: data.currentVnMonthIndex })} onToggleDate={handleToggleDate} />
        </div>
      )}
    </>
  );
}

function TimelineModeSection({
  data,
  onOpenCreate,
  onOpenTrash,
}: {
  readonly data: ReturnType<typeof useCalendarWorkspaceData>;
  readonly onOpenCreate: () => void;
  readonly onOpenTrash: () => void;
}) {
  const { state, setView, setYear, setDeadlineFilter, setDepartmentId, setSearchQuery } = data.calTasks;
  const handleCenterToday = () => {
    if (state.year !== data.currentVnYear) { setYear(data.currentVnYear); return; }
    data.viewport.centerOnToday(true);
  };

  return (
    <>
      <CalendarToolbar view={state.view} year={state.year} selectedMonthIndex={data.viewport.selectedMonthIndex} months={data.calendar.months} zoomValue={data.viewport.zoomValue} zoomTier={data.viewport.zoomTier} counts={data.counts} deadlineFilter={state.deadlineFilter} departmentId={state.departmentId} q={state.q} departments={data.departments} showTrashButton onViewChange={setView} onYearChange={setYear} onSelectMonth={(mIdx) => data.viewport.jumpToMonth(mIdx, true)} onCenterToday={handleCenterToday} onZoomSliderChange={data.viewport.onSliderChange} onZoomPreset={(val) => data.viewport.animateZoomTo(val)} onDeadlineFilterChange={setDeadlineFilter} onDepartmentChange={setDepartmentId} onSearchChange={setSearchQuery} onOpenCreate={onOpenCreate} onOpenTrash={onOpenTrash} />
      <TimelineBodyContent data={data} />
      <CalendarLegend />
    </>
  );
}

export function CalendarWorkspaceView() {
  const tCal = useTranslations('calendar');
  const [createOpen, setCreateOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const data = useCalendarWorkspaceData();
  const { state, closeTaskModal } = data.calTasks;

  return (
    <section className={`hcal-shell${state.view === 'split' ? ' is-split' : ''}`} aria-label={tCal('title')}>
      {state.view === 'split' ? (
        <SplitModeSection data={data} onOpenCreate={() => setCreateOpen(true)} onOpenTrash={() => setTrashOpen(true)} />
      ) : (
        <TimelineModeSection data={data} onOpenCreate={() => setCreateOpen(true)} onOpenTrash={() => setTrashOpen(true)} />
      )}
      <CalendarModals createOpen={createOpen} trashOpen={trashOpen} selectedTaskId={state.selectedTaskId} onCloseCreate={() => setCreateOpen(false)} onCloseTrash={() => setTrashOpen(false)} onCloseTask={closeTaskModal} />
    </section>
  );
}
