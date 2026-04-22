import React from "react";
import ModelPage from "../components/ModelPage";
import { api } from "../lib/api";
import type { Department } from "@hify/shared";

import { Link } from "react-router-dom";

const DepartmentsPage: React.FC = () => {
  return (
    <ModelPage<Department> 
      title="Sub-Departments" resource="departments" apiMethods={api.departments}
      columns={[
        { header: "ID", accessor: "id" }, 
        { header: "Name", accessor: "name" },
        { header: "Profile", accessor: (d) => (
          <Link to={`/departments/${d.id}`} className="btn-secondary" style={{ textDecoration: 'none' }}>👁️ View</Link>
        )}
      ]}
      fields={[{ name: "name", label: "Name", type: "text" }]}
    />
  );
};

export default DepartmentsPage;
