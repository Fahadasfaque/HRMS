import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../components/ui/sheet';
import { BookOpen, FileSpreadsheet, Plus, CheckCircle, ShieldAlert, Loader2, Megaphone } from 'lucide-react';

export const PolicyAcknowledgmentTracker = () => {
  const [policies, setPolicies] = useState([]);
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [selectedPolicy, setSelectedPolicy] = useState(null);
  const [complianceList, setComplianceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackerLoading, setTrackerLoading] = useState(false);
  const [publishLoading, setPublishLoading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [requiresAck, setRequiresAck] = useState(true);

  const fetchPolicies = async () => {
    try {
      const res = await api.get('/api/policies');
      setPolicies(res.data);
      if (res.data.length > 0 && !selectedPolicyId) {
        setSelectedPolicyId(res.data[0]._id);
      }
    } catch (err) {
      console.error('Error fetching policies:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchComplianceData = async (policyId) => {
    if (!policyId) return;
    setTrackerLoading(true);
    try {
      const res = await api.get(`/api/policies/${policyId}/acknowledgment-status`);
      setSelectedPolicy(res.data.policy);
      setComplianceList(res.data.complianceList);
    } catch (err) {
      console.error('Error fetching compliance data:', err);
    } finally {
      setTrackerLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
  }, []);

  useEffect(() => {
    if (selectedPolicyId) {
      fetchComplianceData(selectedPolicyId);
    }
  }, [selectedPolicyId]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title || !content) {
      alert('Please provide a policy title and content guidelines.');
      return;
    }

    setPublishLoading(true);
    try {
      const res = await api.post('/api/policies', {
        title,
        content,
        requiresAcknowledgment: requiresAck,
      });
      alert('Policy published successfully.');
      setTitle('');
      setContent('');
      setRequiresAck(true);
      setSheetOpen(false);
      
      // Update local listing and focus on new policy
      await fetchPolicies();
      setSelectedPolicyId(res.data.policy._id);
    } catch (err) {
      console.error('Publish error:', err);
      alert(err.response?.data?.message || 'Error publishing compliance policy.');
    } finally {
      setPublishLoading(false);
    }
  };

  const exportCSV = () => {
    if (!selectedPolicy || complianceList.length === 0) return;

    const headers = ['Employee Name', 'Email', 'Department', 'Position', 'Status', 'Acknowledged At'];
    const rows = complianceList.map((item) => [
      item.fullName,
      item.email,
      item.department,
      item.position,
      item.acknowledged ? 'Acknowledged' : 'Pending',
      item.acknowledgedAt ? new Date(item.acknowledgedAt).toLocaleString('en-IN') : 'N/A',
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((val) => `"${val.replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Compliance_Report_${selectedPolicy.title.replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const headers = [
    { label: 'Employee Name', className: 'font-semibold' },
    { label: 'Department', className: '' },
    { label: 'Designation', className: '' },
    { label: 'Email', className: '' },
    { label: 'Status', className: '' },
    { label: 'Acknowledged On', className: '' },
  ];

  const renderRow = (item) => (
    <TableRow key={item.employeeId}>
      <TableCell className="font-semibold text-foreground">{item.fullName}</TableCell>
      <TableCell>{item.department}</TableCell>
      <TableCell>{item.position}</TableCell>
      <TableCell className="text-muted-foreground">{item.email}</TableCell>
      <TableCell>
        {item.acknowledged ? (
          <Badge variant="success" className="gap-1">
            <CheckCircle className="h-3 w-3" /> Acknowledged
          </Badge>
        ) : (
          <Badge variant="warning" className="gap-1">
            <ShieldAlert className="h-3 w-3" /> Pending
          </Badge>
        )}
      </TableCell>
      <TableCell className="text-xs font-mono text-muted-foreground">
        {item.acknowledgedAt
          ? new Date(item.acknowledgedAt).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '--'}
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Compliance & Policies</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Track employee policy acknowledgments, publish new guidelines, and download compliance reports.</p>
        </div>

        <div className="flex gap-2">
          {selectedPolicy && complianceList.length > 0 && (
            <Button onClick={exportCSV} variant="outline" className="border-border hover:bg-muted font-display">
              <FileSpreadsheet className="h-4.5 w-4.5 mr-1.5 text-emerald-600" /> Export CSV
            </Button>
          )}

          {/* Publish Policy Drawer Sheet */}
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button className="bg-primary hover:bg-primary/95 text-white font-display">
                <Plus className="h-4.5 w-4.5 mr-1.5" /> Publish Policy
              </Button>
            </SheetTrigger>
            <SheetContent className="sm:max-w-md">
              <SheetHeader className="mb-6">
                <SheetTitle className="font-display">Publish Compliance Policy</SheetTitle>
              </SheetHeader>
              <form onSubmit={handlePublish} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="policy-title">Policy Title</Label>
                  <Input
                    id="policy-title"
                    placeholder="e.g. Work From Home Policy v2"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="policy-content">Content (Markdown supported)</Label>
                  <Textarea
                    id="policy-content"
                    placeholder="Provide details about the policy directives..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="min-h-[150px] text-sm"
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    id="requires-ack"
                    type="checkbox"
                    checked={requiresAck}
                    onChange={(e) => setRequiresAck(e.target.checked)}
                    className="h-4.5 w-4.5 text-primary focus:ring-primary border-border rounded"
                  />
                  <Label htmlFor="requires-ack" className="cursor-pointer text-xs">
                    Require employee digital acknowledgment signatures
                  </Label>
                </div>

                <div className="flex gap-3 pt-6 border-t mt-4">
                  <SheetClose asChild>
                    <Button type="button" variant="outline" className="flex-1 font-display">
                      Cancel
                    </Button>
                  </SheetClose>
                  <Button type="submit" disabled={publishLoading} className="flex-1 font-display bg-primary text-white">
                    {publishLoading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                    <Megaphone className="h-4 w-4 mr-1.5" />
                    Publish Policy
                  </Button>
                </div>
              </form>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : policies.length === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <BookOpen className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm font-semibold text-muted-foreground">No compliance policies published yet.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Policy Selector */}
          <div className="flex items-center gap-3 bg-muted/10 border p-3.5 rounded-lg max-w-md">
            <Label htmlFor="policy-select" className="shrink-0 text-xs font-semibold">
              Select Policy:
            </Label>
            <select
              id="policy-select"
              value={selectedPolicyId}
              onChange={(e) => setSelectedPolicyId(e.target.value)}
              className="flex-1 border border-input bg-background text-foreground rounded-md px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {policies.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} {p.requiresAcknowledgment ? ' (Ack Required)' : ''}
                </option>
              ))}
            </select>
          </div>

          {trackerLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Card className="border border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-display">Acknowledgment Matrix</CardTitle>
                <CardDescription className="text-xs">
                  Review compliance responses for <strong>{selectedPolicy?.title}</strong>.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <DataTable
                  headers={headers}
                  items={complianceList}
                  renderRow={renderRow}
                  emptyMessage="No employees found for tracking."
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default PolicyAcknowledgmentTracker;
