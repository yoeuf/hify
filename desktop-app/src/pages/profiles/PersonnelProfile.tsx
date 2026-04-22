import React from "react";
import { useParams } from "react-router-dom";

const PersonnelProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="page">
      <h1>Personnel Profile (ID: {id})</h1>
      <p>Details for the personnel member.</p>
    </div>
  );
};

export default PersonnelProfile;
