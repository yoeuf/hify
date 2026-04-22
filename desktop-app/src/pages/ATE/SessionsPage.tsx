import React from "react";
import ModelPage from "../../components/ModelPage";
import { api } from "../../lib/api";
import type { Session } from "@hify/shared";

const SessionsPage: React.FC = () => {
  return (
    <ModelPage<Session> 
      title="ATE Sessions" resource="sessions" apiMethods={api.sessions}
      columns={[{ header: "ID", accessor: "id" }, { header: "Program ID", accessor: "program_id" }, { header: "Date", accessor: "date" }]}
      fields={[
        { name: "program_id", label: "Program ID", type: "number" },
        { name: "teacher_id", label: "Teacher ID", type: "number" },
        { name: "date", label: "Date", type: "date" },
        { name: "duration_minutes", label: "Duration (Min)", type: "number" },
        { name: "status", label: "Status", type: "select", options: [
          { label: "Scheduled", value: "scheduled" }, { label: "Completed", value: "completed" }, { label: "Cancelled", value: "cancelled" }
        ]},
        { name: "session_order", label: "Order", type: "number" },
      ]}
    />
  );
};

export default SessionsPage;
