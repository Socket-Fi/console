CREATE TABLE "project_tenants" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "project_id" TEXT NOT NULL REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "network" TEXT NOT NULL CHECK ("network" IN ('TESTNET', 'PUBLIC')),
  "client_id" TEXT NOT NULL,
  "tenant_id" TEXT,
  "config" JSONB NOT NULL,
  "state" JSONB,
  "revision" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "project_tenants_project_id_network_key" ON "project_tenants"("project_id", "network");
CREATE TABLE "production_requests" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "project_id" TEXT NOT NULL UNIQUE REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "status" TEXT NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'approved', 'declined')),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL
);
