import React from "react";
import { BookOpen, PlayCircle, ClipboardCheck, Award, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetUser } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";

interface WelcomePageProps {
  userId: number;
  onStart: () => void;
}

const steps = [
  {
    icon: BookOpen,
    title: "Browse your courses",
    description: "You have a set of training courses assigned to you. Each one covers an important area of care — from safeguarding to infection control.",
    color: "bg-primary/10 text-primary",
  },
  {
    icon: PlayCircle,
    title: "Work through the lessons",
    description: "Open a course and read through each lesson at your own pace. You can stop and pick up where you left off at any time.",
    color: "bg-secondary/10 text-secondary",
  },
  {
    icon: ClipboardCheck,
    title: "Complete the quiz",
    description: "At the end of each course there's a short quiz to check your understanding. You need to pass to mark the course as complete.",
    color: "bg-primary/10 text-primary",
  },
  {
    icon: Award,
    title: "Download your certificate",
    description: "Once you've passed, you'll get a completion certificate. Your manager can also see your progress on the team dashboard.",
    color: "bg-secondary/10 text-secondary",
  },
];

export default function WelcomePage({ userId, onStart }: WelcomePageProps) {
  const { data: user, isLoading } = useGetUser(userId);
  const firstName = user?.name?.split(" ")[0] ?? "";

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-white font-bold text-sm">UH</span>
            </div>
            <span className="font-semibold text-foreground">Unique Homecare</span>
          </div>
        </div>

        {/* Welcome heading */}
        <div className="text-center mb-10">
          {isLoading ? (
            <Skeleton className="h-9 w-48 mx-auto mb-3" />
          ) : (
            <h1 className="text-3xl font-serif font-bold text-foreground mb-3">
              Welcome{firstName ? `, ${firstName}` : ""}!
            </h1>
          )}
          <p className="text-muted-foreground text-base leading-relaxed">
            Your Unique Homecare training is ready. Here's how to complete it.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-4 mb-10">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="flex items-start gap-4 bg-card border border-border rounded-xl p-4">
                <div className={`flex items-center justify-center w-10 h-10 rounded-lg shrink-0 ${step.color}`}>
                  <Icon size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">
                    Step {i + 1}
                  </p>
                  <p className="font-semibold text-foreground text-sm mb-0.5">{step.title}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* CQC note */}
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-8 text-center">
          <p className="text-sm text-primary font-medium">
            All courses are aligned to CQC Key Lines of Enquiry and the 15 Care Certificate Standards.
          </p>
        </div>

        {/* CTA */}
        <Button
          className="w-full h-12 text-base font-semibold gap-2 bg-primary hover:bg-primary/90"
          onClick={onStart}
        >
          Start My Training
          <ChevronRight size={18} />
        </Button>

        <p className="text-center text-xs text-muted-foreground mt-4">
          You can review these steps any time from your training page.
        </p>
      </div>
    </div>
  );
}
