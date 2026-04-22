import React, { useState } from "react";

export interface FieldConfig {
  name: string;
  label: string;
  type: "text" | "number" | "boolean" | "select" | "date";
  options?: { label: string; value: string | number }[];
}

interface GenericFormProps {
  fields: FieldConfig[];
  onSubmit: (data: any) => void;
  onCancel?: () => void;
  title: string;
}

const GenericForm: React.FC<GenericFormProps> = ({ fields, onSubmit, onCancel, title }) => {
  const [formData, setFormData] = useState<any>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let val: any = value;
    if (type === "number") val = Number(value);
    if (type === "checkbox") val = (e.target as HTMLInputElement).checked;
    
    setFormData({ ...formData, [name]: val });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({});
  };

  return (
    <div className="form-card">
      <div className="form-card-header">
        <div className="form-card-title">
          <span className="form-card-title-dot"></span>
          {title}
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          {fields.map((field) => (
            <div key={field.name} className={`form-field${field.type === "boolean" ? " checkbox-field" : ""}`}>
              {field.type === "boolean" ? (
                <>
                  <input
                    className="form-checkbox"
                    type="checkbox"
                    id={`field-${field.name}`}
                    name={field.name}
                    onChange={handleChange}
                    checked={formData[field.name] || false}
                  />
                  <label htmlFor={`field-${field.name}`} className="form-label" style={{ textTransform: "none", fontSize: "13px" }}>
                    {field.label}
                  </label>
                </>
              ) : (
                <>
                  <label htmlFor={`field-${field.name}`} className="form-label">{field.label}</label>
                  {field.type === "select" ? (
                    <select
                      className="form-select"
                      id={`field-${field.name}`}
                      name={field.name}
                      onChange={handleChange}
                      value={formData[field.name] || ""}
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="form-input"
                      id={`field-${field.name}`}
                      type={field.type}
                      name={field.name}
                      onChange={handleChange}
                      value={formData[field.name] || ""}
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                  )}
                </>
              )}
            </div>
          ))}
        </div>
        <div className="form-actions">
          {onCancel && (
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="btn-primary">
            <span>＋</span>
            Create
          </button>
        </div>
      </form>
    </div>
  );
};

export default GenericForm;
