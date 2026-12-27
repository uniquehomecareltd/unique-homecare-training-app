import type { Notification } from "@workspace/api-client-react";

export function getAnnouncementSenderName(
  notification: Notification,
): string | null {
  if (notification.type !== "announcement" || !notification.metadata) {
    return null;
  }

  const senderName = notification.metadata.senderName;
  return typeof senderName === "string" && senderName.trim()
    ? senderName
    : null;
}

export function getTrainingEvidenceActionUrl(
  notification: Notification,
): string | null {
  if (notification.type !== "training_expiry" || !notification.metadata) {
    return null;
  }
  const actionUrl = notification.metadata.actionUrl;
  return typeof actionUrl === "string" && actionUrl.startsWith("/training-matrix?")
    ? actionUrl
    : null;
}