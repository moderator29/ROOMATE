-- The money test harness was created as a migration and then dropped by hand,
-- so a replay of the migration history would recreate it. This drops it, so
-- rebuilding from these files lands exactly where the live database is.
--
-- __test_money() exercised every money path in one call, including the ones
-- that must be refused: sending to yourself, a negative amount, more than you
-- hold, a purchase you cannot afford, selling what you do not own, buying
-- while signed out, and buying an item that does not exist. All eight passed.

drop function if exists public.__test_money();
