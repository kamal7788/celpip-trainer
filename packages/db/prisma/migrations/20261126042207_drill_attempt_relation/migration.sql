-- AddForeignKey
ALTER TABLE "Drill" ADD CONSTRAINT "Drill_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "Attempt"("id") ON DELETE SET NULL ON UPDATE CASCADE;
