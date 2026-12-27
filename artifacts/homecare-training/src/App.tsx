import React from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AppLayout } from "@/components/layout/app-layout";
import Dashboard from "@/pages/dashboard";
import CoursesIndex from "@/pages/courses";
import CourseDetail from "@/pages/courses/[id]";
import CourseQuiz from "@/pages/courses/quiz";
import TraineesIndex from "@/pages/trainees";
import TraineeProfile from "@/pages/trainees/[id]";
import AdminCourses from "@/pages/admin/courses";
import TrainingCoverage from "@/pages/admin/training-coverage";
import CareCertificateTrackerPage from "@/pages/admin/care-certificate";
import CertificateAuditPage from "@/pages/admin/certificates";
import RetakeSignOffsPage from "@/pages/admin/retake-sign-offs";
import AdminClients from "@/pages/admin/clients/index";
import AdminClientDetail from "@/pages/admin/clients/[id]";
import ImportReplitPage from "@/pages/admin/import-replit";
import TrainingMatrix from "@/pages/training-matrix";
import SelectUserPage from "@/pages/select-user";
import MyTrainingPage from "@/pages/my-training";
import NotificationsPage from "@/pages/notifications";
import NotificationSettingsPage from "@/pages/notification-settings";
import ChangePinPage from "@/pages/change-pin";
import WelcomePage from "@/pages/welcome";
import InvitePage from "@/pages/invite";
import OwnerSetupPage from "@/pages/owner-setup";
import { useCurrentUser } from "@/hooks/use-current-user";

const queryClient = new QueryClient();

function AdminRouter({ userId, onSignOut }: { userId: number; onSignOut: () => void }) {
  return (
    <AppLayout onSignOut={onSignOut}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/courses" component={CoursesIndex} />
        <Route path="/courses/:id" component={CourseDetail} />
        <Route path="/courses/:id/quiz" component={CourseQuiz} />
        <Route path="/trainees" component={TraineesIndex} />
        <Route path="/trainees/:id" component={TraineeProfile} />
        <Route path="/training-matrix" component={TrainingMatrix} />
        <Route path="/admin/courses" component={AdminCourses} />
        <Route path="/admin/training-coverage" component={TrainingCoverage} />
        <Route path="/admin/care-certificate" component={CareCertificateTrackerPage} />
        <Route path="/admin/certificates" component={CertificateAuditPage} />
        <Route path="/admin/retake-sign-offs" component={RetakeSignOffsPage} />
        <Route path="/admin/clients" component={AdminClients} />
        <Route path="/admin/import-replit" component={ImportReplitPage} />
        <Route path="/admin/clients/:id">
          {(params) => <AdminClientDetail params={params as { id: string }} />}
        </Route>
        <Route path="/my-training">
          <MyTrainingPage userId={userId} onSignOut={onSignOut} hideHeader />
        </Route>
        <Route path="/notifications" component={NotificationsPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function StaffRouter({ userId, onSignOut }: { userId: number; onSignOut: () => void }) {
  return (
    <Switch>
      <Route path="/courses" component={CoursesIndex} />
      <Route path="/courses/:id" component={CourseDetail} />
      <Route path="/courses/:id/quiz" component={CourseQuiz} />
      <Route path="/notifications" component={NotificationsPage} />
      <Route path="/settings">
        <NotificationSettingsPage userId={userId} />
      </Route>
      <Route>
        <MyTrainingPage userId={userId} onSignOut={onSignOut} />
      </Route>
    </Switch>
  );
}

function AppRouter() {
  const { sessionUser, login, clearUser, clearPinChangeFlag } = useCurrentUser();
  const [showWelcome, setShowWelcome] = React.useState(false);

  const handlePinChanged = React.useCallback(() => {
    clearPinChangeFlag();
    setShowWelcome(true);
  }, [clearPinChangeFlag]);

  if (sessionUser === undefined) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (window.location.pathname.replace(/\/$/, "") === "/owner-setup") {
    return <OwnerSetupPage />;
  }

  const inviteMatch = window.location.pathname.match(/\/invite\/([^/]+)$/);
  if (!sessionUser && inviteMatch?.[1]) {
    return (
      <InvitePage
        token={decodeURIComponent(inviteMatch[1])}
        onAccepted={() => window.location.assign("/")}
      />
    );
  }

  if (!sessionUser) {
    return <SelectUserPage onLogin={login} />;
  }

  if (sessionUser.requiresPinChange) {
    return <ChangePinPage onSuccess={handlePinChanged} onSignOut={clearUser} />;
  }

  if (showWelcome && sessionUser.role !== "admin") {
    return (
      <WelcomePage
        userId={sessionUser.userId}
        onStart={() => setShowWelcome(false)}
      />
    );
  }

  if (sessionUser.role === "admin") {
    return <AdminRouter userId={sessionUser.userId} onSignOut={clearUser} />;
  }

  return <StaffRouter userId={sessionUser.userId} onSignOut={clearUser} />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRouter />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
