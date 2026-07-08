import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../components/ui/sheet';
import {
  Megaphone,
  Pin,
  MessageSquare,
  Trash2,
  Plus,
  Loader2,
  User,
  Calendar,
  Send,
  Building,
  Users,
} from 'lucide-react';

export const Announcements = () => {
  const { user } = useAuth();
  const { hasPermission, role } = usePermissions();

  const [announcements, setAnnouncements] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishLoading, setPublishLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Announcement Composer states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetRole, setTargetRole] = useState('All');
  const [targetDepartment, setTargetDepartment] = useState('');
  const [pinned, setPinned] = useState(false);

  // Comments states
  const [commentText, setCommentText] = useState({});
  const [commentLoading, setCommentLoading] = useState({});

  const fetchAnnouncements = async () => {
    try {
      const res = await api.get('/api/announcements');
      setAnnouncements(res.data);
    } catch (err) {
      console.error('Error fetching announcements:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    if (role === 'Admin') {
      try {
        const res = await api.get('/api/departments');
        setDepartments(res.data);
      } catch (err) {
        console.error('Error fetching departments:', err);
      }
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    fetchDepartments();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title || !content) return;

    setPublishLoading(true);
    try {
      await api.post('/api/announcements', {
        title,
        content,
        targetRole,
        targetDepartment: targetDepartment || null,
        pinned,
      });
      alert('Announcement published successfully.');
      setTitle('');
      setContent('');
      setTargetRole('All');
      setTargetDepartment('');
      setPinned(false);
      setSheetOpen(false);
      await fetchAnnouncements();
    } catch (err) {
      console.error('Publish error:', err);
      alert(err.response?.data?.message || 'Error publishing announcement.');
    } finally {
      setPublishLoading(false);
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    try {
      await api.delete(`/api/announcements/${id}`);
      alert('Announcement deleted successfully.');
      await fetchAnnouncements();
    } catch (err) {
      console.error('Delete announcement error:', err);
      alert('Error deleting announcement.');
    }
  };

  const handleTogglePin = async (id) => {
    try {
      await api.patch(`/api/announcements/${id}/pin`);
      await fetchAnnouncements();
    } catch (err) {
      console.error('Toggle pin error:', err);
      alert('Error toggling pin status.');
    }
  };

  const handleAddComment = async (e, annId) => {
    e.preventDefault();
    const text = commentText[annId];
    if (!text || !text.trim()) return;

    setCommentLoading((prev) => ({ ...prev, [annId]: true }));
    try {
      await api.post(`/api/announcements/${annId}/comments`, { text });
      setCommentText((prev) => ({ ...prev, [annId]: '' }));
      await fetchAnnouncements();
    } catch (err) {
      console.error('Add comment error:', err);
      alert('Error posting comment.');
    } finally {
      setCommentLoading((prev) => ({ ...prev, [annId]: false }));
    }
  };

  const handleDeleteComment = async (annId, commentId) => {
    if (!confirm('Delete this comment?')) return;

    try {
      await api.delete(`/api/announcements/${annId}/comments/${commentId}`);
      await fetchAnnouncements();
    } catch (err) {
      console.error('Delete comment error:', err);
      alert('Error deleting comment.');
    }
  };

  const canCreate = hasPermission('announcements', 'create') || hasPermission('announcements', 'create_dept');
  const isAdmin = role === 'Admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Communication Hub</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Stay informed with company announcements, updates, and open conversations.</p>
        </div>

        {canCreate && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/95 text-white font-display">
                <Plus className="h-4.5 w-4.5 mr-1.5" /> Post Announcement
              </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
              <SheetHeader className="mb-6">
                <SheetTitle className="font-display">Post New Announcement</SheetTitle>
              </SheetHeader>
              <form onSubmit={handlePublish} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="ann-title">Title</Label>
                  <Input
                    id="ann-title"
                    placeholder="e.g. Annual Offsite 2026 Schedule"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ann-content">Content (Markdown supported)</Label>
                  <Textarea
                    id="ann-content"
                    placeholder="Write announcement body..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="min-h-[150px] text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ann-role">Target Audience (Role)</Label>
                  <select
                    id="ann-role"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="All">All Staff</option>
                    <option value="Managers">Managers Only</option>
                    <option value="Employees">Employees Only</option>
                  </select>
                </div>

                {isAdmin && (
                  <div className="space-y-1.5">
                    <Label htmlFor="ann-dept">Target Department (Optional)</Label>
                    <select
                      id="ann-dept"
                      value={targetDepartment}
                      onChange={(e) => setTargetDepartment(e.target.value)}
                      className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="">All Departments</option>
                      {departments.map((dept) => (
                        <option key={dept._id} value={dept._id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {isAdmin && (
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      id="ann-pin"
                      type="checkbox"
                      checked={pinned}
                      onChange={(e) => setPinned(e.target.checked)}
                      className="h-4.5 w-4.5 text-primary focus:ring-primary border-border rounded"
                    />
                    <Label htmlFor="ann-pin" className="cursor-pointer text-xs">
                      Pin announcement to the top of the feed
                    </Label>
                  </div>
                )}

                <div className="flex gap-3 pt-6 border-t mt-4">
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Cancel
                    </Button>
                  </SheetClose>
                  <Button type="submit" disabled={publishLoading} className="flex-1 font-display bg-primary text-white">
                    {publishLoading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                    <Megaphone className="h-4 w-4 mr-1.5" />
                    Publish Announcement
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
      ) : announcements.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Megaphone className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm font-semibold text-muted-foreground">No announcements posted yet.</p>
        </Card>
      ) : (
        <div className="space-y-6 max-w-4xl">
          {announcements.map((ann) => {
            const isAuthor = ann.postedBy?._id === user?._id;

            return (
              <Card
                key={ann._id}
                className={`border shadow-sm transition-all duration-300 ${
                  ann.pinned
                    ? 'border-indigo-500/30 bg-indigo-500/5 shadow-indigo-500/5'
                    : 'border-border bg-card'
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <CardTitle className="text-lg font-display flex items-center gap-2">
                        {ann.pinned && <Pin className="h-4 w-4 text-indigo-500 fill-indigo-500 shrink-0" />}
                        <span>{ann.title}</span>
                      </CardTitle>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 items-center text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" /> {ann.postedBy?.email || 'HR Admin'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(ann.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {ann.targetDepartment ? (
                        <Badge variant="outline" className="gap-1 text-[10px]">
                          <Building className="h-2.5 w-2.5" /> {ann.targetDepartment.name}
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1 text-[10px]">
                          <Users className="h-2.5 w-2.5" /> {ann.targetRole}
                        </Badge>
                      )}

                      {isAdmin && (
                        <Button
                          onClick={() => handleTogglePin(ann._id)}
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-indigo-500"
                          title={ann.pinned ? 'Unpin' : 'Pin'}
                        >
                          <Pin className={`h-3.5 w-3.5 ${ann.pinned ? 'fill-indigo-500 text-indigo-500' : ''}`} />
                        </Button>
                      )}

                      {(isAdmin || isAuthor) && (
                        <Button
                          onClick={() => handleDeleteAnnouncement(ann._id)}
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pb-4 border-b">
                  <p className="text-sm text-foreground/85 whitespace-pre-wrap leading-relaxed">
                    {ann.content}
                  </p>
                </CardContent>

                {/* Comments Section */}
                <CardFooter className="flex flex-col items-stretch p-4 bg-muted/5 dark:bg-muted/2">
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground/70 mb-2">
                      <MessageSquare className="h-4 w-4" />
                      <span>Comments ({ann.comments?.length || 0})</span>
                    </div>

                    {ann.comments && ann.comments.length > 0 && (
                      <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                        {ann.comments.map((comment) => {
                          const isCommentAuthor = comment.author?._id === user?._id;

                          return (
                            <div
                              key={comment._id}
                              className="bg-muted/30 border dark:bg-muted/10 p-2.5 rounded-lg text-xs space-y-1 relative group"
                            >
                              <div className="flex justify-between items-center text-[10px] text-muted-foreground">
                                <span className="font-semibold">{comment.author?.email}</span>
                                <span>{new Date(comment.createdAt).toLocaleDateString('en-IN')}</span>
                              </div>
                              <p className="text-foreground/90">{comment.text}</p>

                              {(isAdmin || isCommentAuthor) && (
                                <button
                                  onClick={() => handleDeleteComment(ann._id, comment._id)}
                                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Delete comment"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Add Comment Input */}
                    <form
                      onSubmit={(e) => handleAddComment(e, ann._id)}
                      className="flex items-center gap-2 mt-2 pt-2 border-t"
                    >
                      <Input
                        placeholder="Write a comment..."
                        value={commentText[ann._id] || ''}
                        onChange={(e) =>
                          setCommentText((prev) => ({ ...prev, [ann._id]: e.target.value }))
                        }
                        className="text-xs h-8 focus:ring-1 focus:ring-primary"
                        required
                      />
                      <Button
                        type="submit"
                        disabled={commentLoading[ann._id]}
                        size="sm"
                        className="h-8 bg-primary hover:bg-primary/95 text-white"
                      >
                        {commentLoading[ann._id] ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </form>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Announcements;
