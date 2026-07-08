import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Plus, Edit2, Trash2, ShieldAlert, Users } from 'lucide-react';

export const Departments = () => {
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form / Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedDeptId, setSelectedDeptId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  
  const [name, setName] = useState('');
  const [head, setHead] = useState('');

  const { role } = usePermissions();

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/departments');
      setDepartments(res.data);
    } catch (err) {
      console.error('Error fetching departments:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchManagers = async () => {
    try {
      // Fetch employees with manager role
      const res = await api.get('/api/employees?limit=100');
      // Filter manager-level employees in memory (or let backend do it, filtering by role is robust)
      const managerStaff = res.data.employees.filter(
        (emp) => emp.user?.role === 'Manager' || emp.user?.role === 'Admin'
      );
      setManagers(managerStaff);
    } catch (err) {
      console.error('Error fetching managers:', err);
    }
  };

  useEffect(() => {
    fetchDepartments();
    if (role === 'Admin') {
      fetchManagers();
    }
  }, []);

  const openAddDialog = () => {
    setIsEditing(false);
    setName('');
    setHead('');
    setDialogOpen(true);
  };

  const openEditDialog = (dept) => {
    setIsEditing(true);
    setSelectedDeptId(dept._id);
    setName(dept.name);
    setHead(dept.head?._id || '');
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      head: head || null,
    };

    try {
      if (isEditing) {
        await api.patch(`/api/departments/${selectedDeptId}`, payload);
      } else {
        await api.post('/api/departments', payload);
      }
      setDialogOpen(false);
      fetchDepartments();
    } catch (err) {
      console.error('Form submit error:', err);
      alert(err.response?.data?.message || 'Error processing department data');
    }
  };

  const confirmDelete = (id) => {
    setSelectedDeptId(id);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/departments/${selectedDeptId}`);
      setDeleteDialogOpen(false);
      fetchDepartments();
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.response?.data?.message || 'Error deleting department');
    }
  };

  const headers = [
    { label: 'Department Name', className: 'font-semibold' },
    { label: 'Department Head (Manager)', className: '' },
    { label: 'Active Employees Count', className: 'w-[200px]' },
    ...(role === 'Admin' ? [{ label: 'Actions', className: 'w-[120px] text-right' }] : []),
  ];

  const renderRow = (dept) => {
    return (
      <TableRow key={dept._id}>
        <TableCell className="font-medium text-foreground">{dept.name}</TableCell>
        <TableCell>
          {dept.head ? (
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">
                {dept.head.firstName} {dept.head.lastName}
              </span>
              <Badge variant="secondary" className="text-[10px]">HEAD</Badge>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground italic">No manager assigned</span>
          )}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="font-semibold text-sm">{dept.employeeCount || 0}</span>
            <span className="text-xs text-muted-foreground">staff</span>
          </div>
        </TableCell>
        {role === 'Admin' && (
          <TableCell className="text-right">
            <div className="flex items-center justify-end gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
                onClick={() => openEditDialog(dept)}
                aria-label={`Edit ${dept.name} department`}
              >
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                onClick={() => confirmDelete(dept._id)}
                aria-label={`Delete ${dept.name} department`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </TableCell>
        )}
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Departments Control</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Manage operational business units, manager assignments, and staff sizes.</p>
        </div>
        {role === 'Admin' && (
          <Button onClick={openAddDialog} className="font-display bg-primary hover:bg-primary/95 text-white">
            <Plus className="h-4 w-4 mr-1.5" />
            Add Department
          </Button>
        )}
      </div>

      {/* Main List */}
      <DataTable
        headers={headers}
        data={departments}
        renderRow={renderRow}
        isLoading={loading}
        emptyMessage="No departments configured. Click Add Department to create one."
      />

      {/* Dialog for Add/Edit Department */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <DialogTitle className="font-display">{isEditing ? 'Modify Department Details' : 'Configure New Department'}</DialogTitle>
              <DialogDescription>
                Define the department name and designate a head manager.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="dept-name">Department Name</Label>
                <Input
                  id="dept-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Engineering, Sales, Human Resources"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Department Head / Manager</Label>
                <Select value={head} onValueChange={setHead}>
                  <SelectTrigger>
                    <SelectValue placeholder="Assign a Manager (Optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none_assigned">-- None Assigned --</SelectItem>
                    {managers.map((m) => (
                      <SelectItem key={m._id} value={m._id}>
                        {m.firstName} {m.lastName} ({m.user?.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/95 text-white">
                {isEditing ? 'Save Changes' : 'Create Department'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" /> Delete Department?
            </DialogTitle>
            <DialogDescription>
              <span className="block mb-2 font-medium">This will cascade critical updates:</span>
              <span className="list-disc list-inside space-y-1 block text-xs">
                <span>All associated employees will be set to <strong>Unassigned</strong> department.</span>
                <span>All associated positions and designations will be <strong>deleted</strong>.</span>
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete Department</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Departments;
