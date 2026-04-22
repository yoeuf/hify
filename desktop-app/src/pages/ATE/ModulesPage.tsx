import React from "react";
import ModelPage from "../../components/ModelPage";
import { api } from "../../lib/api";
import type { RecurringProgram } from "@hify/shared";

import { Link } from "react-router-dom";

const ModulesPage: React.FC = () => {
  return (
    <ModelPage<RecurringProgram> 
      title="ATE Modules" resource="recurring-programs" apiMethods={api.recurringPrograms}
      columns={[
        { header: "ID", accessor: "id" }, 
        { header: "Name", accessor: "name" }, 
        { header: "Target Group", accessor: "target_group" },
        { header: "Profile", accessor: (m) => (
          <Link to={`/ate/modules/${m.id}`} className="btn-secondary" style={{ textDecoration: 'none' }}>👁️ View</Link>
        )}
      ]}
      fields={[
        { name: "name", label: "Name", type: "text" },
        { name: "target_group", label: "Target Group", type: "text" },
        { name: "hours", label: "Hours", type: "number" },
        { name: "recurrence_months", label: "Recurrence (Months)", type: "number" },
      ]}
    />
  );
};

export default ModulesPage;
