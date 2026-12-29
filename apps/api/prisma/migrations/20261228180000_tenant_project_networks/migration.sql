-- Existing projects receive development access only. PUBLIC is explicitly
-- enabled through SocketFi administration after its production review.
ALTER TABLE "projects" ADD COLUMN "tenant_networks" TEXT[] NOT NULL DEFAULT ARRAY['TESTNET']::TEXT[];
ALTER TABLE "projects" ADD CONSTRAINT "projects_tenant_networks_valid"
  CHECK (cardinality("tenant_networks") BETWEEN 1 AND 2
    AND "tenant_networks" <@ ARRAY['TESTNET','PUBLIC']::TEXT[]
    AND (cardinality("tenant_networks") = 1 OR "tenant_networks"[1] <> "tenant_networks"[2]));
