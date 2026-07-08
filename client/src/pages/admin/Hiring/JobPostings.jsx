import React, { useState, useEffect } from 'react';
import { api } from '../../../context/AuthContext';
import { usePermissions } from '../../../hooks/usePermissions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/card';
import { DataTable } from '../../../components/DataTable';
import { TableRow, TableCell } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../../components/ui/sheet';
import { Briefcase, Plus, Trash2, Calendar, Loader2, Play, ClipboardCheck, AlertCircle } from 'lucide-react';

export const JobPostings = () => {
  const { hasPermission, role } = usePermissions();

  const [jobs, setJobs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('Open');

  const fetchJobs = async () => {
    try {
      const res = await api.get('/api/hiring/jobs');
      setJobs(res.data);
    } catch (err) {
      console.error('Error fetching job postings:', err);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/api/departments');
      setDepartments(res.data);
    } catch (err) {
      console.error('Error fetching departments:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchJobs(), fetchDepartments()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title || !departmentId || !description) {
      alert('Please fill in all required fields.');
      return;
    }

    setActionLoading(true);
    try {
      await api.post('/api/hiring/jobs', {
        title,
        departmentId,
        description,
        status,
      });
      alert('Job posting created successfully.');
      setTitle('');
      setDescription('');
      setDepartmentId('');
      setStatus('Open');
      setSheetOpen(false);
      await fetchJobs();
    } catch (err) {
      console.error('Job creation error:', err);
      alert('Error creating job posting.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this job posting? This will delete all candidates applied to this job.')) return;

    try {
      await api.delete(`/api/hiring/jobs/${id}`);
      alert('Job posting deleted successfully.');
      await fetchJobs();
    } catch (err) {
      console.error('Job delete error:', err);
      alert('Error deleting job posting.');
    }
  };

  const getStatusBadge = (jobStatus) => {
    switch (jobStatus) {
      case 'Open':
        return (
          <Badge variant="success" className="gap-1">
            <Play className="h-3 w-3" /> Open
          </Badge>
        );
      case 'On Hold':
        return (
          <Badge variant="warning" className="gap-1">
            <AlertCircle className="h-3 w-3" /> On Hold
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="gap-1">
            <ClipboardCheck className="h-3 w-3" /> Closed
          </Badge>
        );
    }
  };

  const isAdmin = role === 'Admin';
  const canCreate = hasPermission('hiring', 'create_job');

  const headers = [
    { label: 'Job Title', className: 'font-semibold' },
    { label: 'Department', className: '' },
    { label: 'Status', className: '' },
    { label: 'Posted By', className: '' },
    { label: 'Date Posted', className: '' },
    { label: 'Actions', className: 'text-right' },
  ];

  const renderRow = (job) => (
    <TableRow key={job._id}>
      <TableCell className="font-semibold text-foreground">{job.title}</TableCell>
      <TableCell>{job.department?.name || 'N/A'}</TableCell>
      <TableCell>{getStatusBadge(job.status)}</TableCell>
      <TableCell className="text-xs">{job.postedBy?.email || 'System'}</TableCell>
      <TableCell className="text-xs font-mono text-muted-foreground">
        {new Date(job.createdAt).toLocaleDateString('en-IN')}
      </TableCell>
      <TableCell className="text-right">
        {isAdmin ? (
          <Button onClick={() => handleDelete(job._id)} variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" title="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground italic">Read-only</span>
        )}
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Careers & Postings</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isAdmin
              ? 'Create new openings, view applicants, and handle candidate details.'
              : 'Browse jobs matching your department.'}
          </p>
        </div>

        {canCreate && (
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/95 text-white font-display">
                <Plus className="h-4.5 w-4.5 mr-1.5" /> Create Posting
              </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
              <SheetHeader className="mb-6">
                <SheetTitle className="font-display">Create Job Posting</SheetTitle>
              </SheetHeader>
              <form onSubmit={handleCreate} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="job-title">Job Title</Label>
                  <Input
                    id="job-title"
                    placeholder="e.g. Senior Frontend Engineer"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="job-dept">Department</Label>
                  <select
                    id="job-dept"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  >
                    <option value="">Select Department...</option>
                    {departments.map((dept) => (
                      <option key={dept._id} value={dept._id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="job-desc">Job Description</Label>
                  <Textarea
                    id="job-desc"
                    placeholder="Provide details about requirements, roles, and responsibilities..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[120px] text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="job-status">Status</Label>
                  <select
                    id="job-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Open">Open</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-6 border-t mt-4">
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Cancel
                    </Button>
                  </SheetClose>
                  <Button type="submit" disabled={actionLoading} className="flex-1 font-display bg-primary text-white">
                    {actionLoading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                    Create Posting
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
            <CardTitle className="text-lg font-display">Active Job Openings</CardTitle>
            <CardDescription className="text-xs">
              Manage and view job postings published across organizational departments.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              headers={headers}
              items={jobs}
              renderRow={renderRow}
              emptyMessage="No job postings created yet."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default JobPostings;
