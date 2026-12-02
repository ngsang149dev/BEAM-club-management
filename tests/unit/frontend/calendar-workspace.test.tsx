import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import enMessages from '../../../messages/en.json';
import viMessages from '../../../messages/vi.json';
import { ApiClientError, type components } from '@/features/shared/api/client';
import { PermissionsProvider, type PermissionCode } from '@/features/shared/permissions/can';
import { deliverableUrlSchema } from '@/lib/tasks';

const navMocks = vi.hoisted(() => ({
  redirect: vi.fn((target: string) => {
    throw new Error(`NEXT_REDIRECT:${target}`);
  }),
}));

const calendarHookMocks = vi.hoisted(() => ({
  useCalendarTasks: vi.fn(),
}));

const taskHooksMocks = vi.hoisted(() => ({
  useTaskDetailQuery: vi.fn(() => ({ isPending: false, isError: false, error: null, data: undefined, refetch: vi.fn() })),
  useTaskAssigneeMembersQuery: vi.fn(() => ({ isPending: false, isError: false, data: { items: [] } })),
  useTaskDepartmentsQuery: vi.fn(() => ({ isPending: false, isError: false, data: { items: [] } })),
  useUpdateTaskMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
  useReplaceTaskAssigneesMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
  useDeleteTaskMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
  useUpdateTaskHiddenMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
  useUpdateTaskAcceptanceMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
  useCreateTaskDeliverableMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
  useDeleteTaskDeliverableMutation: vi.fn(() => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false, error: null })),
}));

vi.mock('next/navigation', () => ({
  redirect: navMocks.redirect,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/features/calendar/hooks/useCalendarTasks', async () => {
  const actual = await vi.importActual<typeof import('@/features/calendar/hooks/useCalendarTasks')>(
    '@/features/calendar/hooks/useCalendarTasks'
  );
  return { ...actual, useCalendarTasks: calendarHookMocks.useCalendarTasks };
});

vi.mock('@/features/tasks/hooks/useTasks', async () => {
  const actual = await vi.importActual<typeof import('@/features/tasks/hooks/useTasks')>(
    '@/features/tasks/hooks/useTasks'
  );
  return { ...actual, ...taskHooksMocks };
});

vi.mock('@/features/tasks/hooks/useTaskEvents', async () => {
  const actual = await vi.importActual<typeof import('@/features/tasks/hooks/useTaskEvents')>(
    '@/features/tasks/hooks/useTaskEvents'
  );
  return { ...actual, useUndoTaskActionToast: vi.fn(() => vi.fn()) };
});

import BoardsRedirectPage from '@/app/boards/page';
import BoardDetailRedirectPage from '@/app/boards/[id]/page';
import { CalendarWorkspaceView } from '@/features/calendar/components/CalendarWorkspaceView';
import { ClubTaskListPane } from '@/features/calendar/components/ClubTaskListPane';
import { DeadlineMonthCalendar } from '@/features/calendar/components/DeadlineMonthCalendar';
import {
  buildCalendarSearchParams,
  buildCalendarTasksQueryParams,
  parseCalendarDateParam,
  parseCalendarUrlState,
} from '@/features/calendar/hooks/useCalendarTasks';
import { resolveAssignedDepartmentLeads } from '@/features/tasks/drawer-helpers';
import { TaskAcceptanceSection } from '@/features/tasks/components/TaskAcceptanceSection';
import { TaskDeliverablesSection } from '@/features/tasks/components/TaskDeliverablesSection';
import { TaskStatusSection } from '@/features/tasks/components/TaskStatusSection';

type TaskDto = components['schemas']['TaskDto'];
type DepartmentDto = components['schemas']['DepartmentDto'];

const DEPT_MEDIA: DepartmentDto = {
  id: 'd-media',
  name: 'Truyền thông',
  lead: { id: 'u-lead', fullName: 'Tran Thi B', isActive: true, leftAt: null, departments: [] },
  memberCount: 5,
  boardCount: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const SAMPLE_TASKS: TaskDto[] = [
  {
    id: 't-over',
    boardId: 'b-1',
    columnId: 'c-1',
    title: 'Thiết kế poster',
    description: null,
    startAt: '2026-11-10T03:00:00Z',
    dueAt: '2026-11-18T10:00:00Z',
    isCompleted: false,
    completedAt: null,
    priority: 2,
    position: 1,
    isHidden: true,
    version: 2,
    deletedAt: null,
    assignees: [{ id: 'u-me', fullName: 'Nguyen Van A', isActive: true, leftAt: null, departments: [], acceptedAt: '2026-11-12T08:00:00Z' }],
    assignedDepartments: [{ id: 'd-media', name: 'Truyền thông' }],
    deliverables: [
      {
        id: 'del-1',
        title: 'Figma Poster v1',
        url: 'https://figma.com/file/abc',
        submittedBy: { id: 'u-me', fullName: 'Nguyen Van A', isActive: true, leftAt: null, departments: [] },
        createdAt: '2026-11-14T08:00:00Z',
      },
    ],
    deliverableCount: 1,
    creator: { id: 'u-c', fullName: 'Le Van C', isActive: true, leftAt: null, departments: [] },
    commentCount: 1,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-14T08:00:00Z',
  },
  {
    id: 't-done',
    boardId: 'b-1',
    columnId: 'c-2',
    title: 'Duyệt nội dung',
    description: null,
    startAt: '2026-11-19T03:00:00Z',
    dueAt: '2026-11-22T10:00:00Z',
    isCompleted: true,
    completedAt: '2026-11-19T12:00:00Z',
    priority: 1,
    position: 2,
    isHidden: false,
    version: 1,
    deletedAt: null,
    assignees: [],
    assignedDepartments: [],
    deliverables: [],
    deliverableCount: 0,
    creator: { id: 'u-c', fullName: 'Le Van C', isActive: true, leftAt: null, departments: [] },
    commentCount: 0,
    createdAt: '2026-11-02T00:00:00Z',
    updatedAt: '2026-11-19T12:00:00Z',
  },
];

function makeHookValue(overrides: {
  view?: 'split' | 'timeline';
  selectedDate?: string | null;
  tasks?: TaskDto[];
  isPending?: boolean;
  isError?: boolean;
  error?: unknown;
} = {}) {
  return {
    todayIso: '2026-11-20',
    currentVnYear: 2026,
    state: {
      view: overrides.view ?? 'split',
      year: 2026,
      deadlineFilter: 'all' as const,
      departmentId: '',
      q: '',
      selectedDate: overrides.selectedDate ?? null,
      selectedTaskId: null,
    },
    tasksQuery: {
      isPending: overrides.isPending ?? false,
      isError: overrides.isError ?? false,
      error: overrides.error ?? null,
      refetch: vi.fn(),
      data: overrides.isPending || overrides.isError
        ? undefined
        : { items: overrides.tasks ?? SAMPLE_TASKS, meta: { nextCursor: null, limit: 200 } },
    },
    departments: [DEPT_MEDIA],
    setView: vi.fn(),
    setYear: vi.fn(),
    setDeadlineFilter: vi.fn(),
    setDepartmentId: vi.fn(),
    setSearchQuery: vi.fn(),
    setSelectedDate: vi.fn(),
    toggleSelectedDate: vi.fn(),
    openTaskModal: vi.fn(),
    closeTaskModal: vi.fn(),
    resetFilters: vi.fn(),
  };
}

function renderWithIntl(node: ReactNode, opts: { permissions?: PermissionCode[]; isAdmin?: boolean; locale?: 'vi' | 'en' } = {}) {
  const locale = opts.locale ?? 'vi';
  const qc = new QueryClient();
  return renderToStaticMarkup(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale={locale} messages={locale === 'vi' ? viMessages : enMessages} timeZone="Asia/Ho_Chi_Minh">
        <PermissionsProvider isAdmin={opts.isAdmin ?? false} permissions={opts.permissions ?? []}>{node}</PermissionsProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

describe('CalendarWorkspaceView Split & Timeline + CR-15-02 components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calendarHookMocks.useCalendarTasks.mockReturnValue(makeHookValue());
  });

  it('defaults to Split view with ClubTaskListPane (~58%), DeadlineMonthCalendar (~42%), mode switch, 0 PII & permissions', () => {
    const htmlVi = renderWithIntl(<CalendarWorkspaceView />, { permissions: ['task.create', 'task.delete'] });
    expect(htmlVi).toContain('hcal-shell is-split');
    expect(htmlVi).toContain('Chia đôi: Full Task + Lịch');
    expect(htmlVi).toContain('Timeline ngang');
    expect(htmlVi).toContain('Danh sách công việc toàn CLB');
    expect(htmlVi).toContain('2 việc');
    expect(htmlVi).toContain('Tất cả (2)');
    expect(htmlVi).toContain('Đang làm (1)');
    expect(htmlVi).toContain('Đã xong (1)');
    expect(htmlVi).toContain('data-task-id="t-over"');
    expect(htmlVi).toContain('split-task-row deadline-overdue');
    expect(htmlVi).toContain('split-task-row deadline-done');
    expect(htmlVi).toContain('Thiết kế poster');
    expect(htmlVi).toContain('1/1 đã nhận');
    expect(htmlVi).toContain('1 SP');
    expect(htmlVi).toContain('Lịch theo dõi Deadline');
    expect(htmlVi).toContain('Tháng 11 / 2026');
    expect(htmlVi).toContain('data-date="2026-11-18"');
    expect(htmlVi).toContain('Tạo công việc');
    expect(htmlVi).toContain('Thùng rác');
    expect(htmlVi).not.toContain('@eiu.edu.vn');
    expect(htmlVi).not.toContain('id="hcal-scroller"');

    const htmlNoCreate = renderWithIntl(<CalendarWorkspaceView />, { locale: 'en', permissions: [] });
    expect(htmlNoCreate).toContain('Split: Club Tasks + Calendar');
    expect(htmlNoCreate).toContain('Horizontal timeline');
    expect(htmlNoCreate).toContain('Club-wide task list');
    expect(htmlNoCreate).toContain('Deadline Calendar');
    expect(htmlNoCreate).not.toContain('New task');
    expect(htmlNoCreate).not.toContain('Trash');
  });

  it('renders selected date filter chip, hover range highlight, and target due badge in Split components', () => {
    const listHtml = renderWithIntl(
      <ClubTaskListPane
        tasks={SAMPLE_TASKS}
        departments={[DEPT_MEDIA]}
        todayIso="2026-11-20"
        statusTab="all"
        departmentId=""
        deadlineFilter="all"
        q=""
        selectedDate="2026-11-18"
        hoveredTaskId="t-over"
        onStatusTabChange={vi.fn()}
        onDepartmentChange={vi.fn()}
        onDeadlineFilterChange={vi.fn()}
        onSearchChange={vi.fn()}
        onClearDate={vi.fn()}
        onResetFilters={vi.fn()}
        onHoverTask={vi.fn()}
        onOpenTask={vi.fn()}
      />
    );
    expect(listHtml).toContain('Đang lọc hạn chót ngày 18/11/2026 (1 việc)');
    expect(listHtml).toContain('Xem lại toàn bộ');
    expect(listHtml).toContain('Thiết kế poster');
    expect(listHtml).not.toContain('Duyệt nội dung');

    const calHtml = renderWithIntl(
      <DeadlineMonthCalendar
        tasks={SAMPLE_TASKS}
        year={2026}
        monthIndex={10}
        todayIso="2026-11-20"
        selectedDate="2026-11-18"
        hoveredTaskId="t-over"
        onStepMonth={vi.fn()}
        onJumpToday={vi.fn()}
        onToggleDate={vi.fn()}
      />
    );
    expect(calHtml).toContain('10/11 → 18/11');
    expect(calHtml).toContain('is-in-span');
    expect(calHtml).toContain('is-selected');
    expect(calHtml).toContain('dcal-due-target');
    expect(calHtml).toContain('Hạn');
    expect(calHtml).toContain('1 quá hạn');
    expect(calHtml).toContain('2 hạn trong tháng');
    expect((calHtml.match(/class="dcal-cell[ "]/g) ?? [])).toHaveLength(42);
    expect((calHtml.match(/data-date="/g) ?? [])).toHaveLength(42);
  });

  it('renders horizontal timeline mode when view="timeline" with zoom controls and filters', () => {
    calendarHookMocks.useCalendarTasks.mockReturnValue(makeHookValue({ view: 'timeline' }));
    const htmlVi = renderWithIntl(<CalendarWorkspaceView />, { permissions: ['task.create', 'task.delete'] });
    expect(htmlVi).toContain('hcal-shell');
    expect(htmlVi).not.toContain('hcal-shell is-split');
    expect(htmlVi).toContain('id="hcal-scroller"');
    expect(htmlVi).toContain('data-zoom-tier="week"');
    expect(htmlVi).toContain('type="range"');
    expect(htmlVi).toContain('value="100"');
    expect(htmlVi).toContain('Tất cả (2)');
    expect(htmlVi).toContain('Quá hạn (1)');
    expect(htmlVi).toContain('Hoàn thành (1)');
    expect(htmlVi).toContain('deadline-overdue');
    expect(htmlVi).toContain('deadline-done');
    expect(htmlVi).not.toContain('prio-p2');
  });

  it('renders loading/error states and parses split/timeline URL & query helpers accurately', () => {
    calendarHookMocks.useCalendarTasks.mockReturnValueOnce(makeHookValue({ isPending: true }));
    expect(renderWithIntl(<CalendarWorkspaceView />)).toContain('hcal-loading');

    calendarHookMocks.useCalendarTasks.mockReturnValueOnce(
      makeHookValue({
        isError: true,
        error: new ApiClientError({ status: 500, code: 'INTERNAL_ERROR', messageKey: 'errors.500.title', details: {}, requestId: 'req-cal-500' }),
      })
    );
    const errHtml = renderWithIntl(<CalendarWorkspaceView />);
    expect(errHtml).toContain('req-cal-500');
    expect(errHtml).toContain('Thử lại');

    expect(parseCalendarDateParam('2026-12-01')).toBe('2026-12-01');
    expect(parseCalendarDateParam('2026-02-30')).toBeNull();
    expect(parseCalendarDateParam('invalid')).toBeNull();

    const parsedDefault = parseCalendarUrlState(new URLSearchParams('year=2027&deadline=urgent&dept=d-1&q=poster&task=t-9'), 2026);
    expect(parsedDefault).toEqual({
      view: 'split',
      year: 2027,
      deadlineFilter: 'urgent',
      departmentId: 'd-1',
      q: 'poster',
      selectedDate: null,
      selectedTaskId: 't-9',
    });
    expect(buildCalendarSearchParams(parsedDefault, 2026).toString()).toBe('year=2027&deadline=urgent&dept=d-1&q=poster&task=t-9');

    const parsedTimeline = parseCalendarUrlState(new URLSearchParams('view=timeline&date=2026-12-04'), 2026);
    expect(parsedTimeline).toMatchObject({ view: 'timeline', selectedDate: '2026-12-04' });
    expect(buildCalendarSearchParams(parsedTimeline, 2026).toString()).toBe('view=timeline&date=2026-12-04');

    const splitQuery = buildCalendarTasksQueryParams(2026, 'd-1', ' poster ', 'split');
    expect(splitQuery).toEqual({ departmentId: 'd-1', q: 'poster', sortBy: 'dueAt', sortOrder: 'asc', limit: 200 });
    expect('from' in splitQuery).toBe(false);
    expect('to' in splitQuery).toBe(false);

    const timelineQuery = buildCalendarTasksQueryParams(2026, 'd-1', ' poster ', 'timeline');
    expect(timelineQuery).toMatchObject({
      from: '2025-12-31T17:00:00.000Z',
      to: '2026-12-31T16:59:59.999Z',
      departmentId: 'd-1',
      q: 'poster',
      limit: 200,
    });
  });

  it('renders acceptance switch + department lead banner without PII, deliverables with safe external links, and status controls', () => {
    const acceptHtml = renderWithIntl(
      <TaskAcceptanceSection task={SAMPLE_TASKS[0]!} isAssigned currentUserId="u-me" departments={[DEPT_MEDIA]} />
    );
    expect(acceptHtml).toContain('role="switch"');
    expect(acceptHtml).toContain('aria-checked="true"');
    expect(acceptHtml).toContain('1/1 đã nhận');
    expect(acceptHtml).toContain('Nguyen Van A');
    expect(acceptHtml).toContain('✓ Đã nhận · 15:00 12-11');
    expect(acceptHtml).not.toContain('@eiu.edu.vn');

    expect(
      resolveAssignedDepartmentLeads(
        [{ id: 'd-media', name: 'Truyền thông' }, { id: 'd-old', name: 'Cũ' }],
        [
          DEPT_MEDIA,
          { ...DEPT_MEDIA, id: 'd-old', name: 'Cũ', lead: { id: 'u-old', fullName: 'Pham C', isActive: false, leftAt: '2026-01-01T00:00:00Z', departments: [] } },
        ],
        '(đã rời)'
      )
    ).toEqual(['Tran Thi B', 'Pham C (đã rời)']);

    const delivEditableHtml = renderWithIntl(
      <TaskDeliverablesSection task={SAMPLE_TASKS[0]!} canSubmit currentUserId="u-me" isAdmin={false} canUpdateAny={false} departments={[DEPT_MEDIA]} />
    );
    expect(delivEditableHtml).toContain('href="https://figma.com/file/abc"');
    expect(delivEditableHtml).toContain('target="_blank"');
    expect(delivEditableHtml).toContain('rel="noopener noreferrer"');
    expect(delivEditableHtml).toContain('Xóa');
    expect(delivEditableHtml).toContain('Tran Thi B');

    const delivReadOnlyHtml = renderWithIntl(
      <TaskDeliverablesSection task={SAMPLE_TASKS[0]!} canSubmit={false} currentUserId="u-other" isAdmin={false} canUpdateAny={false} departments={[DEPT_MEDIA]} />
    );
    expect(delivReadOnlyHtml).not.toContain('Xóa');
    expect(delivReadOnlyHtml).not.toContain('type="url"');

    expect(deliverableUrlSchema.safeParse('https://drive.google.com/file/d/1').success).toBe(true);
    expect(deliverableUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);

    expect(renderWithIntl(<TaskStatusSection task={SAMPLE_TASKS[0]!} canEdit onReload={vi.fn()} />)).toContain('<select');
    expect(renderWithIntl(<TaskStatusSection task={SAMPLE_TASKS[1]!} canEdit={false} onReload={vi.fn()} />)).toContain('task-status-pill is-done');
  });

  it('redirects /boards and /boards/[id] server routes to /tasks preserving ?task=', async () => {
    expect(() => BoardsRedirectPage()).toThrow('NEXT_REDIRECT:/tasks');
    await expect(BoardDetailRedirectPage({ searchParams: Promise.resolve({ task: 't-42' }) })).rejects.toThrow('NEXT_REDIRECT:/tasks?task=t-42');
    await expect(BoardDetailRedirectPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_REDIRECT:/tasks');
  });
});
