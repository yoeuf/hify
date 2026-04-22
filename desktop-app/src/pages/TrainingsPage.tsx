import React from "react";
import ModelPage from "../components/ModelPage";
import { api } from "../lib/api";
import type { Training } from "@hify/shared";

import { Link } from "react-router-dom";

const TrainingsPage: React.FC = () => {
  return (
    <ModelPage<Training> 
      title="Formations" resource="trainings" apiMethods={api.trainings}
      columns={[
        { header: "ID", accessor: "id" }, 
        { header: "Title", accessor: "title" }, 
        { header: "Location", accessor: "location" },
        { header: "Profile", accessor: (t) => (
          <Link to={`/trainings/${t.id}`} className="btn-secondary" style={{ textDecoration: 'none' }}>👁️ View</Link>
        )}
      ]}
      fields={[
        { name: "title", label: "Title", type: "text" },
        { name: "location", label: "Location", type: "text" },
        { name: "category", label: "Category", type: "select", options: [
          { label: "Common", value: "common" }, { label: "Specific", value: "specific" }
        ]},
        { name: "is_internal", label: "Internal", type: "boolean" },
      ]}
    />
  );
};

export default TrainingsPage;
