import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { FileText, Download, Briefcase, FileSignature, Landmark, HelpCircle, Loader2 } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';

export const MyDocuments = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = async () => {
    try {
      const res = await api.get('/api/documents');
      setDocuments(res.data);
    } catch (err) {
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Contract':
        return <FileSignature className="h-5 w-5 text-indigo-500" />;
      case 'Offer Letter':
        return <Briefcase className="h-5 w-5 text-emerald-500" />;
      case 'ID Proof':
        return <Landmark className="h-5 w-5 text-violet-500" />;
      default:
        return <FileText className="h-5 w-5 text-slate-500" />;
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
    { label: 'Uploaded On', className: '' },
    { label: 'Actions', className: 'text-right' },
  ];

  const renderRow = (doc) => (
    <TableRow key={doc._id}>
      <TableCell className="font-semibold text-foreground flex items-center gap-2">
        {getCategoryIcon(doc.category)}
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
        {new Date(doc.createdAt).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })}
      </TableCell>
      <TableCell className="text-right">
        <Button
          onClick={() => downloadFile(doc)}
          variant="ghost"
          size="sm"
          className="text-primary hover:text-primary/80"
        >
          <Download className="h-4 w-4 mr-1" /> Download
        </Button>
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Documents</h1>
        <p className="text-xs text-muted-foreground mt-0.5">Access employment contracts, ID verification files, and company policy folders.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-display">Document Repository</CardTitle>
            <CardDescription className="text-xs">Individual and company-wide documents assigned to you.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              headers={headers}
              items={documents}
              renderRow={renderRow}
              emptyMessage="No documents found in your archive."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MyDocuments;
