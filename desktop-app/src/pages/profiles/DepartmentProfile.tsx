import React from "react";
import { useParams } from "react-router-dom";

const DepartmentProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="page">
      <h1>Sub-Department Profile (ID: {id})</h1>
      <p>Details for the sub-department.</p>
    </div>
  );
};

export default DepartmentProfile;
