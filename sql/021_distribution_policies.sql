-- Contribution periods can close without any financial period or funding.
CREATE TABLE openpayables.distribution_policy_revisions (
  project_id text NOT NULL REFERENCES openpayables.projects(id),
  revision integer NOT NULL CHECK (revision >= 0),
  mode text NOT NULL,
  historical_bps integer,
  recent_periods integer,
  changed_by text NOT NULL CHECK (length(btrim(changed_by)) BETWEEN 1 AND 1000),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
  changed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(project_id,revision),
  CHECK ((mode='lifetime' AND historical_bps IS NULL AND recent_periods IS NULL)
      OR (mode='split' AND historical_bps IS NOT NULL AND historical_bps BETWEEN 0 AND 10000
          AND recent_periods IS NOT NULL AND recent_periods > 0))
);
CREATE TABLE openpayables.contribution_periods (
  project_id text NOT NULL,
  period integer NOT NULL CHECK (period > 0),
  policy_revision integer NOT NULL,
  label text NOT NULL CHECK (length(btrim(label)) BETWEEN 1 AND 200),
  revenue_status text NOT NULL CHECK (revenue_status IN ('no_revenue','revenue')),
  closed_by text NOT NULL CHECK (length(btrim(closed_by)) BETWEEN 1 AND 1000),
  closed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(project_id,period),
  UNIQUE(project_id,label),
  FOREIGN KEY(project_id,policy_revision)
    REFERENCES openpayables.distribution_policy_revisions(project_id,revision)
);
-- Composite reference prevents mixing projects, including on direct inserts.
ALTER TABLE openpayables.credit_events ADD UNIQUE (project_id,id);
CREATE TABLE openpayables.contribution_period_events (
  project_id text NOT NULL,
  period integer NOT NULL,
  event_id uuid PRIMARY KEY,
  FOREIGN KEY(project_id,event_id) REFERENCES openpayables.credit_events(project_id,id),
  FOREIGN KEY(project_id,period) REFERENCES openpayables.contribution_periods(project_id,period)
);
CREATE INDEX period_event_members ON openpayables.contribution_period_events(project_id,period);

CREATE TRIGGER immutable_distribution_revision BEFORE UPDATE OR DELETE ON openpayables.distribution_policy_revisions
FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
CREATE TRIGGER immutable_contribution_period BEFORE UPDATE OR DELETE ON openpayables.contribution_periods
FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();
CREATE TRIGGER immutable_period_membership BEFORE UPDATE OR DELETE ON openpayables.contribution_period_events
FOR EACH ROW EXECUTE FUNCTION openpayables.prevent_historical_mutation();

CREATE FUNCTION openpayables.init_distribution_policy() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  INSERT INTO openpayables.distribution_policy_revisions(project_id,revision,mode,changed_by,reason)
  VALUES(NEW.id,0,'lifetime','system','Initial lifetime policy');
  RETURN NEW;
END $$;
CREATE TRIGGER init_distribution_policy AFTER INSERT ON openpayables.projects
FOR EACH ROW EXECUTE FUNCTION openpayables.init_distribution_policy();
INSERT INTO openpayables.distribution_policy_revisions(project_id,revision,mode,changed_by,reason)
SELECT id,0,'lifetime','system','Initial lifetime policy' FROM openpayables.projects;

-- The trusted host authenticates the lead. Serialize changes and closes on the same project.
CREATE FUNCTION openpayables.change_distribution_policy(
  p text, actor text, expected integer, kind text, bps integer, lookback integer, explanation text
) RETURNS openpayables.distribution_policy_revisions
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE prior openpayables.distribution_policy_revisions; result openpayables.distribution_policy_revisions;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN RAISE EXCEPTION 'READ COMMITTED required'; END IF;
  PERFORM 1 FROM openpayables.projects WHERE id=p FOR UPDATE;
  SELECT * INTO STRICT prior FROM openpayables.distribution_policy_revisions
    WHERE project_id=p ORDER BY revision DESC LIMIT 1;
  IF expected IS DISTINCT FROM prior.revision THEN RAISE EXCEPTION 'Stale distribution policy'; END IF;
  IF (kind,bps,lookback) IS NOT DISTINCT FROM (prior.mode,prior.historical_bps,prior.recent_periods)
    THEN RAISE EXCEPTION 'Unchanged distribution policy'; END IF;
  INSERT INTO openpayables.distribution_policy_revisions(project_id,revision,mode,historical_bps,recent_periods,changed_by,reason)
    VALUES(p,expected+1,kind,bps,lookback,actor,explanation) RETURNING * INTO result;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION openpayables.change_distribution_policy(text,text,integer,text,integer,integer,text) FROM PUBLIC;

CREATE FUNCTION openpayables.close_contribution_period(
  p text, actor text, expected integer, ordinal integer, caption text, revenue text, expected_events bigint
) RETURNS openpayables.contribution_periods
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result openpayables.contribution_periods; n bigint;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN RAISE EXCEPTION 'READ COMMITTED required'; END IF;
  PERFORM 1 FROM openpayables.projects WHERE id=p FOR UPDATE;
  IF expected IS DISTINCT FROM (SELECT max(revision) FROM openpayables.distribution_policy_revisions WHERE project_id=p)
    THEN RAISE EXCEPTION 'Stale distribution policy'; END IF;
  IF ordinal IS DISTINCT FROM (SELECT coalesce(max(period),0)+1 FROM openpayables.contribution_periods WHERE project_id=p)
    THEN RAISE EXCEPTION 'Stale contribution period'; END IF;
  -- Both writes share one statement snapshot. Later commits belong to the next close.
  WITH closed AS (
    INSERT INTO openpayables.contribution_periods(project_id,period,policy_revision,label,revenue_status,closed_by)
    VALUES(p,ordinal,expected,caption,revenue,actor) RETURNING *
  )
  INSERT INTO openpayables.contribution_period_events(project_id,period,event_id)
    SELECT c.project_id,c.period,e.id FROM closed c JOIN openpayables.credit_events e ON e.project_id=c.project_id
    WHERE NOT EXISTS (SELECT FROM openpayables.contribution_period_events m WHERE m.event_id=e.id);
  GET DIAGNOSTICS n = ROW_COUNT;
  IF expected_events IS DISTINCT FROM n THEN RAISE EXCEPTION 'Pending credit count changed'; END IF;
  SELECT * INTO STRICT result FROM openpayables.contribution_periods WHERE project_id=p AND period=ordinal;
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION openpayables.close_contribution_period(text,text,integer,integer,text,text,bigint) FROM PUBLIC;
