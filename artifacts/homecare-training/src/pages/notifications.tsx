import React, { useMemo, useState } from "react";
import {
  useListNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useDeleteNotification,
  useClearReadNotifications,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Bell, CheckCheck, ExternalLink, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { getAnnouncementSenderName } from "@/lib/notifications";
import { getTrainingEvidenceActionUrl } from "@/lib/notifications";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type NotificationFilter = "all" | "announcement" | "training";

const notificationFilters: { value: NotificationFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "announcement", label: "Announcements" },
  { value: "training", label: "Training" },
];

function formatTimestamp(dateStr: string): string {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useListNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotification = useDeleteNotification();
  const clearReadNotifications = useClearReadNotifications();
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>("all");

  const unreadCount = (notifications ?? []).filter((n) => !n.read).length;
  const readCount = (notifications ?? []).length - unreadCount;
  const filteredNotifications = useMemo(() => {
    if (!notifications || activeFilter === "all") {
      return notifications ?? [];
    }

    return notifications.filter((notification) =>
      activeFilter === "announcement"
        ? notification.type === "announcement"
        : notification.type !== "announcement",
    );
  }, [activeFilter, notifications]);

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

  const handleDelete = (id: number) => {
    deleteNotification.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
        },
      },
    );
  };

  const handleClearRead = () => {
    clearReadNotifications.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      },
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b border-border px-4 py-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="text-muted-foreground -ml-2">
              <Link href="/">
                <ArrowLeft size={18} />
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <Bell size={18} className="text-foreground" />
              <h1 className="font-semibold text-foreground text-base">Notifications</h1>
              {unreadCount > 0 && (
                <span className="inline-flex items-center justify-center h-5 min-w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold px-1">
                  {unreadCount}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground gap-1.5 h-8"
                onClick={handleMarkAllRead}
                disabled={markAllRead.isPending}
              >
                <CheckCheck size={14} />
                <span className="hidden sm:inline">Mark all read</span>
                <span className="sm:hidden">Read all</span>
              </Button>
            )}
            {readCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground gap-1.5 h-8"
                onClick={handleClearRead}
                disabled={clearReadNotifications.isPending}
              >
                <Trash2 size={14} />
                <span className="hidden sm:inline">Clear all read</span>
                <span className="sm:hidden">Clear read</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {!isLoading && notifications && notifications.length > 0 && (
          <Tabs
            value={activeFilter}
            onValueChange={(value) => setActiveFilter(value as NotificationFilter)}
            className="mb-5"
          >
            <TabsList className="w-full grid grid-cols-3 h-10">
              {notificationFilters.map((filter) => (
                <TabsTrigger
                  key={filter.value}
                  value={filter.value}
                  className="text-xs sm:text-sm"
                  data-testid={`tab-notifications-${filter.value}`}
                >
                  {filter.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : !notifications || notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Bell size={40} className="text-muted-foreground/40 mb-4" />
            <p className="font-medium text-foreground mb-1">No notifications yet</p>
            <p className="text-sm text-muted-foreground">
              You'll see updates about your training here.
            </p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Bell size={40} className="text-muted-foreground/40 mb-4" />
            <p className="font-medium text-foreground mb-1">No matching notifications</p>
            <p className="text-sm text-muted-foreground">
              Try a different filter to see more updates.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredNotifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 transition-colors ${
                  !n.read
                    ? "bg-primary/5 border-primary/20"
                    : "bg-card border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  {!n.read && (
                    <span className="mt-1.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                  )}
                  <div className={`flex-1 min-w-0 ${n.read ? "" : ""}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground leading-snug">
                        {n.title}
                      </p>
                      <span className="text-[11px] text-muted-foreground/70 shrink-0 mt-0.5">
                        {formatTimestamp(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                      {n.message}
                    </p>
                    {getAnnouncementSenderName(n) && (
                      <p
                        className="text-xs text-muted-foreground mt-2"
                        data-testid={`text-notification-sender-${n.id}`}
                      >
                        From: {getAnnouncementSenderName(n)}
                      </p>
                    )}
                    {getTrainingEvidenceActionUrl(n) && (
                      <Link
                        href={getTrainingEvidenceActionUrl(n)!}
                        onClick={() => !n.read && handleMarkRead(n.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary mt-2"
                        data-testid={`link-training-evidence-${n.id}`}
                      >
                        <ExternalLink size={12} />
                        Review training evidence
                      </Link>
                    )}
                    {!n.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs h-7 px-2 mt-2 -ml-2 text-muted-foreground hover:text-foreground"
                        onClick={() => handleMarkRead(n.id)}
                        disabled={markRead.isPending}
                      >
                        Mark as read
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(n.id)}
                    disabled={deleteNotification.isPending}
                    aria-label={`Delete notification: ${n.title}`}
                    title="Delete notification"
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
