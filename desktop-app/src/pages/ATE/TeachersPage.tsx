import React from "react";
import ModelPage from "../../components/ModelPage";
import { api } from "../../lib/api";
import type { Teacher } from "@hify/shared";

const TeachersPage: React.FC = () => {
  return (
    <ModelPage<Teacher> 
      title="ATE Teachers" resource="teachers" apiMethods={api.teachers}
      columns={[{ header: "ID", accessor: "id" }, { header: "Name", accessor: "name" }, { header: "External", accessor: (t) => t.is_external ? "Yes" : "No" }]}
      fields={[
        { name: "name", label: "Name", type: "text" },
        { name: "email", label: "Email", type: "text" },
        { name: "phone", label: "Phone", type: "text" },
        { name: "is_external", label: "External", type: "boolean" },
        { name: "employee_id", label: "Employee ID", type: "number" },
        { name: "is_active", label: "Active", type: "boolean" },
      ]}
    />
  );
};

export default TeachersPage;
