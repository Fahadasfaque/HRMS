import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Plus, Calendar, AlertTriangle, Loader2 } from 'lucide-react';

export const MyLeaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState({ Sick: 10, Casual: 12, Earned: 15 });
  const [loading, setLoading] = useState(true);

  // Form State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [leaveType, setLeaveType] = useState('Casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const fetchBalances = async () => {
    try {
      const res = await api.get('/api/leaves/balances');
      setBalances(res.data);
    } catch (err) {
      console.error('Error fetching balances:', err);
    }
  };

  const fetchLeaves = async () => {
    try {
      const res = await api.get('/api/leaves');
      setLeaves(res.data.leaves);
    } catch (err) {
      console.error('Error fetching leave log:', err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchBalances(), fetchLeaves()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const openForm = () => {
    setLeaveType('Casual');
    setStartDate('');
    setEndDate('');
    setReason('');
    setError('');
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!leaveType || !startDate || !endDate || !reason.trim()) return;

    setError('');
    setSubmitLoading(true);

    try {
      await api.post('/api/leaves', {
        leaveType,
        startDate,
        endDate,
        reason: reason.trim(),
      });
      setDialogOpen(false);
      await Promise.all([fetchBalances(), fetchLeaves()]);
    } catch (err) {
      console.error('Apply leave error:', err);
      setError(err.response?.data?.message || 'Error submitting leave request.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const headers = [
    { label: 'Leave Type', className: 'font-semibold' },
    { label: 'Start Date', className: '' },
    { label: 'End Date', className: '' },
    { label: 'Total Days', className: 'w-[100px] text-center' },
    { label: 'Status', className: 'w-[110px]' },
    { label: 'Reason / Review Comments', className: 'w-[250px]' },
  ];

  const renderRow = (leave) => {
    const formattedStart = new Date(leave.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const formattedEnd = new Date(leave.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    return (
      <TableRow key={leave._id}>
        <TableCell>
          <Badge variant="outline" className="font-semibold capitalize text-xs">
            {leave.leaveType}
          </Badge>
        </TableCell>
        <TableCell className="font-medium">{formattedStart}</TableCell>
        <TableCell className="font-medium">{formattedEnd}</TableCell>
        <TableCell className="text-center font-bold text-primary text-sm">{leave.totalDays} day(s)</TableCell>
        <TableCell>
          <Badge
            variant={
              leave.status === 'Approved'
                ? 'success'
                : leave.status === 'Rejected'
                ? 'destructive'
                : 'info'
            }
          >
            {leave.status}
          </Badge>
        </TableCell>
        <TableCell>
          <p className="text-xs text-foreground truncate max-w-[200px]" title={leave.reason}>
            <strong>Reason:</strong> "{leave.reason}"
          </p>
          {leave.status === 'Rejected' && leave.rejectionReason && (
            <p className="text-[10px] text-rose-600 mt-1 font-semibold">
              <strong>Review:</strong> {leave.rejectionReason}
            </p>
          )}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Leave Applications</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Submit new requests, review leave statuses, and track remaining balances.</p>
        </div>
        <Button onClick={openForm} className="bg-primary hover:bg-primary/95 text-white font-display">
          <Plus className="h-4 w-4 mr-1.5" /> Apply for Leave
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Quotas grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border border-red-200/50 bg-red-50/5">
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Sick Leaves</p>
                  <p className="text-2xl font-black font-mono text-foreground mt-1">{balances.Sick}</p>
                </div>
                <span className="text-[10px] text-muted-foreground font-medium">10 Annual Days</span>
              </CardContent>
            </Card>

            <Card className="border border-amber-200/50 bg-amber-50/5">
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Casual Leaves</p>
                  <p className="text-2xl font-black font-mono text-foreground mt-1">{balances.Casual}</p>
                </div>
                <span className="text-[10px] text-muted-foreground font-medium">12 Annual Days</span>
              </CardContent>
            </Card>

            <Card className="border border-emerald-200/50 bg-emerald-50/5">
              <CardContent className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Earned Leaves</p>
                  <p className="text-2xl font-black font-mono text-foreground mt-1">{balances.Earned}</p>
                </div>
                <span className="text-[10px] text-muted-foreground font-medium">15 Annual Days</span>
              </CardContent>
            </Card>
          </div>

          {/* Table history */}
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle>Leave Application History</CardTitle>
              <CardDescription>Track your submitted requests and review decisions.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable
                headers={headers}
                data={leaves}
                renderRow={renderRow}
                isLoading={false}
                emptyMessage="You have not submitted any leave applications yet. Click 'Apply for Leave' to start."
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Apply Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="font-display flex items-center gap-1.5">
                <Calendar className="h-5 w-5 text-primary" /> Apply for Leave
              </DialogTitle>
              <DialogDescription>
                Submit a leave request. Ensure your requested dates fall within your remaining balance.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <div className="p-3 mt-3 bg-rose-50 border border-rose-100 rounded-md text-xs text-rose-700 font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-4 py-2 mt-2">
              <div className="space-y-1.5">
                <Label>Leave Category</Label>
                <Select value={leaveType} onValueChange={setLeaveType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sick">Sick Leave (Bal: {balances.Sick} days)</SelectItem>
                    <SelectItem value="Casual">Casual Leave (Bal: {balances.Casual} days)</SelectItem>
                    <SelectItem value="Earned">Earned Leave (Bal: {balances.Earned} days)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="start-date">Start Date</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="end-date">End Date</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reason">Reason for Leave</Label>
                <textarea
                  id="reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide detailed reason for leave..."
                  className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                  required
                />
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button variant="outline" type="button" onClick={() => setDialogOpen(false)} disabled={submitLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitLoading} className="bg-primary hover:bg-primary/95 text-white font-display">
                {submitLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                Submit Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyLeaves;
