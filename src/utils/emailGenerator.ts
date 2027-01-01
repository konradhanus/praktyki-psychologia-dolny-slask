import { UWR_LIMITS } from '../data/uwrRules';
import type {
  DateRange,
  EmailDraft,
  Facility,
  StudentProfileV1,
} from '../types/facility';
import { formatPolishDateRange } from './dateValidation';

/**
 * Generates a concise, polite, authentic Polish internship inquiry email
 * tailored to a specific facility, department, 2027 date range, financial model,
 * and any unconfirmed UWr / medical / KRK requirements.
 */
export function generateApplicationEmail(
  facility: Facility,
  dateRange: DateRange,
  studentProfile?: StudentProfileV1,
): EmailDraft {
  const studyModeText =
    studentProfile?.studyMode === 'niestacjonarne'
      ? 'studiów jednolitych magisterskich niestacjonarnych'
      : 'studiów jednolitych magisterskich stacjonarnych';

  const senderName =
    studentProfile?.fullName.trim() || '[Imię i nazwisko]';
  const senderPhone = studentProfile?.phone.trim() || '';

  const formattedDates = formatPolishDateRange(dateRange);
  const subject = `Zapytanie o praktyki zawodowe (psychologia kliniczna i zdrowia, ${UWR_LIMITS.REQUIRED_HOURS} h) — ${facility.department_name}`;

  const paragraphs: string[] = [
    'Szanowni Państwo,',
    `jestem studentem/studentką IV roku psychologii (${studyModeText}) w Instytucie Psychologii Uniwersytetu Wrocławskiego, realizującym/realizującą blok specjalnościowy z psychologii klinicznej i zdrowia.`,
    `Zwracam się z uprzejmym zapytaniem o możliwość odbycia w Państwa placówce — w jednostce ${facility.department_name} (${facility.name}) — obowiązkowych praktyk zawodowych w wymiarze ${UWR_LIMITS.REQUIRED_HOURS} godzin zegarowych (w trybie w pełni stacjonarnym, maks. ${UWR_LIMITS.MAX_HOURS_PER_DAY} godzin dziennie, w jednej placówce). Planowany przeze mnie termin realizacji to ${formattedDates}, przy czym jestem otwarty/a na dopasowanie dokładnego harmonogramu do możliwości zespołu.`,
  ];

  // Financial model tailored formal note
  if (facility.financial_model === 'free') {
    paragraphs.push(
      'Praktyka odbywa się na podstawie standardowego kompletu dokumentów Uniwersytetu Wrocławskiego (Skierowanie, dwustronna Umowa o organizacji praktyk — Zał. nr 3, Program praktyk oraz Deklaracja praktyk nieodpłatnych). Posiadam/wykupię aktualne ubezpieczenie OC i NNW na cały okres praktyk.',
    );
  } else if (facility.financial_model === 'student_pays') {
    const feePart =
      facility.fee_amount_pln !== null
        ? ` (zgodnie z informacją na stronie: ${facility.fee_amount_pln} zł)`
        : '';
    paragraphs.push(
      `Jestem świadomy/a odpłatnego charakteru praktyk po stronie studenta${feePart} i proszę o potwierdzenie aktualnej stawki oraz zasad płatności. Ze względu na wymogi formalne Uniwersytetu Wrocławskiego proszę jednocześnie o potwierdzenie, czy placówka podpisuje uczelnianą Umowę o organizacji praktyk (Zał. nr 3) oraz poświadcza Dziennik praktyk, Zaświadczenie (Zał. nr 7) i ankietę ewaluacyjną.`,
    );
  } else if (facility.financial_model === 'employer_pays') {
    paragraphs.push(
      'W przypadku praktyki lub stażu z wynagrodzeniem jestem gotowy/a dopełnić wymaganych formalności UWr jeszcze przed rozpoczęciem (równoległa umowa obok Umowy o organizacji praktyk albo wniosek dziekański). Posiadam/wykupię aktualne ubezpieczenie OC i NNW.',
    );
  } else {
    paragraphs.push(
      'Praktyka wymaga podpisania uczelnianej Umowy o organizacji praktyk (Zał. nr 3) wraz z Programem praktyk oraz okazania polisy OC i NNW. Uprzejmie proszę również o informację, czy odbycie praktyk w Państwa placówce jest bezpłatne, czy wiąże się z opłatą po stronie studenta.',
    );
  }

  // Targeted follow-up questions ONLY for fields that are unconfirmed
  const questions: string[] = [];

  if (!facility.psychologist_supervisor_confirmed) {
    questions.push(
      'czy zakładowym opiekunem praktyk może zostać zatrudniony w Państwa placówce psycholog (wymóg formalny Instytutu Psychologii UWr)',
    );
  }

  if (facility.requirements.requires_krk === 'do_potwierdzenia') {
    questions.push(
      'czy ze względu na ewentualny kontakt z pacjentami małoletnimi wymagane jest zaświadczenie z Krajowego Rejestru Karnego (KRK)',
    );
  }

  const medicalToConfirm: string[] = [];
  if (facility.requirements.requires_sanepid === 'do_potwierdzenia') {
    medicalToConfirm.push('orzeczenie sanitarno-epidemiologiczne');
  }
  if (facility.requirements.requires_wzw_b === 'do_potwierdzenia') {
    medicalToConfirm.push('potwierdzenie szczepienia WZW B');
  }
  if (facility.requirements.requires_medical_clearance === 'do_potwierdzenia') {
    medicalToConfirm.push('zaświadczenie lekarskie o zdolności do praktyk');
  }
  if (facility.requirements.requires_own_coat_shoes === 'do_potwierdzenia') {
    medicalToConfirm.push('własny fartuch medyczny i obuwie zmienne');
  }

  if (medicalToConfirm.length > 0) {
    questions.push(
      `jakie dokumenty lub wyposażenie medyczno-sanitarne są wymagane przed rozpoczęciem (np. ${medicalToConfirm.join(', ')})`,
    );
  }

  if (questions.length > 0) {
    const bulletBlock = questions.map((q) => `- ${q};`).join('\n');
    paragraphs.push(
      `Będę wdzięczny/a za krótką informację zwrotną, w szczególności:\n${bulletBlock}`,
    );
  }

  const signOffLines = [
    'Z wyrazami szacunku,',
    senderName,
    'IV rok psychologii · Instytut Psychologii Uniwersytetu Wrocławskiego',
  ];
  if (senderPhone) {
    signOffLines.push(`Tel.: ${senderPhone}`);
  }
  paragraphs.push(signOffLines.join('\n'));

  const body = paragraphs.join('\n\n');
  const recipient = facility.contact.email?.trim() || null;
  const mailtoUrl = recipient
    ? `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : null;

  return {
    to: recipient,
    subject,
    body,
    mailtoUrl,
  };
}
