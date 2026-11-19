import { PrismaClient } from "@prisma/client";
import { NICHE_PRESETS } from "../src/lib/niche-presets";

const prisma = new PrismaClient();

async function main() {
  const dentalPreset = NICHE_PRESETS.dental;
  const hvacPreset = NICHE_PRESETS.hvac;

  const dental = await prisma.business.upsert({
    where: { slug: "austin-smile-dental" },
    update: {},
    create: {
      slug: "austin-smile-dental",
      name: "Austin Smile Dental",
      niche: "dental",
      phone: "+15125550199",
      ownerEmail: "dr.patel@austinsmiledental.example",
      ownerPhone: "+15125550101",
      avgJobValueUsd: dentalPreset.avgJobValueUsd,
      businessHours: dentalPreset.businessHours,
      servicesJson: JSON.stringify(dentalPreset.services),
      faqJson: JSON.stringify(dentalPreset.faqs),
      greetingText: dentalPreset.greetingTemplate("Austin Smile Dental"),
      calendarUrl: "https://cal.com/austin-smile-dental/new-patient",
    },
  });

  const hvac = await prisma.business.upsert({
    where: { slug: "lonestar-hvac" },
    update: {},
    create: {
      slug: "lonestar-hvac",
      name: "LoneStar HVAC & Cooling",
      niche: "hvac",
      phone: "+12145550188",
      ownerEmail: "dispatch@lonestarhvac.example",
      ownerPhone: "+12145550102",
      avgJobValueUsd: hvacPreset.avgJobValueUsd,
      businessHours: hvacPreset.businessHours,
      servicesJson: JSON.stringify(hvacPreset.services),
      faqJson: JSON.stringify(hvacPreset.faqs),
      greetingText: hvacPreset.greetingTemplate("LoneStar HVAC & Cooling"),
      calendarUrl: "https://cal.com/lonestar-hvac/dispatch",
    },
  });

  const existingLeads = await prisma.lead.count();
  if (existingLeads === 0) {
    // Seed Dental booked lead
    await prisma.callLog.create({
      data: {
        businessId: dental.id,
        fromPhone: "+15125550142",
        callStatus: "no-answer",
        autoTexted: true,
      },
    });

    const lead1 = await prisma.lead.create({
      data: {
        businessId: dental.id,
        callerPhone: "+15125550142",
        callerName: "Sarah Jenkins",
        serviceNeeded: "Emergency Toothache / Broken Tooth",
        urgency: "emergency",
        status: "booked",
        estimatedValue: 850,
        messages: {
          create: [
            {
              direction: "outbound",
              body: dentalPreset.greetingTemplate("Austin Smile Dental"),
              channel: "sms",
            },
            {
              direction: "inbound",
              body: "Hi, I cracked a molar during lunch and it really hurts. Do you have anything tomorrow?",
              channel: "sms",
            },
            {
              direction: "outbound",
              body: "We can prioritize getting you taken care of right away. I have openings for: (1) Tomorrow at 10:00 AM or (2) Tomorrow at 2:30 PM. Which works better, and what's your name?",
              channel: "sms",
            },
            {
              direction: "inbound",
              body: "Tomorrow at 10:00 AM please! My name is Sarah Jenkins.",
              channel: "sms",
            },
            {
              direction: "outbound",
              body: "Confirmed, Sarah Jenkins! You're booked at Austin Smile Dental for Emergency Toothache / Broken Tooth on Tomorrow at 10:00 AM.",
              channel: "sms",
            },
          ],
        },
        appointments: {
          create: {
            businessId: dental.id,
            customerName: "Sarah Jenkins",
            service: "Emergency Toothache / Broken Tooth",
            scheduledSlot: "Tomorrow at 10:00 AM",
            status: "confirmed",
          },
        },
      },
    });

    // Seed Dental qualifying lead
    await prisma.callLog.create({
      data: {
        businessId: dental.id,
        fromPhone: "+15125550177",
        callStatus: "busy",
        autoTexted: true,
      },
    });

    await prisma.lead.create({
      data: {
        businessId: dental.id,
        callerPhone: "+15125550177",
        callerName: "Marcus Rivera",
        serviceNeeded: "Invisalign Consultation",
        urgency: "normal",
        status: "qualifying",
        estimatedValue: 850,
        messages: {
          create: [
            {
              direction: "outbound",
              body: dentalPreset.greetingTemplate("Austin Smile Dental"),
              channel: "sms",
            },
            {
              direction: "inbound",
              body: "Hey, do you guys accept Delta Dental for an Invisalign consult?",
              channel: "sms",
            },
            {
              direction: "outbound",
              body: "Yes, we accept most major PPO plans including Delta Dental! We have openings for a free Invisalign Consultation Tomorrow at 2:30 PM or Thursday at 11:15 AM. Want me to reserve one?",
              channel: "sms",
            },
          ],
        },
      },
    });

    // Seed HVAC booked lead
    await prisma.callLog.create({
      data: {
        businessId: hvac.id,
        fromPhone: "+12145550166",
        callStatus: "no-answer",
        autoTexted: true,
      },
    });

    await prisma.lead.create({
      data: {
        businessId: hvac.id,
        callerPhone: "+12145550166",
        callerName: "David Miller",
        serviceNeeded: "AC Not Cooling / Emergency Repair",
        urgency: "emergency",
        status: "booked",
        estimatedValue: 1200,
        messages: {
          create: [
            {
              direction: "outbound",
              body: hvacPreset.greetingTemplate("LoneStar HVAC & Cooling"),
              channel: "sms",
            },
            {
              direction: "inbound",
              body: "AC stopped cooling and it's 94 degrees inside! Can someone come today?",
              channel: "sms",
            },
            {
              direction: "outbound",
              body: "We can prioritize emergency dispatch! We have a tech open Today 4:00 PM - 6:00 PM or Tomorrow 9:00 AM - 11:00 AM. Which works best, and what's your name?",
              channel: "sms",
            },
            {
              direction: "inbound",
              body: "Today 4-6pm! David Miller.",
              channel: "sms",
            },
            {
              direction: "outbound",
              body: "Confirmed, David Miller! A LoneStar HVAC tech is scheduled for AC Not Cooling / Emergency Repair Today 4:00 PM - 6:00 PM.",
              channel: "sms",
            },
          ],
        },
        appointments: {
          create: {
            businessId: hvac.id,
            customerName: "David Miller",
            service: "AC Not Cooling / Emergency Repair",
            scheduledSlot: "Today 4:00 PM - 6:00 PM",
            status: "confirmed",
          },
        },
      },
    });

    console.log("Seeded demo businesses and sample leads:", { dental: dental.name, hvac: hvac.name, sampleLeadId: lead1.id });
  } else {
    console.log("Database already seeded, skipping sample leads.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
