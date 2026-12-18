import bcrypt from "bcryptjs";
import { Plan, Prisma, Role } from "@prisma/client";
import { prisma } from "./prisma.js";

const lessons = [
  {
    slug: "sterilisation-workflow",
    title: "Instrument Reprocessing: The Safe Workflow",
    category: "Sterilisation",
    description: "Follow the stages used to clean, inspect, package, and sterilise reusable instruments.",
    requiredPlan: Plan.FREE,
    order: 1,
    content:
      "A reliable reprocessing workflow separates contaminated instruments from clean supplies. Follow your clinic's written procedures and the instrument and steriliser manufacturers' instructions. Wear the required personal protective equipment, transport used instruments in a closed, labelled container, and keep the dirty and clean work areas distinct.\n\nAfter cleaning, inspect instruments under good lighting for soil, damage, and correct function. Package items using approved materials, load the steriliser without overpacking, and select the validated cycle for the load. Record cycle information and review the physical, chemical, and biological monitoring required by your local policy before releasing a load. If a cycle fails or a package is wet or damaged, quarantine it and follow the clinic's documented response.",
    quiz: [
      { prompt: "What should happen before a steriliser load is released?", choices: ["The load is checked against the clinic's monitoring and release procedure", "Packages are opened for a visual check", "The cycle record is discarded"], correctIndex: 0 },
      { prompt: "How should contaminated instruments be transported?", choices: ["Loose in a pocket", "In a closed, labelled container", "On the clean work surface"], correctIndex: 1 },
    ],
  },
  {
    slug: "steriliser-monitoring",
    title: "Steriliser Monitoring and Load Records",
    category: "Sterilisation",
    description: "Understand routine monitoring, traceable records, and what to do when a cycle fails.",
    requiredPlan: Plan.FREE,
    order: 2,
    content:
      "Use the monitoring schedule in your clinic's infection-prevention policy and the steriliser manufacturer's instructions. Physical readings document the cycle parameters. Chemical indicators show exposure to process conditions, while biological indicators assess the ability of a process to inactivate resistant spores. These checks serve different purposes and should not be substituted for one another.\n\nKeep load records traceable to the operator, date, steriliser, cycle, and items processed. A failed result must be reported promptly: stop release of the affected load, identify and quarantine related items, and follow the practice's recall and investigation procedure. Document corrective action and only resume release when an authorised person confirms requirements have been met.",
    quiz: [
      { prompt: "Why are load records kept?", choices: ["To trace a load and its processing details", "To replace equipment maintenance", "To avoid monitoring"], correctIndex: 0 },
      { prompt: "What is the safe response to a failed monitoring result?", choices: ["Release the load if it looks clean", "Quarantine affected items and follow clinic procedure", "Delete the record"], correctIndex: 1 },
    ],
  },
  {
    slug: "clinic-safety-basics",
    title: "Clinic Safety: PPE and Sharps",
    category: "Clinic safety",
    description: "Review practical habits for PPE, sharps handling, and exposure prevention.",
    requiredPlan: Plan.FREE,
    order: 3,
    content:
      "Choose personal protective equipment for the task and the exposure risks identified by your practice. Perform hand hygiene at the appropriate moments, change gloves between patients, and remove contaminated PPE without touching clean surfaces. Keep clean and contaminated items separate throughout the procedure.\n\nHandle sharps carefully and dispose of them immediately at the point of use in an approved sharps container. Never recap a used needle by hand. If an exposure or injury occurs, make the area safe, report it immediately, and follow the clinic's exposure-response and occupational-health procedures.",
    quiz: [
      { prompt: "Where should a used sharp be discarded?", choices: ["In an approved sharps container at the point of use", "In ordinary waste", "On the instrument tray"], correctIndex: 0 },
      { prompt: "What should you do after a workplace exposure?", choices: ["Wait until the end of the week", "Report it promptly and follow the exposure procedure", "Continue without telling anyone"], correctIndex: 1 },
    ],
  },
  {
    slug: "endodontic-assisting-setup",
    title: "Endodontic Assisting: Room Setup",
    category: "Endodontic assisting",
    description: "Prepare a clean, organised treatment area and confirm equipment readiness.",
    requiredPlan: Plan.PRO,
    order: 4,
    content:
      "Prepare the operatory using the dentist's preference card and the clinic's aseptic setup procedure. Check that the endodontic equipment has completed required maintenance and function checks, and confirm that patient-specific items and materials are available. Keep sterile items protected until needed and label or segregate anything requiring special handling.\n\nBefore the patient arrives, confirm the planned procedure with the treating clinician, review the setup checklist, and make sure emergency equipment is accessible. Follow manufacturer instructions for powered equipment and never alter clinical settings without direction from the authorised clinician.",
    quiz: [
      { prompt: "What is a useful setup reference?", choices: ["The clinician's preference card and clinic checklist", "A guess based on the last patient", "An online shopping list"], correctIndex: 0 },
      { prompt: "Who should direct changes to clinical equipment settings?", choices: ["The authorised treating clinician", "Any visitor", "No one"], correctIndex: 0 },
    ],
  },
  {
    slug: "endodontic-four-handed-assisting",
    title: "Endodontic Assisting: Four-Handed Support",
    category: "Endodontic assisting",
    description: "Coordinate transfer, visibility, and communication during endodontic treatment.",
    requiredPlan: Plan.PRO,
    order: 5,
    content:
      "Four-handed assisting depends on preparation, clear communication, and maintaining the clinician's visibility. Position yourself to support indirect vision and use the transfer zone agreed by your practice. Anticipate the next item from the procedure sequence while staying alert to the patient's comfort and any change in the clinician's request.\n\nUse a closed-loop communication habit for important requests: acknowledge the request, provide the item, and confirm completion where appropriate. Maintain aseptic technique, keep instruments controlled, and do not handle or dispose of materials outside your training or the clinic's protocol.",
    quiz: [
      { prompt: "What supports a predictable instrument transfer?", choices: ["An agreed transfer zone and clear communication", "Reaching across the sterile field", "Keeping instruments out of view"], correctIndex: 0 },
      { prompt: "If you are unsure how to handle a material, what should you do?", choices: ["Ask the clinician and follow clinic protocol", "Guess", "Leave it unattended"], correctIndex: 0 },
    ],
  },
  {
    slug: "endodontic-instrument-care",
    title: "Endodontic Instruments: Handling and Care",
    category: "Endodontic assisting",
    description: "Keep small instruments organised, traceable, and handled according to instructions.",
    requiredPlan: Plan.PRO,
    order: 6,
    content:
      "Small endodontic instruments can be difficult to see and handle. Organise them in a suitable holder, maintain a clear count where required by local procedure, and keep them within the clinician's field of view. Inspect instruments before use and remove any item that appears damaged or otherwise unsuitable.\n\nFollow each manufacturer's instructions for single-use or reusable items, cleaning, and disposal. Do not reuse a single-use product. After treatment, account for instruments according to the clinic's policy and transport reusable items in a closed container to the designated reprocessing area.",
    quiz: [
      { prompt: "What should happen to a single-use item after use?", choices: ["Dispose of it according to clinic policy", "Reprocess it for another patient", "Store it with sterile stock"], correctIndex: 0 },
      { prompt: "How should reusable contaminated items be sent for reprocessing?", choices: ["In a closed container to the designated area", "Loose in a uniform pocket", "On the clean bench"], correctIndex: 0 },
    ],
  },
  {
    slug: "clinic-safety-emergency-readiness",
    title: "Clinic Safety: Emergency Readiness",
    category: "Clinic safety",
    description: "Know team roles, emergency equipment locations, and escalation routines.",
    requiredPlan: Plan.PREMIUM,
    order: 7,
    content:
      "Every team member should know how to raise an alarm, summon emergency assistance, and identify the practice's designated responders. Learn the location of emergency equipment and checklists during induction and scheduled drills. Equipment checks should be documented and performed by trained staff according to the manufacturer's instructions and local policy.\n\nDuring an emergency, follow the lead clinician's direction, communicate clearly, and keep access routes clear. After the event, participate in required reporting and debriefing. This learning material is not a substitute for certified emergency-response training or your workplace protocol.",
    quiz: [
      { prompt: "How should a team member learn emergency equipment locations?", choices: ["During induction and practice drills", "Only during an emergency", "By moving equipment without telling anyone"], correctIndex: 0 },
      { prompt: "What does this lesson replace?", choices: ["Nothing; it does not replace formal training or workplace protocol", "All clinical training", "Emergency response plans"], correctIndex: 0 },
    ],
  },
  {
    slug: "sterilisation-quality-improvement",
    title: "Sterilisation: Quality Improvement",
    category: "Sterilisation",
    description: "Use audit findings and incident learning to improve reprocessing reliability.",
    requiredPlan: Plan.PREMIUM,
    order: 8,
    content:
      "A quality-improvement cycle starts with a clear standard, a measure, and a review of actual practice. Audits can identify gaps such as incomplete records, inconsistent separation of clean and dirty zones, or overdue equipment checks. Discuss findings without blame and agree practical corrective actions with the infection-prevention lead.\n\nAssign an owner and review date to each action. Recheck the process after changes, share lessons with the team, and escalate unresolved risks through the organisation's governance process. Keep records factual, secure, and consistent with privacy requirements.",
    quiz: [
      { prompt: "What helps make a corrective action useful?", choices: ["An owner and a review date", "No written follow-up", "Blaming one staff member"], correctIndex: 0 },
      { prompt: "How should audit findings be discussed?", choices: ["Constructively, focusing on process improvement", "By hiding the results", "By sharing patient details publicly"], correctIndex: 0 },
    ],
  },
  {
    slug: "clinic-safety-team-communication",
    title: "Clinic Safety: Team Communication",
    category: "Clinic safety",
    description: "Use structured handovers and speak-up habits to surface safety concerns.",
    requiredPlan: Plan.PREMIUM,
    order: 9,
    content:
      "Clear handovers make responsibilities and outstanding tasks visible. Use your clinic's agreed structure to share relevant information, confirm who owns each action, and invite questions. For safety-critical instructions, repeat back key details and wait for confirmation when required by local policy.\n\nA speak-up culture makes it easier to raise concerns early. Describe what you observed, why it may matter, and what support you need. Escalate unresolved concerns through the practice's established channels, and document events using factual language while protecting confidential information.",
    quiz: [
      { prompt: "What is the purpose of repeating back a safety-critical instruction?", choices: ["To confirm shared understanding", "To delay every task", "To replace written policy"], correctIndex: 0 },
      { prompt: "How should a safety concern be described?", choices: ["Factually, through the established escalation channel", "With patient details on social media", "By ignoring it"], correctIndex: 0 },
    ],
  },
];

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set before seeding demo accounts.`);
  }
  return value;
}

async function main(): Promise<void> {
  const premiumDemoEmail = requiredEnv("SEED_PREMIUM_EMAIL").toLowerCase();
  const production = process.env.NODE_ENV === "production";
  const accounts = [
    { email: requiredEnv("SEED_ADMIN_EMAIL"), password: requiredEnv("SEED_ADMIN_PASSWORD"), role: Role.ADMIN, plan: Plan.PREMIUM },
    { email: requiredEnv("SEED_FREE_EMAIL"), password: requiredEnv("SEED_FREE_PASSWORD"), role: Role.USER, plan: Plan.FREE },
    { email: requiredEnv("SEED_PRO_EMAIL"), password: requiredEnv("SEED_PRO_PASSWORD"), role: Role.USER, plan: Plan.PRO },
    {
      email: premiumDemoEmail,
      password: requiredEnv("SEED_PREMIUM_PASSWORD"),
      role: Role.USER,
      plan: production ? Plan.FREE : Plan.PREMIUM,
    },
  ];

  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    await prisma.user.upsert({
      where: { email: account.email.toLowerCase() },
      update: {},
      create: {
        email: account.email.toLowerCase(),
        passwordHash,
        plan: account.plan,
        role: account.role,
      },
    });
  }

  for (const lesson of lessons) {
    const { quiz, ...lessonData } = lesson;
    await prisma.lesson.upsert({
      where: { slug: lesson.slug },
      update: {},
      create: { ...lessonData, quiz: quiz satisfies Prisma.InputJsonValue },
    });
  }
  console.log(`Seeded demo accounts and ${lessons.length} lessons.`);
}

main()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
