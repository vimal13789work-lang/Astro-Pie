import React from 'react';
import { ArrowRight, Bell, X } from 'lucide-react';
import { PanchangNotificationPayload } from '../lib/notifications';
import { WorkspaceTabId } from './VedicGlossaryModal';

interface InAppNotificationBannerProps {
  notification: PanchangNotificationPayload | null;
  deliveryNoteHi: string | null;
  onDismiss: () => void;
  onNavigate?: (tab: WorkspaceTabId, sectionId?: string) => void;
}

export const InAppNotificationBanner: React.FC<InAppNotificationBannerProps> = ({
  notification,
  deliveryNoteHi,
  onDismiss,
  onNavigate,
}) => {
  if (!notification) return null;

  const canNavigate = Boolean(
    onNavigate && notification.targetTab && notification.actionLabelHi
  );

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md bg-[#FFFFFF] border border-[#1C1814]/20 rounded-lg shadow-xl p-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-md bg-[#F3EFE7] border border-[#E4DDD1] flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4 text-[#B83B1D]" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#B83B1D]">
              {notification.categoryHi} · {notification.sentAtHi}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="सूचना बंद करें"
              className="p-1 text-[#645B50] hover:text-[#1C1814] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-1 text-sm font-semibold text-[#1C1814] leading-snug">
            {notification.title}
          </p>

          <p className="mt-1.5 text-xs text-[#645B50] leading-relaxed">
            {notification.body}
          </p>

          {canNavigate && notification.targetTab && (
            <div className="mt-2.5">
              <button
                type="button"
                onClick={() => {
                  onNavigate?.(notification.targetTab!, notification.targetSectionId);
                  onDismiss();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B83B1D] hover:text-[#932D15] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                <span>{notification.actionLabelHi}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {deliveryNoteHi && (
            <p className="mt-2 pt-2 border-t border-[#E4DDD1] text-[11px] text-[#645B50]">
              {deliveryNoteHi}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
