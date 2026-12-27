import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { 
  Users, 
  BookOpen, 
  Award, 
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGetDashboardSummary, useGetRecentActivity, useGetCourseCompletion } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

interface ExpiringItem {
  progressId: number;
  staffId: number;
  staffName: string;
  courseId: number;
  courseTitle: string;
  expiryType: "Course Renewal" | "Practical Competency" | "Estimated Renewal";
  expiryDate: string;
  expiryDateFormatted: string;
  daysRemaining: number;
  urgency: "expired" | "expiring_soon";
}

interface ExpiringTrainingResponse {
  asOf: string;
  expiredCount: number;
  expiringSoonCount: number;
  items: ExpiringItem[];
}

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: activities, isLoading: loadingActivity } = useGetRecentActivity();
  const { data: completionStats, isLoading: loadingStats } = useGetCourseCompletion();

  const { data: expiringData, isLoading: loadingExpiring } = useQuery<ExpiringTrainingResponse>({
    queryKey: ["governance", "expiring-training"],
    queryFn: async () => {
      const res = await fetch("/api/governance/expiring-training", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load expiring training");
      return res.json();
    },
  });

  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [courseFilter, setCourseFilter] = useState<string>("all");

  const staffOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of expiringData?.items ?? []) {
      map.set(item.staffId, item.staffName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1], "en-GB"));
  }, [expiringData]);

  const courseOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of expiringData?.items ?? []) {
      map.set(item.courseId, item.courseTitle);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1], "en-GB"));
  }, [expiringData]);

  const filteredExpiring = useMemo(() => {
    return (expiringData?.items ?? []).filter((item) => {
      if (staffFilter !== "all" && String(item.staffId) !== staffFilter) return false;
      if (courseFilter !== "all" && String(item.courseId) !== courseFilter) return false;
      return true;
    });
  }, [expiringData, staffFilter, courseFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-serif text-foreground mb-2">Training Overview</h1>
        <p className="text-muted-foreground">Here's what's happening with your team's training today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Active Trainees" 
          value={summary?.activeTrainees} 
          icon={Users} 
          loading={loadingSummary} 
        />
        <StatCard 
          title="Total Courses" 
          value={summary?.totalCourses} 
          icon={BookOpen} 
          loading={loadingSummary} 
        />
        <StatCard 
          title="Requirements Met This Month"
          value={summary?.completionsThisMonth} 
          icon={Award} 
          loading={loadingSummary} 
        />
        <StatCard 
          title="Avg Requirements Met"
          value={summary?.averageCompletionRate ? `${summary.averageCompletionRate}%` : undefined} 
          icon={TrendingUp} 
          loading={loadingSummary} 
        />
      </div>

      {/* Expiring Soon / Expired Panel (Read-Only) */}
      <Card className="border-none shadow-md" data-testid="panel-expiring-training">
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle className="font-serif flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-600" />
              Expiring Soon / Expired Training
            </CardTitle>
            <CardDescription>
              Read-only view of active staff training overdue or due within 30 days{expiringData?.asOf ? ` (as of ${expiringData.asOf})` : ""}. No notifications are sent from this view.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="destructive" data-testid="badge-expired-count">
              {expiringData?.expiredCount ?? 0} Expired
            </Badge>
            <Badge variant="secondary" className="bg-amber-100 text-amber-900 border-amber-200" data-testid="badge-expiring-soon-count">
              {expiringData?.expiringSoonCount ?? 0} Due within 30 days
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={staffFilter} onValueChange={setStaffFilter}>
              <SelectTrigger className="sm:w-64" data-testid="filter-expiring-staff">
                <SelectValue placeholder="Filter by staff member" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All staff members</SelectItem>
                {staffOptions.map(([id, name]) => (
                  <SelectItem key={id} value={String(id)}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="sm:w-80" data-testid="filter-expiring-course">
                <SelectValue placeholder="Filter by course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All courses</SelectItem>
                {courseOptions.map(([id, title]) => (
                  <SelectItem key={id} value={String(id)}>{title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {loadingExpiring ? (
            <Skeleton className="h-32 w-full rounded-xl" />
          ) : filteredExpiring.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground border border-dashed rounded-xl">
              No overdue or expiring-within-30-days training items match the current filter.
            </div>
          ) : (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Staff Member</th>
                    <th className="py-2.5 px-3 font-medium">Course</th>
                    <th className="py-2.5 px-3 font-medium">Type</th>
                    <th className="py-2.5 px-3 font-medium">Expiry Date</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredExpiring.map((item) => (
                    <tr key={`${item.progressId}-${item.expiryType}`} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 font-medium text-foreground">
                        <Link href={`/trainees/${item.staffId}`} className="hover:underline text-primary">
                          {item.staffName}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-foreground">{item.courseTitle}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">{item.expiryType}</td>
                      <td className="py-2.5 px-3 font-mono text-xs">{item.expiryDateFormatted}</td>
                      <td className="py-2.5 px-3">
                        {item.urgency === "expired" ? (
                          <Badge variant="destructive">
                            Expired ({Math.abs(item.daysRemaining)}d ago)
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-amber-100 text-amber-900 border-amber-200">
                            {item.daysRemaining === 0 ? "Due today" : `Due in ${item.daysRemaining}d`}
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart Section */}
        <Card className="lg:col-span-2 border-none shadow-md">
          <CardHeader>
            <CardTitle className="font-serif">Requirements Met by Course</CardTitle>
            <CardDescription>Share of enrolled staff with knowledge and any required practical or official evidence recorded</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingStats ? (
              <Skeleton className="w-full h-[300px] rounded-xl" />
            ) : completionStats && completionStats.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={completionStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                    <XAxis 
                      dataKey="courseName" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                      tickFormatter={(value) => value.length > 15 ? value.substring(0, 15) + '...' : value}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    />
                    <Tooltip 
                      cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                    />
                    <Bar dataKey="completionRate" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Requirements met %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground border border-dashed rounded-xl">
                No course data available yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="border-none shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="font-serif">Recent Activity</CardTitle>
              <CardDescription>Latest updates from your team</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {loadingActivity ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex gap-4">
                    <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activities && activities.length > 0 ? (
              <div className="space-y-6">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex gap-4 group">
                    <div className="relative mt-1">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 z-10 relative">
                        {activity.action === "completed_course" ? <Award size={14} /> : 
                         activity.action === "started_course" ? <BookOpen size={14} /> : 
                         <CheckCircle2 size={14} />}
                      </div>
                      <div className="absolute top-8 bottom-[-24px] left-1/2 w-px bg-border group-last:hidden"></div>
                    </div>
                    <div>
                      <p className="text-sm">
                        <span className="font-medium text-foreground">{activity.userName}</span>
                        {" "}
                        <span className="text-muted-foreground">
                          {activity.action === "completed_course" ? "completed" : "started"}
                        </span>
                        {" "}
                        <span className="font-medium text-foreground">{activity.courseName}</span>
                      </p>
                      <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                        <Clock size={12} />
                        {new Date(activity.timestamp).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <p>No recent activity</p>
              </div>
            )}
            
            <div className="mt-6 pt-4 border-t border-border">
              <Link href="/trainees" className="text-sm text-primary hover:underline font-medium block text-center" data-testid="link-view-all-activity">
                View All Team Progress
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, loading }: { title: string, value?: number | string, icon: any, loading: boolean }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
          <Icon size={24} />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {loading ? (
            <Skeleton className="h-8 w-16 mt-1" />
          ) : (
            <h3 className="text-2xl font-bold text-foreground mt-1" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>{value || 0}</h3>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
