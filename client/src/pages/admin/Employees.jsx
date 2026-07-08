import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { resizeImage } from '../../utils/imageResize';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetClose } from '../../components/ui/sheet';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Plus, Search, Edit2, Trash2, Camera, ShieldAlert, Key } from 'lucide-react';

export const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modals & Sheets State
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'Employee',
    phone: '',
    address: '',
    department: '',
    position: '',
    salary: '',
    status: 'Active',
    joiningDate: '',
    photo: '',
  });

  const { hasPermission, role } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const action = searchParams.get('action');
    const candName = searchParams.get('name');
    const candEmail = searchParams.get('email');
    const candPhone = searchParams.get('phone');

    if (action === 'add' && candEmail) {
      const nameParts = (candName || '').trim().split(/\s+/);
      const fName = nameParts[0] || '';
      const lName = nameParts.slice(1).join(' ') || '';

      setFormData({
        firstName: fName,
        lastName: lName,
        email: candEmail,
        password: '',
        role: 'Employee',
        phone: candPhone || '',
        address: '',
        department: '',
        position: '',
        salary: '',
        status: 'Active',
        joiningDate: new Date().toISOString().split('T')[0],
        photo: '',
      });
      setIsEditing(false);
      setSheetOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const fetchDependencies = async () => {
    try {
      const [deptRes, posRes] = await Promise.all([
        api.get('/api/departments'),
        api.get('/api/positions'),
      ]);
      setDepartments(deptRes.data);
      setPositions(posRes.data);
    } catch (err) {
      console.error('Error fetching dependency lists:', err);
    }
  };

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      let url = `/api/employees?page=${page}&limit=8`;
      if (search) url += `&search=${search}`;
      if (statusFilter !== 'ALL') url += `&status=${statusFilter}`;
      if (deptFilter !== 'ALL') url += `&department=${deptFilter}`;

      const res = await api.get(url);
      setEmployees(res.data.employees);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.totalEmployees);
    } catch (err) {
      console.error('Error fetching employees list:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDependencies();
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [page, search, statusFilter, deptFilter]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleDeptFilterChange = (val) => {
    setDeptFilter(val);
    setPage(1);
  };

  // Image Upload handler (Canvas resizer)
  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const resizedBase64 = await resizeImage(file, 200, 200);
      setFormData((prev) => ({ ...prev, photo: resizedBase64 }));
    } catch (err) {
      console.error('Image resize failure:', err);
      alert('Failed to resize and load image. Try another file.');
    }
  };

  const openAddSheet = () => {
    setIsEditing(false);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      role: 'Employee',
      phone: '',
      address: '',
      department: '',
      position: '',
      salary: '',
      status: 'Active',
      joiningDate: new Date().toISOString().split('T')[0],
      photo: '',
    });
    setSheetOpen(true);
  };

  const openEditSheet = (emp) => {
    setIsEditing(true);
    setSelectedEmpId(emp._id);
    setFormData({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.user?.email || '',
      password: '', // Leave blank to skip updating password
      role: emp.user?.role || 'Employee',
      phone: emp.phone,
      address: emp.address,
      department: emp.department?._id || '',
      position: emp.position?._id || '',
      salary: emp.salary.toString(),
      status: emp.status,
      joiningDate: emp.joiningDate ? new Date(emp.joiningDate).toISOString().split('T')[0] : '',
      photo: emp.photo || '',
    });
    setSheetOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      ...formData,
      salary: Number(formData.salary),
      department: formData.department || null,
      position: formData.position || null,
    };

    // If password left empty during edit, omit it
    if (isEditing && !payload.password) {
      delete payload.password;
    }

    try {
      if (isEditing) {
        await api.patch(`/api/employees/${selectedEmpId}`, payload);
      } else {
        await api.post('/api/employees', payload);
      }
      setSheetOpen(false);
      fetchEmployees();
    } catch (err) {
      console.error('Form submit error:', err);
      alert(err.response?.data?.message || 'Error processing profile submission');
    }
  };

  const confirmDelete = (id) => {
    setSelectedEmpId(id);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/employees/${selectedEmpId}`);
      setDeleteDialogOpen(false);
      fetchEmployees();
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.response?.data?.message || 'Error deleting employee');
    }
  };

  const isEditableField = (fieldName) => {
    if (role === 'Admin') return true;
    if (role === 'Manager') {
      // Manager can update firstName, lastName, phone, address, photo
      return ['firstName', 'lastName', 'phone', 'address', 'photo'].includes(fieldName);
    }
    return false;
  };

  const headers = [
    { label: 'Employee', className: 'w-[250px]' },
    { label: 'Contact', className: 'hidden md:table-cell' },
    { label: 'Department / Role', className: '' },
    ...(role === 'Admin' ? [{ label: 'Salary', className: '' }] : []),
    { label: 'Status', className: 'w-[100px]' },
    { label: 'Actions', className: 'w-[100px] text-right' },
  ];

  const renderRow = (emp) => {
    const initials = `${emp.firstName[0]}${emp.lastName[0]}`;
    return (
      <TableRow key={emp._id}>
        <TableCell>
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              {emp.photo ? <AvatarImage src={emp.photo} alt={emp.firstName} /> : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-sm text-foreground">
                {emp.firstName} {emp.lastName}
              </p>
              <p className="text-xs text-muted-foreground">{emp.user?.email || 'N/A'}</p>
            </div>
          </div>
        </TableCell>
        <TableCell className="hidden md:table-cell">
          <p className="text-sm">{emp.phone}</p>
          <p className="text-xs text-muted-foreground truncate max-w-[180px]">{emp.address}</p>
        </TableCell>
        <TableCell>
          <p className="text-sm font-medium">{emp.department ? emp.department.name : 'Unassigned'}</p>
          <p className="text-xs text-muted-foreground">{emp.position ? emp.position.title : 'Unassigned'}</p>
        </TableCell>
        {role === 'Admin' && (
          <TableCell>
            <p className="text-sm font-bold text-foreground">
              {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(emp.salary)}
            </p>
          </TableCell>
        )}
        <TableCell>
          <Badge variant={emp.status === 'Active' ? 'success' : 'destructive'}>
            {emp.status}
          </Badge>
        </TableCell>
        <TableCell className="text-right">
          <div className="flex items-center justify-end gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
              onClick={() => openEditSheet(emp)}
              aria-label={`Edit ${emp.firstName} profile`}
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            {hasPermission('employees', 'delete') && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                onClick={() => confirmDelete(emp._id)}
                aria-label={`Delete ${emp.firstName} profile`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Employees Management</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Manage details, credentials, department and position assignments.</p>
        </div>
        {hasPermission('employees', 'create') && (
          <Button onClick={openAddSheet} className="font-display bg-primary hover:bg-primary/95 text-white">
            <Plus className="h-4 w-4 mr-1.5" />
            Add Employee
          </Button>
        )}
      </div>

      {/* Search & Filters */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-4 bg-card border p-4 rounded-lg">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by name, phone, or email..."
            className="pl-9"
          />
        </div>
        <div>
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger>
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {role === 'Admin' && (
          <div>
            <Select value={deptFilter} onValueChange={handleDeptFilterChange}>
              <SelectTrigger>
                <SelectValue placeholder="Filter Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Departments</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d._id} value={d._id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Main List */}
      <DataTable
        headers={headers}
        data={employees}
        renderRow={renderRow}
        isLoading={loading}
        pagination={{
          currentPage: page,
          totalPages,
          onPageChange: setPage,
          totalItems,
        }}
        emptyMessage="No employees found matching the filters."
      />

      {/* Dialog for Employee Form (Sheet slides from right) */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="sm:max-w-xl h-full overflow-y-auto">
          <SheetHeader className="mb-6">
            <SheetTitle className="font-display">{isEditing ? 'Modify Employee Profile' : 'Register New Employee'}</SheetTitle>
            <SheetDescription>
              {isEditing ? 'Modify details for this staff profile.' : 'Set up corporate email, password and profile attributes.'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSubmit} className="space-y-5 pb-8">
            {/* Profile Pic Upload */}
            <div className="flex flex-col items-center gap-2 pb-2">
              <div className="relative group">
                <Avatar className="h-24 w-24 border-4 border-primary/10">
                  {formData.photo ? <AvatarImage src={formData.photo} /> : null}
                  <AvatarFallback className="text-xl">
                    {formData.firstName ? `${formData.firstName[0]}${formData.lastName[0]}` : 'Pic'}
                  </AvatarFallback>
                </Avatar>
                {isEditableField('photo') && (
                  <label className="absolute inset-0 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="h-6 w-6 text-white" />
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                  </label>
                )}
              </div>
              <span className="text-xs text-muted-foreground">Click to upload photo (200x200 max auto-resizing)</span>
            </div>

            {/* Profile Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData((p) => ({ ...p, firstName: e.target.value }))}
                  disabled={!isEditableField('firstName')}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData((p) => ({ ...p, lastName: e.target.value }))}
                  disabled={!isEditableField('lastName')}
                  required
                />
              </div>
            </div>

            {/* Email / Security Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Work Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  disabled={isEditing} // Email is immutable login key
                  required
                />
              </div>

              {!isEditing ? (
                <div className="space-y-1.5">
                  <Label htmlFor="password">Login Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Min 6 chars"
                    required
                  />
                </div>
              ) : role === 'Admin' ? (
                <div className="space-y-1.5">
                  <Label htmlFor="password-reset" className="flex items-center gap-1">
                    <Key className="h-3 w-3" /> Reset Password
                  </Label>
                  <Input
                    id="password-reset"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                    placeholder="Leave blank to keep current"
                  />
                </div>
              ) : null}
            </div>

            {/* Contact Details */}
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                disabled={!isEditableField('phone')}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                disabled={!isEditableField('address')}
                required
              />
            </div>

            {/* Role & Salary (Admin only) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>System Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(val) => setFormData((p) => ({ ...p, role: val }))}
                  disabled={role !== 'Admin'}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Employee">Employee</SelectItem>
                    <SelectItem value="Manager">Manager</SelectItem>
                    <SelectItem value="Admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="salary">Basic Monthly Salary (INR)</Label>
                <Input
                  id="salary"
                  type="number"
                  value={formData.salary}
                  onChange={(e) => setFormData((p) => ({ ...p, salary: e.target.value }))}
                  disabled={role !== 'Admin'}
                  required
                />
              </div>
            </div>

            {/* Department / Position Assignment (Admin only) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={formData.department}
                  onValueChange={(val) => setFormData((p) => ({ ...p, department: val, position: '' }))}
                  disabled={role !== 'Admin'}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Dept" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((d) => (
                      <SelectItem key={d._id} value={d._id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Designation Position</Label>
                <Select
                  value={formData.position}
                  onValueChange={(val) => setFormData((p) => ({ ...p, position: val }))}
                  disabled={role !== 'Admin' || !formData.department}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Role" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions
                      .filter((p) => p.department?._id === formData.department)
                      .map((p) => (
                        <SelectItem key={p._id} value={p._id}>
                          {p.title}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Status & Joining date (Admin only) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Profile Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(val) => setFormData((p) => ({ ...p, status: val }))}
                  disabled={role !== 'Admin'}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="joiningDate">Joining Date</Label>
                <Input
                  id="joiningDate"
                  type="date"
                  value={formData.joiningDate}
                  onChange={(e) => setFormData((p) => ({ ...p, joiningDate: e.target.value }))}
                  disabled={role !== 'Admin'}
                  required
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <SheetClose asChild>
                <Button variant="outline" type="button">Cancel</Button>
              </SheetClose>
              <Button type="submit" className="bg-primary hover:bg-primary/95 text-white">Save Changes</Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" /> Delete Employee?
            </DialogTitle>
            <DialogDescription>
              This will permanently revoke all user login credentials and erase the employee record. This action is irreversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete Employee</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Employees;
