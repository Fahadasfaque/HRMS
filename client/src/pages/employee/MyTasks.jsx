import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { ClipboardList, Calendar, Play, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export const MyTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');

  const fetchTasks = async () => {
    try {
      const res = await api.get('/api/tasks');
      setTasks(res.data);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    setUpdatingId(taskId);
    try {
      await api.patch(`/api/tasks/${taskId}`, { status: newStatus });
      await fetchTasks();
    } catch (err) {
      console.error('Status update error:', err);
      alert('Error updating task status.');
    } finally {
      setUpdatingId('');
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

  const columns = ['To Do', 'In Progress', 'Done'];

  const getColumnTasks = (colName) => {
    return tasks.filter((t) => t.status === colName);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Tasks</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Manage and track your assigned operational tasks and deadlines.</p>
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
                      No tasks in this column.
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
                          <p className="text-[11px] text-muted-foreground leading-normal line-clamp-3">
                            {task.description}
                          </p>
                          
                          <div className="mt-3 pt-2.5 border-t flex justify-between items-center">
                            <span className="text-[9px] text-muted-foreground italic">
                              By {task.assignedBy?.email}
                            </span>
                            
                            <select
                              value={task.status}
                              onChange={(e) => handleStatusChange(task._id, e.target.value)}
                              disabled={updatingId === task._id}
                              className="border border-input bg-background text-foreground rounded px-1.5 py-0.5 text-[10px] focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                              <option value="To Do">To Do</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Done">Done</option>
                            </select>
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
    </div>
  );
};

export default MyTasks;
