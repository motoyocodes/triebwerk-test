import prisma from "../lib/prisma.js";

export const assignPendingIssues = async (): Promise<void> => {
  while (true) {
    let assigned = false;

    await prisma.$transaction(async (tx) => {
      // Find the oldest pending issue inside the transaction
      const pendingIssue = await tx.issue.findFirst({
        where: { status: "PENDING", agentId: null },
        orderBy: { createdAt: "asc" },
      });

      if (!pendingIssue) return;

      // Find a free agent inside the same transaction
      const freeAgent = await tx.supportAgent.findFirst({
        where: { isAvailable: true },
      });

      if (!freeAgent) return;

      // Claim the agent with a conditional update.
      // If another concurrent request already took this agent,
      // the WHERE clause will not match and we skip gracefully.
      const claimed = await tx.supportAgent.updateMany({
        where: { id: freeAgent.id, isAvailable: true },
        data: { isAvailable: false },
      });

      if (claimed.count === 0) return; // that means another request got there first

      // Agent is ours so assign the issue
      await tx.issue.update({
        where: { id: pendingIssue.id },
        data: { agentId: freeAgent.id, status: "ASSIGNED" },
      });

      console.log(`Issue ${pendingIssue.id} assigned to Agent ${freeAgent.name}`);
      assigned = true;
    });

    // Stop looping when the transaction found nothing left to assign
    if (!assigned) break;
  }
};

