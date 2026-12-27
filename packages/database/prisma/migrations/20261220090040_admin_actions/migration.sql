-- CreateEnum
CREATE TYPE "AdminActionType" AS ENUM ('GRANT_ADMIN', 'REVOKE_ADMIN', 'SUSPEND_USER', 'UNSUSPEND_USER', 'RESOLVE_REPORT', 'DELETE_DEED', 'DELETE_COMMENT', 'CREATE_TEAM_ACCOUNT', 'ACT_AS');

-- CreateEnum
CREATE TYPE "AdminTargetType" AS ENUM ('USER', 'DEED', 'COMMENT', 'REPORT');

-- CreateTable
CREATE TABLE "admin_actions" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" "AdminActionType" NOT NULL,
    "target_type" "AdminTargetType",
    "target_id" UUID,
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_actions_created_at_id_idx" ON "admin_actions"("created_at", "id");

-- CreateIndex
CREATE INDEX "admin_actions_actor_id_created_at_idx" ON "admin_actions"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "admin_actions_target_id_created_at_idx" ON "admin_actions"("target_id", "created_at");

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
