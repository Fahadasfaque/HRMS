import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Search, Sparkles, CheckCircle2, XCircle, AlertCircle, Loader2 } from 'lucide-react';

export const Leaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Pending'); // Default to Pending so managers see action items first!
  const [typeFilter, setTypeFilter] = useState('ALL');
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Review Dialog State
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  // AI Overlaps State
  const [conflictData, setConflictData] = useState(null);
  const [conflictLoading, setConflictLoading] = useState(false);

  const { role } = usePermissions();

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      let url = `/api/leaves?page=${page}&limit=8`;
      if (search) url += `&search=${search}`;
      if (statusFilter !== 'ALL') url += `&status=${statusFilter}`;
      if (typeFilter !== 'ALL') url += `&leaveType=${typeFilter}`;

      const res = await api.get(url);
      setLeaves(res.data.leaves);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.totalLeaves);
    } catch (err) {
      console.error('Error fetching leaves list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [page, search, statusFilter, typeFilter]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleTypeChange = (val) => {
    setTypeFilter(val);
    setPage(1);
  };

  // Open the review dialog & trigger conflicts analysis
  const openReviewDialog = async (leave) => {
    setSelectedLeave(leave);
    setRejectionReason('');
    setConflictData(null);
    setReviewDialogOpen(true);
    setConflictLoading(true);

    try {
      const res = await api.get(`/api/leaves/${leave._id}/conflicts`);
      setConflictData(res.data);
    } catch (err) {
      console.error('Error fetching leave conflicts:', err);
    } finally {
      setConflictLoading(false);
    }
  };

  const handleReviewSubmit = async (status) => {
    if (status === 'Rejected' && !rejectionReason.trim()) {
      alert('Please provide a reason for rejecting the leave request.');
      return;
    }

    setSubmitLoading(true);
    try {
      await api.patch(`/api/leaves/${selectedLeave._id}/review`, {
        status,
        rejectionReason: status === 'Rejected' ? rejectionReason.trim() : '',
      });
      setReviewDialogOpen(false);
      fetchLeaves();
    } catch (err) {
      console.error('Review submit error:', err);
      alert(err.response?.data?.message || 'Error updating leave request');
    } finally {
      setSubmitLoading(false);
    }
  };

  const headers = [
    { label: 'Employee', className: 'w-[240px]' },
    { label: 'Leave Type', className: 'w-[120px]' },
    { label: 'Duration / Total', className: '' },
    { label: 'Reason', className: 'hidden md:table-cell' },
    { label: 'Status', className: 'w-[110px]' },
    { label: 'Reviewer', className: '' },
    { label: 'Action', className: 'w-[100px] text-right' },
  ];

  const renderRow = (leave) => {
    const emp = leave.employee || {};
    const initials = emp.firstName ? `${emp.firstName[0]}${emp.lastName[0]}` : 'EM';
    const formattedStart = new Date(leave.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const formattedEnd = new Date(leave.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    return (
      <TableRow key={leave._id}>
        <TableCell>
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              {emp.photo ? <AvatarImage src={emp.photo} alt={emp.firstName} /> : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-sm text-foreground">
                {emp.firstName} {emp.lastName}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {emp.department?.name || 'Unassigned'}
              </p>
            </div>
          </div>
        </TableCell>
        <TableCell>
          <Badge variant="outline" className="font-semibold text-xs capitalize">
            {leave.leaveType}
          </Badge>
        </TableCell>
        <TableCell>
          <p className="text-sm font-medium">
            {formattedStart} to {formattedEnd}
          </p>
          <p className="text-xs text-muted-foreground">{leave.totalDays} day(s) requested</p>
        </TableCell>
        <TableCell className="hidden md:table-cell">
          <p className="text-xs text-foreground truncate max-w-[200px]" title={leave.reason}>
            {leave.reason}
          </p>
        </TableCell>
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
          {leave.reviewedBy ? (
            <p className="text-xs text-foreground font-semibold">
              {leave.reviewedBy.firstName} {leave.reviewedBy.lastName}
            </p>
          ) : (
            <span className="text-[10px] text-muted-foreground italic">Pending Review</span>
          )}
        </TableCell>
        <TableCell className="text-right">
          {leave.status === 'Pending' ? (
            <Button
              variant="outline"
              size="sm"
              className="h-8 font-semibold hover:bg-primary hover:text-white"
              onClick={() => openReviewDialog(leave)}
            >
              Review
            </Button>
          ) : leave.status === 'Rejected' ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive"
              title={`Rejection Reason: ${leave.rejectionReason}`}
              onClick={() => alert(`Rejection Reason:\n${leave.rejectionReason}`)}
            >
              <Info className="h-4 w-4" />
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground italic">Reviewed</span>
          )}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Leave Requests</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {role === 'Manager' ? 'Review, approve, or reject department leave applications and analyze team schedules.' : 'Approve leave requests, review history logs, and detect schedule overlaps.'}
        </p>
      </div>

      {/* Filters Bar */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-4 bg-card border p-4 rounded-lg">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={handleSearchChange}
            placeholder="Search employee name..."
            className="pl-9"
          />
        </div>

        <div>
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger>
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="Pending">Pending Review</SelectItem>
              <SelectItem value="Approved">Approved</SelectItem>
              <SelectItem value="Rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Select value={typeFilter} onValueChange={handleTypeChange}>
            <SelectTrigger>
              <SelectValue placeholder="Leave Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Types</SelectItem>
              <SelectItem value="Sick">Sick Leave</SelectItem>
              <SelectItem value="Casual">Casual Leave</SelectItem>
              <SelectItem value="Earned">Earned Leave</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Grid */}
      <DataTable
        headers={headers}
        data={leaves}
        renderRow={renderRow}
        isLoading={loading}
        pagination={{
          currentPage: page,
          totalPages,
          onPageChange: setPage,
          totalItems,
        }}
        emptyMessage="No leave requests logged matching the filters."
      />

      {/* Detailed Review dialog & AI Overlaps panel */}
      {selectedLeave && (
        <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Review Leave Request</DialogTitle>
              <DialogDescription>
                Examine overlap schedule risks and decide on the leave status.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Employee Summary Card */}
              <div className="bg-muted/20 border p-4 rounded-md space-y-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    {selectedLeave.employee?.photo ? <AvatarImage src={selectedLeave.employee.photo} /> : null}
                    <AvatarFallback>{`${selectedLeave.employee?.firstName[0]}${selectedLeave.employee?.lastName[0]}`}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-bold text-foreground">
                      {selectedLeave.employee?.firstName} {selectedLeave.employee?.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">{selectedLeave.employee?.department?.name || 'Unassigned Department'}</p>
                  </div>
                </div>

                <div className="border-t pt-2 grid grid-cols-2 gap-y-1 text-xs">
                  <span className="font-semibold text-muted-foreground">Leave Type:</span>
                  <span className="font-semibold text-right capitalize">{selectedLeave.leaveType}</span>
                  
                  <span className="font-semibold text-muted-foreground">Requested Window:</span>
                  <span className="font-semibold text-right">
                    {new Date(selectedLeave.startDate).toLocaleDateString('en-IN')} to {new Date(selectedLeave.endDate).toLocaleDateString('en-IN')}
                  </span>

                  <span className="font-semibold text-muted-foreground">Requested Days:</span>
                  <span className="font-bold text-right text-primary">{selectedLeave.totalDays} Day(s)</span>
                  
                  <span className="font-semibold text-muted-foreground col-span-2 mt-1">Application Reason:</span>
                  <p className="col-span-2 mt-0.5 bg-background p-2 border rounded text-xs text-muted-foreground leading-relaxed italic" style={{ wordBreak: 'break-word' }}>
                    "{selectedLeave.reason}"
                  </p>
                </div>
              </div>

              {/* SMART AI CONFLICT DETECTION CARD */}
              <div className="border border-indigo-200 bg-indigo-50/20 dark:border-indigo-900/50 dark:bg-indigo-950/10 p-4 rounded-md space-y-2">
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider font-display">
                  <Sparkles className="h-4.5 w-4.5 animate-pulse text-amber-500" />
                  <span>AI Schedule Conflict Check</span>
                </div>
                
                {conflictLoading ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground py-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    Querying team overlap schedule logs...
                  </div>
                ) : conflictData ? (
                  <div className="space-y-1.5">
                    {conflictData.overlappingCount > 0 ? (
                      <div className="flex items-start gap-2 text-amber-700 dark:text-amber-400 text-xs">
                        <AlertCircle className="h-4.5 w-4.5 shrink-0 text-amber-500" />
                        <div className="flex-1">
                          <p className="font-bold">
                            Warning: {conflictData.overlappingCount} other team member(s) are away during this period.
                          </p>
                          <p className="mt-1 text-[11px] leading-relaxed opacity-90 italic bg-white dark:bg-slate-900 p-2 border rounded">
                            {conflictData.aiAnalysis}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-xs">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="font-bold">No active leave schedule overlaps on the team.</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Conflict checking unavailable.</p>
                )}
              </div>

              {/* Rejection Input */}
              <div className="space-y-1.5">
                <Label htmlFor="reject-reason" className="text-xs font-semibold text-muted-foreground uppercase">
                  Rejection Reason (Required only if rejecting)
                </Label>
                <Input
                  id="reject-reason"
                  placeholder="Provide comments regarding rejection..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="mt-6 flex sm:justify-between items-center w-full gap-2">
              <Button variant="outline" type="button" onClick={() => setReviewDialogOpen(false)} disabled={submitLoading} className="sm:mr-auto">
                Cancel
              </Button>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button
                  variant="destructive"
                  type="button"
                  onClick={() => handleReviewSubmit('Rejected')}
                  disabled={submitLoading || !rejectionReason.trim()}
                  className="flex-1 sm:flex-initial"
                >
                  <XCircle className="h-4 w-4 mr-1.5" /> Reject
                </Button>
                <Button
                  type="button"
                  onClick={() => handleReviewSubmit('Approved')}
                  disabled={submitLoading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1 sm:flex-initial"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1.5" /> Approve
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default Leaves;
