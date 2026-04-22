import React from "react";

interface Column<T> {
  header: string;
  accessor: keyof T | ((item: T) => React.ReactNode);
}

interface GenericTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onDelete?: (id: number) => void;
  title: string;
}

function GenericTable<T extends { id?: number }>({ data, columns, onDelete, title }: GenericTableProps<T>) {
  return (
    <div className="table-card">
      <div className="table-card-header">
        <div className="table-card-title">
          📋 {title}
        </div>
        <span className="table-card-count">{data.length} record{data.length !== 1 ? "s" : ""}</span>
      </div>
      <div className="table-wrapper">
        {data.length === 0 ? (
          <div className="table-empty">
            <div className="table-empty-icon">📭</div>
            <div>No records found. Create one above to get started.</div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx}>{col.header}</th>
                ))}
                {onDelete && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.map((item, rowIdx) => (
                <tr key={item.id ?? rowIdx}>
                  {columns.map((col, colIdx) => (
                    <td key={colIdx}>
                      {typeof col.accessor === "function" ? col.accessor(item) : (item[col.accessor] as React.ReactNode)}
                    </td>
                  ))}
                  {onDelete && item.id && (
                    <td>
                      <button
                        className="btn-danger"
                        onClick={() => onDelete(item.id!)}
                      >
                        🗑 Delete
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default GenericTable;
