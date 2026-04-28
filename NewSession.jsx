import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

/* Sub-components */
import { ValidationBanner } from "./new-session/components/ValidationBanner";
import { NewSessionSkeleton } from "./new-session/components/NewSessionSkeleton";
import { StepBar } from "./new-session/components/StepBar";
import { SessionProgrammingForm } from "./new-session/components/SessionProgrammingForm";
import { ParticipantSelection } from "./new-session/components/ParticipantSelection";

/* Hooks */
import { useNewSession } from "./new-session/hooks/useNewSession";

function NewSession() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedModuleId = searchParams.get("moduleId");
  const preselectedAteId    = searchParams.get("ateId");

  const {
    modules,
    qualifiedTeachers,
    loading,
    submitting,
    errors,
    selectedModule, setSelectedModule,
    sessionOrder, setSessionOrder,
    maxOrder,
    selectedTeacher, setSelectedTeacher,
    date, setDate,
    duration, setDuration,
    eligibleAtes,
    selectedAtes,
    loadingEligible,
    search, setSearch,
    filteredAtes,
    allSelected,
    toggleAte,
    toggleAll,
    currentStep,
    handleSubmit
  } = useNewSession(preselectedModuleId, preselectedAteId);

  if (loading) return <NewSessionSkeleton />;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center text-[10px] font-black text-text-muted hover:text-accent transition-colors gap-1.5 p-1 -ml-1 border border-transparent hover:border-border rounded-lg"
        >
          <ChevronLeft size={13} /> CANCEL & RETURN
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-4xl font-black tracking-tight text-accent leading-none">
              Program Session
            </h1>
            <p className="text-text-secondary text-sm italic">
              Define the module, schedule, and expected participants.
            </p>
          </div>
          <StepBar current={currentStep} />
        </div>
      </header>

      <ValidationBanner errors={errors} />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <SessionProgrammingForm 
          modules={modules}
          selectedModule={selectedModule}
          setSelectedModule={setSelectedModule}
          sessionOrder={sessionOrder}
          setSessionOrder={setSessionOrder}
          maxOrder={maxOrder}
          qualifiedTeachers={qualifiedTeachers}
          selectedTeacher={selectedTeacher}
          setSelectedTeacher={setSelectedTeacher}
          date={date}
          setDate={setDate}
          duration={duration}
          setDuration={setDuration}
          submitting={submitting}
          selectedAtesCount={selectedAtes.length}
          handleSubmit={handleSubmit}
        />

        <ParticipantSelection 
          eligibleAtes={eligibleAtes}
          selectedAtes={selectedAtes}
          toggleAte={toggleAte}
          toggleAll={toggleAll}
          allSelected={allSelected}
          search={search}
          setSearch={setSearch}
          filteredAtes={filteredAtes}
          loadingEligible={loadingEligible}
        />
      </form>
    </div>
  );
}

export default NewSession;