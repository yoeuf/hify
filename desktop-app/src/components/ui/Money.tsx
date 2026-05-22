import React from "react";

export const Money: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span className={`money${className ? ` ${className}` : ""}`}>{children}</span>
);
