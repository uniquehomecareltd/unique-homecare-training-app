import {
  getGetUserQueryKey,
  useGetUser,
  useUpdateEmailNotificationPreference,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronLeft, Mail } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

interface NotificationSettingsPageProps {
  userId: number;
}

export default function NotificationSettingsPage({
  userId,
}: NotificationSettingsPageProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const {
    data: user,
    isLoading,
    isError,
    refetch,
  } = useGetUser(userId);
  const updatePreference = useUpdateEmailNotificationPreference();

  const handleEmailNotificationChange = (emailNotifications: boolean) => {
    updatePreference.mutate(
      { data: { emailNotifications } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetUserQueryKey(userId) });
          toast({
            title: emailNotifications
              ? "Email notifications turned on"
              : "Email notifications turned off",
            description: emailNotifications
              ? "You will receive training assignments and announcements by email."
              : "You can still see updates in the training portal.",
          });
        },
        onError: () => {
          toast({
            title: "Could not update email notifications",
            description: "Please try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border px-4 py-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/" aria-label="Back to my training">
              <ChevronLeft />
            </Link>
          </Button>
          <div>
            <h1 className="font-semibold text-foreground">Settings</h1>
            <p className="text-xs text-muted-foreground">Manage your notification preferences</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="text-primary" size={20} />
              Email notifications
            </CardTitle>
            <CardDescription>
              Choose whether we email you when you are assigned training or receive an announcement.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : isError || !user ? (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                <p className="text-sm font-medium text-foreground">
                  We could not load your notification settings.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => refetch()}>
                  Try again
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 text-muted-foreground" size={18} />
                  <div>
                    <label htmlFor="email-notifications" className="text-sm font-medium text-foreground">
                      Receive email notifications
                    </label>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Sent to {user.email}
                    </p>
                  </div>
                </div>
                <Switch
                  id="email-notifications"
                  checked={user.emailNotifications}
                  disabled={updatePreference.isPending}
                  onCheckedChange={handleEmailNotificationChange}
                  aria-label="Receive email notifications"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}