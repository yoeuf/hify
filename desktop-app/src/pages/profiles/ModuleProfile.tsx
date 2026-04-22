import React from "react";
import { useParams } from "react-router-dom";

const ModuleProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="page">
      <h1>ATE Module Profile (ID: {id})</h1>
      <p>Details for the ATE module.</p>
    </div>
  );
};

export default ModuleProfile;
