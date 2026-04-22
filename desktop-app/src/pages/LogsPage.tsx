import React from "react";
import ModelPage from "../components/ModelPage";
import { api } from "../lib/api";
import type { SystemLog } from "@hify/shared";

const LogsPage: React.FC = () => {
  return (
    <ModelPage<SystemLog> 
      title="System Logs" resource="system-logs" apiMethods={api.systemLogs}
      columns={[{ header: "ID", accessor: "id" }, { header: "Action", accessor: "action" }, { header: "Timestamp", accessor: "timestamp" }]}
      fields={[
        { name: "log_type", label: "Log Type", type: "select", options: [
          { label: "Import", value: "import" }, { label: "Audit", value: "audit" }, { label: "Attendance", value: "attendance" }, { label: "Reallocation", value: "reallocation" }
        ]},
        { name: "action", label: "Action", type: "text" },
        { name: "payload", label: "Payload (JSON)", type: "text" },
        { name: "timestamp", label: "Timestamp", type: "date" },
      ]}
    />
  );
};

export default LogsPage;
