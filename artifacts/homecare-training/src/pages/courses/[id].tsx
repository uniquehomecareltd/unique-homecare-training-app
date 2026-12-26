import React, { useState } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetCourse, 
  getGetCourseQueryKey,
  useListLessons,
  getListLessonsQueryKey,
  useGetUserProgress,
  getGetUserProgressQueryKey,
  useGetUser,
  useUpsertProgress,
  useGetCourseQuiz,
  useMarkCourseComplete
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, PlayCircle, FileText, CheckCircle2, Circle, Clock, FileCheck, Award, Download } from "lucide-react";
import { LessonViewer } from "@/components/lesson-viewer";
import { generateCertificate } from "@/lib/certificate-generator";
import { isLessonDone, allLessonsDone } from "@/lib/lesson-completion";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { canDownloadKnowledgeCertificate, deliveryOf, DELIVERY_COPY, requirementOf, REQUIREMENT_COPY, fmtDate } from "@/lib/training-requirements";

export default function CourseDetail() {
  const [, params] = useRoute("/courses/:id");
  const courseId = params?.id ? parseInt(params.id) : 0;
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [startingLessonId, setStartingLessonId] = useState<number | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const { sessionUser } = useCurrentUser();

  const urlUserId = parseInt(new URLSearchParams(window.location.search).get("userId") ?? "") || null;
  const currentUserId = urlUserId ?? sessionUser?.userId ?? 0;

  const { data: course, isLoading: loadingCourse } = useGetCourse(courseId, { 
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) } 
  });
  
  const { data: lessons, isLoading: loadingLessons } = useListLessons(courseId, {
    query: { enabled: !!courseId, queryKey: getListLessonsQueryKey(courseId) }
  });

  const { data: progresses, isLoading: loadingProgress } = useGetUserProgress(currentUserId, {
    query: { enabled: !!currentUserId, queryKey: getGetUserProgressQueryKey(currentUserId) }
  });

  const { data: currentUser } = useGetUser(currentUserId);

  const { data: quiz, isLoading: loadingQuiz } = useGetCourseQuiz(courseId, {
    query: { enabled: !!courseId, retry: false, queryKey: [`/api/courses/${courseId}/quiz`] }
  });
  const hasQuiz = !loadingQuiz && !!quiz;

  const upsertProgress = useUpsertProgress();
  const markComplete = useMarkCourseComplete();
  const queryClient = useQueryClient();

  const handleMarkComplete = () => {
    if (!progress?.id) return;
    markComplete.mutate({ id: progress.id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(currentUserId) });
      }
    });
  };

  const progress = progresses?.find(p => p.courseId === courseId);
  const isCompleted = progress?.status === "completed";
  const lessonsDone = allLessonsDone(lessons, isCompleted);
  const progressPercent = progress?.progressPercent || 0;

  const handleDownloadCertificate = () => {
    if (!course || !canDownloadKnowledgeCertificate(course, progress)) return;
    const fmt = (d: string | Date | null | undefined) =>
      d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
    generateCertificate({
      learnerName: currentUser?.name ?? "Care Professional",
      courseTitle: course.title,
      completionDate: fmt(progress?.completedAt) ?? new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
      renewalDate: fmt((progress as any)?.renewalDate) ?? null,
      quizScore: progress?.quizScore ?? null,
      jobTitle: currentUser?.jobTitle ?? null,
      deliveryMode: deliveryOf(course),
      staffUserId: currentUser?.id,
      courseId: course.id,
      completedAtIso: progress?.completedAt ? new Date(progress.completedAt).toISOString() : null,
    }).catch(() => undefined);
  };

  // Deliberate start only: create the progress record before opening so the
  // lesson viewer has a progressId for workbook and knowledge check submissions.
  const handleOpenLesson = async (lessonId: number) => {
    if (startingLessonId !== null || activeLessonId !== null) return;
    setStartError(null);
    if (progress?.id) {
      setActiveLessonId(lessonId);
      return;
    }
    if (!currentUserId) {
      setStartError("We could not identify your account. Please sign in again.");
      return;
    }
    setStartingLessonId(lessonId);
    try {
      const created = await upsertProgress.mutateAsync({
        data: { userId: currentUserId, courseId, progressPercent: 0, status: "in_progress" },
      });
      queryClient.setQueryData(getGetUserProgressQueryKey(currentUserId), (old: typeof progresses) =>
        old ? [...old.filter(p => p.courseId !== created.courseId), created] : [created]
      );
      queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(currentUserId) });
      setActiveLessonId(lessonId);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : "Could not start this lesson. Please try again.");
    } finally {
      setStartingLessonId(null);
    }
  };

  // Closing never changes progress; the server records knowledge check passes.
  const handleCloseLesson = () => {
    setActiveLessonId(null);
  };

  if (loadingCourse || loadingLessons || loadingProgress) {
    return (
      <div className="space-y-8 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-24 mb-4" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    );
  }

  const delivery = deliveryOf(course);
  const isExternal = delivery === "external";
  const requirement = requirementOf(progress);
  const reqCopy = REQUIREMENT_COPY[requirement];

  if (!course) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-2xl font-serif mb-2">Course not found</h2>
        <Button variant="outline" asChild>
          <Link href="/courses">Back to Library</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto animate-in fade-in duration-500">
      <Link href="/courses" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft size={16} className="mr-1" />
        Back to Library
      </Link>

      {/* Hero Section */}
      <div className="bg-card rounded-3xl overflow-hidden shadow-sm border border-border">
        {course.thumbnailUrl && (
          <div className="h-64 w-full relative">
            <img 
              src={course.thumbnailUrl} 
              alt={course.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-8">
              <Badge className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-md mb-2">
                {course.category}
              </Badge>
            </div>
          </div>
        )}
        
        <div className="p-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-6">
            <div>
              <Badge variant="outline" className="mb-3">{course.category}</Badge>
              <h1 className="text-3xl font-serif font-bold text-foreground mb-3">{course.title}</h1>
              <p className="text-lg text-muted-foreground max-w-2xl">{course.description}</p>
            </div>
            
            <div className="bg-muted rounded-xl p-4 min-w-[220px] shrink-0 border border-border space-y-3">
              <div className="text-sm font-medium text-muted-foreground">Your Progress</div>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-foreground">{progressPercent}%</span>
                {isCompleted && <CheckCircle2 className="text-primary" size={24} />}
              </div>
              <Progress value={progressPercent} className="h-2 bg-border [&>div]:bg-primary" />
              <div className="text-xs text-muted-foreground flex items-center justify-between">
                <span>{course.durationMinutes} mins total</span>
                <span>{lessons?.length || 0} lessons</span>
              </div>
              {isCompleted && progress?.completionSource === "external" && (
                <p className="text-xs text-muted-foreground">Completed elsewhere · your manager holds the evidence</p>
              )}
              {canDownloadKnowledgeCertificate(course, progress) && (
                <Button
                  size="sm"
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                  onClick={handleDownloadCertificate}
                  data-testid="button-download-certificate"
                >
                  <Award size={14} />
                  Knowledge certificate
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Retake required banner (quiz corrected) */}
      {progress?.retakeRequired && (
        <div
          className="rounded-2xl border border-orange-300 bg-orange-50 p-5 text-sm text-orange-950 space-y-1.5"
          data-testid="notice-retake-required"
        >
          <p className="font-semibold">Retake required (quiz corrected)</p>
          <p>{progress.retakeReason ?? "This course's final quiz was corrected. Please retake the updated final assessment."}</p>
          <p className="text-xs text-orange-900">
            {progress.retakeFlaggedAt
              ? `Flagged on ${new Date(progress.retakeFlaggedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}. `
              : ""}
            Your earlier completion record is preserved for audit history.
          </p>
        </div>
      )}

      {/* Delivery and competence notice */}
      <div className={`rounded-2xl border p-5 space-y-2 ${delivery === "online" ? "border-border bg-card" : "border-amber-200 bg-amber-50/60"}`} data-testid="notice-delivery">
        <div className="flex items-center gap-2">
          <ShieldAlert size={18} className={delivery === "online" ? "text-primary" : "text-amber-700"} />
          <h2 className="font-semibold text-foreground">{DELIVERY_COPY[delivery]?.label ?? delivery}</h2>
        </div>
        <p className="text-sm text-foreground/85">
          {isExternal
            ? "This training must be completed with the official provider. There is no local quiz, completion or certificate here. Give your manager your official certificate so they can record it."
            : delivery === "blended" || course.requiresCompetency
              ? "The online part here covers knowledge only, even where the theory is externally recognised. You are not ready to practise this unsupervised until a manager has observed you and recorded your competence."
              : "Online knowledge course. A local certificate confirms knowledge completion only."}
        </p>
        {progress && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge variant="outline" className={reqCopy.tone} data-testid="status-requirement">{reqCopy.label}</Badge>
            <span className="text-xs text-muted-foreground">{reqCopy.detail}</span>
          </div>
        )}
        {progress?.competencyConfirmedAt && (
          <p className="text-xs text-muted-foreground">Competence confirmed {fmtDate(progress.competencyConfirmedAt)}{progress.competencyExpiresAt ? `, review by ${fmtDate(progress.competencyExpiresAt)}` : ""}</p>
        )}
        {isExternal && course.externalUrl && (
          <Button asChild className="mt-2">
            <a href={course.externalUrl} target="_blank" rel="noreferrer" data-testid="link-official-route">Go to official provider <ExternalLink size={14} className="ml-1.5" /></a>
          </Button>
        )}
        {isExternal && !course.externalUrl && <p className="text-xs text-muted-foreground">Ask your manager for the approved provider link.</p>}
      </div>

      {/* Curriculum Section */}
      {!isExternal && (
      <div>
        <h2 className="text-2xl font-serif font-semibold mb-3 flex items-center gap-2">
          Curriculum
        </h2>
        <p className="text-sm text-muted-foreground mb-6">Open a lesson to read the guide, complete the workbook and pass its knowledge check. A lesson is marked done only after you pass its knowledge check.</p>
        {startError && (
          <p role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" data-testid="text-start-error">{startError}</p>
        )}
        
        <div className="space-y-3">
          {lessons?.sort((a, b) => a.orderIndex - b.orderIndex).map((lesson) => {
            const isLessonCompleted = isLessonDone(lesson, isCompleted);
            const isStarting = startingLessonId === lesson.id;
            
            return (
              <Card
                key={lesson.id}
                className="border border-border hover:shadow-md transition-all group overflow-hidden cursor-pointer"
                onClick={() => handleOpenLesson(lesson.id)}
              >
                <CardContent className="p-0 flex items-stretch">
                  <div className={`w-2 ${isLessonCompleted ? 'bg-primary' : 'bg-muted'} transition-colors`} />
                  
                  <div className="p-5 flex-1 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="shrink-0 text-muted-foreground">
                        {isLessonCompleted ? (
                          <CheckCircle2 className="text-primary" size={24} />
                        ) : (
                          <Circle size={24} />
                        )}
                      </div>
                      <div>
                        <h4 className="font-medium text-foreground group-hover:text-primary transition-colors">
                          {lesson.orderIndex}. {lesson.title}
                        </h4>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            {lesson.contentType === 'video' ? <PlayCircle size={14} /> : <FileText size={14} />}
                            <span className="capitalize">{lesson.contentType}</span>
                          </span>
                          {lesson.durationMinutes && (
                            <span className="flex items-center gap-1">
                              <Clock size={14} />
                              {lesson.durationMinutes} mins
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      variant={isLessonCompleted ? "outline" : "secondary"}
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); handleOpenLesson(lesson.id); }}
                      disabled={startingLessonId !== null}
                      data-testid={`button-lesson-${lesson.id}`}
                    >
                      {isStarting ? 'Starting...' : isLessonCompleted ? 'Review' : 'Start'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          
          {/* Final Assessment / Completion Card */}
          <Card className={`border-2 mt-8 ${lessonsDone ? 'border-primary shadow-md' : 'border-border opacity-60'}`}>
            <CardContent className="p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div className="flex items-center gap-4 flex-col sm:flex-row">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                  isCompleted ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
                }`}>
                  <FileCheck size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-serif font-bold text-foreground">
                    {hasQuiz ? 'Final Assessment' : 'Complete Course'}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    {hasQuiz
                      ? (lessonsDone ? 'All lesson checks passed. Take the final assessment.' : 'Pass every lesson knowledge check above to unlock the final assessment')
                      : isCompleted
                        ? 'You have completed the online knowledge for this course'
                        : 'Finish every lesson above (workbook or knowledge check), then mark this course as finished'}
                  </p>
                </div>
              </div>
              
              {hasQuiz ? (
                <Button 
                  size="lg" 
                  className={lessonsDone || progress?.retakeRequired ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}
                  disabled={!lessonsDone && !progress?.retakeRequired}
                  data-testid="button-take-quiz"
                  onClick={() => {
                    if (!lessonsDone && !progress?.retakeRequired) return;
                    window.location.href = `/courses/${courseId}/quiz?userId=${currentUserId}`;
                  }}
                >
                  {progress?.retakeRequired ? 'Retake Quiz' : isCompleted ? 'Review Result' : 'Take Quiz'}
                </Button>
              ) : (
                <Button
                  size="lg"
                  className={lessonsDone ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}
                  disabled={!lessonsDone || !progress?.id || markComplete.isPending}
                  onClick={isCompleted ? undefined : handleMarkComplete}
                  data-testid="button-complete-course"
                >
                  {isCompleted ? (course.requiresCompetency || delivery === "blended" ? 'Knowledge completed' : 'Completed') : markComplete.isPending ? 'Saving…' : 'Mark as Complete'}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      )}

      {/* Lesson Viewer Sheet */}
      <LessonViewer
        lessonId={activeLessonId}
        onClose={handleCloseLesson}
        progressId={progress?.id}
        courseTitle={course?.title}
        userName={currentUser?.name}
        jobTitle={currentUser?.jobTitle ?? null}
        onComplete={() => {
          queryClient.invalidateQueries({ queryKey: getListLessonsQueryKey(courseId) });
          queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey(currentUserId) });
        }}
      />
    </div>
  );
}
