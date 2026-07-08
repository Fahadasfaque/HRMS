import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Users, UserCheck, CalendarClock, Inbox, Sparkles, Loader2 } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export const ManagerDashboard = () => {
  const [stats, setStats] = useState(null);
  const [bulletin, setBulletin] = useState('');
  const [loading, setLoading] = useState(true);
  const [bulletinLoading, setBulletinLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/api/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching manager dashboard stats:', err);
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
      setBulletin('Unable to generate AI attendance bulletin for your department.');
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
        <span className="ml-3 text-sm text-muted-foreground">Gathering team metrics...</span>
      </div>
    );
  }

  const cards = stats?.cards || {
    totalEmployees: 0,
    presentToday: 0,
    onLeaveToday: 0,
    pendingLeaves: 0,
  };

  const charts = stats?.charts || {
    attendanceTrend: [],
  };

  return (
    <div className="space-y-8">
      {/* Header Panel */}
      <div>
        <h1 className="text-3xl font-black font-display tracking-tight text-foreground">
          Department Portal: {stats?.departmentName || 'Team Manager'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor your department staff, track daily check-ins, and approve leave requests.
        </p>
      </div>

      {/* Scoped Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Team Strength"
          value={cards.totalEmployees}
          icon={Users}
          description="Active department staff"
        />
        <StatCard
          title="Team Present"
          value={cards.presentToday}
          icon={UserCheck}
          description="Checked in today"
          trend={
            cards.totalEmployees > 0
              ? {
                  text: `${Math.round((cards.presentToday / cards.totalEmployees) * 100)}% active rate`,
                  type: 'positive',
                }
              : null
          }
        />
        <StatCard
          title="Team On Leave"
          value={cards.onLeaveToday}
          icon={CalendarClock}
          description="Away on approved leave"
        />
        <StatCard
          title="Pending Approvals"
          value={cards.pendingLeaves}
          icon={Inbox}
          description="Action required leaves"
          className={cards.pendingLeaves > 0 ? 'border-amber-200 bg-amber-50/5' : ''}
        />
      </div>

      {/* AI WEEKLY BULLETIN BOARD */}
      <Card className="border border-indigo-200/50 bg-gradient-to-r from-indigo-50/30 to-violet-50/30 dark:from-indigo-950/10 dark:to-violet-950/10 relative overflow-hidden group shadow-md">
        <div className="absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-indigo-500/10 blur-xl pointer-events-none" />
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-gradient-to-br from-primary to-secondary text-white rounded-xl shadow-lg shadow-indigo-500/20 shrink-0">
              <Sparkles className="h-5 w-5 animate-pulse text-amber-300" />
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-foreground uppercase tracking-wider font-display">
                  Department Attendance Analysis
                </h3>
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-mono font-semibold">
                  AI ASSISTED
                </span>
              </div>
              {bulletinLoading ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  Analyzing department attendance aggregates...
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

      {/* Charts Grid */}
      <div className="grid gap-6">
        {/* Attendance Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Team Weekly Attendance Trend</CardTitle>
            <CardDescription>Visualizing on-time vs late check-ins for your department staff.</CardDescription>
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
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} style={{ fontSize: 10 }} />
                <Tooltip />
                <Legend iconSize={8} />
                <Area type="monotone" dataKey="On-Time" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#onTimeGrad)" />
                <Area type="monotone" dataKey="Late" stroke="#F59E0B" strokeWidth={2} fillOpacity={1} fill="url(#lateGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ManagerDashboard;
