/** Kiểu dữ liệu kết quả quét an toàn Mã QR / Đường dẫn URL. */

export type ScanStatus = 'SAFE' | 'SUSPICIOUS' | 'DANGEROUS' | 'PENDING' | 'ERROR';

export interface ScanResult {
  id: string;
  url: string;
  inputType: 'QR_IMAGE' | 'DIRECT_URL';
  qrContent?: string;
  status: ScanStatus;
  riskScore: number; // Thang điểm rủi ro 0-100
  reasons: string[];
  isHttps: boolean;
  domain: string;
  domainAge: number | null;
  redirectCount: number;
  redirectChain: string[];
  finalDomain: string;
  suspiciousKeywords: string[];
  aiSummary: string;
  aiRecommendation: string;
  createdAt: string;
  virusTotalResult: {
    flagged: boolean;
    positives: number;
    total: number;
    permalink: string | null;
  } | null;
  safeBrowsingResult: {
    flagged: boolean;
    threats: string[];
  } | null;
  urlHausResult: {
    flagged: boolean;
    status: string | null;
    threat: string | null;
    urlhausReference: string | null;
    urlStatus: string | null;
  } | null;
  dnsRecords?: {
    ipAddress: string | null;
    nameServers: string[] | null;
    mailServers: string[] | null;
  } | null;
}
