export interface TokenPrintRecord {
  recordId: string;
  tokenId?: string;
  registrationId: string;
  tokenNumber: string;
  participantName: string;
  studentIds: string;
  registrationCode: string;
  competitionId: string;
  competitionCode: string;
  competitionNameEnglish: string;
  competitionNameTelugu: string;
  categoryId: string;
  categoryName: string;
  eventDay: number;
  eventDate: string;
  venueName: string;
}

export interface TokenPrintOptions {
  competitions: Array<{
    id: string;
    code: string;
    nameEnglish: string;
    nameTelugu: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
  }>;
}

export interface TokenPrintData {
  records: TokenPrintRecord[];
  options: TokenPrintOptions;
}
