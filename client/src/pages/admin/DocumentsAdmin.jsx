import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '../../components/ui/sheet';
import { FileText, Plus, Trash2, Download, Loader2, UploadCloud } from 'lucide-react';

export const DocumentsAdmin = () => {
  const [documents, setDocuments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Contract');
  const [employeeId, setEmployeeId] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');

  const fetchDocuments = async () => {
    try {
      const res = await api.get('/api/documents');
      setDocuments(res.data);
    } catch (err) {
      console.error('Error fetching documents:', err);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/api/employees?limit=200');
      setEmployees(res.data.employees || []);
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchDocuments(), fetchEmployees()]);
      setLoading(false);
    };
    init();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert('File exceeds the 2MB size limit.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFileUrl(reader.result);
      setFileName(file.name);
      if (!title) {
        setTitle(file.name.split('.').slice(0, -1).join('.'));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title || !fileUrl || !category) {
      alert('Please fill in all required fields and choose a file.');
      return;
    }

    setUploading(true);
    try {
      await api.post('/api/documents', {
        employeeId: employeeId || null,
        title,
        fileUrl,
        category,
      });
      alert('Document uploaded successfully.');
      setTitle('');
      setEmployeeId('');
      setFileUrl('');
      setFileName('');
      setSheetOpen(false);
      await fetchDocuments();
    } catch (err) {
      console.error('Upload error:', err);
      alert(err.response?.data?.message || 'Error uploading document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      await api.delete(`/api/documents/${id}`);
      alert('Document deleted successfully.');
      await fetchDocuments();
    } catch (err) {
      console.error('Delete error:', err);
      alert('Error deleting document.');
    }
  };

  const downloadFile = (doc) => {
    const link = document.createElement('a');
    link.href = doc.fileUrl;
    link.download = doc.title;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const headers = [
    { label: 'Document Name', className: 'font-semibold' },
    { label: 'Category', className: '' },
    { label: 'Scope', className: '' },
    { label: 'Assigned Employee', className: '' },
    { label: 'Uploaded On', className: '' },
    { label: 'Actions', className: 'text-right' },
  ];

  const renderRow = (doc) => (
    <TableRow key={doc._id}>
      <TableCell className="font-semibold text-foreground flex items-center gap-2">
        <FileText className="h-4.5 w-4.5 text-primary shrink-0" />
        <span>{doc.title}</span>
      </TableCell>
      <TableCell>
        <Badge variant="outline">{doc.category}</Badge>
      </TableCell>
      <TableCell>
        {doc.employee ? (
          <Badge variant="secondary">Personal</Badge>
        ) : (
          <Badge variant="success">Company-Wide</Badge>
        )}
      </TableCell>
      <TableCell>
        {doc.employee ? (
          <span className="text-xs text-foreground font-medium">
            {doc.employee.firstName} {doc.employee.lastName}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground italic">All Staff</span>
        )}
      </TableCell>
      <TableCell className="text-xs font-mono text-muted-foreground">
        {new Date(doc.createdAt).toLocaleDateString('en-IN')}
      </TableCell>
      <TableCell className="text-right space-x-1">
        <Button onClick={() => downloadFile(doc)} variant="ghost" size="icon" title="Download">
          <Download className="h-4 w-4" />
        </Button>
        <Button onClick={() => handleDelete(doc._id)} variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" title="Delete">
          <Trash2 className="h-4 w-4" />
        </Button>
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Documents Management</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Upload personal employee records or publish company-wide documentation manuals.</p>
        </div>

        {/* Upload Drawer Sheet */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button className="bg-primary hover:bg-primary/95 text-white font-display">
              <Plus className="h-4.5 w-4.5 mr-1.5" /> Upload Document
            </Button>
          </SheetTrigger>
          <SheetContent className="sm:max-w-md">
            <SheetHeader className="mb-6">
              <SheetTitle className="font-display">Upload New Document</SheetTitle>
            </SheetHeader>
            <form onSubmit={handleUpload} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="doc-file">Select File (Max 2MB)</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors relative">
                  <input
                    id="doc-file"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <UploadCloud className="h-8 w-8 text-muted-foreground mx-auto mb-2 animate-bounce" />
                  <p className="text-xs text-foreground font-semibold">
                    {fileName ? fileName : 'Click to select or drag file here'}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Supports PDF, PNG, JPG under 2MB</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-title">Document Title</Label>
                <Input
                  id="doc-title"
                  placeholder="e.g. ND Agreement 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-category">Category</Label>
                <select
                  id="doc-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Contract">Contract</option>
                  <option value="ID Proof">ID Proof</option>
                  <option value="Offer Letter">Offer Letter</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-emp">Assign Employee (Leave blank for Company-Wide)</Label>
                <select
                  id="doc-emp"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full border border-input bg-background text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Company-Wide (All Employees)</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <SheetClose asChild>
                  <Button type="button" variant="outline" className="flex-1 font-display">
                    Cancel
                  </Button>
                </SheetClose>
                <Button type="submit" disabled={uploading} className="flex-1 font-display bg-primary text-white">
                  {uploading ? <Loader2 className="h-4.5 w-4.5 animate-spin mr-1.5" /> : null}
                  Publish Document
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-display">Active Documents Archive</CardTitle>
            <CardDescription className="text-xs">Browse, view, and delete uploaded files.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              headers={headers}
              items={documents}
              renderRow={renderRow}
              emptyMessage="No documents found."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DocumentsAdmin;
