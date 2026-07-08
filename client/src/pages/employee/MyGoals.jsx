import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Progress } from '../../components/ui/progress';
import { Target, Calendar, CheckCircle2, AlertCircle, Play, Send, Loader2, ClipboardCheck } from 'lucide-react';

export const MyGoals = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Progress states
  const [progressVal, setProgressVal] = useState({});
  const [updatingId, setUpdatingId] = useState('');
  
  // Check-in states
  const [checkInNote, setCheckInNote] = useState({});
  const [checkInLoading, setCheckInLoading] = useState({});

  const fetchGoals = async () => {
    try {
      const res = await api.get('/api/goals');
      setGoals(res.data);
      // Initialize progress values
      const progressObj = {};
      res.data.forEach((g) => {
        progressObj[g._id] = g.progress;
      });
      setProgressVal(progressObj);
    } catch (err) {
      console.error('Error fetching goals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleUpdateProgress = async (goalId) => {
    setUpdatingId(goalId);
    try {
      await api.patch(`/api/goals/${goalId}`, {
        progress: progressVal[goalId],
      });
      alert('Progress updated successfully.');
      await fetchGoals();
    } catch (err) {
      console.error('Progress update error:', err);
      alert('Error updating progress.');
    } finally {
      setUpdatingId('');
    }
  };

  const handleAddCheckIn = async (e, goalId) => {
    e.preventDefault();
    const note = checkInNote[goalId];
    if (!note || !note.trim()) return;

    setCheckInLoading((prev) => ({ ...prev, [goalId]: true }));
    try {
      await api.post(`/api/goals/${goalId}/checkin`, { note });
      setCheckInNote((prev) => ({ ...prev, [goalId]: '' }));
      alert('Check-in note logged.');
      await fetchGoals();
    } catch (err) {
      console.error('Add check-in error:', err);
      alert('Error saving check-in.');
    } finally {
      setCheckInLoading((prev) => ({ ...prev, [goalId]: false }));
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Completed':
        return (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> Completed
          </Badge>
        );
      case 'At Risk':
        return (
          <Badge variant="warning" className="gap-1 animate-pulse">
            <AlertCircle className="h-3.5 w-3.5" /> At Risk
          </Badge>
        );
      case 'In Progress':
        return (
          <Badge variant="secondary" className="gap-1">
            <Play className="h-3.5 w-3.5" /> In Progress
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="gap-1">
            <ClipboardCheck className="h-3.5 w-3.5" /> Not Started
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Goals & OKRs</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Track your designated career development objectives, log accomplishments, and receive manager review checks.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : goals.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Target className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm font-semibold text-muted-foreground">No performance goals set for you yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {goals.map((goal) => (
            <Card key={goal._id} className="border border-border bg-card shadow-sm flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <CardTitle className="text-base font-display font-bold flex items-center gap-1.5">
                      <Target className="h-4.5 w-4.5 text-primary shrink-0" />
                      <span>{goal.title}</span>
                    </CardTitle>
                    <CardDescription className="text-xs flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>
                        Target:{' '}
                        {new Date(goal.targetDate).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </CardDescription>
                  </div>
                  <div>{getStatusBadge(goal.status)}</div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pb-4 flex-1">
                <div>
                  <p className="text-xs text-foreground/80 leading-relaxed font-sans">{goal.description}</p>
                </div>

                {/* Progress bar and slider */}
                <div className="space-y-2 pt-2 border-t">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>Progress</span>
                    <span className="text-primary font-mono">{progressVal[goal._id] || 0}%</span>
                  </div>
                  <Progress value={progressVal[goal._id] || 0} className="h-2" />
                  
                  <div className="flex items-center gap-3 pt-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={progressVal[goal._id] || 0}
                      onChange={(e) =>
                        setProgressVal((prev) => ({ ...prev, [goal._id]: Number(e.target.value) }))
                      }
                      className="w-full accent-primary h-1 bg-muted rounded-lg appearance-none cursor-pointer"
                    />
                    <Button
                      onClick={() => handleUpdateProgress(goal._id)}
                      disabled={updatingId === goal._id || progressVal[goal._id] === goal.progress}
                      size="sm"
                      className="h-7 px-2.5 text-xs bg-primary text-white hover:bg-primary/90 shrink-0 font-display"
                    >
                      {updatingId === goal._id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        'Save'
                      )}
                    </Button>
                  </div>
                </div>

                {/* Check-ins lists */}
                <div className="pt-3 border-t space-y-2">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                    Check-in History ({goal.checkIns?.length || 0})
                  </span>
                  
                  {goal.checkIns && goal.checkIns.length > 0 ? (
                    <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                      {goal.checkIns.map((ci) => (
                        <div key={ci._id} className="bg-muted/30 border p-2 rounded-lg text-xs space-y-1">
                          <div className="flex justify-between items-center text-[10px] text-muted-foreground font-medium">
                            <span>{ci.author?.email || 'System'}</span>
                            <span>{new Date(ci.date).toLocaleDateString('en-IN')}</span>
                          </div>
                          <p className="text-foreground/90">{ci.note}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No check-ins logged yet.</p>
                  )}
                </div>
              </CardContent>

              <CardFooter className="bg-muted/10 dark:bg-muted/2 p-3.5 border-t">
                {/* Check-in input form */}
                <form onSubmit={(e) => handleAddCheckIn(e, goal._id)} className="flex items-center gap-2 w-full">
                  <Input
                    placeholder="Log progress or query manager..."
                    value={checkInNote[goal._id] || ''}
                    onChange={(e) =>
                      setCheckInNote((prev) => ({ ...prev, [goal._id]: e.target.value }))
                    }
                    className="text-xs h-8 focus:ring-1 focus:ring-primary"
                    required
                  />
                  <Button
                    type="submit"
                    disabled={checkInLoading[goal._id]}
                    size="sm"
                    className="h-8 bg-primary hover:bg-primary/95 text-white"
                  >
                    {checkInLoading[goal._id] ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </form>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyGoals;
