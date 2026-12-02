'use client';

import { useTranslations } from 'next-intl';
import { TrashBinIcon } from '@/components/TrashIcons';
import { Can } from '@/features/shared/permissions/can';
import type { CalendarViewMode } from '../hooks/useCalendarTasks';

export function CalendarViewModeSwitch({
  view,
  onViewChange,
}: {
  readonly view: CalendarViewMode;
  readonly onViewChange: (view: CalendarViewMode) => void;
}) {
  const t = useTranslations('calendar');

  return (
    <div className="hcal-view-switch" role="tablist" aria-label={t('viewModeAriaLabel')}>
      <button
        type="button"
        role="tab"
        aria-selected={view === 'split'}
        className={`hcal-view-btn${view === 'split' ? ' is-active' : ''}`}
        onClick={() => onViewChange('split')}
      >
        {t('viewSplit')}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={view === 'timeline'}
        className={`hcal-view-btn${view === 'timeline' ? ' is-active' : ''}`}
        onClick={() => onViewChange('timeline')}
      >
        {t('viewTimeline')}
      </button>
    </div>
  );
}

export function CalendarWorkspaceActions({
  showTrashButton,
  onOpenTrash,
  onOpenCreate,
}: {
  readonly showTrashButton: boolean;
  readonly onOpenTrash: () => void;
  readonly onOpenCreate: () => void;
}) {
  const t = useTranslations('calendar');

  return (
    <>
      {showTrashButton ? (
        <Can permission="task.delete">
          <button
            type="button"
            className="ui-icon-btn hcal-trash-btn"
            aria-label={t('openTrash')}
            title={t('openTrash')}
            onClick={onOpenTrash}
          >
            <TrashBinIcon size={16} />
          </button>
        </Can>
      ) : null}
      <Can permission="task.create">
        <button type="button" className="ui-btn primary is-sm" onClick={onOpenCreate}>
          + {t('createTask')}
        </button>
      </Can>
    </>
  );
}

export function CalendarSplitTopBar({
  view,
  showTrashButton,
  onViewChange,
  onOpenTrash,
  onOpenCreate,
}: {
  readonly view: CalendarViewMode;
  readonly showTrashButton: boolean;
  readonly onViewChange: (view: CalendarViewMode) => void;
  readonly onOpenTrash: () => void;
  readonly onOpenCreate: () => void;
}) {
  const t = useTranslations('calendar');

  return (
    <div className="split-topbar">
      <span className="split-hidden-note">{t('hiddenVisibilityNote')}</span>
      <div className="split-topbar-actions">
        <CalendarViewModeSwitch view={view} onViewChange={onViewChange} />
        <CalendarWorkspaceActions
          showTrashButton={showTrashButton}
          onOpenTrash={onOpenTrash}
          onOpenCreate={onOpenCreate}
        />
      </div>
    </div>
  );
}
