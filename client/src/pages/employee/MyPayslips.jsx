import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Download, IndianRupee, MailCheck, Loader2 } from 'lucide-react';

export const MyPayslips = () => {
  const [payrolls, setPayrolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const fetchMyPayslips = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/payroll');
      setPayrolls(res.data);
    } catch (err) {
      console.error('Error fetching payslips:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPayslips();
  }, []);

  const triggerPdfDownload = async (payrollId, monthNum, year) => {
    const employeeName = user?.employeeProfile
      ? `${user.employeeProfile.firstName} ${user.employeeProfile.lastName}`
      : 'Employee';

    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const monthName = monthNames[monthNum - 1];
    const fileName = `Payslip_${employeeName.replace(/\s+/g, '_')}_${monthName}_${year}.pdf`;

    try {
      const response = await api.get(`/api/payroll/${payrollId}/download`, {
        responseType: 'blob',
      });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error('Payslip download error:', error);
      alert('Failed to generate payslip download.');
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const headers = [
    { label: 'Pay Period', className: 'font-semibold' },
    { label: 'Basic Salary', className: '' },
    { label: 'Allowances / Gross', className: '' },
    { label: 'Deductions', className: '' },
    { label: 'Net Disbursed', className: 'font-bold' },
    { label: 'Status / Notification', className: '' },
    { label: 'Payslip', className: 'w-[100px] text-right' },
  ];

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const renderRow = (pay) => {
    const totalAllowances = (pay.allowances || []).reduce((sum, a) => sum + a.amount, 0);
    const totalDeductions = (pay.deductions || []).reduce((sum, d) => sum + d.amount, 0);

    return (
      <TableRow key={pay._id}>
        <TableCell className="font-semibold text-foreground">
          {monthNames[pay.month - 1]} {pay.year}
        </TableCell>
        <TableCell>
          <p className="text-sm font-mono text-muted-foreground">{formatCurrency(pay.basicSalary)}</p>
        </TableCell>
        <TableCell>
          <p className="text-sm font-mono text-emerald-600 font-semibold">+{formatCurrency(totalAllowances)}</p>
          <p className="text-[10px] text-muted-foreground">Gross: {formatCurrency(pay.basicSalary + totalAllowances)}</p>
        </TableCell>
        <TableCell>
          <p className="text-sm font-mono text-rose-600 font-semibold">-{formatCurrency(totalDeductions)}</p>
        </TableCell>
        <TableCell>
          <p className="text-base font-extrabold text-foreground">{formatCurrency(pay.netSalary)}</p>
        </TableCell>
        <TableCell>
          {pay.emailSent ? (
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-semibold">
              <MailCheck className="h-4 w-4 text-emerald-500" />
              <span>Emailed to you</span>
            </div>
          ) : (
            <Badge variant="outline">Disbursed</Badge>
          )}
        </TableCell>
        <TableCell className="text-right">
          <Button
            variant="outline"
            size="sm"
            className="h-8 font-semibold hover:bg-primary hover:text-white"
            onClick={() => triggerPdfDownload(pay._id, pay.month, pay.year)}
          >
            <Download className="h-4 w-4 mr-1.5" /> PDF
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">My Salary Payslips</h1>
        <p className="text-xs text-muted-foreground mt-0.5">View your monthly disbursements and download detailed PDF statements.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Card>
          <CardHeader className="pb-3 border-b">
            <CardTitle>Payslip Statements Archive</CardTitle>
            <CardDescription>A complete log of salary disbursals made to your account.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              headers={headers}
              data={payrolls}
              renderRow={renderRow}
              isLoading={false}
              emptyMessage="No salary payslips found in your corporate history."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MyPayslips;
