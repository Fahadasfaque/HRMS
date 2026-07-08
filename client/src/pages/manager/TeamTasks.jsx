import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../components/ui/sheet';
import {
  ClipboardList,
  Plus,
  Trash2,
  Calendar,
  Loader2,
  Users,
  Eye,
  Send,
} from 'lucide-react';

export const TeamTasks = () => {
  const { user } = useAuth();
  const { hasPermission, role } = usePermissions();

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Review Drawer states
  const [selectedTask, setSelectedTask] = useState(null);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [reviewStatus, setReviewStatus] = useState('');
  const [reviewPriority, setReviewPriority] = useState('');
  const [reviewEmployee, setReviewEmployee] = useState('');

  // Form states
  const [assignedTo, setAssignedTo] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');

  const fetchTasks = async () => {
    try {
      const res = await api.get('/api/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    }
  };

  const fetchEmployees = async () => {
    if (role === 'Manager') {
      try {
        const res = await api.get('/api/employees?limit=200');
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
      await Promise.all([fetchTasks(), fetchEmployees()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignedTo || !title || !description || !dueDate) {
      alert('Please fill in all required fields.');
      return;
    }

    setActionLoading(true);
    try {
      await api.post('/api/tasks', {
        assignedTo,
        title,
        description,
        dueDate,
        priority,
      });
      alert('Task assigned successfully.');
      setTitle('');
      setDescription('');
      setDueDate('');
      setAssignedTo('');
      setPriority('Medium');
      setSheetOpen(false);
      await fetchTasks();
    } catch (err) {
      console.error('Assign error:', err);
      alert(err.response?.data?.message || 'Error assigning task.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      await api.delete(`/api/tasks/${id}`);
      alert('Task deleted successfully.');
      setReviewSheetOpen(false);
      await fetchTasks();
    } catch (err) {
      console.error('Delete error:', err);
      alert('Error deleting task.');
    }
  };

  const handleOpenReview = (task) => {
    setSelectedTask(task);
    setReviewStatus(task.status);
    setReviewPriority(task.priority);
    setReviewEmployee(task.assignedTo?._id || '');
    setReviewSheetOpen(true);
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;

    setActionLoading(true);
    try {
      await api.patch(`/api/tasks/${selectedTask._id}`, {
        status: reviewStatus,
        priority: reviewPriority,
        assignedTo: reviewEmployee || undefined,
      });
      alert('Task review saved.');
      setReviewSheetOpen(false);
      await fetchTasks();
    } catch (err) {
      console.error('Review update error:', err);
      alert(err.response?.data?.message || 'Error updating task.');
    } finally {
      setActionLoading(false);
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'High':
        return <Badge className="bg-red-500/10 text-red-500 hover:bg-red-500/15 border-none">High</Badge>;
      case 'Medium':
        return <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/15 border-none">Medium</Badge>;
      default:
        return <Badge className="bg-slate-500/10 text-slate-500 hover:bg-slate-500/15 border-none">Low</Badge>;
    }
  };

  const isManager = role === 'Manager';
  const canAssign = hasPermission('tasks', 'create');

  const columns = ['To Do', 'In Progress', 'Done'];

  const getColumnTasks = (colName) => {
    return tasks.filter((t) => t.status === colName);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Task Board</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isManager
              ? 'Assign sprint tasks, track columns progress, and handle backlog reviews.'
              : 'Browse organization task boards.'}
          </p>
        </div>

        {canAssign && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/95 text-white font-display">
                <Plus className="h-4.5 w-4.5 mr-1.5" /> Assign Task
              </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
              <SheetHeader className="mb-6">
                <SheetTitle className="font-display">Assign Team Task</SheetTitle>
              </SheetHeader>
              <form onSubmit={handleAssign} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="task-emp">Assign To</Label>
                  <select
                    id="task-emp"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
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
                  <Label htmlFor="task-title">Task Title</Label>
                  <Input
                    id="task-title"
                    placeholder="e.g. Update index.css branding tokens"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-desc">Task Description</Label>
                  <Textarea
                    id="task-desc"
                    placeholder="Provide details about the deliverables..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[100px] text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-priority">Priority</Label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-date">Due Date</Label>
                  <Input
                    id="task-date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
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
                    Assign Task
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {columns.map((col) => {
            const colTasks = getColumnTasks(col);
            
            return (
              <div key={col} className="bg-muted/10 border rounded-xl p-4 flex flex-col min-h-[400px]">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm font-bold font-display text-foreground">{col}</span>
                  <Badge variant="secondary">{colTasks.length}</Badge>
                </div>
                
                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  {colTasks.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground italic text-xs">
                      No tasks.
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <Card key={task._id} className="border border-border bg-card shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="p-3 pb-2">
                          <div className="flex justify-between items-start gap-2">
                            <span className="text-xs font-bold text-foreground font-display leading-tight">
                              {task.title}
                            </span>
                            {getPriorityBadge(task.priority)}
                          </div>
                          <CardDescription className="text-[10px] flex items-center gap-1 mt-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span>
                              Due:{' '}
                              {new Date(task.dueDate).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                              })}
                            </span>
                          </CardDescription>
                        </CardHeader>
                        
                        <CardContent className="p-3 pt-0 pb-3">
                          <p className="text-[11px] text-muted-foreground leading-normal line-clamp-2">
                            {task.description}
                          </p>
                          
                          <div className="mt-3 pt-2.5 border-t flex justify-between items-center">
                            <span className="text-[10px] font-semibold text-foreground flex items-center gap-1">
                              <Users className="h-3.5 w-3.5 text-primary" />
                              {task.assignedTo ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}` : 'N/A'}
                            </span>
                            
                            <Button onClick={() => handleOpenReview(task)} variant="ghost" size="icon" className="h-7 w-7">
                              {isManager ? <Send className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Drawer Sheet */}
      <Sheet open={reviewSheetOpen} onOpenChange={setReviewSheetOpen}>
        <SheetContent className="sm:max-w-md overflow-y-auto">
          {selectedTask && (
            <>
              <SheetHeader className="mb-5">
                <SheetTitle className="font-display flex items-center gap-1.5">
                  <ClipboardList className="h-5 w-5 text-primary" />
                  <span>Review Task: {selectedTask.title}</span>
                </SheetTitle>
                <CardDescription className="text-xs">
                  Assigned by {selectedTask.assignedBy?.email} on{' '}
                  {new Date(selectedTask.createdAt).toLocaleDateString('en-IN')}
                </CardDescription>
              </SheetHeader>

              <form onSubmit={handleSaveReview} className="space-y-5">
                <div>
                  <Label className="text-xs text-muted-foreground">Task Details</Label>
                  <p className="text-xs bg-muted/40 p-2.5 rounded border text-foreground/90 leading-relaxed whitespace-pre-wrap">
                    {selectedTask.description}
                  </p>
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
                    <option value="To Do">To Do</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Done">Done</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-priority">Priority</Label>
                  <select
                    id="review-priority"
                    value={reviewPriority}
                    onChange={(e) => setReviewPriority(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={!isManager}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                {isManager && (
                  <div className="space-y-1.5">
                    <Label htmlFor="review-emp">Reassign Task</Label>
                    <select
                      id="review-emp"
                      value={reviewEmployee}
                      onChange={(e) => setReviewEmployee(e.target.value)}
                      className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      {employees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.firstName} {emp.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex gap-3 pt-6 border-t mt-4">
                  {isManager && (
                    <Button
                      type="button"
                      onClick={() => handleDelete(selectedTask._id)}
                      variant="destructive"
                      className="flex-1 font-display"
                    >
                      Delete Task
                    </Button>
                  )}
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Close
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

export default TeamTasks;
