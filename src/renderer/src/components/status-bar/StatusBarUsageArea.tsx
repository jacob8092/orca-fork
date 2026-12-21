import React, { useId } from 'react'
import { lazyWithPreload } from '@/app-shell/startup/lazy-with-retry'
import { Loader2, RefreshCw } from 'lucide-react'
import { RecoverableRenderErrorBoundary } from '@/components/error-boundaries/RecoverableRenderErrorBoundary'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { STATUS_BAR_CONTEXT_MENU_EXEMPT_PROPS } from './composition/status-bar-context-menu-policy'
import { StatusBarUsageEmptyCta } from './usage/StatusBarUsageEmptyCta'
import { StatusBarUsageChangeNotices } from './usage/StatusBarUsageChangeNotices'
import { isUsageDialogTarget } from './usage/ProviderDetailsMenu'
import { isUsageOptionsMenuTarget } from './usage/UsageOptionsMenu'
import { getUsageChipDescription } from './usage/UsageErrorAlert'
import type { useStatusBarController } from './composition/use-status-bar-controller'

type StatusBarController = NonNullable<ReturnType<typeof useStatusBarController>>

// A failed menu chunk stays inside the menu's own boundary instead of reloading the window.
const StatusBarUsageMenuPanel = lazyWithPreload(
  () =>
    import('./usage/StatusBarUsageMenuPanel').then((module) => ({
      default: module.StatusBarUsageMenuPanel
    })),
  { reloadKey: 'status-bar-usage-menu', canRecover: () => false }
)

/** The status bar's usage chips, their roster popover and the refresh button. */
export function StatusBarUsageArea({
  controller
}: {
  controller: StatusBarController
}): React.JSX.Element {
  const t = useTranslate()
  const {
    anyFetching,
    anyVisible,
    handleRefresh,
    handleUsageMenuOpenChange,
    hasVisibleUsageMeters,
    isEmptyUsageState,
    isRefreshing,
    remoteOwner,
    rosterProviders,
    showEmptyUsageCta,
    statusBarUsageMode,
    usageSurface,
    usageMenuFocusHandoff,
    usageMenuOpen
  } = controller
  // Why: chips show errors as bare alerts, so the menu button carries their messages for keyboard users.
  const alertDescriptionId = useId()
  const alertDescription = rosterProviders
    .map((p) => getUsageChipDescription(p, t))
    .filter(Boolean)
    .join('. ')
  // Why the setting, not usageMode: the measured gap and label must not depend on the layout choice.
  const compactBar = statusBarUsageMode === 'compact'

  // Why: usage gives way first, but keeps enough width to stay clickable; its popover holds
  // every provider. Its form is chosen from widths measured off-layout (see useUsageRowWidths).
  return (
    <div
      data-usage-area=""
      className={cn(
        'relative flex flex-1 items-center overflow-clip [overflow-clip-margin:3px] text-[11px]',
        hasVisibleUsageMeters ? 'min-w-16' : 'min-w-0'
      )}
    >
      <div data-usage-row="" className="flex shrink-0 items-center gap-3">
        {isEmptyUsageState ? (
          showEmptyUsageCta ? (
            <StatusBarUsageEmptyCta remoteOwner={remoteOwner} />
          ) : null
        ) : usageSurface === 'menu' ? (
          <StatusBarUsageChangeNotices hasVisibleUsageMeters={hasVisibleUsageMeters}>
            <DropdownMenu
              open={usageMenuOpen}
              onOpenChange={handleUsageMenuOpenChange}
              modal={false}
            >
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-usage-trigger=""
                  onPointerEnter={StatusBarUsageMenuPanel.preload}
                  onFocus={StatusBarUsageMenuPanel.preload}
                  className={cn(
                    'inline-flex items-center rounded px-1 py-0.5',
                    compactBar ? 'gap-3.5' : 'gap-3'
                  )}
                  aria-label={t('auto.components.status.bar.UsageRosterPanel.title', 'Usage')}
                  aria-describedby={alertDescription ? alertDescriptionId : undefined}
                  title={remoteOwner?.label}
                >
                  {alertDescription ? (
                    <span id={alertDescriptionId} className="sr-only">
                      {alertDescription}
                    </span>
                  ) : null}
                  <span className="text-muted-foreground">
                    {t('auto.components.status.bar.UsageRosterPanel.title', 'Usage')}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                {...STATUS_BAR_CONTEXT_MENU_EXEMPT_PROPS}
                side="top"
                align="start"
                sideOffset={8}
                // Reserve footer height so the popover and drill-in submenus stay above the status bar.
                collisionPadding={{ top: 8, bottom: 32, left: 8, right: 8 }}
                variant="picker"
                className="w-[440px] max-w-[calc(100vw-1rem)]"
                onInteractOutside={(event) => {
                  if (isUsageDialogTarget(event.target) || isUsageOptionsMenuTarget(event.target)) {
                    event.preventDefault()
                  }
                }}
                onPointerDownOutside={(event) => {
                  if (isUsageDialogTarget(event.target) || isUsageOptionsMenuTarget(event.target)) {
                    event.preventDefault()
                    return
                  }
                  usageMenuFocusHandoff.onPointerDownOutside()
                }}
                onCloseAutoFocus={usageMenuFocusHandoff.onCloseAutoFocus}
              >
                <RecoverableRenderErrorBoundary
                  boundaryId="status-bar.usage-menu"
                  surface="overlay"
                  compact
                >
                  <StatusBarUsageMenuPanel.WithFallback
                    recoveryEnabled={false}
                    fallback={
                      <div className="flex h-9 items-center justify-center text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                      </div>
                    }
                    controller={controller}
                  />
                </RecoverableRenderErrorBoundary>
              </DropdownMenuContent>
            </DropdownMenu>
          </StatusBarUsageChangeNotices>
        ) : null}
        {anyVisible && !isEmptyUsageState && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                data-usage-refresh=""
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
                aria-label={t(
                  'auto.components.status.bar.StatusBar.3325d996cb',
                  'Refresh rate limits'
                )}
              >
                <RefreshCw
                  size={11}
                  className={isRefreshing || anyFetching ? 'animate-spin' : ''}
                />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {t('auto.components.status.bar.StatusBar.c8857b40f7', 'Refresh usage data')}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  )
}
