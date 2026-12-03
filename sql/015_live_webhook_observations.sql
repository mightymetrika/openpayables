-- Additive: only the dedicated LIVE webhook login may append observations, never attempts.
-- Role creation and grants are separate operator provisioning, not migration side effects.
CREATE OR REPLACE FUNCTION openpayables.guard_live_pilot_transfer_insert() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE approval openpayables.live_pilot_approvals%ROWTYPE;
BEGIN
  SELECT * INTO STRICT approval FROM openpayables.live_pilot_approvals WHERE id=NEW.approval_id;
  IF approval.mode = 'live' THEN
    IF current_database() <> 'openpayables_live' OR (session_user <> 'openpayables_live_operator' AND
        (TG_TABLE_NAME <> 'live_pilot_transfer_observations' OR session_user <> 'openpayables_live_webhook')) OR
       current_user <> session_user OR
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname=session_user AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls)) THEN
      RAISE EXCEPTION 'Dedicated LIVE operator database required';
    END IF;
  ELSIF current_database() <> 'openpayables_test' THEN
    RAISE EXCEPTION 'Dedicated synthetic TEST database required';
  END IF;
  IF TG_TABLE_NAME = 'live_pilot_attempts' THEN
    IF NEW.attempted_by <> session_user THEN RAISE EXCEPTION 'Attempt identity mismatch'; END IF;
  ELSE
    IF NEW.observed_by <> session_user OR NEW.amount_reversed_cents > approval.amount_cents THEN
      RAISE EXCEPTION 'Invalid transfer observation';
    END IF;
    -- Serialize concurrent observations. Never silently accept a different transfer ID.
    PERFORM pg_advisory_xact_lock(94003, hashtext(NEW.approval_id::text));
    IF EXISTS (SELECT 1 FROM openpayables.live_pilot_transfer_observations
      WHERE approval_id=NEW.approval_id AND transfer_id<>NEW.transfer_id) THEN
      RAISE EXCEPTION 'Conflicting transfer IDs: manual incident review required';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE OR REPLACE FUNCTION openpayables.guard_live_pilot_payout_insert() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE approval openpayables.live_pilot_approvals%ROWTYPE;
BEGIN
  SELECT * INTO STRICT approval FROM openpayables.live_pilot_approvals WHERE id=NEW.approval_id;
  IF approval.mode = 'live' THEN
    IF current_database() <> 'openpayables_live' OR session_user NOT IN ('openpayables_live_operator', 'openpayables_live_webhook') OR
       current_user <> session_user OR
       EXISTS (SELECT 1 FROM pg_roles WHERE rolname=session_user AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls)) THEN
      RAISE EXCEPTION 'Dedicated LIVE operator database required';
    END IF;
  ELSIF current_database() <> 'openpayables_test' THEN RAISE EXCEPTION 'Dedicated synthetic TEST database required';
  END IF;
  IF NEW.observed_by <> session_user OR NEW.net_cents > approval.amount_cents THEN RAISE EXCEPTION 'Invalid payout observation'; END IF;
  PERFORM pg_advisory_xact_lock(94004, hashtext(NEW.approval_id::text));
  IF NOT EXISTS (SELECT 1 FROM openpayables.live_pilot_transfer_observations WHERE approval_id=NEW.approval_id AND transfer_id=NEW.transfer_id) THEN
    RAISE EXCEPTION 'Verified transfer observation required';
  END IF;
  IF EXISTS (SELECT 1 FROM openpayables.live_pilot_payout_observations WHERE approval_id=NEW.approval_id AND
    (transfer_id,payout_id,destination_payment_id,balance_transaction_id,net_cents,payout_cents) IS DISTINCT FROM
    (NEW.transfer_id,NEW.payout_id,NEW.destination_payment_id,NEW.balance_transaction_id,NEW.net_cents,NEW.payout_cents)) THEN
    RAISE EXCEPTION 'Conflicting payout trace: manual incident review required';
  END IF;
  RETURN NEW;
END; $$;
