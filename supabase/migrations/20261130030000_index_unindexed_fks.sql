-- Add a covering btree index for every single-column foreign key in public that has none (advisor: unindexed_foreign_keys).
DO $$
DECLARE r record; n int := 0;
BEGIN
  FOR r IN
    SELECT c.conrelid::regclass AS tbl, c.conrelid AS tid, c.conkey[1] AS col, a.attname, c.conname
    FROM pg_constraint c
    JOIN pg_class cl ON cl.oid = c.conrelid
    JOIN pg_namespace ns ON ns.oid = cl.relnamespace AND ns.nspname = 'public'
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
    WHERE c.contype = 'f' AND array_length(c.conkey,1) = 1 AND cl.relkind = 'r'
      AND NOT EXISTS (SELECT 1 FROM pg_index i WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1])
  LOOP
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %s (%I)', left('ix_fk_' || r.conname, 63), r.tbl, r.attname);
    n := n + 1;
  END LOOP;
  RAISE NOTICE 'created % fk indexes', n;
END $$;
