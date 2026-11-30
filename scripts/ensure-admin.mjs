import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('1234', 10);
  const user = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      passwordHash: hash,
      isActive: true,
      role: 'admin',
    },
    create: {
      username: 'admin',
      name: 'สมชาย ผู้ดูแลระบบ (Admin)',
      email: 'admin@technical-water.com',
      passwordHash: hash,
      role: 'admin',
      isActive: true,
    },
  });
  console.log('Admin user ready:', user.username);

  // Also ensure default company settings exist if table is empty
  const count = await prisma.companySettings.count();
  if (count === 0) {
    await prisma.companySettings.create({
      data: {
        id: 'default',
        companyNameTh: 'บริษัท เทคนิคคอล วอเตอร์ จำกัด',
        companyNameEn: 'TECHNICAL WATER CO.,LTD',
        taxId: '0105559012345',
        address: 'เลขที่ 301/856 ซอยรามคำแหง 68 ถนนรามคำแหง แขวงหัวหมาก เขตบางกะปิ กรุงเทพ 10240',
        phone: '02-735-3022',
        email: 'Technicalwater2015@gmail.com',
        website: 'www.technical-water.com',
        quotationPrefix: 'TW',
        boqPrefix: 'BOQ',
        defaultVatRate: 7.0,
        defaultPaymentTerms: '- เบิกหลังส่งมอบงาน เครดิต 30 วัน',
        defaultWarrantyDuration: '1 ปี',
      },
    });
    console.log('Company settings created.');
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
