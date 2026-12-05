import { afterAll, describe, expect, it } from "vitest";

import {
  asUser,
  closeDb,
  createFixture,
  createUser,
  expectFailure,
  hasDatabase,
  withRollback,
} from "./helpers";

const FOREIGN_KEY_VIOLATION = "23503";
const CHECK_VIOLATION = "23514";
const RLS_VIOLATION = "42501";

describe.skipIf(!hasDatabase)("saved emails and attachments", () => {
  afterAll(closeDb);

  it("keeps saved emails private to their owner", async () => {
    await withRollback(async (tx) => {
      const alice = await createUser(tx);
      const bob = await createUser(tx);
      await asUser(tx, alice, async () => {
        await tx`
          insert into public.email_templates (user_id, name, subject, body_html)
          values (${alice}, 'Intro', 'Hello', '<p>Hi</p>')
        `;
      });
      const own = await asUser(
        tx,
        alice,
        () => tx`select id from public.email_templates`,
      );
      expect(own).toHaveLength(1);
      const other = await asUser(
        tx,
        bob,
        () => tx`select id from public.email_templates`,
      );
      expect(other).toHaveLength(0);
      const code = await asUser(tx, bob, () =>
        expectFailure(
          tx,
          (sp) => sp`
            insert into public.email_templates (user_id, name, subject, body_html)
            values (${alice}, 'Fake', 'x', '<p>x</p>')
          `,
        ),
      );
      expect(code).toBe(RLS_VIOLATION);
    });
  });

  it("only attaches allowed files to the owner's own campaign", async () => {
    await withRollback(async (tx) => {
      const alice = await createFixture(tx);
      const bob = await createUser(tx);

      const wrongType = await asUser(tx, alice.userId, () =>
        expectFailure(
          tx,
          (sp) => sp`
            insert into public.campaign_attachments
              (user_id, campaign_id, file_name, mime_type, size_bytes, storage_path)
            values (${alice.userId}, ${alice.campaignId}, 'a.exe', 'application/x-msdownload', 10, 'p1')
          `,
        ),
      );
      expect(wrongType).toBe(CHECK_VIOLATION);

      const tooBig = await asUser(tx, alice.userId, () =>
        expectFailure(
          tx,
          (sp) => sp`
            insert into public.campaign_attachments
              (user_id, campaign_id, file_name, mime_type, size_bytes, storage_path)
            values (${alice.userId}, ${alice.campaignId}, 'a.pdf', 'application/pdf', 10485761, 'p2')
          `,
        ),
      );
      expect(tooBig).toBe(CHECK_VIOLATION);

      // Bob can't attach a file to Alice's campaign, even with his own user id.
      const foreign = await asUser(tx, bob, () =>
        expectFailure(
          tx,
          (sp) => sp`
            insert into public.campaign_attachments
              (user_id, campaign_id, file_name, mime_type, size_bytes, storage_path)
            values (${bob}, ${alice.campaignId}, 'a.pdf', 'application/pdf', 10, 'p3')
          `,
        ),
      );
      expect(foreign).toBe(FOREIGN_KEY_VIOLATION);

      await asUser(tx, alice.userId, async () => {
        await tx`
          insert into public.campaign_attachments
            (user_id, campaign_id, file_name, mime_type, size_bytes, storage_path)
          values (${alice.userId}, ${alice.campaignId}, 'cv.pdf', 'application/pdf', 1000, 'p4')
        `;
      });
      const seenByBob = await asUser(
        tx,
        bob,
        () => tx`select id from public.campaign_attachments`,
      );
      expect(seenByBob).toHaveLength(0);

      // Deleting the campaign removes its attachment records.
      await tx`delete from public.campaigns where id = ${alice.campaignId}`;
      const left =
        await tx`select id from public.campaign_attachments where campaign_id = ${alice.campaignId}`;
      expect(left).toHaveLength(0);
    });
  });

  it("keeps the attachments bucket private, one folder per user", async () => {
    await withRollback(async (tx) => {
      const [bucket] =
        await tx`select public, file_size_limit from storage.buckets where id = 'attachments'`;
      expect(bucket?.public).toBe(false);
      expect(Number(bucket?.file_size_limit)).toBe(10485760);

      const alice = await createUser(tx);
      const bob = await createUser(tx);
      await tx`
        insert into storage.objects (bucket_id, name, owner)
        values ('attachments', ${`${alice}/c/f.pdf`}, ${alice})
      `;
      const own = await asUser(
        tx,
        alice,
        () =>
          tx`select name from storage.objects where bucket_id = 'attachments'`,
      );
      expect(own).toHaveLength(1);
      const other = await asUser(
        tx,
        bob,
        () =>
          tx`select name from storage.objects where bucket_id = 'attachments'`,
      );
      expect(other).toHaveLength(0);

      const intoOthersFolder = await asUser(tx, bob, () =>
        expectFailure(
          tx,
          (sp) => sp`
            insert into storage.objects (bucket_id, name, owner)
            values ('attachments', ${`${alice}/c/evil.pdf`}, ${bob})
          `,
        ),
      );
      expect(intoOthersFolder).toBe(RLS_VIOLATION);
    });
  });
});
