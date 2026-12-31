export const FILESURE_HOME_URL = 'https://filesure.in';
export const MCA_MASTER_DATA_URL =
  'https://www.mca.gov.in/content/mca/global/en/mca/master-data/MDS.html';

/**
 * Returns an external verification search URL targeting FileSure and the MCA portal
 * for the given normalized CIN or LLPIN.
 */
export function getVerifyUrl(identifier: string): string {
  const query = `"${identifier}" site:filesure.in OR site:mca.gov.in`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
