import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, LayoutDashboard, Users, Clock, CalendarDays, IndianRupee, UserCircle, Settings } from 'lucide-react';
import { Dialog, DialogContent } from './ui/dialog';
import { usePermissions } from '../hooks/usePermissions';

export const CommandPalette = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  
  const navigate = useNavigate();
  const { hasPermission, role } = usePermissions();

  // Keyboard shortcut listener (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Base list of navigation items
  const allItems = [
    {
      title: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['Admin', 'Manager', 'Employee'],
      category: 'Pages',
    },
    {
      title: 'Employees Directory',
      path: '/employees',
      icon: Users,
      roles: ['Admin', 'Manager'],
      category: 'Pages',
    },
    {
      title: 'Departments Control',
      path: '/departments',
      icon: Settings,
      roles: ['Admin'],
      category: 'Pages',
    },
    {
      title: 'Positions & Roles',
      path: '/positions',
      icon: Settings,
      roles: ['Admin'],
      category: 'Pages',
    },
    {
      title: 'Attendance Sheet',
      path: '/attendance',
      icon: Clock,
      roles: ['Admin', 'Manager'],
      category: 'Pages',
    },
    {
      title: 'Team Leaves Control',
      path: '/leaves',
      icon: CalendarDays,
      roles: ['Admin', 'Manager'],
      category: 'Pages',
    },
    {
      title: 'Payroll & Disbursals',
      path: '/payroll',
      icon: IndianRupee,
      roles: ['Admin'],
      category: 'Pages',
    },
    // Employee pages
    {
      title: 'My Punch Card (Attendance)',
      path: '/my-attendance',
      icon: Clock,
      roles: ['Employee'],
      category: 'Self-Service',
    },
    {
      title: 'My Leave Applications',
      path: '/my-leaves',
      icon: CalendarDays,
      roles: ['Employee'],
      category: 'Self-Service',
    },
    {
      title: 'My Salary Payslips',
      path: '/my-payslips',
      icon: IndianRupee,
      roles: ['Employee'],
      category: 'Self-Service',
    },
    {
      title: 'My Personal Profile',
      path: '/my-profile',
      icon: UserCircle,
      roles: ['Admin', 'Manager', 'Employee'],
      category: 'Account',
    },
  ];

  // Filter items by role and text query
  const filteredItems = allItems.filter((item) => {
    const matchesRole = item.roles.includes(role);
    const matchesQuery = item.title.toLowerCase().includes(query.toLowerCase()) || 
                         item.category.toLowerCase().includes(query.toLowerCase());
    return matchesRole && matchesQuery;
  });

  // Handle arrow key selections
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex].path);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleSelect = (path) => {
    navigate(path);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <>
      {/* Keyboard Hint Button in Topbar */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 border bg-muted/30 px-3 py-1.5 rounded-lg text-muted-foreground text-xs hover:bg-muted/50 transition-colors w-48 sm:w-64 max-w-full justify-between"
        aria-label="Open search command palette"
      >
        <span className="flex items-center gap-1.5">
          <Search className="h-3.5 w-3.5" />
          <span>Quick search...</span>
        </span>
        <kbd className="pointer-events-none select-none rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 flex items-center">
          Ctrl K
        </kbd>
      </button>

      {/* Palette Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden" onKeyDown={handleKeyDown}>
          {/* Input Panel */}
          <div className="flex items-center border-b px-4 py-3 bg-muted/10">
            <Search className="h-4 w-4 text-muted-foreground mr-3 shrink-0" />
            <input
              type="text"
              placeholder="Search sections or actions..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground"
            />
          </div>

          {/* List panel */}
          <div className="max-h-[350px] overflow-y-auto p-2">
            {filteredItems.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No matching shortcuts found.
              </div>
            ) : (
              <div className="space-y-1">
                {filteredItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={item.path}
                      onClick={() => handleSelect(item.path)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm transition-colors text-left ${
                        isSelected
                          ? 'bg-primary text-white'
                          : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`h-4 w-4 ${isSelected ? 'text-white' : 'text-muted-foreground'}`} />
                        <span>{item.title}</span>
                      </div>
                      <span className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-muted-foreground/10 text-muted-foreground'
                      }`}>
                        {item.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          
          {/* Legend Footer */}
          <div className="border-t p-2.5 bg-muted/30 flex items-center justify-between text-[10px] text-muted-foreground px-4">
            <div className="flex gap-4">
              <span><kbd className="border bg-background px-1 rounded">↑↓</kbd> to navigate</span>
              <span><kbd className="border bg-background px-1 rounded">Enter</kbd> to select</span>
            </div>
            <span>Press <kbd className="border bg-background px-1 rounded">ESC</kbd> to exit</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CommandPalette;
