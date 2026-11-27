-- Enforce business rule: SELF_HOSTED tournaments must never have entryFee or prizePool
ALTER TABLE "Tournament"
ADD CONSTRAINT "check_self_hosted_no_money"
CHECK (
  "hostType" != 'SELF_HOSTED' OR ("entryFee" IS NULL AND "prizePool" IS NULL)
);
