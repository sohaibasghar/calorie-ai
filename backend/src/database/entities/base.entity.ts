import {
  CreateDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Columns every table carries. Entities extend this rather than repeating it.
 *
 * `@PrimaryGeneratedColumn('uuid')` rather than a hand-written
 * `default: () => 'gen_random_uuid()'`: the hand-written version reads better,
 * since gen_random_uuid is built into PostgreSQL 13+ while TypeORM's strategy
 * emits `uuid_generate_v4()` and needs the uuid-ossp extension. But TypeORM's
 * schema differ does not recognise its own lambda default as matching what is in
 * the database, so every `migration:generate` emitted a spurious
 * drop-and-re-set of the same default on every id column. Permanent churn trains
 * people to skim generated migrations, which is the discipline Principle IX
 * rests on. The extension is the cheaper cost, and the first migration enables
 * it.
 *
 * Note `abstract` and the absence of `@Entity`: this maps no table of its own,
 * it only contributes columns to the entities that extend it.
 */
export abstract class BaseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  /**
   * Present on every table, including ones that are only ever inserted and
   * revoked. A uniform audit shape is worth more than shaving a column: the
   * first time a session row is unexpectedly different, knowing when it last
   * changed is the whole investigation.
   */
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
