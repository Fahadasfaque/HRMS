import React from 'react';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from './ui/table';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { Button } from './ui/button';

export const DataTable = ({
  headers,
  data = [],
  renderRow,
  isLoading = false,
  pagination = null, // { currentPage, totalPages, onPageChange, totalItems }
  emptyMessage = 'No records found',
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-md border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              {headers.map((header, idx) => (
                <TableHead key={idx} className={header.className || ''}>
                  {header.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              // Loading Skeleton State
              Array.from({ length: 5 }).map((_, rIdx) => (
                <TableRow key={rIdx} className="hover:bg-transparent">
                  {headers.map((_, cIdx) => (
                    <TableCell key={cIdx}>
                      <div className="h-5 bg-muted animate-pulse rounded w-3/4" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : data.length === 0 ? (
              // Empty State
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={headers.length} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="p-3 bg-muted rounded-full text-muted-foreground/60">
                      <Inbox className="h-8 w-8" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">{emptyMessage}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              // Data Rows
              data.map((item, idx) => renderRow(item, idx))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between px-2 py-1">
          <div className="text-xs text-muted-foreground">
            {pagination.totalItems && (
              <span>
                Total <strong>{pagination.totalItems}</strong> records
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <span className="text-xs text-muted-foreground">
              Page <strong>{pagination.currentPage}</strong> of <strong>{pagination.totalPages}</strong>
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                disabled={pagination.currentPage <= 1}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                disabled={pagination.currentPage >= pagination.totalPages}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
