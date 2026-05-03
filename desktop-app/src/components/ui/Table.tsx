import React from 'react';

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export const Table: React.FC<TableProps> = ({ children, className = '' }) => (
  <div className={`w-full ${className}`}>
    <table className="w-full border-separate border-spacing-y-2">
      {children}
    </table>
  </div>
);

export const TableHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <thead className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-widest">
    {children}
  </thead>
);

export const TableBody: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <tbody>{children}</tbody>
);

export const TableRow: React.FC<{ children: React.ReactNode; onClick?: () => void }> = ({ children, onClick }) => (
  <tr 
    onClick={onClick}
    className="group transition-all duration-300 hover:scale-[1.01] cursor-pointer"
  >
    {children}
  </tr>
);

export const TableHead: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <th className={`text-left px-6 py-3 font-bold ${className}`}>
    {children}
  </th>
);

export const TableCell: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <td className={`
    bg-[var(--bg-card)] py-3 px-6 border-y border-[var(--border)]
    first:border-l first:rounded-l-[var(--radius-main)] 
    last:border-r last:rounded-r-[var(--radius-main)]
    shadow-sm group-hover:shadow-md transition-shadow duration-300
    ${className}
  `}>
    {children}
  </td>
);
