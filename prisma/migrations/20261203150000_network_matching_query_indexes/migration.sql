-- Add indexes supporting event participant matching, recommendation retrieval,
-- mutual-match profile lookups and active connection lists.
CREATE INDEX IF NOT EXISTS "EventParticipation_eventId_status_intentionsCompletedAt_idx"
ON "EventParticipation" ("eventId", "status", "intentionsCompletedAt");

CREATE INDEX IF NOT EXISTS "Recommendation_matchingRunId_sourceParticipationId_rank_idx"
ON "Recommendation" ("matchingRunId", "sourceParticipationId", "rank");

CREATE INDEX IF NOT EXISTS "MutualMatch_eventId_participantLow_idx"
ON "MutualMatch" ("eventId", "participantLow");

CREATE INDEX IF NOT EXISTS "MutualMatch_eventId_participantHigh_idx"
ON "MutualMatch" ("eventId", "participantHigh");

CREATE INDEX IF NOT EXISTS "Connection_userLowId_status_connectedAt_idx"
ON "Connection" ("userLowId", "status", "connectedAt");

CREATE INDEX IF NOT EXISTS "Connection_userHighId_status_connectedAt_idx"
ON "Connection" ("userHighId", "status", "connectedAt");
