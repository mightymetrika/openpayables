-- Historical approvals keep their original snapshots. Never infer old policy inputs.
ALTER TABLE openpayables.distribution_periods ADD COLUMN approval_basis jsonb;

CREATE FUNCTION openpayables.guard_test_approval() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE basis jsonb;
BEGIN
  IF TG_OP <> 'INSERT' AND OLD.status='approved' THEN
    RAISE EXCEPTION 'Approved distribution is immutable';
  END IF;
  IF TG_OP='DELETE' THEN RETURN OLD; END IF;
  basis := NEW.approval_basis;
  IF NEW.status='draft' THEN
    IF basis IS NOT NULL THEN RAISE EXCEPTION 'Draft cannot contain an approval basis'; END IF;
    RETURN NEW;
  END IF;
  IF TG_OP='INSERT' OR NEW.approved_at IS NULL OR nullif(btrim(NEW.approved_by),'') IS NULL
    OR basis->>'periodId' IS DISTINCT FROM NEW.id::text
    OR basis->>'projectId' IS DISTINCT FROM NEW.project_id
    OR basis->>'draftLabel' IS DISTINCT FROM NEW.label
    OR basis->>'poolCents' IS DISTINCT FROM NEW.amount_cents::text
    OR jsonb_typeof(basis->'allocations') IS DISTINCT FROM 'array'
    OR jsonb_typeof(basis->'events') IS DISTINCT FROM 'array'
    OR basis->>'fingerprint' IS NULL THEN
    RAISE EXCEPTION 'Missing or mismatched distribution approval basis';
  END IF;
  -- Compare the frozen per-person amounts to both existing accounting tables.
  IF (SELECT sum(amount_cents) FROM openpayables.distribution_snapshot WHERE period_id=NEW.id)
       IS DISTINCT FROM NEW.amount_cents
    OR EXISTS (
      WITH a AS (SELECT * FROM jsonb_to_recordset(basis->'allocations')
        AS x("contributorId" text,points bigint,"amountCents" bigint)),
      s AS (SELECT * FROM openpayables.distribution_snapshot WHERE period_id=NEW.id),
      o AS (SELECT * FROM openpayables.distribution_obligations WHERE period_id=NEW.id)
      SELECT FROM s FULL JOIN a ON a."contributorId"=s.contributor_id
      FULL JOIN o ON s.contributor_id=o.contributor_id AND s.amount_cents>0
      WHERE s.contributor_id IS NULL OR a."contributorId" IS NULL
        OR (s.points,s.amount_cents) IS DISTINCT FROM (a.points,a."amountCents")
        OR (s.amount_cents>0 AND (o.project_id,o.points,o.amount_cents,o.status)
            IS DISTINCT FROM (NEW.project_id,s.points,s.amount_cents,'held'::text))
    ) OR jsonb_array_length(basis->'allocations') <>
         (SELECT count(*) FROM openpayables.distribution_snapshot WHERE period_id=NEW.id) THEN
    RAISE EXCEPTION 'Distribution snapshot and obligations do not reconcile';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_test_approval BEFORE INSERT OR UPDATE OR DELETE ON openpayables.distribution_periods
  FOR EACH ROW EXECUTE FUNCTION openpayables.guard_test_approval();

-- Existing immutable row guards disallow edits. Seal membership too.
CREATE FUNCTION openpayables.require_distribution_draft() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  PERFORM 1 FROM openpayables.distribution_periods WHERE id=NEW.period_id AND status='draft' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Approved distribution membership is immutable'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER snapshot_draft_only BEFORE INSERT ON openpayables.distribution_snapshot
  FOR EACH ROW EXECUTE FUNCTION openpayables.require_distribution_draft();
CREATE TRIGGER obligation_draft_only BEFORE INSERT ON openpayables.distribution_obligations
  FOR EACH ROW EXECUTE FUNCTION openpayables.require_distribution_draft();
