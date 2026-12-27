import React from "react";
import { Bell, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useListNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { getAnnouncementSenderName } from "@/lib/notifications";
import { getTrainingEvidenceActionUrl } from "@/lib/notifications";

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function NotificationsBell() {
  const queryClient = useQueryClient();
  const { data: notifications = [] } = useListNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const preview = notifications.slice(0, 10);

  const handleMarkRead = (id: number) => {
    markRead.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
        },
      }
    );
  };

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      },
    });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground relative"
          data-testid="button-notifications"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center leading-none">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="font-semibold text-sm">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-auto py-1 px-2 text-muted-foreground"
              onClick={handleMarkAllRead}
            >
              Mark all read
            </Button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            preview.map((n) => (
              <div
                key={n.id}
                className={`border-b border-border last:border-0 hover:bg-muted/40 transition-colors ${
                  !n.read ? "bg-primary/5" : ""
                }`}
              >
                <button
                  className="w-full text-left px-4 py-3"
                  onClick={() => !n.read && handleMarkRead(n.id)}
                >
                  <div className="flex items-start gap-2">
                    {!n.read && (
                      <span className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                    )}
                    <div className={!n.read ? "" : "pl-4"}>
                      <p className="text-sm font-medium text-foreground leading-snug">
                        {n.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {n.message}
                      </p>
                       {getAnnouncementSenderName(n) && (
                         <p
                           className="text-[11px] text-muted-foreground mt-1"
                           data-testid={`text-notification-sender-${n.id}`}
                         >
                           From: {getAnnouncementSenderName(n)}
                         </p>
                       )}
                      <p className="text-[11px] text-muted-foreground/70 mt-1">
                        {timeAgo(n.createdAt)}
                      </p>
                    </div>
                  </div>
                </button>
                {getTrainingEvidenceActionUrl(n) && (
                  <Link
                    href={getTrainingEvidenceActionUrl(n)!}
                    onClick={() => !n.read && handleMarkRead(n.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary px-4 pb-3 pl-8"
                  >
                    <ExternalLink size={12} />
                    Review training evidence
                  </Link>
                )}
              </div>
            ))
          )}
        </div>
        <div className="border-t border-border px-4 py-2">
          <Link
            href="/notifications"
            className="block text-center text-xs text-primary hover:text-primary/80 font-medium py-1 transition-colors"
          >
            {notifications.length > 10
              ? `View all ${notifications.length} notifications`
              : "View all notifications"}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
