import React from "react";
import ModelPage from "../components/ModelPage";
import { api } from "../lib/api";
import type { Employee } from "@hify/shared";

import { Link } from "react-router-dom";

const PersonnelPage: React.FC = () => {
  return (
    <ModelPage<Employee> 
      title="Personnel" resource="employees" apiMethods={api.employees}
      columns={[
        { header: "ID", accessor: "id" }, { header: "Name", accessor: "name" },
        { header: "Grade", accessor: "grade" }, { header: "Active", accessor: (e) => e.is_active ? "Yes" : "No" },
        { header: "Profile", accessor: (e) => (
          <Link to={`/personnel/${e.id}`} className="btn-secondary" style={{ textDecoration: 'none' }}>👁️ View</Link>
        )}
      ]}
      fields={[
        { name: "name", label: "Name", type: "text" },
        { name: "speciality", label: "Speciality", type: "text" },
        { name: "grade", label: "Grade", type: "select", options: [
          { label: "Cadre", value: "cadre" }, { label: "Maitrise", value: "maitrise" }, { label: "Execution", value: "execution" }
        ]},
        { name: "department_id", label: "Department ID", type: "number" },
        { name: "budget_profile_id", label: "Budget Profile ID", type: "number" },
        { name: "ate_status", label: "ATE Status", type: "select", options: [
          { label: "None", value: "none" }, { label: "Active", value: "active" }, { label: "Inactive", value: "inactive" }
        ]},
        { name: "is_active", label: "Active", type: "boolean" },
        { name: "start_date", label: "Start Date", type: "date" },
      ]}
    />
  );
};

export default PersonnelPage;
