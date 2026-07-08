import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Plus, Download, Mail, CheckCircle2, XCircle, Calculator, Loader2, IndianRupee } from 'lucide-react';

export const Payroll = () => {
  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [monthFilter, setMonthFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('2026');

  // Generation Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form Fields
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [selectedEmpProfile, setSelectedEmpProfile] = useState(null);
  const [payrollMonth, setPayrollMonth] = useState('7');
  const [payrollYear, setPayrollYear] = useState('2026');

  // Allowances & Deductions States
  const [hra, setHra] = useState(0);
  const [med, setMed] = useState(1250);
  const [spec, setSpec] = useState(3000);
  
  const [pf, setPf] = useState(0);
  const [pt, setPt] = useState(200);
  const [tax, setTax] = useState(0);

  const { role } = usePermissions();

  const fetchPayrolls = async () => {
    setLoading(true);
    try {
      let url = `/api/payroll?year=${yearFilter}`;
      if (monthFilter !== 'ALL') url += `&month=${monthFilter}`;
      
      const res = await api.get(url);
      setPayrolls(res.data);
    } catch (err) {
      console.error('Error fetching payrolls:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/api/employees?limit=100&status=Active');
      setEmployees(res.data.employees);
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  useEffect(() => {
    fetchPayrolls();
    if (role === 'Admin') {
      fetchEmployees();
    }
  }, [monthFilter, yearFilter]);

  // Handle Employee selection - Auto-fill rates
  useEffect(() => {
    if (!selectedEmpId) {
      setSelectedEmpProfile(null);
      return;
    }
    const emp = employees.find((e) => e._id === selectedEmpId);
    if (emp) {
      setSelectedEmpProfile(emp);
      
      // Auto-calculate defaults:
      // HRA: 40% of basic
      setHra(Math.round(emp.salary * 0.4));
      // PF: 12% of basic
      setPf(Math.round(emp.salary * 0.12));
      // TDS: 5% of basic
      setTax(Math.round(emp.salary * 0.05));
    }
  }, [selectedEmpId, employees]);

  // Live calculation of Net Salary
  const calculateNetSalary = () => {
    if (!selectedEmpProfile) return 0;
    const basic = selectedEmpProfile.salary;
    const totalAllowances = Number(hra) + Number(med) + Number(spec);
    const totalDeductions = Number(pf) + Number(pt) + Number(tax);
    return Math.max(0, basic + totalAllowances - totalDeductions);
  };

  const openGenerationModal = () => {
    setSelectedEmpId('');
    setSelectedEmpProfile(null);
    setPayrollMonth('7');
    setPayrollYear('2026');
    setMed(1250);
    setSpec(3000);
    setPt(200);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEmpId) return;

    setSubmitLoading(true);
    const payload = {
      employeeId: selectedEmpId,
      month: Number(payrollMonth),
      year: Number(payrollYear),
      allowances: [
        { type: 'House Rent Allowance (HRA)', amount: Number(hra) },
        { type: 'Medical Allowance', amount: Number(med) },
        { type: 'Special Allowance', amount: Number(spec) },
      ],
      deductions: [
        { type: 'Provident Fund (PF)', amount: Number(pf) },
        { type: 'Professional Tax', amount: Number(pt) },
        { type: 'TDS / Income Tax', amount: Number(tax) },
      ],
    };

    try {
      await api.post('/api/payroll', payload);
      setModalOpen(false);
      fetchPayrolls();
    } catch (err) {
      console.error('Payroll generation error:', err);
      alert(err.response?.data?.message || 'Error generating payroll statement');
    } finally {
      setSubmitLoading(false);
    }
  };

  // Direct Binary PDF download trigger
  const triggerPdfDownload = async (payrollId, employeeName, monthNum, year) => {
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
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const headers = [
    { label: 'Employee', className: 'w-[240px]' },
    { label: 'Pay Period', className: 'w-[110px]' },
    { label: 'Basic Salary', className: '' },
    { label: 'Allowances / Gross', className: '' },
    { label: 'Deductions', className: '' },
    { label: 'Net Disbursed', className: 'font-bold' },
    { label: 'Receipt status', className: 'w-[120px]' },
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
    const emp = pay.employee || {};
    const initials = emp.firstName ? `${emp.firstName[0]}${emp.lastName[0]}` : 'EM';
    
    // Sum total allowances and deductions
    const totalAllowances = (pay.allowances || []).reduce((sum, a) => sum + a.amount, 0);
    const totalDeductions = (pay.deductions || []).reduce((sum, d) => sum + d.amount, 0);

    return (
      <TableRow key={pay._id}>
        <TableCell>
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              {emp.photo ? <AvatarImage src={emp.photo} alt={emp.firstName} /> : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-sm text-foreground">
                {emp.firstName} {emp.lastName}
              </p>
              <p className="text-[10px] text-muted-foreground">{emp.position?.title || 'Unassigned Role'}</p>
            </div>
          </div>
        </TableCell>
        <TableCell>
          <p className="text-sm font-semibold text-foreground">
            {monthNames[pay.month - 1]} {pay.year}
          </p>
        </TableCell>
        <TableCell>
          <p className="text-xs text-muted-foreground">{formatCurrency(pay.basicSalary)}</p>
        </TableCell>
        <TableCell>
          <p className="text-xs text-emerald-600 font-semibold">+{formatCurrency(totalAllowances)}</p>
          <p className="text-[10px] text-muted-foreground">Gross: {formatCurrency(pay.basicSalary + totalAllowances)}</p>
        </TableCell>
        <TableCell>
          <p className="text-xs text-rose-600 font-semibold">-{formatCurrency(totalDeductions)}</p>
        </TableCell>
        <TableCell>
          <p className="text-sm font-extrabold text-foreground">{formatCurrency(pay.netSalary)}</p>
        </TableCell>
        <TableCell>
          {pay.emailSent ? (
            <div className="flex items-center gap-1 text-emerald-600 text-xs font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Emailed PDF</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-muted-foreground text-xs font-medium">
              <Mail className="h-3.5 w-3.5" />
              <span>Local print</span>
            </div>
          )}
        </TableCell>
        <TableCell className="text-right">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
            onClick={() => triggerPdfDownload(pay._id, `${emp.firstName} ${emp.lastName}`, pay.month, pay.year)}
            title="Download PDF statement"
          >
            <Download className="h-4 w-4" />
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Payroll & Disbursals</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Generate monthly statements, auto-calculate HRA/PF/TDS rates, and disburse PDF receipts.</p>
        </div>
        {role === 'Admin' && (
          <Button onClick={openGenerationModal} className="font-display bg-primary hover:bg-primary/95 text-white">
            <Plus className="h-4 w-4 mr-1.5" />
            Generate Payroll
          </Button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-3 bg-card border p-4 rounded-lg">
        <div>
          <Label className="text-xs text-muted-foreground font-semibold uppercase mb-1.5 inline-block">Pay Year</Label>
          <Select value={yearFilter} onValueChange={setYearFilter}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label className="text-xs text-muted-foreground font-semibold uppercase mb-1.5 inline-block">Pay Month</Label>
          <Select value={monthFilter} onValueChange={setMonthFilter}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Months</SelectItem>
              {monthNames.map((name, idx) => (
                <SelectItem key={idx} value={(idx + 1).toString()}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Table */}
      <DataTable
        headers={headers}
        data={payrolls}
        renderRow={renderRow}
        isLoading={loading}
        emptyMessage="No payroll dispatches found matching the date filters."
      />

      {/* Generation Dialog (Admin only) */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="font-display flex items-center gap-2">
                <Calculator className="h-5 w-5 text-primary" /> Run Monthly Payroll
              </DialogTitle>
              <DialogDescription>
                Compile HRA allowances and PF/TDS deductions. Disbursements will auto-trigger payslip emails.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 mt-2">
              {/* Employee selection & Period */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>Employee Profile</Label>
                  <Select value={selectedEmpId} onValueChange={setSelectedEmpId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select active employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map((e) => (
                        <SelectItem key={e._id} value={e._id}>
                          {e.firstName} {e.lastName} ({e.user?.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-1.5">
                  <Label>Pay Month</Label>
                  <Select value={payrollMonth} onValueChange={setPayrollMonth}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {monthNames.map((name, idx) => (
                        <SelectItem key={idx} value={(idx + 1).toString()}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selectedEmpProfile && (
                <div className="space-y-4">
                  {/* Basic Salary display */}
                  <div className="bg-muted/30 border p-3 rounded-md flex justify-between items-center">
                    <span className="text-sm font-semibold">Base Profile Salary:</span>
                    <span className="font-extrabold text-foreground text-base">
                      {formatCurrency(selectedEmpProfile.salary)}
                    </span>
                  </div>

                  {/* Earnings & Deductions details subform */}
                  <div className="grid grid-cols-2 gap-4">
                    {/* Allowances */}
                    <div className="space-y-3 bg-emerald-50/10 border border-emerald-100 dark:border-emerald-950/20 p-3 rounded-md">
                      <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">Earnings / Allowances</p>
                      
                      <div className="space-y-1.5">
                        <Label htmlFor="hra" className="text-[11px]">HRA (40% default)</Label>
                        <Input id="hra" type="number" value={hra} onChange={(e) => setHra(e.target.value)} className="h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="med" className="text-[11px]">Medical Allowance</Label>
                        <Input id="med" type="number" value={med} onChange={(e) => setMed(e.target.value)} className="h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="spec" className="text-[11px]">Special Allowance</Label>
                        <Input id="spec" type="number" value={spec} onChange={(e) => setSpec(e.target.value)} className="h-8" />
                      </div>
                    </div>

                    {/* Deductions */}
                    <div className="space-y-3 bg-rose-50/10 border border-rose-100 dark:border-rose-950/20 p-3 rounded-md">
                      <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-2">Deductions</p>
                      
                      <div className="space-y-1.5">
                        <Label htmlFor="pf" className="text-[11px]">Provident Fund (12%)</Label>
                        <Input id="pf" type="number" value={pf} onChange={(e) => setPf(e.target.value)} className="h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="pt" className="text-[11px]">Professional Tax</Label>
                        <Input id="pt" type="number" value={pt} onChange={(e) => setPt(e.target.value)} className="h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="tax" className="text-[11px]">TDS / Income Tax (5%)</Label>
                        <Input id="tax" type="number" value={tax} onChange={(e) => setTax(e.target.value)} className="h-8" />
                      </div>
                    </div>
                  </div>

                  {/* Net calculation bar */}
                  <div className="bg-primary text-white p-4 rounded-md flex justify-between items-center shadow-lg shadow-primary/10">
                    <span className="font-semibold text-sm">TOTAL NET DISBURSAL:</span>
                    <span className="text-xl font-black font-mono">
                      {formatCurrency(calculateNetSalary())}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="mt-6">
              <Button variant="outline" type="button" onClick={() => setModalOpen(false)} disabled={submitLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitLoading || !selectedEmpId} className="bg-primary hover:bg-primary/95 text-white">
                {submitLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <IndianRupee className="h-4 w-4 mr-1.5" />}
                Disburse & Email Payslip
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Payroll;
