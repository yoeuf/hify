import { Wallet, GraduationCap, Users } from "lucide-react";
import OverviewHero from "../components/OverviewHero";
import SubPageGrid from "../components/SubPageGrid";

export default function ATE() {
  return (
    <div style={{ maxWidth: 1080 }}>
      <OverviewHero
        eyebrow="ATE · Overview"
        title="ATE Dashboard"
        subtitle="High-level health of ATE — activity, headcount, and budget at a glance."
      />
      <SubPageGrid
        items={[
          {
            label: "Budget",
            path: "/ate/budget",
            icon: Wallet,
            description: "Allocations and spend tied to ATE activities.",
          },
          {
            label: "Teachers",
            path: "/ate/teachers",
            icon: GraduationCap,
            description: "Trainers and instructors registered for ATE.",
          },
          {
            label: "Employees",
            path: "/ate/employees",
            icon: Users,
            description: "Staff and learners attached to ATE programs.",
          },
        ]}
      />
    </div>
  );
}
