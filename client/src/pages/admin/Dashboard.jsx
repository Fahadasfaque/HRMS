import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import {
  Users,
  Building,
  Briefcase,
  UserCheck,
  CalendarClock,
  Sparkles,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';

export const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [bulletin, setBulletin] = useState('');
  const [loading, setLoading] = useState(true);
  const [bulletinLoading, setBulletinLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/api/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching admin dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAIBulletin = async () => {
    try {
      const res = await api.get('/api/ai/attendance-bulletin');
      setBulletin(res.data.summary);
    } catch (err) {
      console.error('Error fetching AI bulletin:', err);
      setBulletin('Unable to load AI attendance bulletin. Verify your internet connection or Gemini API Key.');
    } finally {
      setBulletinLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchAIBulletin();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Gathering operations analytics...</span>
      </div>
    );
  }

  const cards = stats?.cards || {
    totalEmployees: 0,
    totalDepartments: 0,
    totalPositions: 0,
    presentToday: 0,
    onLeaveToday: 0,
  };

  const charts = stats?.charts || {
    hiringTrend: [],
    departmentMix: [],
    attendanceTrend: [],
  };

  // Pie chart colors
  const COLORS = ['#7C3AED', '#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#EC4899'];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-black font-display tracking-tight text-foreground">Global Operations Console</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time statistics, hiring metrics, and attendance analysis.</p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Total Employees"
          value={cards.totalEmployees}
          icon={Users}
          description="Active corporate directory"
          trend={{ text: '+4% from last month', type: 'positive' }}
        />
        <StatCard
          title="Departments"
          value={cards.totalDepartments}
          icon={Building}
          description="Structured functional business units"
        />
        <StatCard
          title="Positions"
          value={cards.totalPositions}
          icon={Briefcase}
          description="Corporate designations"
        />
        <StatCard
          title="Present Today"
          value={cards.presentToday}
          icon={UserCheck}
          description="In-office check-ins"
          trend={
            cards.totalEmployees > 0
              ? {
                  text: `${Math.round((cards.presentToday / cards.totalEmployees) * 100)}% attendance rate`,
                  type: 'positive',
                }
              : null
          }
        />
        <StatCard
          title="On Leave Today"
          value={cards.onLeaveToday}
          icon={CalendarClock}
          description="Approved leave absences"
        />
      </div>

      {/* AI WEEKLY BULLETIN BOARD */}
      <Card className="border border-indigo-200/50 bg-gradient-to-r from-indigo-50/30 to-violet-50/30 dark:from-indigo-950/10 dark:to-violet-950/10 relative overflow-hidden group shadow-md">
        {/* Glow decoration */}
        <div className="absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-indigo-500/10 blur-xl group-hover:scale-125 transition-transform duration-500" />
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-gradient-to-br from-primary to-secondary text-white rounded-xl shadow-lg shadow-indigo-500/20 shrink-0">
              <Sparkles className="h-5 w-5 animate-pulse text-amber-300" />
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-foreground uppercase tracking-wider font-display flex items-center gap-1.5">
                  Weekly Attendance Bulletin
                </h3>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-mono font-semibold">
                  AI INSIGHTS
                </span>
              </div>
              {bulletinLoading ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  Generating executive summary...
                </div>
              ) : (
                <p className="text-sm text-foreground leading-relaxed pr-8" style={{ wordBreak: 'break-word' }}>
                  {bulletin}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts Panels */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Attendance Trend Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Daily Attendance Trend</CardTitle>
            <CardDescription>On-time vs Late arrivals over the past 7 days.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.attendanceTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="onTimeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="lateGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickLine={false} style={{ fontSize: 10 }} />
                <YAxis tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                <Tooltip />
                <Legend iconSize={8} />
                <Area type="monotone" dataKey="On-Time" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#onTimeGrad)" />
                <Area type="monotone" dataKey="Late" stroke="#F59E0B" strokeWidth={2} fillOpacity={1} fill="url(#lateGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Mix Pie */}
        <Card>
          <CardHeader>
            <CardTitle>Department Mix</CardTitle>
            <CardDescription>Active headcount distribution by business unit.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] flex flex-col justify-between">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.departmentMix.filter((d) => d.value > 0)}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {charts.departmentMix.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Custom Legend */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center text-xs pb-2">
              {charts.departmentMix.map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="text-muted-foreground">{entry.name}:</span>
                  <span className="font-semibold">{entry.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Hiring Trend */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Hiring Growth</span>
              <TrendingUp className="h-4 w-4 text-primary" />
            </CardTitle>
            <CardDescription>Number of employees joined per month for the last 6 months.</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.hiringTrend} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickLine={false} style={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" fill="url(#primaryGrad)" radius={[4, 4, 0, 0]}>
                  {charts.hiringTrend.map((entry, index) => (
                    <Cell key={`cell-${index}`} />
                  ))}
                </Bar>
                <defs>
                  <linearGradient id="primaryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.9} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
