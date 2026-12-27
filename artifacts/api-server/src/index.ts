import { createApp } from "./app";
import { seedCurriculum } from "./lib/curriculum/seed-curriculum";
import { refreshReferenceCorrections } from "./lib/curriculum/refresh-reference-corrections";
import { logger } from "./lib/logger";
import { seedRealStaff, seedCourses, seedProgressRecords } from "./lib/seed";
import { seedLoneWorkerCourse } from "./lib/seed-lone-worker";
import { seedKloeScenariosCourse } from "./lib/seed-kloe-scenarios";
import { seedInductionCourse } from "./lib/seed-induction";
import { seedEpilepsyCourse } from "./lib/seed-epilepsy";
import { seedDataSecurityCourse } from "./lib/seed-data-security";
import { seedDspManagersCourse } from "./lib/seed-dsp-managers";
import { seedInfectionControlCourse } from "./lib/seed-infection-control";
import { seedSyringeDriverCourse } from "./lib/seed-syringe-driver";
import { refreshBathingWorkbook } from "./lib/bathing-workbook-choices";
import { seedCommunicationDementiaCourses } from "./lib/seed-communication-dementia";
import { seedClinicalMovingCourses } from "./lib/seed-clinical-moving";
import { seedSafeguardingSpecialistCourses } from "./lib/seed-safeguarding-specialist";
import { seedFoodHygieneCourse } from "./lib/seed-food-hygiene";
import { seedNeurodiversityAtWorkCourse, seedNeurodiversityManagerCompanion } from "./lib/seed-neurodiversity-at-work";
import { ensureQuizCatalogueIntegrity } from "./lib/quiz-catalogue-integrity";
import { backfillDefaultPins } from "./lib/backfill-pins";
import { seedLessonContent, refreshMedicationWorkbooks, personalCareBaseOriginalWorkbooks } from "./lib/seed-lesson-content";
import { seedPersonalNutritionCourses, personalCareRichOriginalWorkbooks } from "./lib/seed-personal-nutrition";
import { refreshPersonalCareWorkbooks } from "./lib/personal-care-workbook-choices";
import { refreshPracticeWorkbooks } from "./lib/refresh-practice-workbooks";
import { backfillWorkbookRevisions } from "./lib/workbook-revision";
import { ensureGovernanceSchema, backfillDefaultCourseRenewalMonths } from "./lib/governance-schema";
import { startTrainingExpiryNotificationSchedule } from "./lib/training-expiry-notifications";
import { ensureAppSchema } from "./lib/ensure-schema";
import { recoverOwnerSetupIfUnusedByOwner } from "./lib/owner-setup-recovery";
import { loadSessionSecret } from "./lib/session-secret";
import { restoreUploadedObjects } from "./lib/objectStorage";
import type { Express } from "express";

async function seedAppData(): Promise<void> {
  await seedRealStaff();
  await seedCourses();
  await seedNeurodiversityAtWorkCourse();
  await seedNeurodiversityManagerCompanion();
  await backfillDefaultPins();
  await seedProgressRecords();
  await seedLessonContent();
  await refreshBathingWorkbook();
  await refreshMedicationWorkbooks();
  await seedLoneWorkerCourse();
  await seedKloeScenariosCourse();
  await seedInductionCourse();
  await seedEpilepsyCourse();
  await seedDataSecurityCourse();
  await seedDspManagersCourse();
  await seedInfectionControlCourse();
  await seedSyringeDriverCourse();
  await seedPersonalNutritionCourses();
  await refreshPersonalCareWorkbooks([
    ...personalCareBaseOriginalWorkbooks,
    ...personalCareRichOriginalWorkbooks,
  ]);
  await seedCommunicationDementiaCourses();
  await seedClinicalMovingCourses();
  await seedSafeguardingSpecialistCourses();
  await seedFoodHygieneCourse();
  await refreshPracticeWorkbooks();
  await seedCurriculum();
  await refreshReferenceCorrections();
  await ensureQuizCatalogueIntegrity();
  await backfillDefaultCourseRenewalMonths();
  startTrainingExpiryNotificationSchedule();
}

async function bootstrap(): Promise<Express> {
  await ensureAppSchema();
  await recoverOwnerSetupIfUnusedByOwner();
  const sessionSecret = await loadSessionSecret();
  const app = createApp(sessionSecret);

  await restoreUploadedObjects();
  await ensureGovernanceSchema();
  await backfillWorkbookRevisions();
  await seedAppData();
  return app;
}

const app = await bootstrap();

const rawPort = process.env["PORT"] ?? "8080";
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

export default app;
