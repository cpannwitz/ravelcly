import { sql, type Kysely } from 'kysely';

// The LLM judge for pairs the identity rule can't decide (#13). Its verdict and reason are kept on the pair.
// A Concert judged the same as an earlier one hands its Listings over and stays as a rejected pointer (merged_into):
// Concerts are never deleted, so their IDs stay stable (spec #1).
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE concert_pair
      ADD COLUMN judgement text CHECK (judgement IN ('same', 'different', 'unsure')),
      ADD COLUMN judgement_reason text;
    ALTER TABLE concert ADD COLUMN merged_into uuid REFERENCES concert(id);
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE concert DROP COLUMN merged_into;
    ALTER TABLE concert_pair DROP COLUMN judgement, DROP COLUMN judgement_reason;
  `.execute(db);
}
