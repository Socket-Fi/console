import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "founder@socketfi.com";

  const account = await prisma.account.upsert({
    where: { email },
    update: {},
    create: {
      email,
      profile: {
        create: {
          fullName: "SocketFi Founder",
          companyName: "SocketFi Labs",
          description: "Seed developer account",
        },
      },
    },
  });

  const project = await prisma.project.upsert({
    where: {
      accountId_identifier: {
        accountId: account.id,
        identifier: "my-first-project",
      },
    },
    update: {},
    create: {
      accountId: account.id,
      name: "My First Project",
      identifier: "my-first-project",
      appType: "REACT",
      description: "Default SocketFi project.",
      domains: {
        create: [{ domain: "http://localhost:3000" }],
      },
    },
  });

  console.log({ account: account.email, project: project.identifier });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
