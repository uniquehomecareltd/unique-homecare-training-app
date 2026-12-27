import React, { useState } from "react";
import { useRoute, Link } from "wouter";
import { 
  useGetCourse, 
  getGetCourseQueryKey,
  useGetCourseQuiz,
  getGetCourseQuizQueryKey,
  useSubmitQuiz
} from "@workspace/api-client-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { submissionErrorMessage } from "@/lib/submission-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, AlertCircle, CheckCircle2, XCircle } from "lucide-react";

export default function CourseQuiz() {
  const [, params] = useRoute("/courses/:id/quiz");
  const courseId = params?.id ? parseInt(params.id) : 0;
  const { sessionUser } = useCurrentUser();

  const urlUserId = parseInt(new URLSearchParams(window.location.search).get("userId") ?? "") || null;
  const currentUserId = sessionUser?.userId ?? urlUserId ?? 0;

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<any>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { data: course, isLoading: loadingCourse } = useGetCourse(courseId, { 
    query: { enabled: !!courseId, queryKey: getGetCourseQueryKey(courseId) } 
  });
  
  const { data: quiz, isLoading: loadingQuiz } = useGetCourseQuiz(courseId, {
    query: { enabled: !!courseId, queryKey: getGetCourseQuizQueryKey(courseId) }
  });

  const submitQuiz = useSubmitQuiz();

  const handleOptionSelect = (questionIndex: number, optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleSubmit = () => {
    if (!quiz) return;
    if (!sessionUser) {
      setSubmitError("Your session has expired. Please sign in again before submitting.");
      return;
    }
    
    // Format answers array matching the question order (use index, not q.id — questions are JSONB without ids)
    const formattedAnswers = quiz.questions.map((_q, idx) => answers[idx] ?? -1);
    
    setSubmitError(null);
    submitQuiz.mutate({
      courseId,
      data: {
        userId: sessionUser.userId,
        answers: formattedAnswers
      }
    }, {
      onSuccess: (data) => {
        setResult(data);
      },
      onError: (error) => {
        setSubmitError(submissionErrorMessage(error, "Could not submit your assessment. Please try again."));
      }
    });
  };

  if (loadingCourse || loadingQuiz) {
    return (
      <div className="space-y-8 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-24 mb-4" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="space-y-6">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  if (!course || !quiz) {
    return (
      <div className="py-20 text-center">
        <AlertCircle className="mx-auto text-muted-foreground mb-4" size={48} />
        <h2 className="text-2xl font-serif mb-2">Quiz not available</h2>
        <p className="text-muted-foreground mb-6">This course doesn't have a final assessment yet.</p>
        <Button variant="outline" asChild>
          <Link href={`/courses/${courseId}?userId=${currentUserId}`}>Back to Course</Link>
        </Button>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const isComplete = answeredCount === quiz.questions.length;
  const progressPercent = (answeredCount / quiz.questions.length) * 100;

  if (result) {
    return (
      <div className="max-w-2xl mx-auto animate-in fade-in zoom-in-95 duration-500 py-10">
        <Card className="border-none shadow-lg text-center overflow-hidden">
          <div className={`h-3 ${result.passed ? 'bg-primary' : 'bg-destructive'}`} />
          <CardHeader className="pt-10">
            <div className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
              result.passed ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'
            }`}>
              {result.passed ? <CheckCircle2 size={40} /> : <XCircle size={40} />}
            </div>
            <CardTitle className="text-3xl font-serif">
              {result.passed ? 'Congratulations!' : 'Keep Learning'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-10">
            <p className="text-lg text-muted-foreground mb-6">
              {result.passed 
                ? `You've successfully completed ${course.title}.` 
                : `You didn't meet the passing score of ${quiz.passingScore}% for ${course.title}.`}
            </p>
            
            <div className="inline-flex flex-col items-center p-6 bg-muted rounded-2xl mb-8">
              <span className="text-sm font-medium text-muted-foreground mb-1">Your Score</span>
              <span className={`text-5xl font-bold ${result.passed ? 'text-primary' : 'text-destructive'}`}>
                {result.score}%
              </span>
              <span className="text-sm text-muted-foreground mt-2">
                {result.correctAnswers} out of {result.totalQuestions} correct
              </span>
            </div>
            
            <div className="flex gap-4 justify-center">
              {!result.passed && (
                <Button variant="outline" onClick={() => { setResult(null); setAnswers({}); }} data-testid="button-retry">
                  Try Again
                </Button>
              )}
              <Button className={result.passed ? 'bg-primary' : ''} data-testid="button-return-course" asChild>
                <Link href={`/courses/${courseId}?userId=${currentUserId}`}>Return to Course</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-20 animate-in fade-in duration-500">
      <div className="mb-8">
        <Link href={`/courses/${courseId}?userId=${currentUserId}`} className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-4">
          <ArrowLeft size={16} className="mr-1" />
          Back to Course
        </Link>
        <h1 className="text-3xl font-serif font-bold text-foreground mb-2">Final Assessment</h1>
        <p className="text-muted-foreground text-lg">{course.title}</p>
      </div>

      <div className="sticky top-[72px] z-20 bg-background/95 backdrop-blur py-4 mb-8 border-b border-border">
        <div className="flex items-center justify-between text-sm font-medium text-muted-foreground mb-2">
          <span>Progress</span>
          <span>{answeredCount} of {quiz.questions.length} answered</span>
        </div>
        <Progress value={progressPercent} className="h-2 bg-border [&>div]:bg-primary transition-all" />
      </div>

      <div className="space-y-8">
        {quiz.questions.map((question, qIndex) => (
          <Card key={qIndex} className="border border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-medium leading-relaxed">
                <span className="text-muted-foreground mr-2">{qIndex + 1}.</span>
                {question.questionText}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup 
                value={answers[qIndex]?.toString() ?? ""}
                onValueChange={(val) => handleOptionSelect(qIndex, parseInt(val))}
                className="space-y-3"
              >
                {question.options.map((option, oIndex) => (
                  <div key={oIndex} className={`
                    flex items-center space-x-3 p-4 rounded-xl border transition-colors cursor-pointer
                    ${answers[qIndex] === oIndex ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}
                  `}>
                    <RadioGroupItem value={oIndex.toString()} id={`q${qIndex}-o${oIndex}`} />
                    <Label htmlFor={`q${qIndex}-o${oIndex}`} className="flex-1 cursor-pointer font-normal text-base leading-snug">
                      {option}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>
        ))}
      </div>

      {submitError && (
        <Alert role="alert" variant="destructive" className="mt-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      )}

      <div className="mt-6 flex justify-end">
        <Button 
          size="lg" 
          className="w-full md:w-auto px-8" 
          disabled={!isComplete || submitQuiz.isPending}
          onClick={handleSubmit}
          data-testid="button-submit-quiz"
        >
          {submitQuiz.isPending ? 'Submitting...' : 'Submit Assessment'}
        </Button>
      </div>
    </div>
  );
}
