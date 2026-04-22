import React from "react";
import { useParams } from "react-router-dom";

const TrainingProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return (
    <div className="page">
      <h1>Formation Profile (ID: {id})</h1>
      <p>Details for the formation.</p>
    </div>
  );
};

export default TrainingProfile;
