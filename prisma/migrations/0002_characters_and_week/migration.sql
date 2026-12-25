-- Four companions replace the six earlier ones, people can choose a site style,
-- and each finished week can lead to a small plan for the next one.

ALTER TABLE "UserPreference" ALTER COLUMN "characterId" SET DEFAULT 'spongebob';
ALTER TABLE "UserPreference" ADD COLUMN "look" TEXT NOT NULL DEFAULT 'premium';

-- The seed fills in the texts, so the old ones are cleared first.
DELETE FROM "CharacterPersonality";
ALTER TABLE "CharacterPersonality"
  ADD COLUMN "short" TEXT NOT NULL,
  ADD COLUMN "how" JSONB NOT NULL,
  ADD COLUMN "voiceAbout" TEXT NOT NULL,
  ADD COLUMN "sample" TEXT NOT NULL,
  ADD COLUMN "style" JSONB NOT NULL;

INSERT INTO "Character" ("id", "position", "voice", "promptStyle") VALUES
  ('spongebob', 1, '{"pitch":1,"rate":1,"pick":0}', ''), ('conan', 2, '{"pitch":1,"rate":1,"pick":1}', ''),
  ('ben', 3, '{"pitch":1,"rate":1,"pick":2}', ''), ('kim', 4, '{"pitch":1,"rate":1,"pick":3}', '')
ON CONFLICT ("id") DO NOTHING;

-- Earlier conversations and preferences move to the companion with the closest style.
-- Row level security also binds the table owner, so it is lifted for this step only.
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['UserPreference','WellnessSession','Message'] LOOP
    EXECUTE format('ALTER TABLE %I NO FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('UPDATE %I SET "characterId" = CASE "characterId" WHEN ''sunny'' THEN ''spongebob'' WHEN ''sherlock'' THEN ''conan'' WHEN ''max'' THEN ''ben'' ELSE ''kim'' END WHERE "characterId" IN (''sunny'',''guardian'',''sherlock'',''luna'',''max'',''milo'')', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
DELETE FROM "Character" WHERE "id" IN ('sunny','guardian','sherlock','luna','max','milo');

CREATE TABLE "WeekPlan" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "week" INTEGER NOT NULL,
    "bodyEnc" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WeekPlan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WeekPlan_userId_week_key" ON "WeekPlan"("userId", "week");
ALTER TABLE "WeekPlan" ADD CONSTRAINT "WeekPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

GRANT SELECT, INSERT, UPDATE, DELETE ON "WeekPlan" TO mindease_app;
ALTER TABLE "WeekPlan" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WeekPlan" FORCE ROW LEVEL SECURITY;
CREATE POLICY own_rows ON "WeekPlan" TO mindease_app
  USING ("userId" = nullif(current_setting('app.user_id', true), '')::uuid)
  WITH CHECK ("userId" = nullif(current_setting('app.user_id', true), '')::uuid);
