import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Plus, Edit2, Trash2, ShieldAlert, UserPlus } from 'lucide-react';

export const Positions = () => {
  const [positions, setPositions] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [unassignedStaff, setUnassignedStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals / Form State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedPosId, setSelectedPosId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [employeeToAssign, setEmployeeToAssign] = useState('');

  const fetchDependencies = async () => {
    try {
      const res = await api.get('/api/departments');
      setDepartments(res.data);
    } catch (err) {
      console.error('Error fetching departments list:', err);
    }
  };

  const fetchPositions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/positions');
      setPositions(res.data);
    } catch (err) {
      console.error('Error fetching positions:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch employees who can be assigned (either unassigned to this position or in same department)
  const fetchAssignableEmployees = async (deptId) => {
    try {
      const res = await api.get('/api/employees?limit=100');
      // Filter employees in the same department who aren't already in this specific position
      const eligible = res.data.employees.filter(
        (emp) => emp.status === 'Active' && emp.department?._id === deptId
      );
      setUnassignedStaff(eligible);
    } catch (err) {
      console.error('Error fetching assignable staff:', err);
    }
  };

  useEffect(() => {
    fetchDependencies();
    fetchPositions();
  }, []);

  const openAddDialog = () => {
    setIsEditing(false);
    setTitle('');
    setDepartment('');
    setDialogOpen(true);
  };

  const openEditDialog = (pos) => {
    setIsEditing(true);
    setSelectedPosId(pos._id);
    setTitle(pos.title);
    setDepartment(pos.department?._id || '');
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !department) return;

    const payload = {
      title: title.trim(),
      department,
    };

    try {
      if (isEditing) {
        await api.patch(`/api/positions/${selectedPosId}`, payload);
      } else {
        await api.post('/api/positions', payload);
      }
      setDialogOpen(false);
      fetchPositions();
    } catch (err) {
      console.error('Form submit error:', err);
      alert(err.response?.data?.message || 'Error processing position');
    }
  };

  const confirmDelete = (id) => {
    setSelectedPosId(id);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/api/positions/${selectedPosId}`);
      setDeleteDialogOpen(false);
      fetchPositions();
    } catch (err) {
      console.error('Delete error:', err);
      alert(err.response?.data?.message || 'Error deleting position');
    }
  };

  const openAssignModal = (pos) => {
    setSelectedPosId(pos._id);
    setEmployeeToAssign('');
    fetchAssignableEmployees(pos.department?._id);
    setAssignDialogOpen(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!employeeToAssign) return;

    try {
      await api.patch(`/api/positions/${selectedPosId}/assign`, {
        employeeId: employeeToAssign,
      });
      setAssignDialogOpen(false);
      fetchPositions();
    } catch (err) {
      console.error('Assign error:', err);
      alert(err.response?.data?.message || 'Error assigning employee');
    }
  };

  const headers = [
    { label: 'Position Designation', className: 'font-semibold' },
    { label: 'Department', className: 'w-[180px]' },
    { label: 'Assigned Staff List', className: '' },
    { label: 'Actions', className: 'w-[150px] text-right' },
  ];

  const renderRow = (pos) => {
    return (
      <TableRow key={pos._id}>
        <TableCell className="font-medium text-foreground">{pos.title}</TableCell>
        <TableCell>{pos.department ? pos.department.name : 'N/A'}</TableCell>
        <TableCell>
          <div className="flex items-center -space-x-1.5 overflow-hidden py-1">
            {pos.assignedEmployees && pos.assignedEmployees.length > 0 ? (
              pos.assignedEmployees.map((emp) => {
                const initials = `${emp.firstName[0]}${emp.lastName[0]}`;
                return (
                  <Avatar key={emp._id} className="h-7 w-7 border-2 border-background hover:scale-105 transition-transform" title={`${emp.firstName} ${emp.lastName}`}>
                    {emp.photo ? <AvatarImage src={emp.photo} alt={emp.firstName} /> : null}
                    <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
                  </Avatar>
                );
              })
            ) : (
              <span className="text-xs text-muted-foreground italic">No staff assigned</span>
            )}
          </div>
        </TableCell>
        <TableCell className="text-right">
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
              onClick={() => openAssignModal(pos)}
              title="Assign employee to role"
            >
              <UserPlus className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 hover:bg-primary/10 hover:text-primary"
              onClick={() => openEditDialog(pos)}
              aria-label={`Edit ${pos.title} position`}
            >
              <Edit2 className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:bg-destructive/10"
              onClick={() => confirmDelete(pos._id)}
              aria-label={`Delete ${pos.title} position`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Positions & Roles</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Configure corporate designations, departement limits, and staff assignments.</p>
        </div>
        <Button onClick={openAddDialog} className="font-display bg-primary hover:bg-primary/95 text-white">
          <Plus className="h-4 w-4 mr-1.5" />
          Add Position
        </Button>
      </div>

      {/* Main List */}
      <DataTable
        headers={headers}
        data={positions}
        renderRow={renderRow}
        isLoading={loading}
        emptyMessage="No positions configured. Click Add Position to create one."
      />

      {/* Dialog for Add/Edit Position */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader className="mb-4">
              <DialogTitle className="font-display">{isEditing ? 'Modify Position Details' : 'Configure New Position'}</DialogTitle>
              <DialogDescription>
                Define the job title and select the corresponding business department.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="pos-title">Job Title</Label>
                <Input
                  id="pos-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Software Engineer, UI Designer"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Department" />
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
            </div>

            <DialogFooter className="mt-6">
              <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/95 text-white">
                {isEditing ? 'Save Changes' : 'Create Position'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog for Assigning Employee */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleAssignSubmit}>
            <DialogHeader className="mb-4">
              <DialogTitle className="font-display">Assign Staff to Position</DialogTitle>
              <DialogDescription>
                Select an active employee from the department to assign to this role.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Select Staff Member</Label>
                <Select value={employeeToAssign} onValueChange={setEmployeeToAssign}>
                  <SelectTrigger>
                    <SelectValue placeholder={unassignedStaff.length === 0 ? "No department staff available" : "Select employee"} />
                  </SelectTrigger>
                  <SelectContent>
                    {unassignedStaff.map((emp) => (
                      <SelectItem key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} ({emp.position?.title || 'Unassigned Role'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {unassignedStaff.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1 font-medium">
                    Note: There are no active employees configured in this position's department yet. Add or reassign employees to this department first.
                  </p>
                )}
              </div>
            </div>

            <DialogFooter className="mt-6">
              <Button variant="outline" type="button" onClick={() => setAssignDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!employeeToAssign} className="bg-primary hover:bg-primary/95 text-white">
                Assign to Role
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
              <ShieldAlert className="h-5 w-5" /> Delete Position?
            </DialogTitle>
            <DialogDescription>
              This will permanently delete this role definition. All assigned employees will be set to <strong>Unassigned</strong> role.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete Position</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Positions;
