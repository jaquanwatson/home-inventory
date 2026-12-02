-- Full-text search over items (name, brand, model, serial number, notes).
-- External-content FTS5 table: the text lives in `items`; triggers keep the index in sync.
-- Not modelled in schema.ts because drizzle-kit can't manage virtual tables; see src/server/db/fts.ts.
CREATE VIRTUAL TABLE `items_fts` USING fts5(
  name, brand, model, serial_number, notes,
  content='items', content_rowid='id',
  tokenize='unicode61 remove_diacritics 2',
  prefix='2 3'
);
--> statement-breakpoint
CREATE TRIGGER `items_fts_ai` AFTER INSERT ON `items` BEGIN
  INSERT INTO items_fts(rowid, name, brand, model, serial_number, notes)
  VALUES (new.id, new.name, new.brand, new.model, new.serial_number, new.notes);
END;
--> statement-breakpoint
CREATE TRIGGER `items_fts_ad` AFTER DELETE ON `items` BEGIN
  INSERT INTO items_fts(items_fts, rowid, name, brand, model, serial_number, notes)
  VALUES ('delete', old.id, old.name, old.brand, old.model, old.serial_number, old.notes);
END;
--> statement-breakpoint
CREATE TRIGGER `items_fts_au` AFTER UPDATE OF name, brand, model, serial_number, notes ON `items` BEGIN
  INSERT INTO items_fts(items_fts, rowid, name, brand, model, serial_number, notes)
  VALUES ('delete', old.id, old.name, old.brand, old.model, old.serial_number, old.notes);
  INSERT INTO items_fts(rowid, name, brand, model, serial_number, notes)
  VALUES (new.id, new.name, new.brand, new.model, new.serial_number, new.notes);
END;
--> statement-breakpoint
-- Index any items that existed before this migration.
INSERT INTO items_fts(items_fts) VALUES ('rebuild');
