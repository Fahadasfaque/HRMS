import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { MapPin, Clock, ShieldCheck, Play, Square, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export const MyAttendance = () => {
  const [todayState, setTodayState] = useState({
    date: '',
    hasCheckedIn: false,
    hasCheckedOut: false,
    record: null,
  });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [coords, setCoords] = useState(null);
  const [geoError, setGeoError] = useState('');

  const fetchTodayStatus = async () => {
    try {
      const res = await api.get('/api/attendance/today');
      setTodayState(res.data);
    } catch (err) {
      console.error('Error checking today status:', err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/api/attendance');
      setHistory(res.data.records);
    } catch (err) {
      console.error('Error fetching attendance history:', err);
    }
  };

  // Get geolocation on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
          });
        },
        (error) => {
          console.warn('Geolocation error:', error.message);
          setGeoError('Location access blocked. Check-ins will be logged as remote.');
        }
      );
    } else {
      setGeoError('Geolocation is not supported by your browser.');
    }

    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchTodayStatus(), fetchHistory()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const handleCheckIn = async () => {
    setActionLoading(true);
    const payload = {};
    if (coords) {
      payload.latitude = coords.lat;
      payload.longitude = coords.lon;
    }

    try {
      const res = await api.post('/api/attendance/check-in', payload);
      alert(res.data.message);
      await Promise.all([fetchTodayStatus(), fetchHistory()]);
    } catch (err) {
      console.error('Check-in error:', err);
      alert(err.response?.data?.message || 'Error processing check-in');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/api/attendance/check-out');
      alert(res.data.message);
      await Promise.all([fetchTodayStatus(), fetchHistory()]);
    } catch (err) {
      console.error('Check-out error:', err);
      alert(err.response?.data?.message || 'Error processing check-out');
    } finally {
      setActionLoading(false);
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatFullDate = (isoString) => {
    return new Date(isoString).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const headers = [
    { label: 'Date', className: 'font-semibold' },
    { label: 'Check-In', className: '' },
    { label: 'Check-Out', className: '' },
    { label: 'Status', className: '' },
    { label: 'Location', className: '' },
    { label: 'Anomalies / Reason', className: 'w-[200px]' },
  ];

  const renderRow = (record) => {
    return (
      <TableRow key={record._id} className={record.anomalyFlag ? 'bg-amber-50/10' : ''}>
        <TableCell className="font-medium text-foreground">
          {new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
        </TableCell>
        <TableCell className="font-mono text-sm">{formatTime(record.checkInTime)}</TableCell>
        <TableCell className="font-mono text-sm">{formatTime(record.checkOutTime)}</TableCell>
        <TableCell>
          <Badge variant={record.status === 'Present' ? 'success' : record.status === 'Late' ? 'warning' : 'destructive'}>
            {record.status}
          </Badge>
        </TableCell>
        <TableCell>
          {record.status === 'Absent' ? (
            <span className="text-xs text-muted-foreground italic">N/A</span>
          ) : record.isWithinGeofence ? (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Inside Office
            </span>
          ) : (
            <span className="text-xs text-amber-600 font-semibold flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> Remote Work
            </span>
          )}
        </TableCell>
        <TableCell>
          {record.anomalyFlag ? (
            <span className="text-xs text-amber-800 dark:text-amber-400 font-medium flex items-center gap-1" title={record.anomalyReason}>
              <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="truncate max-w-[150px]">{record.anomalyReason}</span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground italic">None</span>
          )}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Punch Card</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Punch in/out for daily attendance and check verification logs.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* PUNCH CARD INTERACTIVE PANEL */}
          <Card className="lg:col-span-1 border border-primary/20 bg-gradient-to-b from-card to-muted/20 shadow-md">
            <CardHeader className="text-center border-b pb-4 bg-muted/10">
              <CardTitle className="font-display flex items-center justify-center gap-1.5 text-primary text-lg">
                <Clock className="h-5 w-5 animate-pulse" /> Punch Station
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                {formatFullDate(new Date())}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 flex flex-col items-center space-y-6">
              
              {/* Dynamic status badge */}
              {!todayState.hasCheckedIn ? (
                <div className="bg-muted text-muted-foreground px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
                  Not Signed In
                </div>
              ) : !todayState.hasCheckedOut ? (
                <div className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>On Duty</span>
                </div>
              ) : (
                <div className="bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-400 px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
                  Duty Completed
                </div>
              )}

              {/* Check-in info display */}
              {todayState.hasCheckedIn && todayState.record && (
                <div className="w-full bg-background border p-4 rounded-md text-xs space-y-2 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Check-in Time:</span>
                    <span className="font-bold text-foreground font-mono">{formatTime(todayState.record.checkInTime)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Geofence Status:</span>
                    {todayState.record.isWithinGeofence ? (
                      <span className="text-emerald-600 font-bold">Office Range</span>
                    ) : (
                      <span className="text-amber-600 font-bold">Remote Range</span>
                    )}
                  </div>
                  {todayState.hasCheckedOut && (
                    <div className="flex justify-between border-t pt-2">
                      <span>Check-out Time:</span>
                      <span className="font-bold text-foreground font-mono">{formatTime(todayState.record.checkOutTime)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Geolocation Explainer Card */}
              <div className="w-full bg-primary/5 border border-primary/10 p-3 rounded-md text-[11px] leading-relaxed text-muted-foreground flex items-start gap-2 animate-in fade-in duration-300">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-foreground block">Location Verification Required</span>
                  We verify your check-in against the office coordinates. Sign-ins within 200m of the office are logged as **Inside Office**, otherwise you are marked **Remote Work**. Please approve the browser geolocation prompt when checking in.
                </div>
              </div>

              {/* Action Buttons */}
              <div className="w-full space-y-3">
                {!todayState.hasCheckedIn ? (
                  <Button
                    onClick={handleCheckIn}
                    disabled={actionLoading}
                    className="w-full h-12 text-sm bg-gradient-to-r from-primary to-secondary text-white font-display"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" />
                    ) : (
                      <Play className="h-4.5 w-4.5 mr-1.5 fill-current" />
                    )}
                    Punch Check-In
                  </Button>
                ) : !todayState.hasCheckedOut ? (
                  <Button
                    onClick={handleCheckOut}
                    disabled={actionLoading}
                    variant="destructive"
                    className="w-full h-12 text-sm font-display"
                  >
                    {actionLoading ? (
                      <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" />
                    ) : (
                      <Square className="h-4 w-4 mr-1.5 fill-current" />
                    )}
                    Punch Check-Out
                  </Button>
                ) : (
                  <div className="p-3 bg-emerald-50/15 border border-emerald-200/50 rounded-md text-xs text-center text-emerald-700 dark:text-emerald-400 font-semibold flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                    <span>Your attendance is logged for today!</span>
                  </div>
                )}
              </div>

              {/* Geolocation feedback */}
              {geoError && (
                <div className="p-2 border border-amber-200 bg-amber-50/10 rounded-md text-[10px] text-amber-700 dark:text-amber-400 text-center leading-relaxed">
                  {geoError}
                </div>
              )}
              {coords && !geoError && (
                <div className="text-[10px] text-muted-foreground flex items-center gap-1 justify-center">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  <span>GPS location verified successfully</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ATTENDANCE HISTORY LIST */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Attendance History</CardTitle>
              <CardDescription>Log records of your daily check-ins.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable
                headers={headers}
                data={history}
                renderRow={renderRow}
                isLoading={false}
                emptyMessage="No history logs recorded. Complete your first check-in above."
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default MyAttendance;
