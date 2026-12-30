CREATE INDEX "Business_ownerId_idx" ON "Business"("ownerId");
CREATE INDEX "Contact_businessId_idx" ON "Contact"("businessId");
CREATE INDEX "Task_assigneeId_dueAt_idx" ON "Task"("assigneeId", "dueAt");
CREATE INDEX "Task_businessId_idx" ON "Task"("businessId");
CREATE INDEX "Application_grantId_idx" ON "Application"("grantId");
CREATE INDEX "ServiceRequest_businessId_idx" ON "ServiceRequest"("businessId");
