import { relations, sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { CONDITIONS, PHOTO_KINDS } from "@/lib/items";

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

export const locations = sqliteTable(
  "locations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    // room > closet > bin. Restrict so deleting a room can't silently orphan its containers.
    parentId: integer("parent_id").references((): AnySQLiteColumn => locations.id, {
      onDelete: "restrict",
    }),
    createdAt: createdAt(),
  },
  (t) => [index("locations_parent_id_idx").on(t.parentId)],
);

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});

export const items = sqliteTable(
  "items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    categoryId: integer("category_id").references(() => categories.id, {
      onDelete: "restrict",
    }),
    locationId: integer("location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    brand: text("brand"),
    model: text("model"),
    serialNumber: text("serial_number"),
    color: text("color"),
    size: text("size"),
    condition: text("condition", { enum: CONDITIONS }),
    quantity: integer("quantity").notNull().default(1),
    purchaseDate: text("purchase_date"), // ISO date, YYYY-MM-DD
    purchasePrice: integer("purchase_price"), // cents
    estValue: integer("est_value"), // cents, current replacement value
    notes: text("notes"),
    archivedAt: integer("archived_at", { mode: "timestamp" }), // soft delete
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("items_name_idx").on(t.name),
    index("items_category_id_idx").on(t.categoryId),
    index("items_location_id_idx").on(t.locationId),
  ],
);

export const photos = sqliteTable(
  "photos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: PHOTO_KINDS }).notNull().default("item"),
    filePath: text("file_path").notNull(),
    thumbPath: text("thumb_path").notNull(),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("photos_item_id_idx").on(t.itemId)],
);

export const locationsRelations = relations(locations, ({ one, many }) => ({
  parent: one(locations, {
    fields: [locations.parentId],
    references: [locations.id],
    relationName: "parent",
  }),
  children: many(locations, { relationName: "parent" }),
  items: many(items),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  items: many(items),
}));

export const itemsRelations = relations(items, ({ one, many }) => ({
  category: one(categories, { fields: [items.categoryId], references: [categories.id] }),
  location: one(locations, { fields: [items.locationId], references: [locations.id] }),
  photos: many(photos),
}));

export const photosRelations = relations(photos, ({ one }) => ({
  item: one(items, { fields: [photos.itemId], references: [items.id] }),
}));

export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;
export type Location = typeof locations.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Photo = typeof photos.$inferSelect;
