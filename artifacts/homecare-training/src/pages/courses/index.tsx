import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useListCourses, useListTrainingTopics } from "@workspace/api-client-react";
import type { TrainingTopic } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, BookOpen, ExternalLink, Search, Users, ShieldCheck } from "lucide-react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { CoverageBadge, DeliveryBadge, ReviewBadge } from "@/components/topic-badges";

function TopicCard({ topic }: { topic: TrainingTopic }) {
  const [open, setOpen] = useState(false);
  const published = topic.mappings.filter(m => m.status === "published");
  return (
    <Card className="border border-border shadow-none" data-testid={`card-topic-${topic.id}`}>
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-serif text-lg font-semibold text-foreground leading-snug">{topic.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
              {topic.audience === "managers" ? <><Users size={12} /> Managers and leads</> : "All care staff"}
              <span aria-hidden>·</span> {topic.applicability}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 shrink-0">
            <DeliveryBadge mode={topic.delivery} />
            <CoverageBadge status={topic.coverageStatus} />
          </div>
        </div>

        <p className="text-sm text-foreground/90"><span className="font-medium">What counts: </span>{topic.requirement}</p>
        {topic.delivery !== "online" && (
          <p className="text-xs rounded-lg border border-amber-200 bg-amber-50 text-amber-900 px-3 py-2">
            {topic.delivery === "external"
              ? "Needs an official certificate from an approved provider. Online learning here does not replace it."
              : "Online theory is only part of this topic. A manager must separately assess and record practical competence."}
          </p>
        )}

        {published.length > 0 ? (
          <ul className="space-y-2">
            {published.map(m => (
              <li key={m.courseId} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{m.title}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    <Badge variant="outline" className="text-xs">{m.coverage === "partial" ? "Covers part of topic" : "Substantive coverage"}</Badge>
                    <ReviewBadge status={m.reviewStatus} />
                  </div>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/courses/${m.courseId}`} data-testid={`link-topic-course-${topic.id}-${m.courseId}`}>Open course</Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground italic">
            {topic.delivery === "external" ? "Complete this through the official route and give your manager the certificate." : "No published course covers this topic yet. Ask your manager how it is being delivered."}
          </p>
        )}

        <button type="button" onClick={() => setOpen(o => !o)} className="text-xs font-medium text-primary hover:underline" data-testid={`button-toggle-topic-${topic.id}`}>
          {open ? "Hide outcomes and sources" : "Show outcomes, renewal and sources"}
        </button>
        {open && (
          <div className="space-y-3 text-sm border-t border-border pt-3">
            <div>
              <p className="font-medium text-foreground mb-1">Learning outcomes</p>
              <ul className="list-disc pl-5 space-y-0.5 text-muted-foreground">{topic.outcomes.map((o, i) => <li key={i}>{o}</li>)}</ul>
            </div>
            <p className="text-muted-foreground"><span className="font-medium text-foreground">Renewal: </span>{topic.renewalGuidance}</p>
            <div>
              <p className="font-medium text-foreground mb-1">Framework references</p>
              <ul className="space-y-1">
                {topic.sources.map(s => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">{s.label} <ExternalLink size={11} /></a>
                    <span className="text-xs text-muted-foreground"> · checked {s.checkedOn}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground mt-1">References describe expectations. They do not mean a course here is accredited by that body.</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function CoursesIndex() {
  const { sessionUser } = useCurrentUser();
  const isAdmin = sessionUser?.role === "admin";
  const topicsQ = useListTrainingTopics();
  const { data: courses } = useListCourses({ status: "published" });
  const [category, setCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const topics = topicsQ.data ?? [];
  const categories = useMemo(() => Array.from(new Set(topics.map(t => t.category))), [topics]);
  const q = search.trim().toLowerCase();
  const visible = topics.filter(t => (!category || t.category === category) && (!q || t.name.toLowerCase().includes(q) || t.mappings.some(m => m.title.toLowerCase().includes(q))));
  const unmapped = (courses ?? []).filter(c => !c.topicIds || c.topicIds.length === 0).filter(c => !q || c.title.toLowerCase().includes(q));

  return (
    <div className={isAdmin ? "space-y-6" : "min-h-[100dvh] bg-background"}>
      <div className={isAdmin ? "space-y-6" : "max-w-3xl mx-auto px-4 py-6 space-y-6"}>
        {!isAdmin && (
          <Link href="/my-training" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary" data-testid="link-back-my-training">
            <ArrowLeft size={16} className="mr-1" /> Back to My Training
          </Link>
        )}
        <div>
          <h1 className="text-3xl font-serif text-foreground mb-2">Training Topics</h1>
          <p className="text-muted-foreground max-w-2xl">
            All {topics.length || 47} topics in our curriculum. Each shows whether online learning is enough, or whether practical assessment or an official certificate is also needed.
          </p>
        </div>

        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search topics or courses" className="pl-9" data-testid="input-search-topics" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {[null, ...categories].map(cat => (
              <Badge
                key={cat ?? "all"}
                variant={category === cat ? "default" : "outline"}
                className="cursor-pointer whitespace-nowrap py-1 px-3"
                onClick={() => setCategory(cat)}
                data-testid={`filter-category-${cat ?? "all"}`}
              >
                {cat ?? "All topics"} {cat && <span className="ml-1 opacity-70">{topics.filter(t => t.category === cat).length}</span>}
              </Badge>
            ))}
          </div>
        </div>

        {topicsQ.isLoading ? (
          <div className="space-y-3">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-36 w-full rounded-xl" />)}</div>
        ) : topicsQ.isError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
            <p className="font-medium text-foreground">We could not load the training topics.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => topicsQ.refetch()}>Try again</Button>
          </div>
        ) : (
          <div className="space-y-8">
            {(category ? [category] : categories).map(cat => {
              const list = visible.filter(t => t.category === cat);
              if (list.length === 0) return null;
              return (
                <section key={cat} className="space-y-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <ShieldCheck size={14} className="text-primary" /> {cat} <span className="font-normal">({list.length})</span>
                  </h2>
                  {list.map(t => <TopicCard key={t.id} topic={t} />)}
                </section>
              );
            })}
            {visible.length === 0 && (
              <div className="py-12 text-center rounded-2xl border border-dashed border-border">
                <BookOpen className="mx-auto text-muted-foreground mb-2" size={28} />
                <p className="font-medium">No topics match your search</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => { setSearch(""); setCategory(null); }}>Clear filters</Button>
              </div>
            )}
            {!category && unmapped.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Other courses</h2>
                <p className="text-xs text-muted-foreground">Published courses not yet linked to a curriculum topic, including client briefings.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {unmapped.map(c => (
                    <Link key={c.id} href={`/courses/${c.id}`} className="rounded-lg border border-border bg-card px-3 py-2 hover:border-primary/40" data-testid={`link-course-${c.id}`}>
                      <p className="text-sm font-medium text-foreground">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.category} · {c.durationMinutes} mins</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
