import { z } from "zod";
import { MAX_ITEMS, MAX_ITEM_LENGTH, MAX_SPLIT_INPUT } from "@/domain/split";

const itemText = z
  .string()
  .trim()
  .min(2, "每一項至少 2 個字")
  .max(MAX_ITEM_LENGTH, `每一項最多 ${MAX_ITEM_LENGTH} 字`);

export const SubmitRoundSchema = z.object({
  idempotencyKey: z.uuid("idempotencyKey 格式錯誤"),
  items: z.array(itemText).min(1, "至少需要一項修改").max(MAX_ITEMS, `最多 ${MAX_ITEMS} 項`),
});

export const UpdateItemSchema = z.object({
  status: z.enum(["todo", "doing", "done"]),
});

export const SplitSchema = z.object({
  text: z.string().trim().min(1, "請貼上內容").max(MAX_SPLIT_INPUT, `最多 ${MAX_SPLIT_INPUT} 字`),
});

export const LoginSchema = z.object({ userId: z.string().min(1).max(64) });

export type SubmitRoundInput = z.infer<typeof SubmitRoundSchema>;
