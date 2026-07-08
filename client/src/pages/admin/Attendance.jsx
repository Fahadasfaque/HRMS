import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { DataTable } from '../../components/DataTable';
import { TableRow, TableCell } from '../../components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Search, AlertTriangle, MapPin, CheckCircle, Info, Calendar } from 'lucide-react';

export const Attendance = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [anomalyFilter, setAnomalyFilter] = useState('ALL');
  
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const { role } = usePermissions();

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      let url = `/api/attendance?page=${page}&limit=12`;
      if (search) url += `&search=${search}`;
      if (dateFilter) url += `&date=${dateFilter}`;
      if (statusFilter !== 'ALL') url += `&status=${statusFilter}`;
      if (anomalyFilter === 'true') url += `&anomaly=true`;

      const res = await api.get(url);
      setRecords(res.data.records);
      setTotalPages(res.data.totalPages);
      setTotalItems(res.data.totalRecords);
    } catch (err) {
      console.error('Error fetching attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [page, search, dateFilter, statusFilter, anomalyFilter]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleDateChange = (e) => {
    setDateFilter(e.target.value);
    setPage(1);
  };

  const handleStatusChange = (val) => {
    setStatusFilter(val);
    setPage(1);
  };

  const handleAnomalyChange = (val) => {
    setAnomalyFilter(val);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setDateFilter('');
    setStatusFilter('ALL');
    setAnomalyFilter('ALL');
    setPage(1);
  };

  const headers = [
    { label: 'Employee', className: 'w-[240px]' },
    { label: 'Date', className: 'w-[120px]' },
    { label: 'Check-In', className: '' },
    { label: 'Check-Out', className: '' },
    { label: 'Status', className: 'w-[110px]' },
    { label: 'Location / Geofence', className: '' },
    { label: 'Flag / Anomaly', className: 'w-[180px]' },
  ];

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const renderRow = (record) => {
    const emp = record.employee || {};
    const initials = emp.firstName ? `${emp.firstName[0]}${emp.lastName[0]}` : 'EM';
    
    return (
      <TableRow key={record._id} className={record.anomalyFlag ? 'bg-amber-50/15 hover:bg-amber-50/20' : ''}>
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
              <p className="text-[10px] text-muted-foreground">
                {emp.department?.name || 'Unassigned'} &bull; {emp.position?.title || 'Unassigned'}
              </p>
            </div>
          </div>
        </TableCell>
        <TableCell>
          <p className="text-sm font-medium">{new Date(record.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
        </TableCell>
        <TableCell>
          <p className="text-sm font-mono text-foreground font-medium">{formatTime(record.checkInTime)}</p>
        </TableCell>
        <TableCell>
          <p className="text-sm font-mono text-foreground font-medium">{formatTime(record.checkOutTime)}</p>
        </TableCell>
        <TableCell>
          <Badge
            variant={
              record.status === 'Present'
                ? 'success'
                : record.status === 'Late'
                ? 'warning'
                : 'destructive'
            }
          >
            {record.status}
          </Badge>
        </TableCell>
        <TableCell>
          {record.status === 'Absent' ? (
            <span className="text-xs text-muted-foreground italic">N/A</span>
          ) : record.isWithinGeofence ? (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Office Geofence</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-amber-600 font-semibold" title={record.latitude ? `Lat: ${record.latitude.toFixed(4)}, Lon: ${record.longitude.toFixed(4)}` : 'No coordinates'}>
              <MapPin className="h-3.5 w-3.5" />
              <span>Remote / Outside</span>
            </div>
          )}
        </TableCell>
        <TableCell>
          {record.anomalyFlag ? (
            <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 font-medium" title={record.anomalyReason}>
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              <span className="truncate max-w-[140px]">{record.anomalyReason}</span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground italic">No anomalies logged</span>
          )}
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div>
        <h1 className="text-2xl font-black font-display tracking-tight text-foreground">Attendance Logs</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          {role === 'Manager' ? 'Track daily sign-ins and anomalies for your department team.' : 'Track daily employee sign-ins, remote check-ins, and shift anomalies.'}
        </p>
      </div>

      {/* Filters Bar */}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-5 bg-card border p-4 rounded-lg items-center">
        {/* Search */}
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={handleSearchChange}
            placeholder="Search employee name..."
            className="pl-9"
          />
        </div>

        {/* Date Filter */}
        <div className="relative">
          <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none" />
          <input
            type="date"
            value={dateFilter}
            onChange={handleDateChange}
            max={new Date().toISOString().split('T')[0]}
            className="flex h-10 w-full rounded-md border border-input bg-background px-9 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all cursor-pointer"
          />
        </div>

        {/* Status */}
        <div>
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="Present">Present</SelectItem>
              <SelectItem value="Late">Late</SelectItem>
              <SelectItem value="Absent">Absent</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Anomaly */}
        <div>
          <Select value={anomalyFilter} onValueChange={handleAnomalyChange}>
            <SelectTrigger>
              <SelectValue placeholder="Filter Anomalies" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Records</SelectItem>
              <SelectItem value="true">Anomalies Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Table */}
      <DataTable
        headers={headers}
        data={records}
        renderRow={renderRow}
        isLoading={loading}
        pagination={{
          currentPage: page,
          totalPages,
          onPageChange: setPage,
          totalItems,
        }}
        emptyMessage="No attendance records found matching the active filters."
      />
    </div>
  );
};

export default Attendance;
