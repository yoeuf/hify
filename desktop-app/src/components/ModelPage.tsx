import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import GenericTable from "./GenericTable";
import GenericForm from "./GenericForm";
import type { FieldConfig } from "./GenericForm";

interface ModelPageProps<T> {
  title: string;
  resource: string;
  apiMethods: {
    list: () => Promise<T[]>;
    create: (data: any) => Promise<T>;
    delete?: (id: number) => Promise<void>;
  };
  columns: { header: string; accessor: keyof T | ((item: T) => React.ReactNode) }[];
  fields: FieldConfig[];
}

function ModelPage<T extends { id?: number }>({ title, resource, apiMethods, columns, fields }: ModelPageProps<T>) {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const { data, isLoading, error } = useQuery({ queryKey: [resource], queryFn: apiMethods.list });

  const createMutation = useMutation({
    mutationFn: apiMethods.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [resource] });
      setIsModalOpen(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: apiMethods.delete!,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [resource] }),
  });

  if (isLoading) {
    return (
      <div className="loading-state">
        <div className="loading-spinner"></div>
        <div>Loading {title.toLowerCase()}s...</div>
      </div>
    );
  }

  if (error) {
    console.error("ModelPage Error Detail:", {
      resource,
      title,
      error,
      timestamp: new Date().toISOString()
    });

    return (
      <div className="error-state">
        <div className="error-state-icon">⚠️</div>
        <div className="error-state-message">
          <strong>Error loading {title}s:</strong>
          {
            error instanceof Error 
              ? `${error.name}: ${error.message}${error.stack ? `\n\n${error.stack}` : ''}`
              : typeof error === 'object' 
                ? JSON.stringify(error, null, 2) 
                : String(error)
          }
        </div>
        <button 
          className="btn-primary" 
          onClick={() => queryClient.invalidateQueries({ queryKey: [resource] })}
          style={{ marginTop: "20px" }}
        >
          🔄 Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="model-page">
      <div className="model-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="model-page-title">
            <span className="model-page-title-icon">📁</span>
            {title} Management
          </h1>
          <p className="model-page-subtitle">
            Create, view, and manage {title.toLowerCase()} records
          </p>
        </div>
        <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
          ➕ Add New {title}
        </button>
      </div>

      <div className="model-page-body">
        {isModalOpen && (
          <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
              <GenericForm
                title={`Create New ${title}`}
                fields={fields}
                onSubmit={(data) => createMutation.mutate(data)}
                onCancel={() => setIsModalOpen(false)}
              />
            </div>
          </div>
        )}
        
        <GenericTable
          title={`${title} Records`}
          data={data || []}
          columns={columns}
          onDelete={apiMethods.delete ? (id) => deleteMutation.mutate(id) : undefined}
        />
      </div>
    </div>
  );
}

export default ModelPage;
