import {
  Calendar,
  CalendarDays,
  CalendarRange,
  CalendarClock,
  SlidersHorizontal,
} from "lucide-react";
import OverviewHero from "../../components/layout/OverviewHero";
import SubPageGrid from "../../components/layout/SubPageGrid";

export default function Realisation() {
  return (
    <div style={{ maxWidth: 1080 }}>
      <OverviewHero
        eyebrow="Hify · Execution"
        title="Realisation"
        subtitle="What was actually delivered against what was planned. Pick a time scale."
      />
      <SubPageGrid
        items={[
          {
            label: "Month",
            path: "/realisation/month",
            icon: Calendar,
            description: "Month-by-month delivery against plan.",
          },
          {
            label: "Trimester",
            path: "/realisation/trimester",
            icon: CalendarRange,
            description: "Three-month rollups.",
          },
          {
            label: "Semester",
            path: "/realisation/semester",
            icon: CalendarDays,
            description: "Six-month rollups.",
          },
          {
            label: "Year",
            path: "/realisation/year",
            icon: CalendarClock,
            description: "Annual realisation against the full-year plan.",
          },
          {
            label: "Costume",
            path: "/realisation/costume",
            icon: SlidersHorizontal,
            description: "Pick any custom date range.",
          },
        ]}
      />
    </div>
  );
}
