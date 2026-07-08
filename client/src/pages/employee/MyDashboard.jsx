import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { StatCard } from '../../components/StatCard';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Calendar, UserCheck, Timer, AlertCircle, ArrowUpRight, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Link } from 'react-router-dom';

export const MyDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchEmployeeDashboard = async () => {
    try {
      const res = await api.get('/api/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching employee dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployeeDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <LoaderSpinner />
      </div>
    );
  }

  const cards = stats?.cards || {
    presentDays: 0,
    lateDays: 0,
    totalLeaveDays: 0,
    leaveBalances: { Sick: 10, Casual: 12, Earned: 15 },
  };

  const balances = cards.leaveBalances || { Sick: 10, Casual: 12, Earned: 15 };
  const recentAttendance = stats?.recentAttendance || [];
  const recentLeaves = stats?.recentLeaves || [];

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black font-display tracking-tight text-foreground">Welcome Back!</h1>
          <p className="text-sm text-muted-foreground mt-1">Here is a summary of your attendance metrics and leave balances for this month.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/my-attendance">
            <Button className="bg-primary hover:bg-primary/95 text-white font-display">
              Punch Clock <ArrowUpRight className="ml-1.5 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="On-Time Days"
          value={cards.presentDays}
          icon={UserCheck}
          description="Present and on-time this month"
          className="border-emerald-200/50 bg-emerald-50/5"
        />
        <StatCard
          title="Late Check-ins"
          value={cards.lateDays}
          icon={Timer}
          description="Check-ins recorded after 9:45 AM"
          className={cards.lateDays > 0 ? 'border-amber-200/50 bg-amber-50/5' : ''}
        />
        <StatCard
          title="Leaves Approved"
          value={`${cards.totalLeaveDays} days`}
          icon={Calendar}
          description="Absence days taken this month"
        />
      </div>

      {/* Leave Balances Ring Layout */}
      <Card>
        <CardHeader>
          <CardTitle>Remaining Leave Balances</CardTitle>
          <CardDescription>Available leave days remaining from your annual quota.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-3">
            {/* Sick Leave */}
            <div className="border p-4 rounded-lg flex flex-col items-center justify-between text-center relative overflow-hidden bg-card">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-red-400 to-rose-500" />
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Sick Leave</span>
              <span className="text-4xl font-black font-mono text-foreground my-3">{balances.Sick}</span>
              <span className="text-[10px] text-muted-foreground">days of 10 remaining</span>
            </div>

            {/* Casual Leave */}
            <div className="border p-4 rounded-lg flex flex-col items-center justify-between text-center relative overflow-hidden bg-card">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Casual Leave</span>
              <span className="text-4xl font-black font-mono text-foreground my-3">{balances.Casual}</span>
              <span className="text-[10px] text-muted-foreground">days of 12 remaining</span>
            </div>

            {/* Earned Leave */}
            <div className="border p-4 rounded-lg flex flex-col items-center justify-between text-center relative overflow-hidden bg-card">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Earned Leave</span>
              <span className="text-4xl font-black font-mono text-foreground my-3">{balances.Earned}</span>
              <span className="text-[10px] text-muted-foreground">days of 15 remaining</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Attendance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Check-ins</CardTitle>
              <CardDescription>Your last 5 daily punch records.</CardDescription>
            </div>
            <Link to="/my-attendance" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAttendance.length === 0 ? (
                <p className="text-sm text-muted-foreground italic text-center py-6">No check-in logs recorded.</p>
              ) : (
                recentAttendance.map((rec) => (
                  <div key={rec._id} className="flex items-center justify-between border-b pb-3.5 last:border-0 last:pb-0">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        {new Date(rec.date).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                        <span>Check-in: {formatTime(rec.checkInTime)}</span>
                        {rec.checkOutTime && <span>&bull; Check-out: {formatTime(rec.checkOutTime)}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant={rec.status === 'Present' ? 'success' : rec.status === 'Late' ? 'warning' : 'destructive'}>
                        {rec.status}
                      </Badge>
                      {rec.anomalyFlag && (
                        <AlertCircle className="h-4 w-4 text-amber-500" title={rec.anomalyReason} />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Leaves */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Leave Requests</CardTitle>
              <CardDescription>Your last 5 leave request submissions.</CardDescription>
            </div>
            <Link to="/my-leaves" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentLeaves.length === 0 ? (
                <p className="text-sm text-muted-foreground italic text-center py-6">No leave applications submitted.</p>
              ) : (
                recentLeaves.map((leave) => {
                  const start = new Date(leave.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
                  const end = new Date(leave.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
                  return (
                    <div key={leave._id} className="flex items-center justify-between border-b pb-3.5 last:border-0 last:pb-0">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            {start} to {end}
                          </p>
                          <span className="text-[10px] bg-muted px-2 py-0.5 rounded font-medium capitalize">
                            {leave.leaveType}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate max-w-[200px]" title={leave.reason}>
                          "{leave.reason}"
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={leave.status === 'Approved' ? 'success' : leave.status === 'Rejected' ? 'destructive' : 'info'}>
                          {leave.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const LoaderSpinner = () => (
  <div className="flex items-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
    <span className="ml-3 text-sm text-muted-foreground">Gathering self-service records...</span>
  </div>
);

export default MyDashboard;
