import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../components/ui/sheet';
import {
  Target,
  Plus,
  Trash2,
  Calendar,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Play,
  ClipboardCheck,
  Eye,
} from 'lucide-react';

export const TeamGoals = () => {
  const { user } = useAuth();
  const { hasPermission, role } = usePermissions();

  const [goals, setGoals] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Review Drawer states
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [reviewProgress, setReviewProgress] = useState(0);

  // Form states
  const [employeeId, setEmployeeId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const fetchGoals = async () => {
    try {
      const res = await api.get('/api/goals');
      setGoals(res.data);
    } catch (err) {
      console.error('Error fetching goals:', err);
    }
  };

  const fetchEmployees = async () => {
    // Only Managers assign goals (and can only view department employees)
    if (role === 'Manager') {
      try {
        const res = await api.get('/api/employees?limit=200');
        // Filter: only active employees belonging to the manager's department
        const managerDeptId = user?.employeeProfile?.department?._id || user?.employeeProfile?.department;
        const deptEmps = (res.data.employees || []).filter(
          (emp) => emp.department?._id === managerDeptId || emp.department === managerDeptId
        );
        setEmployees(deptEmps);
      } catch (err) {
        console.error('Error fetching department employees:', err);
      }
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchGoals(), fetchEmployees()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!employeeId || !title || !description || !targetDate) {
      alert('Please fill in all required fields.');
      return;
    }

    setActionLoading(true);
    try {
      await api.post('/api/goals', {
        employeeId,
        title,
        description,
        targetDate,
      });
      alert('Performance goal assigned successfully.');
      setTitle('');
      setDescription('');
      setTargetDate('');
      setEmployeeId('');
      setSheetOpen(false);
      await fetchGoals();
    } catch (err) {
      console.error('Assign error:', err);
      alert(err.response?.data?.message || 'Error assigning performance goal.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    try {
      await api.delete(`/api/goals/${id}`);
      alert('Goal deleted successfully.');
      if (selectedGoal?._id === id) {
        setReviewSheetOpen(false);
      }
      await fetchGoals();
    } catch (err) {
      console.error('Delete error:', err);
      alert('Error deleting goal.');
    }
  };

  const handleOpenReview = (goal) => {
    setSelectedGoal(goal);
    setReviewStatus(goal.status);
    setReviewProgress(goal.progress);
    setReviewNote('');
    setReviewSheetOpen(true);
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!selectedGoal) return;

    setActionLoading(true);
    try {
      // 1. Update status/progress if changed
      if (reviewStatus !== selectedGoal.status || reviewProgress !== selectedGoal.progress) {
        await api.patch(`/api/goals/${selectedGoal._id}`, {
          status: reviewStatus,
          progress: reviewProgress,
        });
      }

      // 2. Add review note if provided
      if (reviewNote.trim()) {
        await api.post(`/api/goals/${selectedGoal._id}/checkin`, {
          note: reviewNote,
        });
      }

      alert('Goal review saved.');
      setReviewSheetOpen(false);
      await fetchGoals();
    } catch (err) {
      console.error('Review update error:', err);
      alert('Error updating goal status.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Completed':
        return (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 className="h-3 w-3" /> Completed
          </Badge>
        );
      case 'At Risk':
        return (
          <Badge variant="warning" className="gap-1">
            <AlertCircle className="h-3.5 w-3.5" /> At Risk
          </Badge>
        );
      case 'In Progress':
        return (
          <Badge variant="secondary" className="gap-1">
            <Play className="h-3 w-3" /> In Progress
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="gap-1">
            <ClipboardCheck className="h-3 w-3" /> Not Started
          </Badge>
        );
    }
  };

  const isManager = role === 'Manager';
  const canAssign = hasPermission('goals', 'create');

  const headers = [
    { label: 'Employee Name', className: 'font-semibold' },
    { label: 'Department', className: '' },
    { label: 'Goal Title', className: '' },
    { label: 'Target Date', className: '' },
    { label: 'Progress', className: '' },
    { label: 'Status', className: '' },
    { label: 'Actions', className: 'text-right' },
  ];

  const renderRow = (goal) => (
    <TableRow key={goal._id}>
      <TableCell className="font-semibold text-foreground">
        {goal.employee ? `${goal.employee.firstName} ${goal.employee.lastName}` : 'N/A'}
      </TableCell>
      <TableCell>
        {goal.employee?.department?.name || 'N/A'}
      </TableCell>
      <TableCell className="font-medium">{goal.title}</TableCell>
      <TableCell className="text-xs font-mono text-muted-foreground">
        {new Date(goal.targetDate).toLocaleDateString('en-IN')}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono w-8">{goal.progress}%</span>
          <div className="w-16 bg-muted h-1.5 rounded-full overflow-hidden shrink-0">
            <div className="bg-primary h-full" style={{ width: `${goal.progress}%` }} />
          </div>
        </div>
      </TableCell>
      <TableCell>{getStatusBadge(goal.status)}</TableCell>
      <TableCell className="text-right space-x-1">
        <Button onClick={() => handleOpenReview(goal)} variant="ghost" size="icon" title="View & Review">
          {isManager ? <Send className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
        {isManager && (
          <Button onClick={() => handleDelete(goal._id)} variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" title="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Performance & OKRs</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isManager
              ? 'Assign performance milestones, monitor progress, and log manager review comments.'
              : 'View organization-wide employee goals and development targets.'}
          </p>
        </div>

        {canAssign && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/95 text-white font-display">
                <Plus className="h-4.5 w-4.5 mr-1.5" /> Assign Goal
              </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
              <SheetHeader className="mb-6">
                <SheetTitle className="font-display">Assign Performance Goal</SheetTitle>
              </SheetHeader>
              <form onSubmit={handleAssign} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="goal-emp">Target Employee</Label>
                  <select
                    id="goal-emp"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  >
                    <option value="">Select Employee...</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="goal-title">Goal Title</Label>
                  <Input
                    id="goal-title"
                    placeholder="e.g. Complete AWS Certification"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="goal-desc">Description / Metrics</Label>
                  <Textarea
                    id="goal-desc"
                    placeholder="Describe specific key results or deliverables..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[100px] text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="goal-date">Target Due Date</Label>
                  <Input
                    id="goal-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    required
                  />
                </div>

                <div className="flex gap-3 pt-6 border-t mt-4">
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Cancel
                    </Button>
                  </SheetClose>
                  <Button type="submit" disabled={actionLoading} className="flex-1 font-display bg-primary text-white">
                    {actionLoading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                    Assign Goal
                  </Button>
                </div>
              </form>
            </SheetContent>
          </Sheet>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-display">Active Objectives Feed</CardTitle>
            <CardDescription className="text-xs">
              {isManager
                ? 'Manage and evaluate objectives for your team members.'
                : 'Browse organization development targets.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              headers={headers}
              items={goals}
              renderRow={renderRow}
              emptyMessage="No goals assigned yet."
            />
          </CardContent>
        </Card>
      )}

      {/* Review Drawer Sheet */}
      <Sheet open={reviewSheetOpen} onOpenChange={setReviewSheetOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedGoal && (
            <>
              <SheetHeader className="mb-5">
                <SheetTitle className="font-display flex items-center gap-1.5">
                  <Target className="h-5 w-5 text-primary" />
                  <span>Review: {selectedGoal.title}</span>
                </SheetTitle>
                <CardDescription className="text-xs">
                  Assigned to {selectedGoal.employee?.firstName} {selectedGoal.employee?.lastName}
                </CardDescription>
              </SheetHeader>

              <form onSubmit={handleSaveReview} className="space-y-5">
                <div>
                  <Label className="text-xs text-muted-foreground">Goal Description</Label>
                  <p className="text-xs bg-muted/40 p-2.5 rounded border text-foreground/90 leading-relaxed">
                    {selectedGoal.description}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-progress">Goal Progress ({reviewProgress}%)</Label>
                  <div className="flex items-center gap-3">
                    <input
                      id="review-progress"
                      type="range"
                      min="0"
                      max="100"
                      value={reviewProgress}
                      onChange={(e) => setReviewProgress(Number(e.target.value))}
                      className="w-full accent-primary h-1 bg-muted rounded-lg appearance-none cursor-pointer"
                      disabled={!isManager}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-status">Status</Label>
                  <select
                    id="review-status"
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={!isManager}
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="At Risk">At Risk</option>
                  </select>
                </div>

                <div className="space-y-2 border-t pt-3">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                    Check-in logs / Feedback
                  </Label>
                  {selectedGoal.checkIns && selectedGoal.checkIns.length > 0 ? (
                    <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                      {selectedGoal.checkIns.map((ci) => (
                        <div key={ci._id} className="bg-muted/30 border p-2 rounded-lg text-xs space-y-1">
                          <div className="flex justify-between items-center text-[10px] text-muted-foreground font-medium">
                            <span>{ci.author?.email}</span>
                            <span>{new Date(ci.date).toLocaleDateString('en-IN')}</span>
                          </div>
                          <p className="text-foreground/90">{ci.note}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No feedback comments logged.</p>
                  )}
                </div>

                {isManager && (
                  <div className="space-y-1.5 pt-2 border-t">
                    <Label htmlFor="review-note">Add Review Comment / Note</Label>
                    <Textarea
                      id="review-note"
                      placeholder="Add feedback notes or check-in directives..."
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      className="text-xs min-h-[70px]"
                    />
                  </div>
                )}

                <div className="flex gap-3 pt-6 border-t mt-4">
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Cancel
                    </Button>
                  </SheetClose>
                  {isManager && (
                    <Button type="submit" disabled={actionLoading} className="flex-1 font-display bg-primary text-white">
                      {actionLoading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                      Save Changes
                    </Button>
                  )}
                </div>
              </form>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default TeamGoals;
