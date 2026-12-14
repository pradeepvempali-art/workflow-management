
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function resetPassword() {
  const email = 'pradeep@example.com';
  const newPassword = 'Pradeep@12345';

  try {
    const passwordHash = await bcrypt.hash(newPassword, 12);

    const user = await prisma.user.update({
      where: { email },
      data: { passwordHash },
      select: {
        id: true,
        email: true,
        isActive: true,
      },
    });

    console.log('Password reset successfully!');
    console.log(user);
  } catch (error) {
    console.error('Password reset failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

resetPassword();
