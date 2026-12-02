import { sql, type Kysely } from 'kysely';

// A Ticket Offer may have no link, such as the door price (#54). A linked offer keeps its identity (Concert, link);
// a Concert has at most one linkless offer per availability, so one door price and one linkless presale price.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE ticket_offer ALTER COLUMN url DROP NOT NULL, DROP CONSTRAINT ticket_offer_concert_id_url_key;
    CREATE UNIQUE INDEX ticket_offer_linked ON ticket_offer (concert_id, url) WHERE url IS NOT NULL;
    CREATE UNIQUE INDEX ticket_offer_linkless ON ticket_offer (concert_id, availability) NULLS NOT DISTINCT WHERE url IS NULL;
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    DROP INDEX ticket_offer_linked, ticket_offer_linkless;
    DELETE FROM ticket_offer WHERE url IS NULL;
    ALTER TABLE ticket_offer ALTER COLUMN url SET NOT NULL, ADD UNIQUE (concert_id, url);
  `.execute(db);
}
