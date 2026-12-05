import { appConfig } from '../config/app.config.js';

const englishBills = {
  b1: ['Jordan Electric Power Company', 'Father of four', 'I lost my job a few months ago and am looking for steady work. Several bills have piled up, and I’m struggling to cover the electricity bill while I get back on my feet.'],
  b2: ['Miyahuna', 'Mother supporting two daughters', 'I’ve supported my two daughters since my husband died two years ago. I sew from home, and what I earn barely covers food and transport. We owe two water bills, and I’m worried the water will be cut off.'],
  b3: ['Yarmouk University', 'Final-year university student', 'I’m in my last year of computer engineering and deliver orders in the evenings. My father is ill and can’t work. I have one semester left to pay for before I can register and graduate.'],
  b4: ['Jordan University Hospital', 'Mother of a child with asthma', 'My six-year-old son Yazan has severe asthma. Last month he needed emergency care and medication. Insurance covered part of the visit, and we still owe this balance.'],
  b5: ['Irbid District Electricity Company', 'Retiree on a small pension', 'I live with my wife, who uses an oxygen machine most of the day. Between the machine and the cold, our electricity bill rose sharply this month.'],
  b6: ['Landlord', 'Out of work for two months', 'The clothing store where I worked closed suddenly. I’m applying for jobs every day. I live with my mother, and we need to cover this month’s rent to stay in our home.'],
  b7: ['Orange', 'Father looking for work', 'My children need the internet for some classes, and I use it to apply for work. The bill is two months overdue.'],
  b8: ['Private school', 'Mother supporting two daughters', 'This is the remaining balance for my youngest daughter’s uniform and books before the new term.'],
  b9: ['Yarmouk Water Company', 'Retiree on a small pension', 'Our old house had a leak that drove up the last water bill. We’ve repaired the leak, but the bill is still due.'],
  b10: ['Zain', 'Looking for work', 'Employers use this number to contact me after interviews. I’m worried the line will be cut before I hear back.'],
};

export function localizeSampleBill(bill, lang) {
  const translation = lang === 'en' && englishBills[bill.id];
  if (!translation) return bill;
  const [biller_name, bio, story] = translation;
  return { ...bill, biller_name, bio, story };
}

export function localizeDemoBill(bill, lang) {
  return appConfig.dataSource === 'local' ? localizeSampleBill(bill, lang) : bill;
}
