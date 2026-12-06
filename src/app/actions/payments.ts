"use server";
import { startCollection, type CollectionResult } from "@/lib/payments";

export async function collectPayment(caseId: string, amount: number): Promise<CollectionResult> {
  return startCollection({ caseId, amount });
}