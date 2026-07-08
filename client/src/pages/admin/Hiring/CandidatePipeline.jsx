import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../../context/AuthContext';
import { usePermissions } from '../../../hooks/usePermissions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../../components/ui/sheet';
import {
  Users,
  Plus,
  Trash2,
  Calendar,
  Loader2,
  Eye,
  Send,
  Download,
  FileText,
  UserCheck,
  Megaphone,
} from 'lucide-react';

export const CandidatePipeline = () => {
  const navigate = useNavigate();
  const { hasPermission, role } = usePermissions();

  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Review Drawer states
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [reviewStage, setReviewStage] = useState('');
  const [newNoteText, setNewNoteText] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobPostingId, setJobPostingId] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');

  const fetchCandidates = async () => {
    try {
      const res = await api.get('/api/hiring/candidates');
      setCandidates(res.data);
    } catch (err) {
      console.error('Error fetching candidates:', err);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await api.get('/api/hiring/jobs');
      setJobs(res.data);
    } catch (err) {
      console.error('Error fetching jobs:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchCandidates(), fetchJobs()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setResumeUrl(reader.result); // Base64 data URI
    };
    reader.readAsDataURL(file);
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();
    if (!name || !email || !phone || !jobPostingId || !resumeUrl) {
      alert('Please fill in all required fields, and upload a resume.');
      return;
    }

    setActionLoading(true);
    try {
      await api.post('/api/hiring/candidates', {
        name,
        email,
        phone,
        jobPostingId,
        resumeUrl,
      });
      alert('Candidate profile added successfully.');
      setName('');
      setEmail('');
      setPhone('');
      setJobPostingId('');
      setResumeUrl('');
      setSheetOpen(false);
      await fetchCandidates();
    } catch (err) {
      console.error('Candidate addition error:', err);
      alert('Error adding candidate profile.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCandidate = async (id) => {
    if (!confirm('Are you sure you want to delete this candidate?')) return;

    try {
      await api.delete(`/api/hiring/candidates/${id}`);
      alert('Candidate profile deleted.');
      setReviewSheetOpen(false);
      await fetchCandidates();
    } catch (err) {
      console.error('Candidate delete error:', err);
      alert('Error deleting candidate.');
    }
  };

  const handleOpenReview = (cand) => {
    setSelectedCandidate(cand);
    setReviewStage(cand.stage);
    setNewNoteText('');
    setReviewSheetOpen(true);
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!selectedCandidate) return;

    setActionLoading(true);
    try {
      // 1. Update Stage if changed
      if (reviewStage !== selectedCandidate.stage) {
        await api.patch(`/api/hiring/candidates/${selectedCandidate._id}/stage`, {
          stage: reviewStage,
        });
      }

      // 2. Add Note if present
      if (newNoteText.trim()) {
        await api.post(`/api/hiring/candidates/${selectedCandidate._id}/notes`, {
          text: newNoteText,
        });
      }

      alert('Candidate review saved successfully.');
      setReviewSheetOpen(false);
      await fetchCandidates();
    } catch (err) {
      console.error('Review saving error:', err);
      alert('Error updating candidate profile.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConvertEmployee = (cand) => {
    // Redirect to Employees console, pre-filling candidate details in search params
    navigate(`/employees?action=add&name=${encodeURIComponent(cand.name)}&email=${encodeURIComponent(cand.email)}&phone=${encodeURIComponent(cand.phone)}`);
  };

  const columns = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];

  const getColumnCandidates = (colName) => {
    return candidates.filter((c) => c.stage === colName);
  };

  const isAdmin = role === 'Admin';
  const canAdd = hasPermission('hiring', 'create_candidate');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">ATS Candidate Pipeline</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isAdmin
              ? 'Add applications, evaluate resumes, log notes, and convert hired candidates into employees.'
              : 'Browse recruitment pipelines matching your department.'}
          </p>
        </div>

        {canAdd && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/95 text-white font-display">
                <Plus className="h-4.5 w-4.5 mr-1.5" /> Add Candidate
              </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
              <SheetHeader className="mb-6">
                <SheetTitle className="font-display">Add Candidate Profile</SheetTitle>
              </SheetHeader>
              <form onSubmit={handleAddCandidate} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="cand-name">Candidate Name</Label>
                  <Input
                    id="cand-name"
                    placeholder="e.g. Fahad Asfaque"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cand-email">Email Address</Label>
                  <Input
                    id="cand-email"
                    type="email"
                    placeholder="e.g. fahad@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cand-phone">Phone Number</Label>
                  <Input
                    id="cand-phone"
                    placeholder="e.g. +91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cand-job">Applied For</Label>
                  <select
                    id="cand-job"
                    value={jobPostingId}
                    onChange={(e) => setJobPostingId(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  >
                    <option value="">Select Opening...</option>
                    {jobs.map((job) => (
                      <option key={job._id} value={job._id}>
                        {job.title} ({job.department?.name})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cand-file">Upload Resume (PDF/DOCX/JPG)</Label>
                  <Input
                    id="cand-file"
                    type="file"
                    accept=".pdf,.docx,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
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
                    Add Candidate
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
        <div className="flex gap-4 overflow-x-auto pb-4 items-start select-none">
          {columns.map((col) => {
            const colCands = getColumnCandidates(col);

            return (
              <div key={col} className="bg-muted/10 border rounded-xl p-3 flex flex-col min-w-[280px] max-w-[280px] min-h-[460px]">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold font-display text-foreground">{col}</span>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {colCands.length}
                  </Badge>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  {colCands.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground italic text-xs border border-dashed rounded-lg bg-card/20">
                      Empty column.
                    </div>
                  ) : (
                    colCands.map((cand) => (
                      <Card key={cand._id} className="border border-border bg-card shadow-sm hover:shadow transition-shadow">
                        <CardHeader className="p-3 pb-1">
                          <span className="text-xs font-bold text-foreground font-display leading-tight">
                            {cand.name}
                          </span>
                          <CardDescription className="text-[10px] truncate">
                            {cand.jobPosting?.title || 'Unknown Opening'}
                          </CardDescription>
                        </CardHeader>

                        <CardContent className="p-3 pt-0 pb-3">
                          <span className="text-[10px] text-muted-foreground block truncate">
                            {cand.email}
                          </span>

                          <div className="mt-3 pt-2 border-t flex justify-between items-center">
                            <span className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground">
                              {cand.jobPosting?.department?.name || 'N/A'}
                            </span>
                            
                            <Button onClick={() => handleOpenReview(cand)} variant="ghost" size="icon" className="h-7 w-7 text-primary hover:bg-primary/10">
                              {isAdmin ? <Send className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </Button>
                          </div>

                          {/* Quick CTA to convert Hired to Employees */}
                          {isAdmin && cand.stage === 'Hired' && (
                            <Button
                              onClick={() => handleConvertEmployee(cand)}
                              variant="default"
                              size="sm"
                              className="w-full mt-3 h-7 text-[10px] bg-primary text-white font-display hover:bg-primary/95 flex items-center justify-center gap-1"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>Convert to Employee</span>
                            </Button>
                          )}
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
          {selectedCandidate && (
            <>
              <SheetHeader className="mb-5">
                <SheetTitle className="font-display flex items-center gap-1.5">
                  <Users className="h-5 w-5 text-primary" />
                  <span>Applicant Review: {selectedCandidate.name}</span>
                </SheetTitle>
                <CardDescription className="text-xs">
                  Applying for: {selectedCandidate.jobPosting?.title} (Dept: {selectedCandidate.jobPosting?.department?.name})
                </CardDescription>
              </SheetHeader>

              <form onSubmit={handleSaveReview} className="space-y-5">
                <div className="bg-muted/40 border rounded p-3 text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="font-semibold">Email:</span>
                    <span>{selectedCandidate.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">Phone:</span>
                    <span>{selectedCandidate.phone}</span>
                  </div>
                  <div className="flex justify-between items-center border-t pt-2 mt-1">
                    <span className="font-semibold">Resume:</span>
                    <a
                      href={selectedCandidate.resumeUrl}
                      download={`Resume_${selectedCandidate.name.replace(/\s+/g, '_')}.pdf`}
                      className="text-primary hover:underline flex items-center gap-1 font-medium font-sans"
                    >
                      <Download className="h-3.5 w-3.5" /> Download File
                    </a>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="review-stage">Pipeline Stage</Label>
                  <select
                    id="review-stage"
                    value={reviewStage}
                    onChange={(e) => setReviewStage(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={!isAdmin}
                  >
                    {columns.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 border-t pt-3">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                    Interview Logs / Evaluation Notes
                  </Label>
                  {selectedCandidate.notes && selectedCandidate.notes.length > 0 ? (
                    <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
                      {selectedCandidate.notes.map((note) => (
                        <div key={note._id} className="bg-muted/30 border p-2 rounded-lg text-xs space-y-1">
                          <div className="flex justify-between items-center text-[10px] text-muted-foreground font-medium">
                            <span>{note.author?.email || 'System'}</span>
                            <span>{new Date(note.createdAt).toLocaleDateString('en-IN')}</span>
                          </div>
                          <p className="text-foreground/90">{note.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No interview notes logged.</p>
                  )}
                </div>

                <div className="space-y-1.5 pt-2 border-t">
                  <Label htmlFor="new-note">Add Evaluation Note / Feedback</Label>
                  <Textarea
                    id="new-note"
                    placeholder="Enter interview details, rating, or score..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    className="text-xs min-h-[70px]"
                  />
                </div>

                <div className="flex gap-3 pt-6 border-t mt-4">
                  {isAdmin && (
                    <Button
                      type="button"
                      onClick={() => handleDeleteCandidate(selectedCandidate._id)}
                      variant="destructive"
                      className="flex-1 font-display"
                    >
                      Delete Profile
                    </Button>
                  )}
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Close
                    </Button>
                  </SheetClose>
                  <Button type="submit" disabled={actionLoading} className="flex-1 font-display bg-primary text-white">
                    {actionLoading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                    Save Changes
                  </Button>
                </div>
              </form>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default CandidatePipeline;
